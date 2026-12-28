import { dateAt } from "./calendar.ts";

/** What each hour means for the people in the game. All hours are on the 24-hour clock. */

/** It is night from here to `DAWN`. */
export const DUSK = 19.5;
/** The night ends and adventurers get up. */
export const DAWN = 5.5;

/** The hours a building works. */
const OPENS = 6;
const CLOSES = 18;

/** The hour of the day at a tick, from 0 to 23.5. */
export function hourAt(tick: number): number {
    const { hour, minute } = dateAt(tick);
    return hour + minute / 60;
}

export function isNight(tick: number): boolean {
    const hour = hourAt(tick);
    return hour >= DUSK || hour < DAWN;
}

/** Are the workers in the buildings at work? */
export function isOpen(tick: number): boolean {
    const hour = hourAt(tick);
    return hour >= OPENS && hour < CLOSES;
}
