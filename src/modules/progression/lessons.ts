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
