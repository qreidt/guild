// First on purpose: the engine's modules import each other in a circle, and this is the
// entry that puts them in an order that works.
import { SPEEDS } from '../controllers/GameController.ts';
import { AdventurerClass, AdventurerEquipmentSlot, AdventurerRank } from '../adventurer/Adventurer.ts';
import { ActionStatus } from '../city/buildings/common/Action.ts';
import { BuildingID } from '../city/buildings/common/Building.ts';
import { ItemID } from '../../modules/items/id.ts';
import { Attribute, Proficiency, type Stat } from '../../modules/progression/stats.ts';
import { Trait } from '../../modules/progression/traits.ts';
import { QuestStatus } from '../../modules/quests/common.ts';
import { Location } from '../../modules/world/location.ts';
import {
    amount, BadSaveError, count, entries, flag, list, nullable, object, oneOf, optional, text, valuesOf,
    type Check, type Checked,
} from './check.ts';

/**
 * The version of the format. Raise it when a save from before a change would load and mean
 * something else, such as after a new order in an enum of numbers. Every save with another
 * version then starts a new game (ADR 0013).
 *
 * A field that is added to the shapes below needs no new version when it is `optional`.
 */
export const SAVE_VERSION = 1;

const item = oneOf(valuesOf<ItemID>(ItemID));
const location = oneOf(valuesOf<Location>(Location));
const building = oneOf(valuesOf<BuildingID>(BuildingID));
const stat = oneOf<Stat>([...valuesOf<Attribute>(Attribute), ...valuesOf<Proficiency>(Proficiency)]);
const ledger = entries(item, count);

/** A piece of equipment. Everything else about it comes from the item registry. */
const equipment = object({ item, wear: amount });

const account = object({ stacks: ledger, instances: list(equipment) });

/** What only some kinds of action know. `Action.details()` says what goes in here. */
const known_details = object({
    item: optional(item),
    location: optional(location),
    until: optional(count),
    found: optional(count),
    hit: optional(flag),
    quest: optional(text),
});
export type ActionDetails = Partial<Checked<typeof known_details>>;
const details: Check<ActionDetails> = known_details;

const action = object({
    name: text,
    status: oneOf(valuesOf<ActionStatus>(ActionStatus)),
    total_ticks: count,
    ticks_remaining: count,
    ticks_worked: count,
    input: nullable(ledger),
    output: nullable(ledger),
    /** The transaction that holds what the action took. It is in `inventories.transactions`. */
    transaction: nullable(text),
    details,
});

const objective = object({
    kind: oneOf(['gather', 'hunt'] as const),
    item,
    quantity: count,
    location,
});

const quest = object({
    id: text,
    poster: building,
    claimant: nullable(text),
    objective,
    /** Gold that already left the poster (ADR 0003). */
    reward: amount,
    status: oneOf(valuesOf<QuestStatus>(QuestStatus)),
});

const adventurer = object({
    id: count,
    name: text,
    rank: oneOf(valuesOf<AdventurerRank>(AdventurerRank)),
    class: oneOf(valuesOf<AdventurerClass>(AdventurerClass)),
    location,
    action: nullable(action),
    quest: nullable(text),
    tracked: nullable(item),
    /** Where their stream of luck is. Null when nothing was drawn from it yet. */
    luck: nullable(count),
    max_health: amount,
    damage: amount,
    money: amount,
    experience: entries(stat, amount),
    traits: list(oneOf(valuesOf<Trait>(Trait))),
    equipment: entries(oneOf(valuesOf<AdventurerEquipmentSlot>(AdventurerEquipmentSlot)), equipment),
});

const save = object({
    version: oneOf([SAVE_VERSION]),
    seed: count,
    tick: count,
    speed: oneOf(SPEEDS),
    city: object({ citizens: count, money: amount }),
    buildings: entries(building, object({
        level: count,
        money: amount,
        workers: list(object({ action: nullable(action) })),
    })),
    market: object({
        reserves: ledger,
        trades: list(object({
            tick: count,
            side: oneOf(['buy', 'sell', 'export'] as const),
            counterparty: text,
            items: ledger,
            total: amount,
        })),
    }),
    inventories: object({
        accounts: entries(text, account),
        transactions: entries(text, object({
            origin: nullable(text),
            destination: text,
            input: account,
            output: account,
        })),
        next_transaction: count,
    }),
    quests: object({ board: list(quest), next: count }),
    adventurers: list(adventurer),
});

export type Save = Checked<typeof save>;
export type SavedAccount = Checked<typeof account>;
export type SavedEquipment = Checked<typeof equipment>;
export type SavedAction = Checked<typeof action>;
export type SavedAdventurer = Checked<typeof adventurer>;

/** Reads a save, or throws a `BadSaveError` that says what is wrong with it. */
export function parseSave(json: string): Save {
    let data: unknown;
    try {
        data = JSON.parse(json);
    } catch {
        throw new BadSaveError('the save is not JSON');
    }

    return save(data, 'save');
}
