import type { Action } from "../../game/city/buildings/common/Action.ts";
import type { Worker } from "../../game/city/buildings/common/Worker.ts";
import { BuildingID, type BaseBuilding } from "../../game/city/buildings/common/Building.ts";
import type { City } from "../../game/city/City.ts";
import { AdventurerClass, AdventurerRank, type Adventurer } from "../../game/adventurer/Adventurer.ts";
import type { GoodLedger } from "../inventory/common.ts";
import { ItemRegistry } from "../items/registry.ts";
import { levelFor, levelProgress } from "../progression/experience.ts";
import { Attribute, Proficiency, type Stat } from "../progression/stats.ts";
import { summarizeObjective } from "../quests/objectives.ts";
import type { TradeRecord } from "../market/common.ts";
import type { Quest } from "../quests/common.ts";
import type {
    Activity,
    AdventurerView,
    CityBuildingSummary,
    CityView,
    EnvironmentView,
    InventoryRow,
    QuestRow,
    QuestSummary,
    StatView,
    TradeRow,
    WorkerView,
} from "./types.ts";

/**
 * Pure mappers that turn live engine state into render-agnostic DTOs.
 *
 * Strictly read-only: nothing here mutates a building, worker, action,
 * inventory, or controller. No Vue, no `three`.
 */

/** Declarative per-building worker label prefix; e.g. BlackSmith -> "Smith 1". */
const WORKER_LABEL_PREFIX: Partial<Record<BuildingID, string>> = {
    [BuildingID.BlackSmith]: 'Smith',
    [BuildingID.IronMine]: 'Miner',
    [BuildingID.LumberMill]: 'Lumberjack',
    [BuildingID.Apothecary]: 'Herbalist',
    [BuildingID.HuntersLodge]: 'Hunter',
    [BuildingID.Market]: 'Trader',
};

const DEFAULT_WORKER_PREFIX = 'Worker';

/**
 * The action's name as a sentence: `MakeIronShield` reads "Make iron shield".
 *
 * We read `constructor.name` (equivalently `static.name`) rather than
 * `action.name`: every Blacksmith production action declares a `static name` and
 * no instance `name`, so `action.name` is `undefined`.
 */
export function resolveTaskLabel(action: Action | null): string | null {
    if (!action) {
        return null;
    }

    const words = action.constructor.name.replace(/([a-z])([A-Z])/g, '$1 $2');
    return words.charAt(0) + words.slice(1).toLowerCase();
}

/**
 * Progress in [0, 1]. Guards every edge case the engine can present:
 * - no action -> 0; a finished action -> 1
 * - the `999` pre-start sentinel (ticks_remaining > total_ticks) -> clamped to 0
 * - total_ticks <= 0 (non-finite division) -> 0
 */
export function workerProgress(action: Action | null): number {
    if (!action) {
        return 0;
    }

    if (action.isDone()) {
        return 1;
    }

    const progress = 1 - action.ticks_remaining / action.total_ticks;
    return Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : 0;
}

/**
 * The two action slots a worker or an adventurer carries. Until the engine
 * hand-off lands, callers pass `null` for `finished_action`.
 */
export interface ActionSlots {
    finished_action: Action | null;
    active_action: Action | null;
}

/**
 * What someone does, from their two action slots.
 *
 * | `finished_action` | `active_action`     | task     | progress | status   | next   |
 * |-------------------|---------------------|----------|----------|----------|--------|
 * | present           | started, not ticked | finished | 1        | finished | active |
 * | null              | running             | active   | 1 − r/t  | working  | null   |
 * | null              | finished            | active   | 1        | finished | null   |
 * | null              | null                | null     | 0        | idle     | null   |
 *
 * The third row is an action that finishes with no next action on record. The
 * row shows it once, at 100%, under its own name.
 */
export function activity({ finished_action, active_action }: ActionSlots): Activity {
    const shown = finished_action ?? active_action;

    return {
        task: resolveTaskLabel(shown),
        progress: workerProgress(shown),
        status: !shown ? 'idle' : shown.isDone() ? 'finished' : 'working',
        next: finished_action ? resolveTaskLabel(active_action) : null,
    };
}

export function mapWorker(worker: Worker, index: number, labelPrefix: string): WorkerView {
    return {
        label: `${labelPrefix} ${index + 1}`,
        ...activity({ finished_action: null, active_action: worker.active_action }),
    };
}

/** Any ledger as rows — a building's shelf and an adventurer's pack alike. */
function mapInventory(ledger: GoodLedger): InventoryRow[] {
    const rows: InventoryRow[] = [];

    ledger.forEach((count, itemId) => {
        const item = ItemRegistry[itemId];
        rows.push({
            itemId,
            name: item.name,
            count,
            unitValue: item.value,
        });
    });

    return rows;
}

export function mapEnvironmentView(building: BaseBuilding): EnvironmentView {
    const prefix = WORKER_LABEL_PREFIX[building.id] ?? DEFAULT_WORKER_PREFIX;

    return {
        id: building.id,
        name: building.static.name,
        funds: building.money,
        workers: building.workers.map((worker, index) => mapWorker(worker, index, prefix)),
        inventory: mapInventory(building.inventory.getCountByGoodId()),
    };
}

/** The ones that have earned something, in the order they are declared. */
function mapStats(adventurer: Adventurer, stats: readonly Stat[]): StatView[] {
    return stats.flatMap((stat) => {
        const experience = adventurer.experience.get(stat);
        if (!experience) return [];

        return [{ name: stat, level: levelFor(experience), progress: levelProgress(experience) }];
    });
}

/**
 * One adventurer, read through the same lens as a worker: what they are doing,
 * how far along, and whether they are busy at all. Everything else — where they
 * are, what they hold, what they carry — is what a worker has no equivalent of.
 */
export function mapAdventurer(
    adventurer: Adventurer,
    quests: readonly Quest[],
    city: City,
): AdventurerView {
    const quest = quests.find((q) => q.id === adventurer.claimed_quest_id) ?? null;

    return {
        id: adventurer.gid,
        name: adventurer.name,
        class: AdventurerClass[adventurer.class],
        rank: AdventurerRank[adventurer.rank],
        location: adventurer.location,
        ...activity({ finished_action: null, active_action: adventurer.active_action }),
        funds: adventurer.money,
        traits: adventurer.traits,
        skills: mapStats(adventurer, Object.values(Proficiency)),
        attributes: mapStats(adventurer, Object.values(Attribute)),
        quest: quest ? mapQuest(quest, city) : null,
        // Emptied stacks stay in the ledger at zero. A building's shelf shows
        // them (knowing you have run out of lumber is useful); a pack does not —
        // "carrying 0 Bloodroot" reads as progress toward a quest that is
        // actually at nothing.
        carrying: mapInventory(adventurer.inventory.getCountByGoodId()).filter((row) => row.count > 0),
    };
}

/**
 * The roster. `quests` and `city` are read for one thing only — summarising the
 * quest an adventurer holds — so the roster still maps when a claimed quest has
 * fallen off the board.
 */
export function mapRoster(
    adventurers: readonly Adventurer[],
    quests: readonly Quest[],
    city: City,
): AdventurerView[] {
    return adventurers.map((adventurer) => mapAdventurer(adventurer, quests, city));
}

export function mapCityView(city: City): CityView {
    const buildings: CityBuildingSummary[] = [];

    city.buildings.forEach((building) => {
        buildings.push({ id: building.id, name: building.static.name });
    });

    return { buildings };
}

/** A building's name on screen, or the raw id when the city has no such building. */
function buildingName(city: City, id: BuildingID): string {
    return city.buildings.get(id)?.static.name ?? String(id);
}

function mapQuest(quest: Quest, city: City): QuestSummary {
    return {
        id: quest.id,
        objective: summarizeObjective(quest.objective),
        item: quest.objective.item,
        location: quest.objective.location,
        reward: quest.reward,
        posterName: buildingName(city, quest.poster),
    };
}

/**
 * The quest board, in posting order.
 *
 * `city` and `adventurers` are each read for one thing only — turning a
 * poster's `BuildingID` and a claimant's `ClaimantID` into display names — so
 * the board still maps cleanly when a poster is not (or is no longer) a
 * registered building, or when a claimant is not on the roster.
 */
export function mapQuestBoard(
    quests: readonly Quest[],
    city: City,
    adventurers: readonly Adventurer[] = [],
): QuestRow[] {
    return quests.map((quest) => ({
        ...mapQuest(quest, city),
        status: quest.status,
        poster: quest.poster,
        claimant: quest.claimant,
        claimantName: quest.claimant
            ? adventurers.find((a) => a.gid === quest.claimant)?.name ?? quest.claimant
            : null,
    }));
}

/** The Market's trades, newest first. */
export function mapTrades(trades: readonly TradeRecord[], city: City): TradeRow[] {
    return [...trades].reverse().map(({ tick, side, counterpartyId, total }) => {
        // Only buildings trade with the Market today, and each uses its own id.
        const building = side === 'export' ? null : (counterpartyId as BuildingID);
        const text = building
            ? `${buildingName(city, building)} ${side === 'sell' ? 'sold' : 'bought'} goods`
            : 'Stock exported';

        return { tick, side, building, text, total };
    });
}
