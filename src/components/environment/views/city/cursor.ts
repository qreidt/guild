import { groundAt, type Pose } from "./camera-rig.ts";
import type { Vec2 } from "./town-layout.ts";

/** How far from a plot's centre the pointer still counts as on the building. */
const REACH = 2.7;
/** Roughly how tall the main buildings are. */
const HEIGHT = 4;

/**
 * The plot whose building is under the pointer, or null. The camera looks down at
 * a slant, so the ground behind a roof is not the building's own ground. This
 * follows the line of sight down from roof height and takes the first plot it meets.
 */
export function plotUnder(pose: Pose, aspect: number, nx: number, ny: number, plots: readonly Vec2[]): Vec2 | null {
    for (let height = HEIGHT; height >= 0; height -= 0.5) {
        const at = groundAt(pose, aspect, nx, ny, height);
        const plot = at && plots.find(([x, z]) => Math.hypot(at.x - x, at.z - z) < REACH);
        if (plot) return plot;
    }
    return null;
}
