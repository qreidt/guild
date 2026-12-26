import { PALETTE } from "../palette.ts";
import type { BuildingKit } from "./building-kit.ts";
import type { BlobOptions, Vec3 } from "./kit.ts";
import { antlers, barrel, hide, logs } from "./props.ts";

/** The Hunter's Lodge: a long log house with antlers over the door, and a yard to work in. */

const QUARTER = Math.PI / 2;
const { wood: WOOD, animals: ANIMALS, bone: BONE } = PALETTE;
const SMOOTH: BlobOptions = { smooth: true, steady: true };

/** Where the smoke leaves the chimney. */
export const LODGE_SMOKE: Vec3 = [1, 3.4, -1.15];

export function huntersLodge(k: BuildingKit): void {
    // The house runs along z, so the gable with the door faces the front.
    k.push(-0.55, 0, -0.35, 0, QUARTER);
    logWalls(k, 4.1, 2.7, 1.55);
    k.roof(4.1, 2.7, 2.05, 1.62, PALETTE.roofLodge, { rows: 5, columns: 9, overhang: 0.42, plaster: WOOD.siding });
    crossedBeams(k, 4.75, 2.7, 2.05, 1.66, 0.4);
    k.pop();

    k.push(-0.55, 0, 1.72);
    k.door(0, 0.2, 0, 1.5, PALETTE.timberDark);
    for (const side of [-1, 1]) k.window(side * 0.86, 0.62, 0.18, 0, 0.95);
    for (let i = -2; i < 3; i++) k.box(0.1, 1.55 - Math.abs(i) * 0.55, 0.08, i * 0.42, 1.72, -0.02, PALETTE.timber, { bevel: 0.02 });
    k.box(2.6, 0.2, 0.2, 0, 1.6, 0.05, PALETTE.timberDark, { bevel: 0.05 });
    trophy(k, 0, 2.38, 0.12, 1.25);
    k.pop();
    k.box(1.5, 0.14, 0.7, -0.55, 0, 2.35, PALETTE.stone, { bevel: 0.05, skew: 0.02 });

    k.box(0.8, 3.1, 0.7, 1, 0, -1.15, PALETTE.stoneDark, { bevel: 0.1, taper: 0.8, skew: 0.04 });
    k.box(0.86, 0.22, 0.78, 1, 3.05, -1.15, PALETTE.stone, { bevel: 0.06, skew: 0.02 });
    k.box(0.4, 0.05, 0.36, 1, 3.26, -1.15, PALETTE.soot);
    k.window(0.98, 0.62, 0.6, QUARTER, 1.05);

    meatRack(k, 2.3, 0.75, QUARTER, 2.1);
    hideFrame(k, 1.35, 2.45, 0.35, 0.9);
    logs(k, 2.35, -1.75, 3, 1.3);
    barrel(k, -2.2, 0, 2.15, 1.1);
}

/** Walls of round logs that cross at the corners, for a `w×d` house. Doors and windows go on top. */
function logWalls(k: BuildingKit, w: number, d: number, h: number): void {
    const radius = 0.17;
    const past = 0.24;
    const count = Math.round(h / (radius * 1.75));
    const step = h / count;
    const END = { sides: 9, cap: WOOD.cut, ao: 0 };

    k.box(w + 0.35, 0.24, d + 0.35, 0, -0.02, 0, PALETTE.stoneDark, { bevel: 0.07, skew: 0.025 });
    k.box(w - 0.08, h, d - 0.08, 0, 0.1, 0, WOOD.deck, { bevel: 0.02 });
    for (let i = 0; i < count; i++) {
        const y = 0.2 + radius * 0.7 + i * step;
        // The top logs stay under the slope of the roof.
        const inset = i === count - 1 ? 0.26 : 0;
        const reach = y > h - 0.6 ? 0.02 : past;
        for (const side of [-1, 1]) {
            const length = w + past * 2 + k.rnd() * 0.08;
            k.cylinder(radius, radius * 0.96, length, -(w / 2 + past), y, side * (d / 2 - inset), WOOD.log[(i + (side > 0 ? 1 : 0)) % 3], { ...END, rz: -QUARTER });
            k.cylinder(radius, radius * 0.96, d + reach * 2, (side * w) / 2, y - step / 2, -(d / 2 + reach), WOOD.log[(i + 2) % 3], { ...END, rx: QUARTER });
        }
    }
}

/** Beams that cross above each gable of a roof along x. Same measures as `roof`. */
function crossedBeams(k: BuildingKit, w: number, d: number, h: number, y: number, overhang: number): void {
    const past = 0.75;
    const slope = Math.atan2(h, d / 2);
    const length = Math.hypot(h, d / 2) + overhang + past;
    for (const end of [-1, 1]) {
        for (const side of [0, Math.PI]) {
            k.push(end * (w / 2), y + h, 0, 0, side).push(0, 0, 0, slope);
            k.box(0.16, 0.22, length, 0, -0.02, length / 2 - past, PALETTE.timberDark, { bevel: 0.05, skew: 0.015 });
            k.pop(2);
        }
    }
}

/** A deer's skull and antlers on a board. */
function trophy(k: BuildingKit, x: number, y: number, z: number, s: number): void {
    k.push(x, y, z, 0, 0, 0, s);
    k.box(0.42, 0.5, 0.1, 0, -0.36, -0.02, PALETTE.timberDark, { bevel: 0.05, taper: 1.15 });
    k.blob(0.15, 0, -0.04, 0.1, BONE, { ...SMOOTH, sy: 1.05, sz: 0.8, lumps: 0.04, ao: 0.15 });
    k.box(0.15, 0.25, 0.14, 0, -0.3, 0.09, BONE, { bevel: 0.05, ao: 0.1 });
    for (const side of [-1, 1]) k.blob(0.04, side * 0.075, -0.05, 0.21, PALETTE.soot, { ...SMOOTH, ao: 0 });
    antlers(k, 0, 0.06, 0.06);
    k.pop();
}

/** A deer hide tied into a wooden frame to dry. */
function hideFrame(k: BuildingKit, x: number, z: number, ry: number, s: number): void {
    k.push(x, 0, z, 0, ry, 0, s).push(0, 0, 0, -0.16);
    for (const side of [-1, 1]) k.cylinder(0.06, 0.05, 1.75, side * 0.62, 0, 0, PALETTE.timber, { sides: 7 });
    for (const y of [0.24, 1.55]) k.cylinder(0.05, 0.05, 1.5, -0.75, y, 0, PALETTE.timber, { sides: 7, rz: -QUARTER });
    k.push(0, 0.92, 0.03);
    hide(k, ANIMALS.pelts.deer[0], 1.02);
    k.pop();
    for (const side of [-1, 1]) {
        for (const up of [-0.5, 0.5]) {
            k.stick([side * 0.48, 0.92 + up * 0.75, 0.03], [side * 0.62, 0.92 + up * 1.1, 0], 0.014, 0.014, WOOD.rope, 4);
        }
    }
    k.pop();
    for (const side of [-1, 1]) k.stick([side * 0.5, 0, -0.75], [side * 0.6, 1.3, -0.2], 0.04, 0.04, PALETTE.timberDark, 6);
    k.pop();
}

/** Hams and strings of sausages on a pole, `w` wide. */
function meatRack(k: BuildingKit, x: number, z: number, ry: number, w: number): void {
    k.push(x, 0, z, 0, ry);
    for (const side of [-1, 1]) {
        for (const lean of [-1, 1]) k.stick([(side * w) / 2, 0, lean * 0.34], [(side * w) / 2, 1.5, lean * -0.05], 0.06, 0.05, PALETTE.timber);
    }
    k.cylinder(0.05, 0.05, w + 0.35, -(w + 0.35) / 2, 1.38, 0, PALETTE.timber, { sides: 7, rz: -QUARTER });

    const count = Math.round(w / 0.42);
    for (let i = 0; i < count; i++) {
        const at = -w / 2 + (i + 0.5) * (w / count);
        if (i % 3 === 1) {
            for (let j = 0; j < 3; j++) k.blob(0.075, at, 1.26 - j * 0.22, 0, ANIMALS.smoked[1], { ...SMOOTH, sy: 1.6, lumps: 0.02, ao: 0.2 });
        } else {
            k.push(at, 1.18, 0, 0, 0, 0, 1.1);
            k.stick([0, 0, 0], [0, 0.2, 0], 0.014, 0.014, WOOD.rope, 4);
            k.cylinder(0.035, 0.03, 0.16, 0, -0.14, 0, BONE, { sides: 6 });
            k.blob(0.16, 0, -0.27, 0, ANIMALS.smoked[0], { ...SMOOTH, sy: 1.35, lumps: 0.06, ao: 0.3 });
            k.pop();
        }
    }
    k.pop();
}
