import { mulberry32, type RandomFn } from "../../../../modules/random/random.ts";
import { smoothLine, type Point } from "./curve.ts";

/**
 * The west quarter: winding lanes, and houses that line them at uneven gaps and
 * angles, off the grid. `town-layout.ts` paints the lanes and says where a house fits.
 * Pure data and math, no Vue and no `three`.
 */

export interface Lane {
    /** The middle line, as (x, z) points close enough together to look round. */
    points: [number, number][];
    width: number;
}

/** A turned rectangle on the ground. `turn` is an angle around the vertical axis. */
export interface Footprint {
    x: number;
    z: number;
    w: number;
    d: number;
    turn: number;
}

const SAMPLE_EVERY = 1.4;

function lane(width: number, ...through: Point[]): Lane {
    let length = 0;
    for (let i = 1; i < through.length; i++) length += Math.hypot(through[i][0] - through[i - 1][0], through[i][1] - through[i - 1][1]);
    const line = smoothLine(through, Math.ceil(length / SAMPLE_EVERY) + 1);
    return { width, points: line.map(([x, z]) => [x, z]) };
}

/** Lanes meet where they share a point. The first and last points on x = 0 are on the west road. */
export const LANES: readonly Lane[] = [
    // North of the west road. The first one comes from the north gate, past the Apothecary.
    lane(1.7, [-16.5, 0], [-16.3, 6], [-17.6, 11.5], [-15.5, 17], [-10.5, 20.8], [-5, 22.2], [0, 23.5]),
    lane(1.6, [-15.5, 17], [-14.2, 23.5], [-16.2, 29], [-13.2, 34.5], [-14.8, 40.5], [-11.5, 46], [-6, 49.2], [0, 50.5]),
    lane(1.5, [-17.6, 11.5], [-21.6, 15.5], [-22, 21.5], [-20.8, 27.5], [-22, 34], [-20.2, 40.5], [-21.6, 47], [-17.5, 51.5], [-11.5, 52.2], [-6, 49.2]),
    lane(1.5, [0, 31], [-4.2, 32.8], [-8.5, 30.6], [-12.5, 30.4], [-16.2, 29]),
    lane(1.5, [0, 41.5], [-3.6, 39.8], [-7.6, 41.4], [-11, 39.6], [-14.8, 40.5]),
    // South of it. Two of these run down to the beach.
    lane(1.6, [0, 26.5], [4.4, 25.6], [8.2, 27.8], [8.8, 32.5], [7.2, 37], [9.2, 42], [7, 46.6], [3.2, 48], [0, 46.2]),
    lane(1.5, [0, 36.2], [3.6, 35], [7.2, 37]),
    lane(1.5, [8.2, 27.8], [11.6, 25.2], [15, 24], [17.6, 22.6]),
    lane(1.5, [9.2, 42], [13, 43.6], [15.2, 47.6], [19, 49.8], [22.2, 51.2]),
    lane(1.5, [15.2, 47.6], [12.8, 51.6], [7.6, 51.8], [3.2, 48]),
];

/** The corners of a footprint. */
export function cornersOf({ x, z, w, d, turn }: Footprint): [number, number][] {
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => {
        const [dx, dz] = [(a * w) / 2, (b * d) / 2];
        return [x + dx * cos + dz * sin, z + dz * cos - dx * sin];
    });
}

/** True when two footprints touch. They are apart if one of their sides separates them. */
export function overlaps(a: Footprint, b: Footprint): boolean {
    if (Math.hypot(a.x - b.x, a.z - b.z) > (Math.hypot(a.w, a.d) + Math.hypot(b.w, b.d)) / 2) return false;
    const [ca, cb] = [cornersOf(a), cornersOf(b)];
    for (const { turn } of [a, b]) {
        for (const [ax, az] of [[Math.cos(turn), -Math.sin(turn)], [Math.sin(turn), Math.cos(turn)]]) {
            const along = (corners: [number, number][]): number[] => corners.map(([x, z]) => x * ax + z * az);
            const [pa, pb] = [along(ca), along(cb)];
            if (Math.max(...pa) < Math.min(...pb) || Math.max(...pb) < Math.min(...pa)) return false;
        }
    }
    return true;
}

/** Ground one house takes up, with its porch, its crate and the edge of its roof. */
const HOUSE = { w: 2.4, d: 2.3 };

/** Point and direction at a distance along a line. */
function pointAt(points: readonly Point[], distance: number): { x: number; z: number; dx: number; dz: number } | null {
    let left = distance;
    for (let i = 1; i < points.length; i++) {
        const [ax, az] = points[i - 1];
        const [bx, bz] = points[i];
        const length = Math.hypot(bx - ax, bz - az);
        if (left <= length) {
            const [dx, dz] = [(bx - ax) / length, (bz - az) / length];
            return { x: ax + dx * left, z: az + dz * left, dx, dz };
        }
        left -= length;
    }
    return null;
}

/** Most neighbors stand close. One gap in five is wide enough for a tree. */
const gapAfter = (rnd: RandomFn): number => (rnd() < 0.8 ? rnd() * 0.3 : 0.8 + rnd() * 1.2);

/**
 * Lines both sides of each lane with houses that face it. `fits` says whether the
 * ground is free of everything but the other houses here.
 */
export function lineWithHouses(lanes: readonly Lane[], fits: (house: Footprint) => boolean): Footprint[] {
    const out: Footprint[] = [];
    const rnd = mulberry32(61);
    for (const { points, width } of lanes) {
        for (const side of [-1, 1]) {
            let at = rnd() * 1.5;
            for (;;) {
                const setback = 0.12 + rnd() * 0.55;
                const lean = (rnd() - 0.5) * 0.22;
                const spot = pointAt(points, at + HOUSE.w / 2);
                if (!spot) break;
                const { dx, dz } = spot;
                // Out from the lane. The door faces +z in the model, so it turns to look back.
                const [nx, nz] = [-dz * side, dx * side];
                const away = width / 2 + setback + HOUSE.d / 2;
                const house = { x: spot.x + nx * away, z: spot.z + nz * away, ...HOUSE, turn: Math.atan2(-nx, -nz) + lean };
                if (fits(house) && !out.some((other) => overlaps(house, other))) {
                    out.push(house);
                    at += HOUSE.w + gapAfter(rnd);
                } else {
                    at += 0.2;
                }
            }
        }
    }
    return out;
}
