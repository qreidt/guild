import { ItemID } from "../items/id.ts";
import { Proficiency, type Stat } from "../progression/stats.ts";
import { NIGHT_FIND_PENALTY } from "./forage.ts";
import { Location } from "./location.ts";

/** A chance for someone who has never hunted, and for someone at `SEASONED_LEVEL`. */
type Odds = readonly [novice: number, seasoned: number];

interface Prey {
    /** To find the animal and get close enough, for each tick of tracking. Tracking raises it. */
    find: Odds;
    /** To hit it with one shot. Bow raises it. */
    hit: Odds;
}

const SEASONED_LEVEL = 50;

/** No hunter is ever sure of the animal. */
const MAX_CHANCE = 0.98;

/**
 * Which animals live where, and how hard they are to find and to hit.
 *
 * The user set the tone: a deer is hard to get close to and hard to hit, and a rabbit or a
 * pheasant gets away from one shot in four at first and from one in fifty at level 50.
 * Every animal here runs when a shot misses. Boar and wolf attack, so they wait for combat.
 */
export const HUNT_TABLE: Record<Location, Partial<Record<ItemID, Prey>>> = {
    [Location.Town]: {},

    [Location.Forest]: {
        [ItemID.Rabbit]: { find: [0.45, 0.7], hit: [0.75, 0.98] },
        [ItemID.Pheasant]: { find: [0.38, 0.65], hit: [0.75, 0.98] },
        [ItemID.Fox]: { find: [0.18, 0.42], hit: [0.5, 0.8] },
        [ItemID.Deer]: { find: [0.18, 0.45], hit: [0.4, 0.75] },
    },
};

/** Whatever the chances read off a hunter. Narrow so it is easy to sample. */
export interface Hunter {
    /** Their level in a skill or an attribute. */
    level(stat: Stat): number;
}

/** The chance to get close to `prey` in one tick of tracking; 0 where it does not live. */
export function findPreyChance(location: Location, prey: ItemID, hunter: Hunter, night: boolean = false): number {
    const by_day = chance(HUNT_TABLE[location][prey]?.find, hunter.level(Proficiency.Tracking));
    return night ? by_day * NIGHT_FIND_PENALTY : by_day;
}

/** The chance to hit `prey` with one shot; 0 where it does not live. */
export function hitChance(location: Location, prey: ItemID, hunter: Hunter): number {
    return chance(HUNT_TABLE[location][prey]?.hit, hunter.level(Proficiency.Bow));
}

/** Where `prey` can be hunted, or `null` when it lives nowhere. */
export function huntLocationFor(prey: ItemID): Location | null {
    return Object.values(Location).find((location) => HUNT_TABLE[location][prey] !== undefined) ?? null;
}

/** On a straight line through both numbers, which goes on above `SEASONED_LEVEL`. */
function chance(odds: Odds | undefined, level: number): number {
    if (!odds) return 0;

    const [novice, seasoned] = odds;
    return Math.min(MAX_CHANCE, novice + ((seasoned - novice) * level) / SEASONED_LEVEL);
}
