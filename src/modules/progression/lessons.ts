import { Proficiency, type Stat } from "./stats.ts";

/** What an action teaches: experience for each tick of finished work. */
export type Lesson = Readonly<Partial<Record<Stat, number>>>;

// Every amount is a first guess, to be tuned by playing.

export const FORAGING: Lesson = {
    [Proficiency.Herbalism]: 10,
};
