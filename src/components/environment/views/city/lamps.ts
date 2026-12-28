import { LIGHTHOUSE } from "./harbor.ts";
import { HOUSES } from "./kit/houses.ts";
import { HERO_PLOTS } from "./town-layout.ts";

/** A pool of lamplight on the ground, in front of a building. */
export interface Pool {
    x: number;
    z: number;
    /** Across. */
    size: number;
    /** As in `Instance.lamp`, so a home and its pool light up together. */
    lamp: number;
}

/** A step out of the front door. A building faces +z before its turn. */
function inFront(x: number, z: number, turn: number, steps: number): Pick<Pool, "x" | "z"> {
    return { x: x + Math.sin(turn) * steps, z: z + Math.cos(turn) * steps };
}

/** One at each home that has light, a large one at each game building, and the largest around the lighthouse. */
export const POOLS: readonly Pool[] = [
    ...HOUSES.filter((h) => h.lamp <= 1).map((h) => ({ ...inFront(h.x, h.z, h.rotationY, 1.35 * h.scale), size: 2.6, lamp: h.lamp })),
    ...Object.values(HERO_PLOTS).map(({ position: [x, z], rotationY }) => ({ ...inFront(x, z, rotationY, 2.4), size: 7.5, lamp: 0 })),
    { x: LIGHTHOUSE[0], z: LIGHTHOUSE[1], size: 16, lamp: 0 },
];
