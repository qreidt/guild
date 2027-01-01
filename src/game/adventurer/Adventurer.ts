import {ArmorType, Armor} from "../../modules/items/values/armor.ts";
import {Weapon} from "../../modules/items/values/weapons.ts";
import type {EquippableItem} from "../../modules/items/item.ts";
import {InventoryAccountService} from "../../modules/inventory/inventory.service.ts";
import type {ItemID} from "../../modules/items/id.ts";
import marketService from "../../modules/market/market.service.ts";
import gameController from "../controllers/GameController.ts";
import {Action, WaitAction} from "../city/buildings/common/Action.ts";
import {isNight, isTimeToGoHome, ticksUntilMorning} from "../../modules/calendar/day.ts";
import questService from "../../modules/quests/quest.service.ts";
import {chooseQuest} from "../../modules/quests/choice.ts";
import {planObjective} from "../../modules/quests/objectives.ts";
import type {ClaimantID, Objective, Quest, QuestClaimant, QuestID, Wallet} from "../../modules/quests/common.ts";
import {levelFor} from "../../modules/progression/experience.ts";
import type {Stat} from "../../modules/progression/stats.ts";
import {rollTraits, type Trait} from "../../modules/progression/traits.ts";
import {RandomStream} from "../../modules/random/random.ts";
import type {SavedAction} from "../save/format.ts";
import {Location, travelCost} from "../../modules/world/location.ts";
import {TravelAction} from "./actions/TravelAction.ts";
import {ForageAction} from "./actions/ForageAction.ts";
import {TrackAction} from "./actions/TrackAction.ts";
import {ShootAction} from "./actions/ShootAction.ts";
import {DeliverAction} from "./actions/DeliverAction.ts";
import {SleepAction} from "./actions/SleepAction.ts";

let global_id = 1;

/** The next adventurer is number 1 again, for a new game. */
export function resetAdventurerIds(): void {
    global_id = 1;
}

export enum AdventurerRank {
    Iron,
    Bronze,
    Silver,
    Gold,
    Adamantium,
    Platinum,
}

export enum AdventurerClass {
    Scout,
    Swordsman,
    Archer,
    Mage,
    Tank,
    Healer,
    Spearman,
}

/** The kind of quest a class likes. One that is missing likes them all the same. */
const LIKES: Partial<Record<AdventurerClass, Objective['kind']>> = {
    [AdventurerClass.Archer]: 'hunt',
};

export enum AdventurerEquipmentSlot {
    Head,
    Chest,
    Pants,
    Gloves,
    Boots,
    FirstArm,
    SecondArm,
}

type AdventurerEquipment = Map<AdventurerEquipmentSlot, EquippableItem>;

/**
 * A named, persistent individual who belongs to no building and chooses their
 * own work — the subject the game is named for.
 *
 * They sleep in town at night. By day the loop is small and complete: look at the board,
 * claim the open quest that suits their traits and class, do what its objective asks, get
 * paid, look again. Every action they finish on the way teaches them something. Everything
 * specific to *what* a quest asks lives in the objective resolvers. This class knows
 * travelling, foraging, tracking, shooting and delivering as verbs. The one objective kind
 * it names is the one a class likes.
 *
 * They are not the property of the Adventurers' Guild, and not owned by the city:
 * the roster is ticked as a sibling to the city, not from inside it.
 */
export class Adventurer {
    /** Stable id used as their inventory account, quest claimant and seed. */
    public readonly gid: ClaimantID;

    public rank: AdventurerRank = AdventurerRank.Iron;
    public class: AdventurerClass = AdventurerClass.Scout;

    /** Where they are standing. A named place, never a coordinate. */
    public location: Location = Location.Town;

    /** What they are doing right now; null when they have just finished. */
    public active_action: null | Action = null;

    /**
     * The one quest they hold. A single field, not a list — one adventurer, one
     * quest at a time, so the loop stays legible before parties exist.
     */
    public claimed_quest_id: null | QuestID = null;

    /** The animal they are close enough to shoot at. Tracking sets it and a shot clears it. */
    public tracked: null | ItemID = null;

    /**
     * Their own luck. Private per adventurer so an unrelated system's roll can
     * never perturb their foraging, and so a fixed seed replays their run
     * exactly — see ADR 0005.
     */
    public readonly random: RandomStream;

    public max_health: number = 30;
    public current_damage: number = 0;

    public money = 100;

    /**
     * Experience in each skill and attribute. One that is missing is at 0. Only a finished
     * action adds to it. Nothing stores a level: `level()` works it out.
     */
    public readonly experience: Map<Stat, number> = new Map();

    /**
     * Two or three, for life. They have a stream of their own, so the roll leaves the luck
     * in `random` alone. Only the console and `?traits=` ever change them.
     */
    public traits: readonly Trait[];

    public inventory: InventoryAccountService;

    public equipment: AdventurerEquipment = new Map();

    constructor(
        public name: string,
        adventurer_class: AdventurerClass = AdventurerClass.Scout,
        /** Given only when someone comes back from a save. */
        public readonly id: number = global_id,
    ) {
        global_id = Math.max(global_id, id + 1);

        this.gid = `adventurer:${id}`;
        this.class = adventurer_class;
        this.random = new RandomStream(this.gid);
        this.traits = rollTraits(new RandomStream(`${this.gid}:spawn`));
        this.inventory = new InventoryAccountService(this.gid);
    }

    // --- the loop ----------------------------------------------------------

    /**
     * One tick of an adventurer's life: pick work if free, then do it. Mirrors
     * `BaseBuilding.handleTick` — chosen work starts and ticks in the same tick,
     * so nothing idles for a beat it did not earn.
     *
     * The catch is deliberate and narrow. `claim` and `fulfil` throw, which is
     * right for callers outside the loop, but nothing catches inside it and an
     * escaped throw kills the simulation for every building too. Both are
     * pre-validated (the board is filtered to Open quests; the planner only asks
     * to deliver a satisfied objective), so reaching here means a real bug —
     * which should be loud and survivable, not fatal.
     */
    public handleTick(): void {
        try {
            if (this.isAvailable()) {
                this.active_action = this.chooseNextAction();
                this.active_action.start();
            }

            this.active_action?.tick();

            // Here a finished action is seen exactly once: the next tick replaces it.
            if (this.active_action?.isDone()) this.learnFrom(this.active_action);
        } catch (e) {
            const message = e instanceof Error ? e.message : String(e);
            console.error(`[${this.name}] dropped their work: ${message}`);
            this.active_action = null;
        }
    }

    public isAvailable(): boolean {
        return this.active_action === null || this.active_action.isDone();
    }

    /** Their level in a skill or an attribute, from 0 to 100. */
    public level(stat: Stat): number {
        return levelFor(this.experience.get(stat) ?? 0);
    }

    /** By the ticks it took, so a shift that ends early teaches less. */
    private learnFrom(action: Action): void {
        for (const [stat, amount] of Object.entries(action.teaches ?? {}) as [Stat, number][]) {
            this.experience.set(stat, (this.experience.get(stat) ?? 0) + amount * action.ticks_worked);
        }
    }

    /** What a resolver is allowed to see of them: what they carry, where, and their levels. */
    public get claimant(): QuestClaimant {
        return {
            id: this.gid,
            inventory: this.inventory,
            location: this.location,
            tracked: this.tracked,
            level: (stat) => this.level(stat),
        };
    }

    public get wallet(): Wallet {
        return {
            get: () => this.money,
            add: (n: number) => { this.money += n; },
        };
    }

    /**
     * Re-derived every time they are free, never precomputed. A forage shift can
     * come up short, so the number of shifts is unknowable in advance and any
     * fixed plan would be wrong by its second entry.
     *
     * The switch is the only place an `ObjectiveStep` becomes an `Action`, and
     * therefore the index of everything an adventurer can do (ADR 0006). It maps
     * step kinds, not objective kinds — a new kind touches the resolver registry,
     * and touches this only if it needs a verb that does not exist yet.
     *
     * The day comes before the quest (ADR 0012). They are only asked when they are free, so
     * a shift that is underway at dusk is finished first, and some come home late.
     */
    private chooseNextAction(): Action {
        const now = gameController.tick;
        const in_town = this.location === Location.Town;

        if (in_town && isNight(now)) return new SleepAction(ticksUntilMorning(now));

        const quest = this.currentQuest() ?? this.claimNextQuest();

        // Nothing to do: wait quietly in town. An idle city is calm, not broken.
        if (!quest) return new WaitAction();

        const next = planObjective(quest, this.claimant);

        // Close to an animal, they take the shot before they go. Otherwise it would get away.
        if (!in_town && isTimeToGoHome(now) && next.step !== 'shoot') return new TravelAction(this, Location.Town);

        switch (next.step) {
            case 'travel':
                // They would get there only to turn back. Tomorrow, then.
                if (in_town && isTimeToGoHome(now + travelCost(this.location, next.to))) return new WaitAction();

                return new TravelAction(this, next.to);

            case 'forage':
                return new ForageAction(this, next.item, next.at, next.until);

            case 'track':
                return new TrackAction(this, next.prey, next.at);

            case 'shoot':
                return new ShootAction(this, next.prey, next.at);

            case 'deliver':
                return new DeliverAction(this, quest.id);

            case 'done':
                // The single place a quest is released. Costs one waiting tick
                // before they look at the board again — a breather between jobs,
                // and worth it to keep letting go in exactly one place.
                this.claimed_quest_id = null;
                return new WaitAction();
        }
    }

    /**
     * An action of the kind a save names, with everything but its progress. Null when the save
     * names an unknown kind, or leaves out what that kind needs. Every action of
     * `chooseNextAction()` except waiting is in here.
     */
    public actionNamed({ name, total_ticks, details }: SavedAction): Action | null {
        const { item, location, quest } = details;

        if (name === SleepAction.name) return new SleepAction(total_ticks);
        if (name === DeliverAction.name) return quest === undefined ? null : new DeliverAction(this, quest);

        if (location === undefined) return null;
        if (name === TravelAction.name) return new TravelAction(this, location);

        if (item === undefined) return null;
        if (name === TrackAction.name) return new TrackAction(this, item, location);

        if (name === ForageAction.name) {
            const forage = new ForageAction(this, item, location, details.until);
            forage.found = details.found ?? 0;
            return forage;
        }

        if (name === ShootAction.name) {
            const shot = new ShootAction(this, item, location);
            shot.hit = details.hit ?? false;
            return shot;
        }

        return null;
    }

    private currentQuest(): Quest | null {
        return this.claimed_quest_id ? questService.get(this.claimed_quest_id) : null;
    }

    /**
     * Their traits and their class decide, and nothing in it is random. Rank and skill do not limit what
     * they claim yet. That comes with quests meant for experienced adventurers.
     */
    private claimNextQuest(): Quest | null {
        const next = chooseQuest(questService.getAll(), this.claimant, this.traits, LIKES[this.class]);
        if (!next) return null;

        const quest = questService.claim(next.id, this.gid);
        this.claimed_quest_id = quest.id;

        console.debug(`[${this.name}] claimed ${quest.id}.`);

        return quest;
    }

    /**
     * Adds an item to the desired slot.
     *
     * If another item already exists in that slot, returns the item.
     *
     * @param slot
     * @param item
     */
    public equipItem(slot: AdventurerEquipmentSlot, item: EquippableItem): null|EquippableItem {
        if (! this.validateEquipItem(slot, item)) {
            return null; // ToDo throw exception
        }

        const equipped_item = this.unEquipItem(slot);
        this.equipment.set(slot, item);

        return equipped_item;
    }

    private validateEquipItem(slot: AdventurerEquipmentSlot, item: EquippableItem): boolean {
        switch (slot) {
            case AdventurerEquipmentSlot.Head:
            case AdventurerEquipmentSlot.Chest:
            case AdventurerEquipmentSlot.Pants:
            case AdventurerEquipmentSlot.Gloves:
            case AdventurerEquipmentSlot.Boots:
                if (!(item instanceof Armor)) {
                    return false;
                }

                return ({
                    [AdventurerEquipmentSlot.Head]: ArmorType.Head,
                    [AdventurerEquipmentSlot.Chest]: ArmorType.Chest,
                    [AdventurerEquipmentSlot.Pants]: ArmorType.Pants,
                    [AdventurerEquipmentSlot.Gloves]: ArmorType.Glove,
                    [AdventurerEquipmentSlot.Boots]: ArmorType.Shoes,
                }[slot]) === item.static.type;

            case AdventurerEquipmentSlot.FirstArm:
                if (! (item instanceof Weapon)) {
                    return false;
                }

                // Check if item in the secondary hand if equipping a dual handed weapon
                if (item.static.dual_handed && ! this.equipment.has(AdventurerEquipmentSlot.SecondArm)) {
                    return true;
                }

                return true;

            case AdventurerEquipmentSlot.SecondArm:
                // check if the first hand has a dual handed weapon
                if (this.equipment.has(AdventurerEquipmentSlot.FirstArm)) {
                    return false;
                }

                // Only allow shield as armor
                if (item instanceof Armor && item.static.type !== ArmorType.Shield) {
                    return false;
                }

                // Allow only goods that can be dual weld.
                return item instanceof Weapon && item.static.can_dual_wield;
        }
    }

    public unEquipItem(slot: AdventurerEquipmentSlot): null | EquippableItem {
        const item = this.equipment.get(slot) ?? null;
        this.equipment.delete(slot);

        return item;
    }

    // Both take the same `wallet` the quest board is paid into. The market and
    // quest `Wallet` declarations are structurally identical and interchangeable
    // at every call site, which is why there is one getter and not two.
    public buyFromMarket(items: Map<ItemID, number>): void {
        marketService.buy(this.gid, this.wallet, items);
    }

    public sellToMarket(items: Map<ItemID, number>): void {
        marketService.sell(this.gid, this.wallet, items);
    }
}