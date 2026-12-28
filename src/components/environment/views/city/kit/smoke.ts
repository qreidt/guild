import { PALETTE } from "../palette.ts";
import { Kit, type Vec3 } from "./kit.ts";
import type { Instance, MeshData } from "./mesh-data.ts";

/** Chimney smoke: each chimney repeats a few puffs that rise, drift and shrink away. */

export const PUFFS_PER_CHIMNEY = 4;
/** Seconds for one puff to rise and fade. */
const RISE_SECONDS = 6.25;

export const PUFF: MeshData = (() => {
    const k = new Kit(90);
    k.blob(0.34, 0, 0, 0, PALETTE.smoke, { lumps: 0.12, ao: 0.1 });
    k.blob(0.22, 0.26, 0.08, 0.05, PALETTE.smoke, { lumps: 0.12, ao: 0.1 });
    k.blob(0.2, -0.2, 0.14, 0.12, PALETTE.smoke, { lumps: 0.12, ao: 0.1 });
    return k.build();
})();

/** Puff number `i` over all the chimneys in `tops`, after `seconds`. `fire` is how well they burn, from 0 to 1. */
export function puffAt(tops: readonly Vec3[], i: number, seconds: number, fire = 1): Instance {
    const chimney = Math.floor(i / PUFFS_PER_CHIMNEY);
    const [x, y, z] = tops[chimney];
    const age = (seconds / RISE_SECONDS + (i % PUFFS_PER_CHIMNEY) / PUFFS_PER_CHIMNEY + chimney * 0.37) % 1;
    return {
        x: x + age * 0.7,
        y: y + age * 1.9,
        z: z - age * 0.5,
        rotationY: age * 3 + i,
        // It must not reach 0, which would leave the matrix without an inverse.
        scale: Math.sin(Math.min(1, age * 1.15) * Math.PI) * 0.85 * fire + 0.001,
    };
}
