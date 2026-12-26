import { PIERS, QUAY, QUAY_EDGE } from "../harbor.ts";
import { PALETTE } from "../palette.ts";
import { BuildingKit } from "./building-kit.ts";
import type { MeshData } from "./mesh-data.ts";
import { barrel, bollard, coil, crate, lantern, sack } from "./props.ts";

/**
 * The harbor: quay, piers, crane and cargo, in town coordinates.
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
});
