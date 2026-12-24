/** The highest level of every skill and attribute. */
const MAX_LEVEL = 100;

/**
 * Level `n` takes this times `n` squared, in total. It is the one number that sets the
 * pace: at 50, a month of foraging brings Herbalism to 14.
 */
const LEVEL_COST = 50;

/** The total experience a level takes. */
function experienceFor(level: number): number {
    return LEVEL_COST * level ** 2;
}

/**
 * The level this much experience makes, from 0 to 100.
 *
 * The game stores experience and never a level. So a new `LEVEL_COST` moves every level at
 * once, and nobody loses what they have learned.
 */
export function levelFor(experience: number): number {
    return Math.min(MAX_LEVEL, Math.floor(Math.sqrt(experience / LEVEL_COST)));
}

/** How far along the next level is, from 0 to 1. Always 1 at the highest level. */
export function levelProgress(experience: number): number {
    const level = levelFor(experience);
    if (level === MAX_LEVEL) return 1;

    const from = experienceFor(level);
    return (experience - from) / (experienceFor(level + 1) - from);
}
