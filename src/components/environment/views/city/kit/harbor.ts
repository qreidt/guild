import { BREAKWATER, LIGHTHOUSE, PIERS, QUAY, QUAY_EDGE } from "../harbor.ts";
import { PALETTE } from "../palette.ts";
import { BuildingKit } from "./building-kit.ts";
import { scaleRgb, type Vec3 } from "./kit.ts";
import type { MeshData } from "./mesh-data.ts";
import { barrel, bollard, coil, crate, flag, lantern, sack } from "./props.ts";

/**
 * The harbor: quay, piers, crane, breakwater and lighthouse in town coordinates, its
 * three houses around their plot centre, and the ships around their own middle.
 */

const QUARTER = Math.PI / 2;
const { wood: WOOD } = PALETTE;
/** Top of the paving. Low enough that people on it need no height of their own. */
const DECK = 0.1;
const SEABED = -2.6;

function quay(k: BuildingKit): void {
    const [x0, z0] = [QUAY.x - QUAY.w / 2, QUAY.z - QUAY.d / 2];
    // Fill, so nothing shows between the stones
    k.box(QUAY.w - 0.3, DECK - SEABED - 0.08, QUAY.d - 0.3, QUAY.x, SEABED, QUAY.z, PALETTE.stoneDark, { bevel: 0.02 });

    const [columns, rows] = [6, 17];
    const [w, d] = [(QUAY.w - 0.7) / columns, QUAY.d / rows];
    for (let i = 0; i < columns; i++) {
        for (let j = 0; j < rows; j++) {
            const tone = [PALETTE.stone, PALETTE.stoneLight, PALETTE.quay][Math.floor(k.rnd() * 3)];
            const shift = i % 2 ? d / 2 : 0;
            const z = Math.min(z0 + (j + 0.5) * d + shift, z0 + QUAY.d - d / 2);
            k.box(w - 0.05, 0.2, d - 0.05, x0 + (i + 0.5) * w, DECK - 0.2 + k.rnd() * 0.025, z, tone, { bevel: 0.05, skew: 0.02, ao: 0.1 });
        }
    }

    // Big blocks along the three open sides, in two courses
    const block = (x: number, z: number, bw: number, bd: number): void => {
        k.box(bw - 0.04, 0.42, bd - 0.04, x, DECK - 0.36, z, PALETTE.stoneLight, { bevel: 0.08, skew: 0.03, ao: 0.1 });
        k.box(bw + 0.02, 2.4, bd - 0.02, x, SEABED, z, PALETTE.stoneBlue, { bevel: 0.08, skew: 0.04, ao: 0.5 });
    };
    const along = 13;
    for (let j = 0; j < along; j++) block(QUAY_EDGE - 0.3, z0 + ((j + 0.5) * QUAY.d) / along, 0.74, QUAY.d / along);
    for (const z of [z0 + 0.25, z0 + QUAY.d - 0.25]) {
        for (let i = 0; i < 4; i++) block(x0 + 1 + (i + 0.5) * 1.15, z, 1.15, 0.6);
    }

    for (let j = 0; j < 8; j++) {
        const z = z0 + 1.1 + j * 2.2;
        if (PIERS.some((p) => Math.abs(p.z - z) < p.d / 2 + 0.2 && p.x < 24)) continue;
        bollard(k, QUAY_EDGE - 0.45, DECK, z);
    }
    for (const z of [2.6, 7.4, 11.6, 15.6]) lantern(k, QUAY_EDGE - 1.1, DECK, z);

    // Steps down to the rowing boats
    for (let i = 0; i < 4; i++) k.box(0.42, 0.24, 1.2, QUAY_EDGE + 0.2 + i * 0.12, DECK - 0.24 - i * 0.2, 10.2 - i * 0.02, PALETTE.stone, { bevel: 0.05, skew: 0.02 });
}

function piers(k: BuildingKit): void {
    for (const p of PIERS) {
        const crossed = p.d > p.w;
        const [length, width] = crossed ? [p.d, p.w] : [p.w, p.d];
        const at = (a: number, b: number): [number, number] => (crossed ? [p.x + b, p.z + a] : [p.x + a, p.z + b]);
        const boards = Math.round(length / 0.36);
        for (let i = 0; i < boards; i++) {
            const [x, z] = at(-length / 2 + ((i + 0.5) * length) / boards, 0);
            const long = width + (k.rnd() - 0.5) * 0.16;
            k.box(crossed ? long : 0.34, 0.12, crossed ? 0.34 : long, x, DECK - 0.08, z, WOOD.dock[i % 2], { bevel: 0.03, skew: 0.02 });
        }
        for (const s of [-1, 1]) {
            const [x, z] = at(0, s * width * 0.36);
            k.box(crossed ? 0.16 : length, 0.18, crossed ? length : 0.16, x, DECK - 0.26, z, PALETTE.timberDark, { bevel: 0.03 });
        }
        const pairs = Math.max(2, Math.round(length / 1.9));
        for (let i = 0; i <= pairs; i++) {
            for (const s of [-1, 1]) {
                const [x, z] = at(-length / 2 + 0.15 + (i * (length - 0.3)) / pairs, s * (width / 2));
                const top = DECK + 0.3 + k.rnd() * 0.18;
                k.cylinder(0.16, 0.15, top - SEABED, x, SEABED, z, PALETTE.timberDark, { sides: 8 });
                k.cylinder(0.18, 0.15, 0.1, x, top, z, PALETTE.canvas, { sides: 8 });
            }
        }
    }
    const top = DECK + 0.04;
    crate(k, 20.4, top, 3.8, 0.55, 0.2);
    crate(k, 20.9, top, 4.2, 0.42, 0.7);
    barrel(k, 22.7, top, 3.6, 1.1);
    barrel(k, 23.2, top, 3.75, 1.1);
    coil(k, 24.4, top, 4.9);
    lantern(k, 24.7, top, 3.6);
    crate(k, 25.5, top, 13, 0.6, 0.15);
    barrel(k, 25.9, top, 15.7, 1.1);
    coil(k, 23, top, 13.7);
    lantern(k, 26.1, top, 14.2);
}

/** A crane with a walking wheel. It lifts cargo over the big ship. */
function crane(k: BuildingKit): void {
    k.push(16.9, DECK, 8.3);
    k.box(1.7, 0.24, 1.7, 0, 0, 0, PALETTE.stoneDark, { bevel: 0.07, skew: 0.03 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(0.2, 1.9, 0.2, a * 0.6, 0.2, b * 0.6, PALETTE.timber, { bevel: 0.04, skew: 0.02 });
    k.box(1.6, 0.2, 1.6, 0, 2.05, 0, PALETTE.timberDark, { bevel: 0.05, skew: 0.02 });
    k.box(0.36, 2.3, 0.36, 0, 2.2, 0, PALETTE.timber, { bevel: 0.06, taper: 0.9, skew: 0.02 });
    k.box(4.6, 0.3, 0.3, 1.35, 4.3, 0, PALETTE.timber, { rz: 0.32, centered: true, bevel: 0.06 });
    k.box(1.9, 0.18, 0.18, 0.75, 3.45, 0, PALETTE.timberDark, { rz: 0.95, centered: true, bevel: 0.04 });
    // The wheel, with room for one person
    for (const side of [-1, 1]) {
        for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2;
            k.box(0.46, 0.13, 0.1, Math.cos(a) * 0.86, 1.15 + Math.sin(a) * 0.86, side * 0.34 + 1, WOOD.cut, { rz: a + QUARTER, centered: true, bevel: 0.02 });
        }
        for (let i = 0; i < 3; i++) k.box(1.7, 0.08, 0.07, 0, 1.15, side * 0.34 + 1, WOOD.trim, { rz: (i * Math.PI) / 3, centered: true, bevel: 0.02 });
    }
    for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        k.box(0.3, 0.05, 0.62, Math.cos(a) * 0.86, 1.15 + Math.sin(a) * 0.86, 1, WOOD.board, { rz: a + QUARTER, centered: true, bevel: 0.01 });
    }
    const hook = 3.45;
    k.cylinder(0.03, 0.03, 1.95, hook, 3, 0, WOOD.rope, { sides: 5 });
    crate(k, hook, 2.4, 0, 0.66, 0.5);
    k.pop();
}

/** Goods and a fish stall on the paving. */
function cargo(k: BuildingKit): void {
    const y = DECK + 0.02;
    k.push(16.6, y, 5.4, 0, 0.1);
    for (const [x, z] of [[0, 0], [0.7, 0.05], [0.05, 0.72]]) crate(k, x, 0, z, 0.64, 0.05);
    crate(k, 0.35, 0.64, 0.2, 0.56, 0.4);
    k.pop();
    for (const [x, z] of [[13.05, 6.15], [13.25, 6.7], [13.05, 7.3]]) barrel(k, x, y, z, 1.25);
    for (const [x, z, h] of [[16.8, 12.2, 0], [17.1, 12.7, 0], [16.6, 12.8, 0], [16.85, 12.55, 0.26]]) sack(k, x, y + h, z);
    crate(k, 16.4, y, 14.2, 0.7, -0.2);
    crate(k, 16.9, y, 14.75, 0.5, 0.5);
    coil(k, 17.7, y, 13.6);
    coil(k, 17.9, y, 4.4);

    // Fish stall
    k.push(16.4, y, 17, 0, QUARTER + 0.08);
    k.box(1.7, 0.6, 0.85, 0, 0, 0, WOOD.counter, { bevel: 0.05, skew: 0.02 });
    k.box(1.84, 0.1, 1, 0, 0.58, 0, WOOD.cut, { bevel: 0.03 });
    for (const a of [-1, 1]) {
        k.box(0.11, 1.75, 0.11, a * 0.82, 0, -0.45, PALETTE.timber, { bevel: 0.02 });
        k.box(0.11, 1.42, 0.11, a * 0.82, 0, 0.5, PALETTE.timber, { bevel: 0.02 });
    }
    for (let i = 0; i < 6; i++) k.box(0.33, 0.13, 1.4, (i - 2.5) * 0.33, 1.55, 0.03, i % 2 ? PALETTE.canvas : PALETTE.roofStore, { bevel: 0.04, rx: 0.3, centered: true });
    for (let i = 0; i < 6; i++) k.blob(0.13, -0.65 + i * 0.26, 0.74, 0.12 + (i % 2) * 0.16, [PALETTE.steel, PALETTE.stoneBlue, PALETTE.copper][i % 3], { sx: 0.55, sy: 0.5, sz: 1.5, lumps: 0.05, smooth: true });
    k.pop();
}

function breakwater(k: BuildingKit): void {
    for (let s = 1; s < BREAKWATER.length; s++) {
        const [ax, az] = BREAKWATER[s - 1];
        const [bx, bz] = BREAKWATER[s];
        const length = Math.hypot(bx - ax, bz - az);
        const turn = Math.atan2(-(bz - az), bx - ax);
        const count = Math.ceil(length / 0.95);
        for (let i = 0; i < count; i++) {
            const t = (i + 0.5) / count;
            const [x, z] = [ax + (bx - ax) * t, az + (bz - az) * t];
            const lay = turn + (k.rnd() - 0.5) * 0.16;
            k.box(1.06, 2.9, 1.9, x, SEABED - 0.2, z, PALETTE.stoneBlue, { ry: lay, bevel: 0.12, skew: 0.07, ao: 0.45 });
            k.box(0.98, 0.26, 1.6, x, 0.04 + k.rnd() * 0.05, z, [PALETTE.stone, PALETTE.stoneLight][i % 2], { ry: lay, bevel: 0.08, skew: 0.05, ao: 0.1 });
        }
    }
    // Loose rocks against the open sea, on the outer side and around the light
    const rocks: Vec3[] = [];
    for (const [x, z] of BREAKWATER.slice(1)) for (let i = 0; i < 3; i++) rocks.push([x - 1.1 + i * 0.7 + k.rnd() * 0.3, -0.55, z + 1.05 + k.rnd() * 0.45]);
    for (let i = 0; i < 11; i++) {
        const a = -0.9 + (i / 10) * 3.6;
        rocks.push([LIGHTHOUSE[0] + Math.cos(a) * 1.95, -0.6, LIGHTHOUSE[1] + Math.sin(a) * 1.95]);
    }
    for (const [x, y, z] of rocks) k.blob(0.42 + k.rnd() * 0.26, x, y, z, k.rnd() < 0.5 ? PALETTE.stoneDark : PALETTE.stone, { sy: 0.75, lumps: 0.2 });
}

/** Lamp room of the lighthouse, in town coordinates. The view puts a glowing lamp there. */
export const LAMP: Vec3 = [LIGHTHOUSE[0], 6.15, LIGHTHOUSE[1]];

function lighthouse(k: BuildingKit): void {
    k.push(LIGHTHOUSE[0], 0, LIGHTHOUSE[1]);
    k.cylinder(2, 1.75, 2.85, 0, SEABED, 0, PALETTE.stoneBlue, { sides: 10, ao: 0.5 });
    k.cylinder(1.8, 1.7, 0.3, 0, 0.22, 0, PALETTE.stoneLight, { sides: 10 });

    const bands = 5;
    const radius = (t: number): number => 1.12 - t * 0.38;
    for (let i = 0; i < bands; i++) {
        k.cylinder(radius(i / bands), radius((i + 1) / bands), 1, 0, 0.5 + i, 0, i % 2 ? PALETTE.lightBand : PALETTE.canvas, { sides: 14, ao: i ? 0.05 : 0.25 });
        k.cylinder(radius(i / bands) + 0.02, radius(i / bands) + 0.02, 0.07, 0, 0.47 + i, 0, PALETTE.stoneDark, { sides: 14 });
    }
    const turn = -0.5;
    k.push(0, 0, 0, 0, turn + QUARTER);
    k.push(0, 0.5, 0);
    k.door(0, 1.08, 0, 1.05, PALETTE.doorTeal);
    k.pop();
    k.window(0, 2.35, 0.98, 0, 0.8);
    k.window(0, 4.1, 0.86, 0, 0.7);
    k.pop();
    k.push(0, 0, 0, 0, turn + Math.PI);
    k.window(0, 3.2, 0.92, 0, 0.8);
    k.pop();

    // Gallery and lamp room
    k.cylinder(1.12, 1.18, 0.2, 0, 5.5, 0, PALETTE.timberDark, { sides: 14, cap: WOOD.board });
    for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        k.box(0.07, 0.42, 0.07, Math.cos(a) * 1.08, 5.7, Math.sin(a) * 1.08, PALETTE.timber, { bevel: 0.015 });
        k.box(0.58, 0.07, 0.07, Math.cos(a + 0.26) * 1.05, 6.12, Math.sin(a + 0.26) * 1.05, PALETTE.timber, { ry: -(a + 0.26) + QUARTER, bevel: 0.015 });
    }
    for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        k.box(0.12, 0.95, 0.12, Math.cos(a) * 0.55, 5.7, Math.sin(a) * 0.55, PALETTE.iron, { bevel: 0.02 });
    }
    k.cylinder(0.92, 0.88, 0.12, 0, 6.62, 0, PALETTE.timberDark, { sides: 14 });
    for (let row = 0; row < 3; row++) {
        const count = 12 - row * 3;
        for (let i = 0; i < count; i++) {
            k.push(0, 7.68, 0, 0, (i / count) * Math.PI * 2).push(0, 0, 0, 0.86).push(0, 0, 0.88 - row * 0.36, 0.05);
            k.tile(0.5 - row * 0.05, 0.5, 0.11, PALETTE.roofStore);
            k.pop(3);
        }
    }
    k.cylinder(0.86, 0.02, 0.9, 0, 6.72, 0, PALETTE.timberDark, { sides: 12 });
    k.blob(0.13, 0, 7.72, 0, PALETTE.brass, { smooth: true, lumps: 0 });
    k.pop();
}

/** Two warehouses side by side with their gables and hoists to the sea. Front toward +z. */
function warehouses(k: BuildingKit): void {
    for (const side of [-1, 1]) {
        const tall = side < 0 ? 2.35 : 2.1;
        k.push(side * 1.36, 0, -0.1, 0, QUARTER);
        k.walls(3.7, 2.5, tall, { plaster: side < 0 ? PALETTE.plaster : WOOD.siding });
        k.roof(3.7, 2.5, 1.5, tall, PALETTE.roofStore, { rows: 4, columns: 9, overhang: 0.2, plaster: side < 0 ? PALETTE.plaster : WOOD.siding });
        for (let i = -1; i < 2; i++) k.window(i * 1.1, 0.75, 1.29, 0, 1);
        k.pop();

        k.push(side * 1.36, 0, 1.8);
        // Barn doors, a loading hatch above them and the hoist
        k.box(1.4, 1.5, 0.12, 0, 0.05, 0, PALETTE.timberDark);
        for (const s of [-1, 1]) {
            k.box(0.6, 1.34, 0.1, s * 0.32, 0.1, 0.06, WOOD.cut, { bevel: 0.03 });
            k.box(0.1, 1.4, 0.07, s * 0.32, 0.1, 0.13, PALETTE.timber, { rz: s * 0.42 });
        }
        k.box(0.86, 0.9, 0.1, 0, tall + 0.05, -0.02, PALETTE.timberDark, { bevel: 0.03 });
        k.box(0.66, 0.74, 0.08, 0, tall + 0.12, 0.05, side < 0 ? PALETTE.roofGuild : PALETTE.doorRed, { bevel: 0.02 });
        k.box(0.2, 0.2, 1.3, 0, tall + 1.12, 0.35, PALETTE.timber, { bevel: 0.04 });
        k.cylinder(0.025, 0.025, 1.2, 0, tall + 0.05, 0.86, WOOD.rope, { sides: 5 });
        k.pop();
    }
    sack(k, -1.1, 2.15, 2.68);
    crate(k, 2.75, 0, 1.9, 0.62, 0.2);
    crate(k, 2.7, 0, 1.15, 0.5, -0.2);
    barrel(k, -2.85, 0, 1.7, 1.15);
    barrel(k, -2.8, 0, 1.05, 1.15);
}

/** The harbor master's tower: stone below, a wide room on top that looks out to sea. */
function harborMaster(k: BuildingKit): void {
    const roof = PALETTE.roofStore;
    k.box(2, 0.3, 2, 0, 0, 0, PALETTE.stoneDark, { bevel: 0.08, skew: 0.03 });
    k.box(1.75, 2.1, 1.75, 0, 0.15, 0, PALETTE.stoneLight, { bevel: 0.08, taper: 0.94, skew: 0.03 });
    for (let row = 0; row < 3; row++) {
        for (const s of [-1, 1]) k.box(0.42, 0.3, 0.42, s * 0.72, 0.3 + row * 0.6, 0.72, PALETTE.stone, { bevel: 0.06, skew: 0.03 });
    }
    k.door(0, 0.86, 0, 1.1, PALETTE.roofGuild);
    k.window(0.88, 0.9, 0, QUARTER, 0.95);

    k.box(2.5, 0.2, 2.5, 0, 2.2, 0, PALETTE.timber, { bevel: 0.05, skew: 0.02 });
    k.push(0, 2.38, 0);
    k.walls(2, 2, 1.15, { foot: false, brace: false });
    for (const s of [-0.5, 0.5]) {
        k.window(s, 0.35, 1.03, 0, 1.05);
        k.window(1.03, 0.35, s, QUARTER, 1.05);
        k.window(-1.03, 0.35, s, -QUARTER, 1.05);
    }
    k.pop();
    // Four sides of tiles that meet in a point
    for (let side = 0; side < 4; side++) {
        for (let row = 0; row < 4; row++) {
            const count = 5 - row;
            for (let c = 0; c < count; c++) {
                k.push(0, 5.05, 0, 0, side * QUARTER).push(0, 0, 0, 0.82).push((c - (count - 1) / 2) * 0.5, 0, 1.52 - row * 0.45, 0.06);
                k.tile(0.5, 0.56, 0.13, roof);
                k.pop(3);
            }
        }
    }
    k.cylinder(1.72, 0.02, 1.42, 0, 3.5, 0, PALETTE.roofStoreDark, { sides: 4, ry: Math.PI / 4 });
    flag(k, 0, 4.85, 0, PALETTE.lightBand, 1.5);
    lantern(k, 1.15, 0, 1.15);
}

/** Half a boat on its blocks, with planks and a sawhorse. The keel runs along x. */
function boatyard(k: BuildingKit): void {
    k.push(0.2, 0.34, 0);
    for (let i = 0; i < 4; i++) k.box(0.36, 0.36, 0.7, -1.9 + i * 1.25, -0.34, 0, PALETTE.timberDark, { bevel: 0.05, skew: 0.03 });
    hull(k, { length: 4.4, beam: 1.5, depth: 0.95, sheer: 0.4, planked: 0.55, colors: WOOD.dock });
    // Bare ribs above the planks
    for (let i = 0; i < 8; i++) {
        const x = -1.7 + i * 0.48;
        const half = halfBreadth(x / 2.2) * 0.75;
        for (const s of [-1, 1]) k.box(0.1, 0.72, 0.12, x, 0.42, s * half * 0.93, WOOD.cut, { rx: s * 0.14, bevel: 0.02 });
    }
    k.pop();
    for (let i = 0; i < 5; i++) k.box(2.3, 0.09, 0.3, -0.7 + (i % 2) * 0.12, 0.03 + Math.floor(i / 2) * 0.1, -1.18 + (i % 2) * 0.33, WOOD.cut, { bevel: 0.02, ry: 0.03 * i });
    k.push(1.6, 0, -1.05, 0, 0.4);
    k.box(1.1, 0.12, 0.16, 0, 0.5, 0, WOOD.trim, { bevel: 0.03 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(0.09, 0.56, 0.09, a * 0.4, 0, b * 0.16, WOOD.trim, { rx: -b * 0.3, bevel: 0.02 });
    k.pop();
    barrel(k, 2.4, 0, 0.95);
}

interface HullShape {
    length: number;
    beam: number;
    /** Keel to deck. */
    depth: number;
    /** How much higher the ends are. */
    sheer: number;
    /** Share of the side that has planks. */
    planked?: number;
    colors: readonly string[];
}

/** Half the width at `t` from the stern at -1 to the bow at 1, as a share of the widest place. */
const halfBreadth = (t: number): number => (t > 0 ? Math.sqrt(Math.max(0, 1 - t ** 2.4)) : 0.72 + 0.28 * Math.sqrt(Math.max(0, 1 - Math.abs(t) ** 2.2)));

/** Planked sides, keel at y = 0, bow toward +x. */
function hull(k: BuildingKit, { length, beam, depth, sheer, planked = 1, colors }: HullShape): void {
    const stations = 14;
    const strakes = 5;
    const lift = (t: number): number => sheer * (t > 0 ? t ** 2.2 : Math.abs(t) ** 2.6);
    const at = (t: number, v: number, side: number): Vec3 => [
        (t * length) / 2 + (t > 0.7 ? (t - 0.7) * v * 0.9 : 0),
        v * (depth + lift(t)),
        side * (beam / 2) * halfBreadth(t) * v ** 0.42,
    ];
    for (const side of [-1, 1]) {
        for (let s = 0; s < strakes; s++) {
            const [low, high] = [(s / strakes) * planked, ((s + 1) / strakes) * planked];
            const color = k.tint(colors[s % colors.length], 0.06);
            for (let i = 0; i < stations; i++) {
                const [a, b] = [(i / stations) * 2 - 1, ((i + 1) / stations) * 2 - 1];
                const quad = [at(a, low, side), at(b, low, side), at(b, high, side), at(a, high, side)];
                k.face(quad, scaleRgb(color, 0.9 + 0.2 * (s / strakes)), [((a + b) * length) / 4, depth * 0.7, 0]);
                k.face(quad, scaleRgb(color, 0.62), [((a + b) * length) / 4, depth * 0.7, side * 99]);
            }
        }
        // Rail along the top plank
        for (let i = 0; i < stations; i++) {
            const [p, q] = [at((i / stations) * 2 - 1, planked, side), at(((i + 1) / stations) * 2 - 1, planked, side)];
            const run = Math.hypot(q[0] - p[0], q[2] - p[2]);
            k.box(run + 0.06, 0.13, 0.14, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.05, (p[2] + q[2]) / 2, PALETTE.timber, {
                ry: -Math.atan2(q[2] - p[2], q[0] - p[0]), rz: Math.atan2(q[1] - p[1], run), bevel: 0.03,
            });
        }
    }
    // Flat stern
    const stern: Vec3[] = [];
    for (let s = 0; s <= strakes; s++) stern.push(at(-1, (s / strakes) * planked, 1));
    for (let s = strakes; s > 0; s--) stern.push(at(-1, (s / strakes) * planked, -1));
    k.face(stern, k.tint(colors[0]), [0, depth / 2, 0]);
    k.box(length * 0.96, 0.18, 0.16, 0, -0.12, 0, PALETTE.timberDark, { bevel: 0.04 });
}

function deck(k: BuildingKit, length: number, beam: number, y: number): void {
    const boards = Math.round(length / 0.34);
    for (let i = 0; i < boards; i++) {
        const t = ((i + 0.5) / boards) * 1.9 - 0.95;
        k.box(length * 0.95 / boards - 0.01, 0.08, beam * halfBreadth(t) * 0.86, (t * length) / 2, y, 0, i % 2 ? WOOD.board : WOOD.dock[1], { bevel: 0.01 });
    }
}

/** A square sail with upright stripes. It bellies toward the bow under its yard. */
function sail(k: BuildingKit, x: number, y: number, w: number, h: number, colors: readonly string[]): void {
    k.box(0.13, 0.13, w + 0.5, x, y + h, 0, PALETTE.timberDark, { bevel: 0.03 });
    const [columns, rows] = [7, 6];
    const at = (u: number, v: number): Vec3 => [
        x + 0.1 + Math.sin(v * Math.PI * 0.86) * (0.3 + 0.28 * Math.sin(u * Math.PI)),
        y + h * (1 - v) + (1 - Math.abs(u * 2 - 1)) * 0.16 * v,
        (u - 0.5) * w * (0.9 + 0.1 * v),
    ];
    for (let c = 0; c < columns; c++) {
        const color = k.tint(colors[c % colors.length], 0.03);
        for (let r = 0; r < rows; r++) {
            const [u, uu, v, vv] = [c / columns, (c + 1) / columns, r / rows, (r + 1) / rows];
            const quad = [at(u, v), at(uu, v), at(uu, vv), at(u, vv)];
            const tone = scaleRgb(color, 0.94 + 0.08 * Math.sin(v * Math.PI));
            k.face(quad, tone, [x - 9, y + h / 2, 0]);
            k.face(quad, scaleRgb(tone, 0.9), [x + 9, y + h / 2, 0]);
        }
    }
}

function ropes(k: BuildingKit, from: Vec3, to: Vec3[]): void {
    for (const p of to) {
        const [dx, dy, dz] = [p[0] - from[0], p[1] - from[1], p[2] - from[2]];
        const flat = Math.hypot(dx, dz);
        k.push(from[0], from[1], from[2], 0, Math.atan2(dx, dz)).push(0, 0, 0, Math.atan2(flat, dy));
        k.cylinder(0.022, 0.022, Math.hypot(flat, dy), 0, 0, 0, WOOD.rope, { sides: 4 });
        k.pop(2);
    }
}

/** The big trader: two masts, a raised stern with a cabin, and cargo on deck. Waterline at y = 0. */
function merchant(k: BuildingKit): void {
    k.push(0, -0.75, 0);
    hull(k, { length: 7, beam: 2.3, depth: 1.75, sheer: 0.75, colors: [...WOOD.hull, WOOD.hull[1], PALETTE.roofGuild, WOOD.hull[0]] });
    deck(k, 6.7, 2.2, 1.38);
    // Stern cabin
    k.push(-2.55, 1.45, 0);
    k.box(1.55, 0.95, 1.85, 0, 0, 0, WOOD.board, { bevel: 0.05, skew: 0.02 });
    k.box(1.7, 0.14, 2, 0, 0.93, 0, PALETTE.timber, { bevel: 0.04 });
    for (const z of [-0.5, 0.5]) k.window(-0.79, 0.25, z, -QUARTER, 0.9);
    k.window(0, 0.25, 0.94, 0, 0.9);
    k.door(0.8, 0, QUARTER, 0.72, PALETTE.doorRed);
    for (const s of [-1, 1]) {
        for (let i = 0; i < 4; i++) k.box(0.08, 0.4, 0.08, -0.7 + i * 0.47, 1.05, s * 0.9, PALETTE.timber, { bevel: 0.02 });
        k.box(1.6, 0.08, 0.1, 0, 1.42, s * 0.9, PALETTE.timber, { bevel: 0.02 });
    }
    k.box(0.1, 0.08, 1.85, -0.75, 1.42, 0, PALETTE.timber, { bevel: 0.02 });
    lantern(k, -0.75, 1.05, 0, 0.7);
    k.pop();

    k.cylinder(0.15, 0.09, 6, 0.65, 1.3, 0, PALETTE.timberDark, { sides: 8 });
    k.cylinder(0.12, 0.08, 4.8, -1.3, 1.3, 0, PALETTE.timberDark, { sides: 8 });
    sail(k, 0.7, 3.1, 3, 2.3, [PALETTE.canvas, PALETTE.roofGuild]);
    sail(k, 0.7, 5.75, 2, 1, [PALETTE.canvas]);
    sail(k, -1.25, 3.6, 2.2, 1.7, [PALETTE.canvas, PALETTE.roofGuild]);
    k.cylinder(0.3, 0.26, 0.4, 0.65, 5.55, 0, WOOD.counter, { sides: 9 });
    k.cylinder(0.09, 0.05, 2.1, 3.2, 2.15, 0, PALETTE.timberDark, { sides: 7, rz: -1.1 });
    ropes(k, [0.65, 6.9, 0], [[4.85, 3.05, 0], [0.3, 1.9, 1.05], [0.3, 1.9, -1.05], [1.1, 1.9, 1.02], [1.1, 1.9, -1.02]]);
    ropes(k, [-1.3, 5.8, 0], [[-3.4, 2.8, 0], [-1.6, 1.9, 1.05], [-1.6, 1.9, -1.05], [0.65, 5.4, 0]]);
    flag(k, 0.65, 7.2, 0, PALETTE.lightBand, 0.9);

    crate(k, 1.9, 1.46, 0.3, 0.52, 0.2);
    crate(k, 1.75, 1.46, -0.4, 0.42, 0.6);
    barrel(k, -0.4, 1.46, 0.6);
    barrel(k, -0.75, 1.46, 0.72);
    k.pop();
}

/** A round one-mast coaster. Its sail is rolled up. */
function cog(k: BuildingKit): void {
    k.push(0, -0.55, 0);
    hull(k, { length: 4.7, beam: 1.75, depth: 1.25, sheer: 0.6, colors: WOOD.dock });
    deck(k, 4.5, 1.65, 0.95);
    k.push(-1.6, 1, 0);
    k.box(1.1, 0.5, 1.4, 0, 0, 0, WOOD.board, { bevel: 0.05, skew: 0.02 });
    for (const s of [-1, 1]) k.box(1.1, 0.3, 0.1, 0, 0.48, s * 0.66, PALETTE.timber, { bevel: 0.03 });
    k.pop();
    k.cylinder(0.12, 0.08, 4.4, 0.2, 0.9, 0, PALETTE.timberDark, { sides: 8 });
    k.cylinder(0.06, 0.06, 2.8, 0.32, 4.4, -1.4, PALETTE.timberDark, { sides: 7, rx: QUARTER });
    for (let i = 0; i < 6; i++) k.blob(0.2, 0.32, 4.24, -1.05 + i * 0.42, PALETTE.doorRed, { sx: 0.8, sy: 0.75, sz: 1.25, lumps: 0.08, smooth: true });
    ropes(k, [0.2, 5.1, 0], [[2.45, 1.85, 0], [-2.2, 1.95, 0], [0, 1.4, 0.8], [0, 1.4, -0.8]]);
    barrel(k, 1.2, 1.03, 0.2);
    sack(k, 0.85, 1.03, -0.3);
    k.pop();
}

function rowboat(k: BuildingKit): void {
    k.push(0, -0.22, 0);
    hull(k, { length: 1.9, beam: 0.85, depth: 0.42, sheer: 0.18, colors: WOOD.hull });
    deck(k, 1.7, 0.7, 0.1);
    for (const x of [-0.4, 0.25]) k.box(0.2, 0.06, 0.72, x, 0.28, 0, WOOD.cut, { bevel: 0.02 });
    for (const s of [-1, 1]) k.cylinder(0.025, 0.025, 1.3, -0.65, 0.4, s * 0.16, WOOD.cut, { sides: 5, rz: -QUARTER });
    k.pop();
}

function build(seed: number, draw: (k: BuildingKit) => void): MeshData {
    const k = new BuildingKit(seed);
    draw(k);
    return k.build();
}

/** Everything that stands on the shore and in the water, one mesh in town coordinates. */
export const HARBOR_MESH: MeshData = build(301, (k) => {
    quay(k);
    piers(k);
    crane(k);
    cargo(k);
    breakwater(k);
    lighthouse(k);
});

/** The harbor's houses, keyed by the `model` of their plot in `town-layout.ts`. */
export const HARBOR_HOUSES: Record<string, MeshData> = {
    warehouses: build(302, warehouses),
    harbormaster: build(303, harborMaster),
    boatyard: build(304, boatyard),
};

export const SHIPS = {
    merchant: build(305, merchant),
    cog: build(306, cog),
    rowboat: build(307, rowboat),
};
