import { PALETTE } from "../palette.ts";
import { Kit, scaleRgb, unit, type Vec3 } from "./kit.ts";

export interface RoofOptions {
    /** How far the roof reaches past the walls. */
    overhang?: number;
    rows?: number;
    columns?: number;
    /** Put the tiles in another kit, so instances can tint them apart from the walls. */
    tiles?: BuildingKit;
    /** Color of the two gable ends. */
    plaster?: string;
    /** Put the plaster in another kit, for the same reason as the tiles. */
    fill?: BuildingKit;
}

export interface WallOptions {
    plaster?: string;
    brace?: boolean;
    /** Put the plaster in another kit, so instances can tint it apart from the frame. */
    fill?: BuildingKit;
    /** Leave out the stone foot, for an upper floor. */
    foot?: boolean;
}

/** Kit parts for timber-framed buildings. The front faces +z and the ridge runs along x. */
export class BuildingKit extends Kit {
    /** One rounded roof tile along +z, with its lower end a little wider. */
    tile(w: number, l: number, h: number, hex: string): void {
        const color = this.tint(hex, 0.09);
        const arcs = 5;
        const arc = (z: number, size: number, i: number): Vec3 => {
            const a = (i / arcs) * Math.PI;
            return [Math.cos(a) * (w / 2) * size, Math.sin(a) * h * size, z];
        };
        const center: Vec3 = [0, -h, l / 2];
        const shade = (p: Vec3): number => 0.8 + 0.28 * (p[1] / h);
        const normal = (p: Vec3): Vec3 => unit([p[0] / (w / 2), (p[1] / h) * 1.2 + 0.25, 0]);
        const end: Vec3[] = [];
        for (let i = 0; i < arcs; i++) {
            this.face([arc(0, 0.92, i), arc(0, 0.92, i + 1), arc(l, 1.06, i + 1), arc(l, 1.06, i)], color, center, { shade, normal });
        }
        for (let i = 0; i <= arcs; i++) end.push(arc(l, 1.06, i));
        this.face(end, scaleRgb(color, 0.86), center);
    }

    /** A gable roof of overlapping tiles for `w×d` walls. `h` is its height and `y` the top of the walls. */
    roof(w: number, d: number, h: number, y: number, hex: string, options: RoofOptions = {}): this {
        const { overhang = 0.22, rows = 3, columns = 5, tiles = this, fill = this, plaster: gable = PALETTE.plaster } = options;
        const kits: BuildingKit[] = tiles === this ? [this] : [this, tiles];
        const slope = Math.atan2(h, d / 2);
        const length = Math.hypot(h, d / 2) + overhang;
        const width = w + overhang * 1.6;

        for (const side of [0, Math.PI]) {
            for (const k of kits) k.push(0, y + h, 0, 0, side).push(0, 0, 0, slope);
            this.box(width, 0.1, length, 0, -0.1, length / 2, PALETTE.timberDark, { bevel: 0.02 });
            for (const end of [-1, 1]) {
                this.box(0.12, 0.2, length + 0.05, end * (width / 2), -0.12, length / 2, PALETTE.timber, { bevel: 0.03, skew: 0.015 });
            }
            const tile_w = width / columns;
            const tile_l = length / rows;
            for (let r = rows - 1; r >= 0; r--) {
                for (let c = 0; c < columns; c++) {
                    const lift = 0.02 + this.rnd() * 0.015;
                    tiles.push((c + 0.5) * tile_w - width / 2, lift, r * tile_l - (r ? 0.07 : 0), 0.1, (this.rnd() - 0.5) * 0.08);
                    tiles.tile(tile_w * 0.98, tile_l + 0.1, tile_w * 0.3, hex);
                    tiles.pop();
                }
            }
            for (const k of kits) k.pop(2);
        }

        const ridge = Math.max(3, Math.round(width / 0.42));
        for (let i = 0; i < ridge; i++) {
            tiles.push(-width / 2 + (i * width) / ridge, y + h - 0.03, 0, 0, Math.PI / 2);
            tiles.tile(0.34, width / ridge + 0.06, 0.17, hex);
            tiles.pop();
        }

        const plaster = fill.tint(gable);
        for (const end of [-1, 1]) {
            const x = (end * w) / 2;
            fill.face([[x, y, -d / 2], [x, y, d / 2], [x, y + h, 0]], plaster, [0, y, 0], { shade: () => 0.9 });
        }
        return this;
    }

    /** A thick, rounded straw roof for `w×d` walls. Same measures as `roof`. */
    thatch(w: number, d: number, h: number, y: number, hex: string, overhang = 0.3): this {
        const width = w + overhang * 1.5;
        const half = d / 2 + overhang;
        const [courses, strands] = [3, 22];
        const color = this.tint(hex);
        /** A point on the roof: `t` runs from the ridge to the eave and `s` along the ridge. */
        const at = (side: number, t: number, s: number, lift = 0): Vec3 => {
            const bulge = Math.sin(t * Math.PI * 0.85) * 0.17;
            return [(s - 0.5) * width, y + h + 0.08 - t * (h + 0.36) + bulge + lift + (s - 0.5) ** 2 * 0.3 * (1 - t), side * (half * t + bulge * 0.5)];
        };
        /** The same point on the inside. The straw is as thick at the steep eave as at the ridge. */
        const inside = (side: number, t: number, s: number): Vec3 => {
            const [px, py, pz] = at(side, t, s);
            return [px, py - 0.2, side * Math.max(0, side * pz - 0.2)];
        };
        const under: Vec3 = [0, y - 0.6, 0];
        for (const side of [-1, 1]) {
            for (let i = 0; i < courses; i++) {
                // Each course starts under the one above, and its strands end unevenly.
                const [top, end] = [Math.max(0, i / courses - 0.05), (i + 1) / courses];
                let last = end + this.rnd() * 0.03;
                for (let j = 0; j < strands; j++) {
                    const [s, e] = [j / strands, (j + 1) / strands];
                    const next = end + (this.rnd() - 0.3) * 0.06;
                    const tone = scaleRgb(color, 0.86 + this.rnd() * 0.22);
                    const [low, high] = [at(side, last, s, 0.07), at(side, next, e, 0.07)];
                    this.face([at(side, top, s), at(side, top, e), high, low], tone, under, { shade: (q) => (q === low || q === high ? 1.06 : 0.84) });
                    this.face([low, high, at(side, next, e, -0.05), at(side, last, s, -0.05)], scaleRgb(tone, 0.62), under);
                    last = next;
                }
            }
            for (const [s, e] of [[0, 0.5], [0.5, 1]]) {
                this.face([at(side, 0.98, s), at(side, 0.98, e), inside(side, 0.98, e), inside(side, 0.98, s)], scaleRgb(color, 0.66), under);
                this.face([inside(side, 0.98, s), inside(side, 0.98, e), inside(side, 0.1, e), inside(side, 0.1, s)], scaleRgb(color, 0.45), [0, y + 9, 0]);
            }
            for (const s of [0, 1]) {
                for (let i = 0; i < 6; i++) {
                    const [a, b] = [i / 6, (i + 1) / 6];
                    this.face([at(side, a, s, 0.03), at(side, b, s, 0.03), inside(side, b, s), inside(side, a, s)], scaleRgb(color, 0.8), [0, y, 0]);
                }
            }
        }
        // A second layer binds the ridge.
        for (let j = 0; j < 7; j++) {
            const x = ((j + 0.5) / 7 - 0.5) * width;
            for (const side of [-1, 1]) {
                this.box(width / 7 + 0.01, 0.12, 0.5 + (j % 2) * 0.06, x, y + h + 0.13 + (x / width) ** 2 * 0.3, side * 0.17, hex, { bevel: 0.04, rx: side * 0.75, centered: true, skew: 0.02, ao: 0.25 });
            }
        }
        return this;
    }

    /** Stone foot, plaster walls and a timber frame. */
    walls(w: number, d: number, h: number, { plaster = PALETTE.plaster, brace = true, fill = this, foot = true }: WallOptions = {}): this {
        const wood = PALETTE.timber;
        if (foot) this.box(w + 0.2, 0.26, d + 0.2, 0, 0, 0, PALETTE.stoneDark, { bevel: 0.06, skew: 0.025 });
        fill.box(w, h - 0.1, d, 0, 0.1, 0, plaster, { bevel: 0.03 });
        for (const a of [-1, 1]) {
            for (const b of [-1, 1]) this.box(0.2, h, 0.2, (a * w) / 2, 0.06, (b * d) / 2, wood, { bevel: 0.04, skew: 0.02 });
        }
        for (const b of [-1, 1]) this.box(w + 0.24, 0.17, 0.17, 0, h - 0.12, (b * d) / 2, wood, { bevel: 0.04, skew: 0.015 });
        for (const a of [-1, 1]) this.box(0.17, 0.17, d + 0.24, (a * w) / 2, h - 0.12, 0, wood, { bevel: 0.04, skew: 0.015 });
        if (brace) this.box(0.1, h * 0.8, 0.08, w / 2 + 0.02, 0.2, d * 0.28, wood, { bevel: 0.02, rx: 0.5 });
        return this;
    }

    window(x: number, y: number, z: number, ry: number, s = 1): this {
        this.push(x, y, z, 0, ry, 0, s);
        this.box(0.44, 0.52, 0.09, 0, 0, 0, PALETTE.timber, { bevel: 0.02, skew: 0.01 });
        this.box(0.3, 0.38, 0.05, 0, 0.07, 0.045, PALETTE.glass, { bevel: 0.01, ao: 0, glow: true });
        this.box(0.05, 0.38, 0.05, 0, 0.07, 0.06, PALETTE.timber, { bevel: 0.01 });
        this.box(0.54, 0.08, 0.16, 0, -0.05, 0.03, PALETTE.timberDark, { bevel: 0.02 });
        return this.pop();
    }

    /** A pair of open shutters beside a window at the same place. */
    shutters(x: number, y: number, z: number, ry: number, s: number, hex: string): this {
        this.push(x, y, z, 0, ry, 0, s);
        for (const side of [-1, 1]) this.box(0.19, 0.5, 0.06, side * 0.33, 0.01, 0.02, hex, { bevel: 0.02, skew: 0.01 });
        return this.pop();
    }

    door(x: number, z: number, ry: number, s = 1, hex: string = PALETTE.door): this {
        this.push(x, 0, z, 0, ry, 0, s);
        this.box(0.62, 0.98, 0.12, 0, 0.1, 0, PALETTE.timberDark, { bevel: 0.03, skew: 0.015 });
        this.box(0.46, 0.84, 0.08, 0, 0.12, 0.05, hex, { bevel: 0.02 });
        this.box(0.07, 0.07, 0.08, 0.14, 0.5, 0.1, PALETTE.brass, { bevel: 0.02 });
        this.box(0.78, 0.14, 0.4, 0, 0, 0.16, PALETTE.stone, { bevel: 0.04, skew: 0.02 });
        return this.pop();
    }

    chimney(x: number, y: number, z: number, h: number, s = 1): this {
        this.box(0.36 * s, h, 0.36 * s, x, y, z, PALETTE.stoneDark, { bevel: 0.05, taper: 0.92, skew: 0.015 });
        this.box(0.5 * s, 0.16, 0.5 * s, x, y + h - 0.02, z, PALETTE.stone, { bevel: 0.04, skew: 0.015 });
        return this.box(0.22 * s, 0.04, 0.22 * s, x, y + h + 0.12, z, PALETTE.soot, { bevel: 0.01 });
    }
}
