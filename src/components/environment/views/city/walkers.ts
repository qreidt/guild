import { mulberry32 } from "../../../../modules/random/random.ts";
import { presence } from "./daylight.ts";
import { QUAY_WALK } from "./harbor.ts";
import { LANES } from "./lanes.ts";
import type { Vec2 } from "./town-layout.ts";
import type { Instance } from "./kit/mesh-data.ts";

/**
 * Townsfolk who walk the roads. They are scenery: they stand for nobody in the
 * game's population. Each one walks a closed loop, out on one side of the road
 * and back on the other, so nobody ever jumps or walks backward. In the evening they go in
 * one by one, and one in six stays out all night.
 */

/** Road centre lines, and every winding lane. Each point must lie on a road in `town-layout.ts`. */
const ROUTES: Vec2[][] = [
    [[0, -23], [0, 22]],
    [[-26, 0], [12, 0]],
    [[0, -6], [0, 0], [11, 0]],
    [[12, 0], [0, 0], [0, 9]],
    [[-36, -0.35], [-29, 0], [0, 0], [0, 14]],
    [[10, -23.4], [0, -23.4], [0, -1]],
    [[0, 59], [0, 4]],
    ...LANES.map((lane) => lane.points),
    [...QUAY_WALK],
];

/** Three to a route. */
const FOLK_COUNT = ROUTES.length * 3;
export const FOLK_MODEL_COUNT = 4;

/** How far from the middle of the road people walk. The narrowest track is 0.7 to a side. */
const LANE_MIN = 0.25;
const LANE_MAX = 0.65;
const STRIDE = 6;

/** One in this many is out all night. */
const NIGHT_OWLS = 6;

interface Loop {
    points: Vec2[];
    /** Distance walked at each point. The last entry is the whole loop. */
    at: number[];
}

export interface Walker {
    model: number;
    loop: Loop;
    start: number;
    speed: number;
    /** The hours they are out. Null for those who are out all night. */
    out: { from: number; to: number } | null;
}

/** Moves a line sideways by `offset`. Corners stay sharp and the line stays joined. */
function shiftLine(line: Vec2[], offset: number): Vec2[] {
    const sides = line.slice(1).map(([x, z], i): Vec2 => {
        const [dx, dz] = [x - line[i][0], z - line[i][1]];
        const length = Math.hypot(dx, dz);
        return [-dz / length, dx / length];
    });
    return line.map(([x, z], i): Vec2 => {
        const a = sides[Math.max(0, i - 1)];
        const b = sides[Math.min(sides.length - 1, i)];
        const stretch = offset / (1 + a[0] * b[0] + a[1] * b[1]);
        return [x + (a[0] + b[0]) * stretch, z + (a[1] + b[1]) * stretch];
    });
}

function makeLoop(route: Vec2[], lane: number): Loop {
    const points = [...shiftLine(route, lane), ...shiftLine([...route].reverse(), lane)];
    points.push(points[0]);
    const at = [0];
    for (let i = 1; i < points.length; i++) {
        at.push(at[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    }
    return { points, at };
}

function along({ points, at }: Loop, distance: number): Vec2 {
    const whole = at[at.length - 1];
    const d = ((distance % whole) + whole) % whole;
    let i = 1;
    while (i < at.length - 1 && d > at[i]) i++;
    const t = (d - at[i - 1]) / (at[i] - at[i - 1]);
    const [a, b] = [points[i - 1], points[i]];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

function gather(): Walker[] {
    const rnd = mulberry32(12);
    // Bedtimes have their own random stream, so they never move a walker.
    const bed = mulberry32(77);
    return Array.from({ length: FOLK_COUNT }, (_, i) => {
        const loop = makeLoop(ROUTES[i % ROUTES.length], LANE_MIN + rnd() * (LANE_MAX - LANE_MIN));
        const start = rnd() * loop.at[loop.at.length - 1];
        const speed = 0.7 + rnd() * 0.4;
        const out = i % NIGHT_OWLS === 0 ? null : { from: 5 + bed() * 2.5, to: 18 + bed() * 3 };
        return { model: i % FOLK_MODEL_COUNT, loop, start, speed, out };
    });
}

export const WALKERS: readonly Walker[] = gather();

/**
 * Where a walker is after `seconds`, with a small hop and a sway in each step. They shrink away
 * when they go in at this `hour`.
 */
export function walkerAt({ loop, start, speed, out }: Walker, seconds: number, hour: number): Instance {
    const distance = start + seconds * speed;
    const [x, z] = along(loop, distance);
    // Looking a little back and ahead turns people through corners instead of snapping them.
    const back = along(loop, distance - 0.2);
    const ahead = along(loop, distance + 0.2);
    const step = Math.sin(distance * STRIDE);
    return {
        x,
        z,
        y: Math.abs(step) * 0.09,
        rotationY: Math.atan2(ahead[0] - back[0], ahead[1] - back[1]),
        lean: step * 0.07,
        // It must not reach 0, which would leave the matrix without an inverse.
        scale: 1.15 * (out ? presence(hour, out.from, out.to) : 1) + 0.001,
    };
}
