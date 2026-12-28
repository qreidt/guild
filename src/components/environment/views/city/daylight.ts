import { CLOSES, hourAt, OPENS } from "../../../../modules/calendar/day.ts";
import { linearRgb, type Rgb } from "./kit/mesh-data.ts";
import type { Vec3 } from "./kit/kit.ts";
import { PALETTE } from "./palette.ts";

/**
 * The light over the city at each hour, and which hour the city shows. The hours are the
 * look only. When people work and sleep is in `modules/calendar/day.ts`.
 */

/** The light at one moment. */
export interface Light {
    /** From the ground toward the sun, or at night the moon. Unit length. */
    toSun: Vec3;
    sun: Rgb;
    sunStrength: number;
    /** The fill light from above, and the one from below. */
    sky: Rgb;
    ground: Rgb;
    skyStrength: number;
    /** Light from everywhere. It keeps the shadows from going black. */
    ambient: number;
    /** How lit the lamps are, from 0 to 1. */
    lamps: number;
    /** How bright the foam on the beach is, from 0 to 1. */
    foam: number;
}

interface Moment extends Omit<Light, "toSun" | "sun" | "sky" | "ground"> {
    hour: number;
    /** Names of colors in the palette. */
    colors: keyof typeof PALETTE.light;
}

const DAY = { colors: "day", sunStrength: 3.1, skyStrength: 1.35, ambient: 0.25, lamps: 0, foam: 1 } as const;
const NIGHT = { colors: "night", sunStrength: 0.5, skyStrength: 0.8, ambient: 0.11, lamps: 1, foam: 0.25 } as const;

/** The sun is up between these hours, and the moon for the rest. Neither shines at the change. */
const SUNRISE = 4.8;
const SUNSET = 20.2;

/** The path runs from east to west, along the walls of the town (`town-layout.ts`). */
const WEST: Vec3 = [0, 0, 1];
/**
 * How far the path leans to the north from straight overhead. The shadows at noon fall toward the
 * player then. With a lean to the south they would hide behind the houses.
 */
const LEAN = (39 * Math.PI) / 180;
const TOP: Vec3 = [-Math.sin(LEAN), Math.cos(LEAN), 0];
/** The path begins and ends this far along the arc, a little above the ground. Lower, one house would shade the whole town. */
const LOW = (14 * Math.PI) / 180;

/**
 * The way to the sun, or at night to the moon. Both cross the sky on the same arc, and each
 * at a steady speed.
 */
function pathAt(hour: number): Vec3 {
    const is_day = hour >= SUNRISE && hour <= SUNSET;
    const part = is_day ? (hour - SUNRISE) / (SUNSET - SUNRISE) : ((hour - SUNSET + 24) % 24) / (SUNRISE - SUNSET + 24);
    const turn = LOW + part * (Math.PI - 2 * LOW);
    const [up, west] = [Math.sin(turn), -Math.cos(turn)];
    return [TOP[0] * up + WEST[0] * west, TOP[1] * up, TOP[2] * up + WEST[2] * west];
}

/** The colors and strengths, in the order of the day. Between two moments everything blends. */
const MOMENTS: readonly Moment[] = [
    { ...NIGHT, hour: 0 },
    { ...NIGHT, hour: 4.5 },
    { ...NIGHT, hour: SUNRISE, sunStrength: 0, lamps: 0.9 },
    { hour: 5.8, colors: "dawn", sunStrength: 1.6, skyStrength: 1.1, ambient: 0.2, lamps: 0.35, foam: 0.8 },
    { ...DAY, hour: 7.5 },
    { ...DAY, hour: 16.5 },
    { hour: 18.5, colors: "evening", sunStrength: 2.9, skyStrength: 1.1, ambient: 0.2, lamps: 0.25, foam: 0.95 },
    { hour: 19.5, colors: "dusk", sunStrength: 1.3, skyStrength: 1, ambient: 0.16, lamps: 0.9, foam: 0.7 },
    { ...NIGHT, hour: SUNSET, sunStrength: 0 },
    { ...NIGHT, hour: 21 },
    { ...NIGHT, hour: 24 },
];

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const mixAll = (a: Vec3, b: Vec3, t: number): Vec3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

/** The moments with their colors worked out once, not on every frame. */
const TABLE = MOMENTS.map((m) => {
    const { sun, sky, ground } = PALETTE.light[m.colors];
    return { ...m, sun: linearRgb(sun), sky: linearRgb(sky), ground: linearRgb(ground) };
});

/** The light at an hour of the day, from 0 to 24. */
export function lightAt(hour: number): Light {
    const next = Math.max(1, TABLE.findIndex((m) => m.hour >= hour));
    const [a, b] = [TABLE[next - 1], TABLE[next]];
    const t = (hour - a.hour) / (b.hour - a.hour);

    return {
        toSun: pathAt(hour),
        sun: mixAll(a.sun, b.sun, t),
        sunStrength: mix(a.sunStrength, b.sunStrength, t),
        sky: mixAll(a.sky, b.sky, t),
        ground: mixAll(a.ground, b.ground, t),
        skyStrength: mix(a.skyStrength, b.skyStrength, t),
        ambient: mix(a.ambient, b.ambient, t),
        lamps: mix(a.lamps, b.lamps, t),
        foam: mix(a.foam, b.foam, t),
    };
}

/** How long something in the city takes to come or go, in hours. */
const FADE = 0.25;

/** 1 between two hours of a day and 0 outside them, with a short fade after each. */
export function presence(hour: number, from: number, to: number): number {
    return Math.min(1, Math.max(0, Math.min((hour - from) / FADE, 1 - (hour - to) / FADE)));
}

/** How well the fires in the workshops burn, from 0 to 1. They go out when the buildings close. */
export function workFire(hour: number): number {
    return presence(hour, OPENS, CLOSES);
}

/** What the city needs from the game's clock. `GameController` is one. */
export interface Clock {
    tick: number;
    running: boolean;
    /** How long a tick takes. */
    tick_ms: number;
}

/** What is over the city now. A plain object that `CityLight.vue` changes on every frame. */
export interface Sky {
    /** The game's tick with the part of it that is over, so the light moves between ticks. */
    ticks: number;
    /** The hour of the day, from 0 to 24. */
    hour: number;
    light: Light;
}

/** The hour the city keeps for someone who asks for less motion. The sun is highest then. */
export const STILL_HOUR = (SUNRISE + SUNSET) / 2;

/** How much faster the sky runs while it is behind the clock. */
const CATCH_UP = 1.5;

/**
 * The next `ticks` of the sky, after a frame of `ms`. It never runs past the next tick, and it
 * holds while the game is paused. A late frame is made up for over the next ones. If it is more
 * than a tick off, as after a hidden tab, it starts again from the clock.
 */
export function follow(ticks: number, { tick, running, tick_ms }: Clock, ms: number): number {
    if (ticks < tick - 1 || ticks > tick + 1) return tick;
    if (!running) return ticks;

    const pace = ticks < tick ? CATCH_UP : 1;
    return Math.min(tick + 1, ticks + (pace * ms) / tick_ms);
}

export function createSky(): Sky {
    return { ticks: 0, hour: STILL_HOUR, light: lightAt(STILL_HOUR) };
}

export function moveSky(sky: Sky, clock: Clock, ms: number, still: boolean): void {
    sky.ticks = follow(sky.ticks, clock, ms);
    sky.hour = still ? STILL_HOUR : hourAt(sky.ticks);
    sky.light = lightAt(sky.hour);
}
