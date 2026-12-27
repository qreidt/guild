/** One tick is 30 minutes (ADR 0001). */
const MINUTES_PER_TICK = 30;
const MINUTES_PER_DAY = 24 * 60;
const DAYS_PER_MONTH = 30;
const MONTHS_PER_YEAR = 12;

/** The game starts at 06:00 on day 1 of month 1, year 1. */
const START_MINUTE = 6 * 60;

/** A moment in the game. Days, months and years count from 1. */
export interface GameDate {
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
}

/** The date and time after this many ticks. */
export function dateAt(tick: number): GameDate {
    const minutes = START_MINUTE + tick * MINUTES_PER_TICK;
    const days = Math.floor(minutes / MINUTES_PER_DAY);
    const months = Math.floor(days / DAYS_PER_MONTH);

    return {
        year: Math.floor(months / MONTHS_PER_YEAR) + 1,
        month: months % MONTHS_PER_YEAR + 1,
        day: days % DAYS_PER_MONTH + 1,
        hour: Math.floor(minutes % MINUTES_PER_DAY / 60),
        minute: minutes % 60,
    };
}

/** E.g. "06:30", on a 24-hour clock. */
export function formatTime({ hour, minute }: GameDate): string {
    return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}
