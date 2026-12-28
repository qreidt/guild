import { mulberry32, type RandomFn } from "../../../../../modules/random/random.ts";
import { linearRgb, type MeshData, type Rgb } from "./mesh-data.ts";

/**
 * Builds chunky, hand-made looking shapes from parts and merges them into one
 * vertex-colored geometry, so a whole building is one draw call. Plain math, no
 * Vue and no `three`.
 *
 * Sizes and positions are in world units, y up. A part stands on its position
 * unless noted. Small random skews and tints come from the seed, so the same seed
 * always builds the same shape.
 */

export type Vec3 = [number, number, number];

/** Rows of a rotation and uniform scale, each with its translation at the end. */
type Frame = [number, number, number, number, number, number, number, number, number, number, number, number];
const IDENTITY: Frame = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];

export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec3, b: Vec3): Vec3 => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
];
export const unit = (a: Vec3): Vec3 => {
    const l = Math.hypot(...a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
};
const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
export const scaleRgb = (c: Rgb, s: number): Rgb => [c[0] * s, c[1] * s, c[2] * s];

function frame(x: number, y: number, z: number, rx: number, ry: number, rz: number, s: number): Frame {
    const [a, b] = [Math.cos(rx), Math.sin(rx)];
    const [c, d] = [Math.cos(ry), Math.sin(ry)];
    const [e, f] = [Math.cos(rz), Math.sin(rz)];
    // Rx · Ry · Rz, the same order `three` uses.
    return [
        c * e * s, -c * f * s, d * s, x,
        (a * f + b * e * d) * s, (a * e - b * f * d) * s, -b * c * s, y,
        (b * f - a * e * d) * s, (b * e + a * f * d) * s, a * c * s, z,
    ];
}

function combine(p: Frame, q: Frame): Frame {
    const out = [] as number[];
    for (let r = 0; r < 12; r += 4) {
        for (let c = 0; c < 4; c++) {
            out.push(p[r] * q[c] + p[r + 1] * q[c + 4] + p[r + 2] * q[c + 8] + (c === 3 ? p[r + 3] : 0));
        }
    }
    return out as Frame;
}

const turn = (m: Frame, v: Vec3): Vec3 => [
    m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
    m[4] * v[0] + m[5] * v[1] + m[6] * v[2],
    m[8] * v[0] + m[9] * v[1] + m[10] * v[2],
];
const move = (m: Frame, v: Vec3): Vec3 => {
    const t = turn(m, v);
    return [t[0] + m[3], t[1] + m[7], t[2] + m[11]];
};

export interface FaceOptions {
    /** Brightness at a corner, 1 for unchanged. */
    shade?: (p: Vec3) => number;
    /** Normal at a corner, for round shapes. Flat when missing. */
    normal?: (p: Vec3) => Vec3;
}

export interface BoxOptions {
    /** Width of the bevel. */
    bevel?: number;
    rx?: number;
    ry?: number;
    rz?: number;
    /** Size of the top compared to the bottom. */
    taper?: number;
    /** Largest random shift of each corner. */
    skew?: number;
    /** How much darker the foot is. */
    ao?: number;
    /** Center the box on its position rather than stand it there. */
    centered?: boolean;
    /** It shines while the lamps are lit. */
    glow?: boolean;
}

export interface CylinderOptions {
    sides?: number;
    rx?: number;
    ry?: number;
    rz?: number;
    ao?: number;
    /** Color of the two ends. */
    cap?: string;
}

export interface BlobOptions {
    /** Stretch along each axis. */
    sx?: number;
    sy?: number;
    sz?: number;
    /** 0 is a 20-sided lump, 1 has 80 sides. */
    detail?: 0 | 1;
    /** Largest random shift of each corner, as a share of the radius. */
    lumps?: number;
    /** Round shading for leaves and fruit. Rocks stay faceted. */
    smooth?: boolean;
    /** Leave out the random turn, so a stretch keeps its direction. */
    steady?: boolean;
    ao?: number;
}

export class Kit {
    readonly rnd: RandomFn;
    private readonly position: number[] = [];
    private readonly normal: number[] = [];
    private readonly color: number[] = [];
    private readonly glow: number[] = [];
    /** Whether the faces being added shine. */
    private glows = false;
    private readonly frames: Frame[] = [IDENTITY];

    constructor(seed: number) {
        this.rnd = mulberry32(seed);
    }

    /** Build the next parts inside a moved, turned and scaled frame, until `pop()`. */
    push(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1): this {
        this.frames.push(combine(this.frames[this.frames.length - 1], frame(x, y, z, rx, ry, rz, s)));
        return this;
    }

    pop(count = 1): this {
        this.frames.length = Math.max(1, this.frames.length - count);
        return this;
    }

    /** A color with a small random change in brightness. */
    tint(hex: string, amount = 0.05): Rgb {
        return scaleRgb(linearRgb(hex), 1 + (this.rnd() * 2 - 1) * amount);
    }

    /** A flat convex polygon that faces away from `center`. */
    face(points: Vec3[], color: Rgb, center: Vec3, { shade, normal }: FaceOptions = {}): void {
        const m = this.frames[this.frames.length - 1];
        const a = points[0];
        for (let i = 1; i < points.length - 1; i++) {
            let b = points[i];
            let c = points[i + 1];
            let n = cross(sub(b, a), sub(c, a));
            const middle: Vec3 = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
            if (dot(n, sub(middle, center)) < 0) {
                [b, c] = [c, b];
                n = [-n[0], -n[1], -n[2]];
            }
            for (const p of [a, b, c]) {
                this.position.push(...move(m, p));
                this.normal.push(...unit(turn(m, normal ? normal(p) : n)));
                this.color.push(...scaleRgb(color, shade ? shade(p) : 1));
                this.glow.push(this.glows ? 1 : 0);
            }
        }
    }

    /** A bevelled box: width, height, depth, then position. */
    box(w: number, h: number, d: number, x: number, y: number, z: number, hex: string, options: BoxOptions = {}): this {
        const { rx = 0, ry = 0, rz = 0, taper = 1, skew = 0, ao = 0.22, centered = false, glow = false } = options;
        const b = Math.min(options.bevel ?? 0.05, w / 2.2, h / 2.2, d / 2.2);
        const y0 = centered ? -h / 2 : 0;
        const color = this.tint(hex);
        const edge = scaleRgb(color, 1.12);
        const center: Vec3 = [0, y0 + h / 2, 0];
        const shade = (p: Vec3): number => 1 - ao + ao * clamp01((p[1] - y0) / h);

        // Each corner of the box is cut into three points, one on each face it touches.
        const corners = new Map<string, Vec3[]>();
        const SIDES = [-1, 1];
        for (const sx of SIDES) {
            for (const sy of SIDES) {
                for (const sz of SIDES) {
                    const wide = sy > 0 ? taper : 1;
                    const ox = (this.rnd() * 2 - 1) * skew;
                    const oy = (this.rnd() * 2 - 1) * skew * 0.6;
                    const oz = (this.rnd() * 2 - 1) * skew;
                    const cut = (bx: number, by: number, bz: number): Vec3 => [
                        sx * (w / 2 - bx) * wide + ox,
                        y0 + h / 2 + sy * (h / 2 - by) + oy,
                        sz * (d / 2 - bz) * wide + oz,
                    ];
                    corners.set(`${sx}${sy}${sz}`, [cut(0, b, b), cut(b, 0, b), cut(b, b, 0)]);
                }
            }
        }
        const at = (sx: number, sy: number, sz: number, axis: number): Vec3 => (corners.get(`${sx}${sy}${sz}`) as Vec3[])[axis];

        this.glows = glow;
        this.push(x, y, z, rx, ry, rz);
        for (const s of SIDES) {
            this.face([at(s, -1, -1, 0), at(s, 1, -1, 0), at(s, 1, 1, 0), at(s, -1, 1, 0)], color, center, { shade });
            this.face([at(-1, s, -1, 1), at(1, s, -1, 1), at(1, s, 1, 1), at(-1, s, 1, 1)], color, center, { shade });
            this.face([at(-1, -1, s, 2), at(1, -1, s, 2), at(1, 1, s, 2), at(-1, 1, s, 2)], color, center, { shade });
        }
        for (const p of SIDES) {
            for (const q of SIDES) {
                this.face([at(-1, p, q, 1), at(1, p, q, 1), at(1, p, q, 2), at(-1, p, q, 2)], edge, center, { shade });
                this.face([at(p, -1, q, 0), at(p, 1, q, 0), at(p, 1, q, 2), at(p, -1, q, 2)], edge, center, { shade });
                this.face([at(p, q, -1, 0), at(p, q, 1, 0), at(p, q, 1, 1), at(p, q, -1, 1)], edge, center, { shade });
                for (const s of SIDES) this.face([at(p, q, s, 0), at(p, q, s, 1), at(p, q, s, 2)], edge, center, { shade });
            }
        }
        this.glows = false;
        return this.pop();
    }

    /** A cylinder, or a cone when one radius is near 0: bottom radius, top radius, height, then position. */
    cylinder(r0: number, r1: number, h: number, x: number, y: number, z: number, hex: string, options: CylinderOptions = {}): this {
        const { sides = 10, rx = 0, ry = 0, rz = 0, ao = 0.18, cap } = options;
        const color = this.tint(hex);
        const cap_color = cap ? this.tint(cap) : color;
        const tip = Math.max(r1, 1e-3);
        const center: Vec3 = [0, h / 2, 0];
        const rim = (r: number, height: number, i: number): Vec3 => {
            const a = (i / sides) * Math.PI * 2;
            return [Math.cos(a) * r, height, Math.sin(a) * r];
        };
        const shade = (p: Vec3): number => 1 - ao + (ao * p[1]) / h;
        const round = (p: Vec3): Vec3 => unit([p[0], ((r0 - r1) * 0.5 * Math.hypot(p[0], p[2])) / Math.max(h, 0.01), p[2]]);

        this.push(x, y, z, rx, ry, rz);
        const top: Vec3[] = [];
        const bottom: Vec3[] = [];
        for (let i = 0; i < sides; i++) {
            this.face([rim(r0, 0, i), rim(r0, 0, i + 1), rim(tip, h, i + 1), rim(tip, h, i)], color, center, {
                shade,
                normal: r1 > 0.02 ? round : undefined,
            });
            top.push(rim(tip, h, i));
            bottom.push(rim(r0, 0, i));
        }
        this.face(top, cap_color, center);
        this.face(bottom, cap_color, center);
        return this.pop();
    }

    /** A round stick from one point to another: radius at the start, radius at the end. */
    stick(from: Vec3, to: Vec3, r0: number, r1: number, hex: string, sides = 7): this {
        const [x, y, z] = sub(to, from);
        const length = Math.hypot(x, y, z);
        this.push(...from, Math.atan2(z, y)).push(0, 0, 0, 0, 0, -Math.asin(x / length));
        return this.cylinder(r0, r1, length, 0, 0, 0, hex, { sides, ao: 0.1 }).pop(2);
    }

    /** A lumpy ball around its position: rocks when faceted, leaves and fruit when smooth. */
    blob(r: number, x: number, y: number, z: number, hex: string, options: BlobOptions = {}): this {
        const { sx = 1, sy = 1, sz = 1, detail = 1, lumps = 0.12, smooth = false, steady = false, ao = 0.35 } = options;
        const color = this.tint(hex);
        const shade = (p: Vec3): number => 1 - ao + ao * clamp01((p[1] / (r * sy) + 1) / 2) * 1.15;
        this.push(x, y, z, 0, steady ? 0 : this.rnd() * 6);

        const { points, faces } = BALLS[detail];
        const placed = points.map((p): Vec3 => {
            const reach = r * (1 + (this.rnd() * 2 - 1) * lumps);
            return [p[0] * reach * sx, p[1] * reach * sy, p[2] * reach * sz];
        });
        for (const f of faces) {
            this.face([placed[f[0]], placed[f[1]], placed[f[2]]], color, [0, 0, 0], { shade, normal: smooth ? unit : undefined });
        }
        return this.pop();
    }

    build(): MeshData {
        return {
            position: new Float32Array(this.position),
            normal: new Float32Array(this.normal),
            color: new Float32Array(this.color),
            ...(this.glow.includes(1) && { glow: new Float32Array(this.glow) }),
        };
    }
}

interface Ball {
    points: Vec3[];
    faces: [number, number, number][];
}

/** The 20-sided solid, and the same with every side split in four. Points are on a unit sphere. */
const BALLS: readonly [Ball, Ball] = (() => {
    const t = (1 + Math.sqrt(5)) / 2;
    const points = (
        [
            [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
            [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
            [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1],
        ] as Vec3[]
    ).map(unit);
    const faces: Ball["faces"] = [
        [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
        [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
        [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
        [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
    ];

    const fine: Ball = { points: [...points], faces: [] };
    const middles = new Map<string, number>();
    const middle = (a: number, b: number): number => {
        const id = a < b ? `${a},${b}` : `${b},${a}`;
        let at = middles.get(id);
        if (at === undefined) {
            const [p, q] = [points[a], points[b]];
            at = fine.points.push(unit([p[0] + q[0], p[1] + q[1], p[2] + q[2]])) - 1;
            middles.set(id, at);
        }
        return at;
    };
    for (const [a, b, c] of faces) {
        const [ab, bc, ca] = [middle(a, b), middle(b, c), middle(c, a)];
        fine.faces.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]);
    }
    return [{ points, faces }, fine] as const;
})();
