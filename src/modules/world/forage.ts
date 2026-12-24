import type { ItemID } from "../items/id.ts";
import { Attribute, Proficiency, type Stat } from "../progression/stats.ts";
import { findChance, type Location } from "./location.ts";

/**
 * What one level is worth per attempt. Both bonuses are **added** to the location's base
 * chance, never multiplied with it.
 *
 * That is the whole rule. A new adventurer has no Herbalism, so a product would give them a
 * chance of exactly zero: they would search forever, and nothing would report an error. A
 * novice must be slow, not incapable.
 *
 * The bonuses are small because levels go up to 100. Herbalism 100 and the Perception that
 * comes with it take Sulfur, the hardest herb the Apothecary asks for, from 20% to 59%.
 */
const HERBALISM_FIND_BONUS = 0.0035;
const PERCEPTION_FIND_BONUS = 0.001;

/** Searching is never a certainty, however skilled the searcher. */
const MAX_FIND_CHANCE = 0.95;

/** Foraging by touch and lantern-light. Applied only when night is switched on. */
const NIGHT_FIND_PENALTY = 0.5;

/** Whatever the find chance reads off a forager. Narrow so it is easy to sample. */
export interface Forager {
    /** Their level in a skill or an attribute. */
    level(stat: Stat): number;
}

/**
 * The chance to find one unit on one attempt, in [0, MAX_FIND_CHANCE].
 *
 * Base comes from the location/item pair — how hard it is to find *this* *here*,
 * never a property of the item. Skill is added on top.
 */
export function forageFindChance(
    location: Location,
    item: ItemID,
    forager: Forager,
    night: boolean = false,
): number {
    const base = findChance(location, item);
    if (base <= 0) return 0;

    const chance =
        base +
        forager.level(Proficiency.Herbalism) * HERBALISM_FIND_BONUS +
        forager.level(Attribute.Perception) * PERCEPTION_FIND_BONUS;

    return Math.min(MAX_FIND_CHANCE, night ? chance * NIGHT_FIND_PENALTY : chance);
}
