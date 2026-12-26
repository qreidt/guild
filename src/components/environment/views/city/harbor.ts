import type { GroundRect, Road, Vec2 } from "./town-layout.ts";

/**
 * Where the parts of the harbor stand: the stone quay along the shore, two piers, and
 * the breakwater with the lighthouse. Its three houses are plots in `town-layout.ts`.
 * `kit/harbor.ts` builds the shapes. Plain data, no Vue and no `three`.
 */

/** Paved ground from the lawn, over the beach, to deep water. Its long side faces the sea. */
export const QUAY: GroundRect = { x: 15.75, z: 10.6, w: 6.1, d: 17.6 };
export const QUAY_EDGE = QUAY.x + QUAY.w / 2;

/** Timber piers, straight out from the quay. */
export const PIERS: readonly GroundRect[] = [
    { x: 21.9, z: 4.4, w: 6.4, d: 2.3 },
    { x: 21.7, z: 14.2, w: 6, d: 2 },
    // The cross end of the second pier
    { x: 25.4, z: 14.2, w: 2, d: 4.4 },
];

/** Rough stones from the west end of the quay to the lighthouse. */
export const BREAKWATER: readonly Vec2[] = [[18, 19.4], [20.4, 20.6], [22.8, 21], [24.8, 20.4]];
export const LIGHTHOUSE: Vec2 = [26, 19.6];

/** A boat at its berth. The bow points along +x before the turn. */
export interface Berth {
    model: "merchant" | "cog" | "boat" | "rowboat";
    x: number;
    z: number;
    turn: number;
    /** How far it rises and rolls. Small boats move more. */
    sway: number;
}

export const BERTHS: readonly Berth[] = [
    { model: "boat", x: 16.2, z: -7.1, turn: -0.25, sway: 1 },
    { model: "merchant", x: 23.7, z: 7.4, turn: 0.02, sway: 0.4 },
    { model: "cog", x: 21.45, z: 12, turn: 0.03, sway: 0.7 },
    { model: "rowboat", x: 19.5, z: 9.8, turn: 1.4, sway: 1.2 },
    { model: "rowboat", x: 20.6, z: 16.3, turn: 0.25, sway: 1.2 },
    { model: "rowboat", x: 20.6, z: 2, turn: 0.2, sway: 1.2 },
];

/** The walk from the end of the main road, along the quay, to the lane that ends on the west beach. */
export const QUAY_WALK: readonly Vec2[] = [[14.4, 0], [14.6, 3.5], [14.6, 17.6], [16.4, 20.4], [17.6, 22.6]];
export const QUAY_ROADS: readonly Road[] = QUAY_WALK.slice(1).map((to, i) => ({ from: QUAY_WALK[i], to, width: 1.7 }));
