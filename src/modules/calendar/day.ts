import { dateAt } from "./calendar.ts";

/** What each hour means for the people in the game. All hours are on the 24-hour clock. */

/** It is night from here to `DAWN`. */
export const DUSK = 19.5;
/** The night ends and adventurers get up. */
export const DAWN = 5.5;

/**
 * Adventurers in the forest turn back from here on. That is `DUSK` less the 2 hours of the
 * walk, so someone who is free at this hour is home when it gets dark.
 */
const TURNS_BACK = 17.5;

/** The hours a building works. */
export const OPENS = 6;
export const CLOSES = 18;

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

/** Too late for an adventurer to begin anything new away from home. */
export function isTimeToGoHome(tick: number): boolean {
    return hourAt(tick) >= TURNS_BACK || isNight(tick);
}

/** How many ticks someone sleeps who goes to bed at this tick. */
export function ticksUntilMorning(tick: number): number {
    let ticks = 0;
    while (isNight(tick + ticks)) ticks++;
    return ticks;
}
