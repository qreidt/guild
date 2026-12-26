import { PALETTE } from "../palette.ts";
import type { BuildingKit } from "./building-kit.ts";
import type { BlobOptions, Vec3 } from "./kit.ts";

/**
 * The animals people hunt, one shape each, for the pictures in `items.ts`. Each stands
 * on the ground along x and looks toward +x.
 */

const COLORS = PALETTE.animals;
const SKIN: BlobOptions = { smooth: true, steady: true, lumps: 0.025, ao: 0.32 };
const FLAT: BlobOptions = { ...SKIN, ao: 0 };
const EYE: BlobOptions = { smooth: true, steady: true, lumps: 0, ao: 0 };

/** The measures of an animal on four long legs. Phase 2 adds more of them. */
interface Beast {
    coat: string;
    belly: string;
    leg: string;
    hoof: string;
    snout_color: string;
    /** Half its length. */
    length: number;
    /** Radius of the body. */
    girth: number;
    /** Height of the legs. */
    height: number;
    /** Size of the chest and the rump, as a share of the girth. */
    chest: number;
    rump: number;
    leg_width: number;
    /** From the chest to the head: forward, up, and how thick. */
    neck: Vec3;
    head: number;
    /** How long, and how thick. */
    snout: [number, number];
    /** Width, height and how far it leans out. */
    ear: Vec3;
}

/** Draws the animal and gives back the middle of its head. */
function beast(k: BuildingKit, b: Beast): Vec3 {
    const { length, girth, height } = b;
    const y = height + girth * 0.8;

    k.blob(girth, 0, y, 0, b.coat, { ...SKIN, sx: (length * 1.05) / girth, sy: 0.95, sz: 0.86 });
    k.blob(girth * b.chest, length * 0.62, y + girth * 0.06, 0, b.coat, { ...SKIN, sz: 0.9 });
    k.blob(girth * b.rump, -length * 0.66, y + girth * 0.02, 0, b.coat, { ...SKIN, sz: 0.92 });
    k.blob(girth * 0.8, 0.02, y - girth * 0.3, 0, b.belly, { ...SKIN, sx: (length * 0.95) / girth, sy: 0.9, sz: 0.8 });

    for (const front of [true, false]) {
        const x = length * (front ? 0.68 : -0.74);
        for (const side of [-1, 1]) {
            const z = side * girth * 0.46;
            const w = b.leg_width;
            const knee: Vec3 = [x + (front ? 0.02 : -0.07), height * 0.5, z];
            k.blob(w * 1.75, x, height + girth * 0.42, z * 1.1, b.coat, { ...SKIN, sy: 1.5, sz: 0.85 });
            k.stick([x, height + girth * 0.25, z], knee, w * 1.15, w * 0.85, b.leg, 8);
            k.stick(knee, [x, 0.08, z], w * 0.85, w * 0.75, b.leg, 8);
            k.box(w * 2, 0.12, w * 1.9, x + 0.02, 0, z, b.hoof, { bevel: 0.03, ao: 0.1 });
        }
    }

    const root: Vec3 = [length * 0.78, y + girth * 0.3, 0];
    const head: Vec3 = [root[0] + b.neck[0], root[1] + b.neck[1], 0];
    k.stick(root, head, b.neck[2] * 1.35, b.neck[2], b.coat, 10);
    k.blob(b.head, ...head, b.coat, { ...SKIN, sx: 1.12, sz: 0.92 });

    const [reach, thick] = b.snout;
    const tip: Vec3 = [head[0] + b.head * 0.7 + reach, head[1] - b.head * 0.42, 0];
    k.stick([head[0] + b.head * 0.4, head[1] - b.head * 0.14, 0], tip, thick * 1.35, thick, b.snout_color, 10);
    k.blob(thick * 1.02, ...tip, b.snout_color, SKIN);
    k.blob(thick * 0.55, tip[0] + thick * 0.75, head[1] - b.head * 0.34, 0, PALETTE.soot, { ...SKIN, ao: 0.1 });

    const [w, h, lean] = b.ear;
    for (const side of [-1, 1]) {
        k.blob(b.head * 0.13, head[0] + b.head * 0.72, head[1] + b.head * 0.2, side * b.head * 0.62, PALETTE.soot, EYE);
        k.push(head[0] - b.head * 0.18, head[1] + b.head * 0.62, side * b.head * 0.58, side * lean, 0, 0.18);
        k.blob(1, 0, h * 0.42, 0, b.coat, { ...SKIN, sx: w * 0.45, sy: h * 0.62, sz: w });
        k.blob(1, w * 0.24, h * 0.4, 0, b.belly, { ...SKIN, sx: w * 0.3, sy: h * 0.42, sz: w * 0.6 });
        k.pop();
    }
    return head;
}

const DEER: Beast = {
    ...COLORS.deer,
    snout_color: COLORS.deer.face,
    length: 0.72,
    girth: 0.38,
    height: 0.82,
    chest: 0.98,
    rump: 0.98,
    leg_width: 0.07,
    neck: [0.3, 0.6, 0.13],
    head: 0.2,
    snout: [0.13, 0.085],
    ear: [0.12, 0.3, 0.75],
};

export function deer(k: BuildingKit): void {
    beast(k, DEER);
    const { length, girth, height } = DEER;
    k.blob(0.12, -length - 0.14, height + girth * 0.95, 0, COLORS.deer.tail, { ...SKIN, sy: 1.3 });
    for (let i = 0; i < 6; i++) {
        const row = i % 2;
        k.blob(0.042, -0.62 + i * 0.17, height + girth * (1.28 + row * 0.18), row ? 0.22 : 0.27, COLORS.deer.dots, { ...FLAT, sz: 0.6 });
    }
    k.blob(0.14, 0.78, height + 0.4, 0, COLORS.deer.belly, { ...SKIN, sy: 1.6 });
}

const FOX: Beast = {
    ...COLORS.fox,
    snout_color: COLORS.fox.belly,
    length: 0.5,
    girth: 0.24,
    height: 0.42,
    chest: 1.05,
    rump: 0.95,
    leg_width: 0.052,
    neck: [0.2, 0.22, 0.14],
    head: 0.2,
    snout: [0.16, 0.055],
    ear: [0.1, 0.27, 0.15],
};

export function fox(k: BuildingKit): void {
    const [x, y] = beast(k, FOX);
    const { coat, belly } = COLORS.fox;

    const root: Vec3 = [-FOX.length * 0.98, FOX.height + FOX.girth, 0];
    const middle: Vec3 = [root[0] - 0.341, root[1] + 0.042, 0.04];
    const end: Vec3 = [root[0] - 0.62, root[1] + 0.12, 0.1];
    k.stick(root, middle, 0.056, 0.16, coat, 9);
    k.blob(0.163, ...middle, coat, SKIN);
    k.stick(middle, end, 0.16, 0.088, coat, 9);
    k.blob(0.115, ...end, belly, { ...SKIN, sx: 1.2 });

    for (const side of [-1, 1]) k.blob(0.1, x + 0.05, y - 0.09, side * 0.14, belly, SKIN);
}

export function rabbit(k: BuildingKit): void {
    const { coat, belly, tail, ear, nose } = COLORS.rabbit;

    k.blob(0.32, -0.12, 0.34, 0, coat, { ...SKIN, sx: 1.25, sy: 1.02 });
    k.blob(0.24, 0.2, 0.34, 0, coat, { ...SKIN, sy: 1.1 });
    k.blob(0.2, 0.24, 0.26, 0, belly, SKIN);
    k.blob(0.2, 0.42, 0.66, 0, coat, { ...SKIN, sx: 1.12 });
    k.blob(0.11, 0.57, 0.6, 0, belly, SKIN);
    k.blob(0.035, 0.67, 0.63, 0, nose, FLAT);
    k.blob(0.13, -0.52, 0.38, 0, tail, { steady: true, ao: 0.2 });

    for (const side of [-1, 1]) {
        k.blob(0.032, 0.55, 0.71, side * 0.135, PALETTE.soot, EYE);
        k.push(0.33, 0.8, side * 0.08, side * 0.16, 0, 0.22);
        k.blob(1, 0, 0.24, 0, coat, { ...SKIN, sx: 0.055, sy: 0.3, sz: 0.085 });
        k.blob(1, 0.03, 0.24, 0, ear, { ...SKIN, sx: 0.035, sy: 0.23, sz: 0.05 });
        k.pop();
        k.blob(0.19, -0.2, 0.24, side * 0.2, coat, { ...SKIN, sx: 1.1, sy: 1.05, sz: 0.7 });
        k.blob(0.09, -0.06, 0.07, side * 0.24, belly, { ...SKIN, sx: 2, sy: 0.75 });
        k.blob(0.075, 0.38, 0.07, side * 0.11, belly, { ...SKIN, sx: 1.5 });
        k.stick([0.3, 0.32, side * 0.11], [0.36, 0.08, side * 0.11], 0.07, 0.055, coat);
    }
}

export function pheasant(k: BuildingKit): void {
    const C = COLORS.pheasant;

    k.blob(0.3, 0, 0.56, 0, C.body, { ...SKIN, sx: 1.35, sy: 0.95 });
    k.blob(0.24, 0.24, 0.6, 0, C.breast, SKIN);
    k.blob(0.2, 0.02, 0.44, 0, C.belly, { ...SKIN, sx: 1.4 });
    k.stick([0.3, 0.68, 0], [0.42, 0.95, 0], 0.13, 0.085, C.neck, 10);
    k.cylinder(0.115, 0.115, 0.05, 0.345, 0.77, 0, C.collar, { sides: 10, rz: -0.4 });
    k.blob(0.115, 0.44, 1, 0, C.neck, SKIN);
    k.cylinder(0.045, 0.004, 0.15, 0.53, 0.98, 0, C.beak, { sides: 6, rz: -1.7 });

    for (const side of [-1, 1]) {
        k.blob(0.06, 0.5, 1, side * 0.075, C.face, FLAT);
        k.blob(0.02, 0.53, 1.02, side * 0.12, PALETTE.soot, EYE);
        k.blob(0.2, -0.06, 0.6, side * 0.23, C.wing, { ...SKIN, sx: 1.4, sy: 0.75, sz: 0.4 });
        for (let i = 0; i < 3; i++) k.blob(0.045, -0.2 + i * 0.13, 0.6, side * 0.31, C.dots, FLAT);
        k.stick([0.02, 0.34, side * 0.1], [0.05, 0.03, side * 0.1], 0.03, 0.022, C.legs, 6);
        k.box(0.17, 0.035, 0.09, 0.09, 0, side * 0.1, C.legs, { bevel: 0.01 });
    }

    // Three barred tail feathers, the middle one the longest.
    for (const i of [-1, 0, 1]) {
        const middle = i === 0;
        k.push(-0.34, 0.6, i * 0.06, i * 0.07, 0, middle ? 1.18 : 1.28);
        k.box(0.055, middle ? 1.15 : 0.85, 0.09, 0, 0, 0, C.tail[middle ? 0 : 1], { taper: 0.3, bevel: 0.02 });
        for (let j = 1; j < 5; j++) k.box(0.064, 0.05, 0.085, 0, j * (middle ? 0.2 : 0.15), 0, C.bars, { bevel: 0.01, ao: 0 });
        k.pop();
    }
}
