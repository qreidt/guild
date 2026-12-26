import { Attribute, Proficiency, type Stat } from "./stats.ts";

/** What an action teaches: experience for each tick of finished work. */
export type Lesson = Readonly<Partial<Record<Stat, number>>>;

// Every amount is a first guess, to be tuned by playing.

/** Anything an adventurer does, except waiting. */
export const ANY_WORK: Lesson = {
    [Attribute.Wisdom]: 1,
};

export const FORAGING: Lesson = {
    ...ANY_WORK,
    [Proficiency.Herbalism]: 10,
    [Attribute.Perception]: 2,
};

export const TRACKING: Lesson = {
    ...ANY_WORK,
    [Proficiency.Tracking]: 10,
    [Attribute.Perception]: 2,
    [Attribute.Stealth]: 2,
};

/** A shot takes 1 tick and tracking takes several, so this is what keeps Bow close to Tracking. */
export const SHOOTING: Lesson = {
    ...ANY_WORK,
    [Proficiency.Bow]: 30,
    [Attribute.Dexterity]: 6,
};
