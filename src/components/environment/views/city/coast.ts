import { smoothLine } from "./curve.ts";
import { linearRgb, type MeshData } from "./kit/mesh-data.ts";

/**
 * The south shore as one open line, from east (-z) to west (+z). Land runs on
 * from it to the north (-x), past anything the camera can see. Pure data and
 * math, no Vue and no `three`.
 *
 * `z` only grows along the line, so each `z` has one shore `x`. That keeps the
 * inside test and the land mesh simple. `coast.test.ts` checks it.
 */
const SHORE: readonly (readonly [x: number, z: number])[] = [
    [34, -250], [24, -170], [29, -120], [18, -88], [25, -66], [17.6, -47], [19.6, -36],
    // In front of the town. The old port is in the bay at z = -7 to -2, and the
    // harbor's quay covers the beach from z = 1.8 to 19.4.
    [17, -29], [17.4, -23], [16, -17], [15.4, -12.5], [14, -8.8], [11.7, -7], [11.2, -4.4],
    [12.1, -2], [14.8, -0.4], [15.8, 5], [15.4, 12], [17.4, 18], [18.4, 25],
    [15.4, 33], [17.6, 44], [26, 57], [20, 76], [27, 104], [19, 150], [30, 250],
];

/** Where the land mesh stops in the north, far out of view. */
export const LAND_BACK_X = -260;

const SAMPLES = 900;

export interface CoastPoint {
    x: number;
    z: number;
    /** Unit normal on the ground, pointing out to sea. */
    nx: number;
    nz: number;
}

function buildCoast(): CoastPoint[] {
    // Even spacing along the line, so foam and sand do not bunch up at the bends.
    const even = smoothLine(SHORE, SAMPLES);
    return even.map(([x, z], i) => {
        const a = even[Math.max(i - 1, 0)];
        const b = even[Math.min(i + 1, SAMPLES - 1)];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        return { x, z, nx: (b[1] - a[1]) / l, nz: -(b[0] - a[0]) / l };
    });
}

export const COAST: readonly CoastPoint[] = buildCoast();

/** The shore's `x` at a given `z`. */
export function shoreX(z: number): number {
    let lo = 0;
    let hi = COAST.length - 1;
    if (z <= COAST[lo].z) return COAST[lo].x;
    if (z >= COAST[hi].z) return COAST[hi].x;
    while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (COAST[mid].z <= z) lo = mid;
        else hi = mid;
    }
    const a = COAST[lo];
    const b = COAST[hi];
    return a.x + ((b.x - a.x) * (z - a.z)) / (b.z - a.z);
}

/** True on land. `margin` keeps that many units clear of the shore, measured along `x`. */
export function insideCoast(x: number, z: number, margin = 0): boolean {
    return x + margin < shoreX(z);
}

/** Two triangles between each pair of neighbors in a list of (land side, sea side) vertex pairs, facing up. */
function stripIndex(pairs: number): Uint32Array {
    const index = new Uint32Array((pairs - 1) * 6);
    for (let i = 0; i < pairs - 1; i++) {
        const v = i * 2;
        index.set([v, v + 2, v + 1, v + 1, v + 2, v + 3], i * 6);
    }
    return index;
}

export interface ShoreEdge {
    /** Distance out to sea from the shore line. Negative is inland. */
    out: number;
    y: number;
    color: string;
}

/** A band that follows the shore between two edges and blends their colors. */
export function shoreBand(inner: ShoreEdge, outer: ShoreEdge): MeshData {
    const n = COAST.length;
    const position = new Float32Array(n * 6);
    const normal = new Float32Array(n * 6);
    const color = new Float32Array(n * 6);
    const colors = [...linearRgb(inner.color), ...linearRgb(outer.color)];

    // The band only slopes across the shore, so one normal per point is exact.
    const run = outer.out - inner.out;
    const rise = outer.y - inner.y;
    const slope = Math.hypot(run, rise);
    COAST.forEach((p, i) => {
        const at = i * 6;
        const n3 = [(-rise / slope) * p.nx, run / slope, (-rise / slope) * p.nz];
        position.set([p.x + p.nx * inner.out, inner.y, p.z + p.nz * inner.out], at);
        position.set([p.x + p.nx * outer.out, outer.y, p.z + p.nz * outer.out], at + 3);
        normal.set([...n3, ...n3], at);
        color.set(colors, at);
    });
    return { position, normal, color, index: stripIndex(n) };
}

/** Flat land from the shore back to `backX`, for the part of the shore between two `z`. */
export function landSheet(
    y: number,
    backX: number,
    uvAt: (x: number, z: number) => [number, number],
    minZ = -Infinity,
    maxZ = Infinity,
): MeshData {
    const shore = COAST.filter((p) => p.z >= minZ && p.z <= maxZ);
    const position = new Float32Array(shore.length * 6);
    const normal = new Float32Array(shore.length * 6);
    const uv = new Float32Array(shore.length * 4);
    shore.forEach((p, i) => {
        position.set([backX, y, p.z, p.x, y, p.z], i * 6);
        normal.set([0, 1, 0, 0, 1, 0], i * 6);
        uv.set([...uvAt(backX, p.z), ...uvAt(p.x, p.z)], i * 4);
    });
    return { position, normal, uv, index: stripIndex(shore.length) };
}
