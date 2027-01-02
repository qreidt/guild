import { ItemID } from "../../../../../modules/items/id.ts";
import { PALETTE } from "../palette.ts";
import { deer, fox, pheasant, rabbit } from "./animals.ts";
import { BuildingKit } from "./building-kit.ts";
import type { MeshData } from "./mesh-data.ts";
import { antlers, arrow, bow, hide, logs } from "./props.ts";

/**
 * The goods a building can hold, one small shape each, plus the coin and a sack that
 * stands for any item without a shape.
 *
 * The game never loads this file. `IconStudio.vue` draws the shapes into the image
 * files the panels show. To give an item a picture, add its shape here, open
 * `/guild/icons.html` on the dev server, and save.
 */

type Draw = (k: BuildingKit) => void;

const QUARTER = Math.PI / 2;
/** Turns a flat shape toward the camera, which looks from halfway between +x and +z. */
const FRONT = Math.PI / 4;
const C = PALETTE.items;
const { wood: WOOD, steel: STEEL, steelDark: STEEL_DARK, brass: BRASS } = PALETTE;
const BRIGHT = { smooth: true, ao: 0 };
const FLESH = { smooth: true, steady: true, lumps: 0.025, ao: 0.32 };

/** Three stems in a tied bunch. Without a bloom, a leaf tops each stem. */
function bunch(leaf: string, bloom?: string): Draw {
    return (k) => {
        k.push(0, 0, 0, 0, FRONT);
        for (const [x, tilt, height] of [[-0.09, 0.32, 0.72], [0, 0, 0.95], [0.09, -0.32, 0.72]]) {
            k.push(x, 0, 0, 0, 0, tilt);
            k.cylinder(0.035, 0.03, height, 0, 0, 0, C.stem, { sides: 6 });
            for (const [side, y] of [[-1, 0.28], [1, 0.42]]) {
                k.blob(0.15, side * 0.14, y, 0.04, leaf, { sx: 1.25, sy: 0.55, sz: 0.5, smooth: true, lumps: 0.05 });
            }
            if (bloom) {
                for (let i = 0; i < 5; i++) {
                    const a = (i / 5) * Math.PI * 2;
                    k.blob(0.12, Math.cos(a) * 0.13, height + Math.sin(a) * 0.13, 0.03, bloom, { sz: 0.6, smooth: true, lumps: 0.05, ao: 0.2 });
                }
                k.blob(0.08, 0, height, 0.1, C.bloom.heart, { smooth: true, ao: 0.1 });
            } else {
                k.blob(0.16, 0, height, 0.03, leaf, { sy: 1.2, sz: 0.5, smooth: true, lumps: 0.05 });
            }
            k.pop();
        }
        k.box(0.22, 0.1, 0.2, 0, 0.1, 0.02, WOOD.rope, { bevel: 0.03 });
        k.pop();
    };
}

function moss(colors: string[]): Draw {
    const LUMPS = [
        [0, 0.2, 0, 0.3], [0.32, 0.16, 0.12, 0.22], [-0.3, 0.16, 0.1, 0.24], [0.1, 0.14, 0.36, 0.2],
        [-0.12, 0.15, -0.28, 0.22], [0.05, 0.38, 0.03, 0.2], [0.24, 0.15, -0.22, 0.2],
    ];
    return (k) => LUMPS.forEach(([x, y, z, r], i) => k.blob(r, x, y, z, colors[i % colors.length], { lumps: 0.22, ao: 0.4 }));
}

/** Loose faceted lumps: x, y, z, radius and color. */
function lumps(list: [number, number, number, number, string][]): Draw {
    return (k) => list.forEach(([x, y, z, r, hex]) => k.blob(r, x, y, z, hex, { detail: 0, lumps: 0.18 }));
}

function potion(hex: string, tall = 1): Draw {
    return (k) => {
        const neck = 0.74 * tall;
        k.blob(0.42, 0, 0.38 * tall, 0, hex, { sy: tall, smooth: true, lumps: 0, ao: 0.42 });
        k.cylinder(0.3, 0.3, 0.06, 0, 0, 0, hex, { sides: 14 });
        k.cylinder(0.13, 0.13, 0.24, 0, neck, 0, C.bottle, { sides: 12 });
        k.cylinder(0.19, 0.19, 0.07, 0, neck + 0.2, 0, C.bubble, { sides: 12 });
        k.cylinder(0.13, 0.15, 0.15, 0, neck + 0.25, 0, WOOD.board, { sides: 10 });
        k.blob(0.07, -0.05, 0.5 * tall, 0.37, C.bubble, { ...BRIGHT, sy: 1.5, sz: 0.3, lumps: 0 });
    };
}

function jar(body: string, fill: string, lid?: string): Draw {
    return (k) => {
        k.cylinder(0.42, 0.46, 0.36, 0, 0, 0, body, { sides: 14, cap: fill });
        k.cylinder(0.5, 0.5, 0.09, 0, 0.32, 0, body, { sides: 14, cap: fill });
        k.blob(0.36, 0, 0.4, 0, fill, { sy: 0.28, smooth: true, lumps: 0.05, ao: 0.15 });
        if (!lid) return;
        k.push(0.52, 0.02, 0.32, 0, 0, 1.05);
        k.cylinder(0.46, 0.46, 0.08, 0, 0, 0, lid, { sides: 14 });
        k.blob(0.08, 0, 0.11, 0, lid, { smooth: true });
        k.pop();
    };
}

function kelp(k: BuildingKit): void {
    k.push(0, 0, 0, 0, FRONT);
    [[-0.18, -0.22, 0.9], [-0.06, 0.08, 1.15], [0.07, -0.1, 1.05], [0.19, 0.24, 0.85]].forEach(([x, tilt, height], n) => {
        k.push(x, 0, 0, 0, 0, tilt);
        for (let i = 0; i < 4; i++) {
            const side = i % 2 ? 1 : -1;
            k.box(0.2 - 0.02 * i, height / 3.6, 0.07, side * 0.05, (i * height) / 4, 0, C.kelp[n % 3], { bevel: 0.03, rz: side * 0.25 });
        }
        k.pop();
    });
    k.pop();
}

function willowBark(k: BuildingKit): void {
    [[0, 0, 0, 0.1], [0.05, 0.16, 0.1, 0.5], [-0.1, 0.2, -0.12, -0.35]].forEach(([x, y, z, ry], i) => {
        k.push(x, y, z, 0, QUARTER + ry).push(0, 0, -0.6);
        k.tile(0.5, 1.2, 0.22, C.willow[i]);
        k.pop(2);
    });
}

function pineResin(k: BuildingKit): void {
    k.blob(0.36, 0, 0.3, 0, C.resin[0], { sy: 1.05, smooth: true, lumps: 0.05, ao: 0.4 });
    k.blob(0.2, 0.38, 0.17, 0.2, C.resin[1], { smooth: true, lumps: 0.05 });
    k.blob(0.15, -0.3, 0.13, 0.32, C.resin[2], { smooth: true, lumps: 0.05 });
    k.blob(0.07, -0.08, 0.45, 0.27, C.bubble, BRIGHT);
}

function valerianRoot(k: BuildingKit): void {
    k.push(0, 0.5, 0, 0, FRONT);
    for (const [tilt, length] of [[-0.6, 0.62], [-0.22, 0.78], [0.18, 0.75], [0.55, 0.6]]) {
        k.cylinder(0.09, 0.02, length, 0, 0, 0, C.root[0], { sides: 7, rz: Math.PI + tilt });
    }
    k.blob(0.17, 0, 0, 0, C.root[1], { lumps: 0.15 });
    k.cylinder(0.05, 0.04, 0.4, 0, 0.08, 0, C.stem, { sides: 6 });
    for (const [x, y] of [[-0.14, 0.5], [0.02, 0.58], [0.16, 0.5], [0, 0.44]]) {
        k.blob(0.13, x, y, 0.03, C.bloom.valerian, { smooth: true, lumps: 0.1, ao: 0.2 });
    }
    k.pop();
}

function planks(k: BuildingKit): void {
    [[0, 0, 0.05], [0.13, 0.02, -0.1], [0.26, 0, 0.08]].forEach(([y, z, ry], i) => {
        for (const s of [0, 1]) {
            const board = [WOOD.board, WOOD.cut][(i + s) % 2];
            k.box(1.5, 0.12, 0.3, 0, y, z + (s ? 0.17 : -0.17), board, { bevel: 0.02, ry });
        }
    });
}

function ingots(k: BuildingKit): void {
    for (const [y, z] of [[0, -0.28], [0, 0.28], [0.3, 0]]) k.box(1.1, 0.3, 0.5, 0, y, z, STEEL, { taper: 0.8, bevel: 0.05 });
}

function sword(k: BuildingKit): void {
    k.push(0, 0, 0, 0, FRONT).push(0, 0, 0, 0, 0, -0.7);
    k.box(0.22, 1.15, 0.07, 0, 0.4, 0, STEEL, { bevel: 0.03, ao: 0.1 });
    k.box(0.22, 0.22, 0.07, 0, 1.54, 0, STEEL, { taper: 0.15, bevel: 0.01, ao: 0 });
    k.box(0.05, 1.05, 0.09, 0, 0.4, 0, STEEL_DARK, { bevel: 0.01, ao: 0 });
    k.box(0.66, 0.13, 0.17, 0, 0.3, 0, BRASS, { bevel: 0.04 });
    k.cylinder(0.075, 0.07, 0.3, 0, 0.02, 0, PALETTE.timberDark, { sides: 8 });
    k.blob(0.12, 0, -0.03, 0, BRASS, { smooth: true });
    k.pop(2);
}

/** Shorter and broader than the sword, with a longer grip. */
function dagger(k: BuildingKit): void {
    k.push(0, 0, 0, 0, FRONT).push(0, 0, 0, 0, 0, -0.7);
    k.box(0.27, 0.36, 0.08, 0, 0.44, 0, STEEL, { taper: 0.9, bevel: 0.03, ao: 0.1 });
    k.box(0.243, 0.38, 0.08, 0, 0.79, 0, STEEL, { taper: 0.1, bevel: 0.01, ao: 0 });
    k.box(0.05, 0.32, 0.1, 0, 0.44, 0, STEEL_DARK, { bevel: 0.01, ao: 0 });
    k.box(0.52, 0.11, 0.17, 0, 0.35, 0, BRASS, { bevel: 0.04 });
    k.cylinder(0.085, 0.08, 0.35, 0, 0.02, 0, PALETTE.timberDark, { sides: 8 });
    for (const y of [0.08, 0.18, 0.28]) k.cylinder(0.095, 0.095, 0.04, 0, y, 0, WOOD.board, { sides: 8 });
    k.blob(0.12, 0, -0.02, 0, BRASS, { smooth: true });
    k.pop(2);
}

function spear(k: BuildingKit): void {
    k.push(0, 0, 0, 0, FRONT).push(0, 0, 0, 0, 0, -0.7);
    k.cylinder(0.06, 0.055, 1.35, 0, 0, 0, WOOD.board, { sides: 8 });
    k.cylinder(0.085, 0.085, 0.14, 0, 1.26, 0, BRASS, { sides: 8 });
    k.box(0.2, 0.16, 0.08, 0, 1.38, 0, STEEL, { taper: 1.5, bevel: 0.02, ao: 0 });
    k.box(0.3, 0.42, 0.08, 0, 1.52, 0, STEEL, { taper: 0.08, bevel: 0.01, ao: 0 });
    k.box(0.045, 0.4, 0.1, 0, 1.4, 0, STEEL_DARK, { taper: 0.4, bevel: 0.01, ao: 0 });
    for (const y of [0.5, 0.62]) k.cylinder(0.07, 0.07, 0.07, 0, y, 0, PALETTE.timberDark, { sides: 8 });
    k.pop(2);
}

function shield(k: BuildingKit): void {
    k.push(0, 0.6, 0, 0, FRONT).push(0, 0, 0, QUARTER - 0.2);
    k.cylinder(0.6, 0.6, 0.1, 0, 0, 0, STEEL_DARK, { sides: 18 });
    k.cylinder(0.5, 0.5, 0.14, 0, 0, 0, STEEL, { sides: 18 });
    k.cylinder(0.2, 0.14, 0.24, 0, 0, 0, BRASS, { sides: 12 });
    for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        k.blob(0.05, Math.cos(a) * 0.55, 0.12, Math.sin(a) * 0.55, BRASS, { smooth: true });
    }
    k.pop(2);
}

function helmet(k: BuildingKit): void {
    k.push(0, 0, 0, 0, FRONT - 0.35);
    k.cylinder(0.44, 0.44, 0.42, 0, 0, 0, STEEL, { sides: 16 });
    k.blob(0.445, 0, 0.42, 0, STEEL, { smooth: true, lumps: 0, ao: 0.1 });
    k.box(0.46, 0.36, 0.16, 0, -0.01, 0.37, PALETTE.soot, { bevel: 0.04, ao: 0 });
    k.cylinder(0.475, 0.475, 0.1, 0, 0.36, 0, BRASS, { sides: 16 });
    k.box(0.11, 0.42, 0.1, 0, 0.02, 0.45, BRASS, { bevel: 0.03 });
    k.box(0.09, 0.14, 0.7, 0, 0.8, 0, BRASS, { bevel: 0.03, taper: 0.8 });
    k.pop();
}

function plate(k: BuildingKit): void {
    k.push(0, 0, 0, 0, FRONT - 0.3);
    k.box(0.72, 0.34, 0.46, 0, 0, 0, STEEL_DARK, { bevel: 0.08, taper: 1.05 });
    k.box(0.78, 0.6, 0.52, 0, 0.32, 0, STEEL, { bevel: 0.14, taper: 1.12 });
    k.box(0.08, 0.52, 0.06, 0, 0.34, 0.28, BRASS, { bevel: 0.02 });
    k.box(0.8, 0.09, 0.54, 0, 0.27, 0, BRASS, { bevel: 0.03 });
    k.cylinder(0.2, 0.24, 0.08, 0, 0.88, 0, BRASS, { sides: 12, cap: PALETTE.soot });
    for (const s of [-1, 1]) {
        k.blob(0.25, s * 0.5, 0.76, 0, STEEL, { sy: 0.8, smooth: true, lumps: 0 });
        k.blob(0.2, s * 0.56, 0.6, 0, STEEL_DARK, { sy: 0.75, smooth: true, lumps: 0 });
    }
    k.pop();
}

function mail(k: BuildingKit): void {
    k.push(0, 0, 0, 0, FRONT - 0.3);
    k.box(0.8, 0.98, 0.4, 0, 0, 0, STEEL_DARK, { bevel: 0.08, taper: 0.9 });
    for (const s of [-1, 1]) k.box(0.3, 0.52, 0.34, s * 0.5, 0.46, 0, STEEL_DARK, { bevel: 0.07, rz: s * 0.5 });
    // Rings, each row shifted half a step from the one below.
    for (let row = 0; row < 7; row++) {
        for (let i = 0; i < 6 - (row % 2); i++) {
            const x = (i - (5 - (row % 2)) / 2) * 0.12;
            k.box(0.085, 0.085, 0.05, x, 0.12 + row * 0.115, 0.2 - row * 0.004, STEEL, { bevel: 0.03, rz: FRONT, ao: 0 });
        }
    }
    k.box(0.84, 0.09, 0.44, 0, 0, 0, BRASS, { bevel: 0.03 });
    k.cylinder(0.18, 0.2, 0.08, 0, 0.95, 0, BRASS, { sides: 12, cap: PALETTE.soot });
    k.pop();
}

/** The colors of a piece of armor. */
interface Gear {
    main: string;
    dark: string;
    trim: string;
}
const IRON_GEAR: Gear = { main: STEEL, dark: STEEL_DARK, trim: BRASS };
const LEATHER_GEAR: Gear = { main: C.leather[0], dark: C.leather[1], trim: C.leather[2] };

function pants(k: BuildingKit, { main, dark, trim }: Gear = IRON_GEAR): void {
    k.push(0, 0, 0, 0, FRONT - 0.3);
    for (const s of [-1, 1]) {
        k.box(0.32, 0.8, 0.36, s * 0.22, 0, 0, dark, { bevel: 0.06, taper: 1.12 });
        k.blob(0.17, s * 0.22, 0.4, 0.17, main, { sz: 0.6, smooth: true, lumps: 0, ao: 0.15 });
        k.box(0.36, 0.09, 0.4, s * 0.22, 0, 0, main, { bevel: 0.03 });
    }
    k.box(0.84, 0.3, 0.44, 0, 0.72, 0, main, { bevel: 0.07 });
    k.box(0.88, 0.12, 0.48, 0, 0.92, 0, PALETTE.timberDark, { bevel: 0.03 });
    k.box(0.2, 0.17, 0.08, 0, 0.895, 0.24, trim, { bevel: 0.03 });
    k.pop();
}

function boots(k: BuildingKit, { main, dark, trim }: Gear = IRON_GEAR): void {
    k.push(0, 0, 0, 0, 0.35);
    for (const [x, z] of [[-0.24, -0.12], [0.24, 0.1]]) {
        k.push(x, 0, z);
        k.box(0.3, 0.09, 0.72, 0, 0, 0.14, PALETTE.timberDark, { bevel: 0.03 });
        k.box(0.3, 0.26, 0.68, 0, 0.07, 0.14, main, { bevel: 0.09 });
        k.box(0.3, 0.6, 0.34, 0, 0.2, -0.04, dark, { bevel: 0.07, taper: 1.08 });
        k.box(0.36, 0.13, 0.4, 0, 0.74, -0.04, trim, { bevel: 0.04 });
        k.pop();
    }
    k.pop();
}

function gauntlet(k: BuildingKit, { main, dark, trim }: Gear = IRON_GEAR): void {
    k.push(0, 0, 0, 0, FRONT - 0.25);
    k.cylinder(0.36, 0.23, 0.42, 0, 0, 0, main, { sides: 12, cap: PALETTE.soot });
    k.cylinder(0.385, 0.375, 0.08, 0, 0, 0, trim, { sides: 12 });
    k.box(0.5, 0.38, 0.26, 0, 0.42, 0, dark, { bevel: 0.07, taper: 1.05 });
    k.box(0.4, 0.2, 0.08, 0, 0.5, 0.13, main, { bevel: 0.03 });
    [0.28, 0.36, 0.33, 0.24].forEach((length, i) => {
        const x = (i - 1.5) * 0.13;
        k.box(0.115, length * 0.6, 0.17, x, 0.78, 0, main, { bevel: 0.03 });
        k.box(0.1, length * 0.55, 0.14, x, 0.78 + length * 0.58, 0, dark, { bevel: 0.03 });
    });
    k.box(0.13, 0.34, 0.17, 0.27, 0.48, 0.02, main, { bevel: 0.04, rz: -0.6 });
    k.pop();
}

function coughSyrup(k: BuildingKit): void {
    k.push(0, 0, 0, 0, FRONT);
    k.box(0.62, 0.8, 0.42, 0, 0, 0, C.syrup[0], { bevel: 0.1 });
    k.box(0.48, 0.36, 0.03, 0, 0.2, 0.215, PALETTE.paper[1], { bevel: 0.01, ao: 0.05 });
    k.box(0.2, 0.06, 0.02, 0, 0.35, 0.235, PALETTE.doorRed, { bevel: 0.005, ao: 0 });
    k.cylinder(0.14, 0.13, 0.18, 0, 0.8, 0, C.syrup[1], { sides: 12 });
    k.cylinder(0.17, 0.17, 0.16, 0, 0.95, 0, WOOD.board, { sides: 12 });
    k.pop();
}

function soap(k: BuildingKit): void {
    k.box(1, 0.34, 0.62, 0, 0, 0, C.soap[0], { bevel: 0.12, ao: 0.25 });
    k.box(0.6, 0.05, 0.3, 0, 0.33, 0, C.soap[1], { bevel: 0.02, ao: 0 });
    for (const [x, y, z, r] of [[0.42, 0.42, 0.1, 0.13], [0.25, 0.45, 0.3, 0.09], [0.55, 0.25, 0.36, 0.1]]) {
        k.blob(r, x, y, z, C.bubble, { smooth: true, lumps: 0, ao: 0.12 });
    }
}

function tea(k: BuildingKit): void {
    k.cylinder(0.5, 0.56, 0.06, 0, 0, 0, PALETTE.plasterDark, { sides: 18 });
    k.cylinder(0.26, 0.42, 0.46, 0, 0.06, 0, PALETTE.plaster, { sides: 16, cap: C.tea });
    k.push(0, 0, 0, 0, FRONT);
    k.box(0.09, 0.28, 0.1, 0.5, 0.16, 0, PALETTE.plaster, { bevel: 0.03 });
    for (const y of [0.14, 0.38]) k.box(0.16, 0.08, 0.1, 0.42, y, 0, PALETTE.plaster, { bevel: 0.03 });
    k.pop();
}

function bandage(k: BuildingKit): void {
    k.push(-0.36, 0.34, 0, 0, 0, -QUARTER);
    k.cylinder(0.34, 0.34, 0.72, 0, 0, 0, C.linen[0], { sides: 16, cap: C.linen[1] });
    k.cylinder(0.352, 0.352, 0.2, 0, 0.26, 0, C.sphagnum[1], { sides: 16 });
    k.cylinder(0.1, 0.1, 0.74, 0, -0.01, 0, C.linen[2], { sides: 10 });
    k.pop();
    k.box(0.72, 0.04, 0.5, 0, 0, 0.4, C.linen[0], { bevel: 0.01 });
}

function meat(k: BuildingKit): void {
    const { red, cut, fat } = PALETTE.animals.meat;
    k.push(0, 0.36, 0, 0, FRONT, 0.35);
    k.blob(0.34, 0.12, 0, 0, red, { ...FLESH, sx: 1.3, sz: 0.7 });
    k.blob(0.27, 0.2, 0.03, 0.12, cut, { ...FLESH, sx: 1.25, sz: 0.6 });
    k.blob(0.3, 0.1, -0.14, 0.02, fat, { ...FLESH, sx: 1.3, sy: 0.6, sz: 0.7 });
    k.stick([-0.2, 0, 0], [-0.62, 0, 0], 0.085, 0.07, PALETTE.bone);
    for (const s of [-1, 1]) k.blob(0.1, -0.66, s * 0.07, 0, PALETTE.bone, FLESH);
    k.pop();
}

/** A hide with its skin side up. The tail is for a fox. */
function pelt([fur, skin]: string[], tail?: string): Draw {
    return (k) => {
        k.push(0, 0.62, 0, -0.35, FRONT);
        hide(k, fur, 1.15);
        k.push(0, 0, 0.04);
        hide(k, skin, 0.82);
        k.pop();
        if (tail) {
            k.blob(0.13, 0, -0.6, 0, fur, { ...FLESH, sy: 1.9, sz: 0.5 });
            k.blob(0.1, 0, -0.81, 0.01, tail, { ...FLESH, sy: 1.3, sz: 0.55 });
        }
        k.pop();
    };
}

function feathers(k: BuildingKit): void {
    k.push(0, 0, 0, 0, FRONT);
    PALETTE.animals.feathers.forEach(([vane, tip], i) => {
        k.push(0, 0, 0, 0, 0, (1 - i) * 0.45);
        k.stick([0, 0, 0], [0, 1, 0], 0.022, 0.012, PALETTE.bone, 6);
        k.blob(0.15, 0, 0.66, 0, vane, { ...FLESH, sy: 2.4, sz: 0.2 });
        k.blob(0.1, 0, 0.92, 0.01, tip, { ...FLESH, sy: 1.3, sz: 0.28 });
        k.pop();
    });
    k.box(0.16, 0.1, 0.14, 0, 0.06, 0, WOOD.rope, { bevel: 0.03 });
    k.pop();
}

function antler(k: BuildingKit): void {
    k.push(0, 0.02, 0, 0, FRONT);
    antlers(k, 0, 0, 0, 1.3);
    k.box(0.34, 0.12, 0.2, 0, -0.06, 0, PALETTE.timberDark, { bevel: 0.04 });
    k.pop();
}

/** A rolled hide on a flat one, tied with a cord. */
function leather(k: BuildingKit): void {
    const [light, dark, seam] = C.leather;
    k.push(0, 0, 0, 0, FRONT - 0.25);
    k.box(1.15, 0.07, 0.8, 0, 0, 0.1, dark, { bevel: 0.02, skew: 0.04 });
    k.box(1.05, 0.06, 0.72, 0.03, 0.065, 0.08, light, { bevel: 0.02, skew: 0.04 });
    k.cylinder(0.23, 0.23, 1.1, -0.55, 0.34, -0.08, light, { sides: 14, rz: -QUARTER, cap: dark });
    k.cylinder(0.1, 0.1, 1.13, -0.565, 0.34, -0.08, dark, { sides: 10, rz: -QUARTER, cap: light });
    for (const x of [-0.3, 0.24]) k.cylinder(0.245, 0.245, 0.06, x, 0.34, -0.08, seam, { sides: 14, rz: -QUARTER });
    k.pop();
}

function leatherCap(k: BuildingKit): void {
    const { main, dark, trim } = LEATHER_GEAR;
    k.push(0, 0, 0, 0, FRONT - 0.35);
    k.cylinder(0.44, 0.44, 0.2, 0, 0.3, 0, main, { sides: 16 });
    k.blob(0.445, 0, 0.5, 0, main, { sy: 0.9, smooth: true, lumps: 0, ao: 0.1 });
    k.cylinder(0.47, 0.47, 0.1, 0, 0.28, 0, dark, { sides: 16 });
    k.blob(0.09, 0, 0.91, 0, dark, { sy: 0.6, smooth: true, lumps: 0 });
    k.box(0.42, 0.34, 0.1, 0, 0.3, 0.42, dark, { bevel: 0.04, taper: 0.8, rx: -0.15 });
    for (const s of [-1, 1]) {
        k.box(0.1, 0.42, 0.34, s * 0.42, -0.06, 0, main, { bevel: 0.04 });
        k.blob(0.05, s * 0.48, 0.24, 0, trim, BRIGHT);
    }
    k.pop();
}

function leatherVest(k: BuildingKit): void {
    const { main, dark, trim } = LEATHER_GEAR;
    k.push(0, 0, 0, 0, FRONT - 0.3);
    k.box(0.8, 0.98, 0.44, 0, 0, 0, main, { bevel: 0.1, taper: 0.95 });
    k.box(0.84, 0.13, 0.48, 0, 0.3, 0, dark, { bevel: 0.03 });
    k.box(0.17, 0.17, 0.07, 0, 0.28, 0.24, BRASS, { bevel: 0.03 });
    for (const s of [-1, 1]) k.box(0.34, 0.16, 0.46, s * 0.42, 0.8, 0, dark, { bevel: 0.05, rz: s * -0.35 });
    // Laces down the front.
    for (let i = 0; i < 4; i++) {
        for (const s of [-1, 1]) k.box(0.2, 0.035, 0.03, 0, 0.5 + i * 0.1, 0.225, trim, { bevel: 0.01, rz: s * 0.45, ao: 0 });
    }
    k.cylinder(0.18, 0.2, 0.06, 0, 0.95, 0, dark, { sides: 12, cap: PALETTE.soot });
    k.pop();
}

function woodBow(k: BuildingKit): void {
    k.push(-0.28, 0, 0, 0, FRONT).push(0, 0, 0, 0, 0, -0.35);
    bow(k, 1.5, WOOD.board, C.leather[1], 0.07);
    k.pop(2);
}

/** A darker bow with antler at the grip and at both tips. */
function reinforcedBow(k: BuildingKit): void {
    k.push(-0.28, 0, 0, 0, FRONT).push(0, 0, 0, 0, 0, -0.35);
    bow(k, 1.5, WOOD.bark, PALETTE.bone, 0.08);
    for (const y of [0.02, 1.48]) k.blob(0.075, 0.075, y, 0, PALETTE.bone, { ...BRIGHT, sy: 1.6, lumps: 0 });
    for (const y of [0.44, 1.06]) k.cylinder(0.088, 0.088, 0.07, 0.4, y, 0, BRASS, { sides: 8 });
    k.pop(2);
}

function arrows(k: BuildingKit): void {
    k.push(0, 0, 0, 0, FRONT);
    PALETTE.animals.feathers.forEach(([vane], i) => {
        // They cross where the cord holds them.
        k.push(0, 0.55, i * 0.05 - 0.05, 0, 0, (1 - i) * 0.42).push(0, -0.55, 0);
        arrow(k, 0.95, vane, 1.25);
        k.pop(2);
    });
    k.box(0.17, 0.12, 0.2, 0, 0.5, 0, WOOD.rope, { bevel: 0.03 });
    k.pop();
}

function sack(k: BuildingKit): void {
    k.blob(0.5, 0, 0.42, 0, C.sack[0], { sy: 0.86, smooth: true, lumps: 0.07, ao: 0.45 });
    k.cylinder(0.24, 0.17, 0.16, 0, 0.76, 0, C.sack[1], { sides: 10 });
    k.cylinder(0.19, 0.19, 0.08, 0, 0.88, 0, WOOD.rope, { sides: 10 });
    k.cylinder(0.16, 0.3, 0.2, 0, 0.94, 0, C.sack[0], { sides: 10, cap: C.sack[1] });
}

function coin(k: BuildingKit): void {
    k.push(0, 0.5, 0, 0, FRONT).push(0, 0, 0, QUARTER - 0.12);
    k.cylinder(0.5, 0.5, 0.14, 0, 0, 0, C.coin.rim, { sides: 24, cap: C.coin.edge });
    k.cylinder(0.36, 0.36, 0.18, 0, 0, 0, C.coin.face, { sides: 24, cap: C.coin.shine });
    k.pop(2);
}

function build(draw: Draw): MeshData {
    const k = new BuildingKit(7);
    draw(k);
    return k.build();
}

const DRAWINGS: Partial<Record<ItemID, Draw>> = {
    [ItemID.Lumber]: (k) => logs(k, 0, 0, 2, 1.5, 0.1),
    [ItemID.WoodPlank]: planks,
    [ItemID.IronOre]: lumps([
        [0, 0.32, 0, 0.44, PALETTE.ore[0]], [0.42, 0.2, 0.24, 0.27, PALETTE.ore[1]], [-0.36, 0.17, 0.34, 0.24, PALETTE.stoneBlue],
    ]),
    [ItemID.IronIngot]: ingots,

    [ItemID.IronSword]: sword,
    [ItemID.IronSpear]: spear,
    [ItemID.IronDagger]: dagger,
    [ItemID.IronShield]: shield,
    [ItemID.IronHelmet]: helmet,
    [ItemID.IronPlate]: plate,
    [ItemID.IronMail]: mail,
    [ItemID.IronPants]: pants,
    [ItemID.IronBoots]: boots,
    [ItemID.IronGauntlet]: gauntlet,

    [ItemID.LeatherHelmet]: leatherCap,
    [ItemID.LeatherChest]: leatherVest,
    [ItemID.LeatherPants]: (k) => pants(k, LEATHER_GEAR),
    [ItemID.LeatherBoots]: (k) => boots(k, LEATHER_GEAR),
    [ItemID.LeatherGlove]: (k) => gauntlet(k, LEATHER_GEAR),
    [ItemID.WoodBow]: woodBow,
    [ItemID.ReinforcedWoodBow]: reinforcedBow,

    [ItemID.Bloodroot]: bunch(C.herbLeaf.bloodroot, C.bloom.bloodroot),
    [ItemID.Manabloom]: bunch(C.herbLeaf.manabloom, C.bloom.manabloom),
    [ItemID.Mint]: bunch(C.herbLeaf.mint),
    [ItemID.Kelp]: kelp,
    [ItemID.CarrageenMoss]: moss(C.carrageen),
    [ItemID.SphagnumMoss]: moss(C.sphagnum),
    [ItemID.WillowBark]: willowBark,
    [ItemID.PineResin]: pineResin,
    [ItemID.ValerianRoot]: valerianRoot,
    [ItemID.Sulfur]: lumps([
        [0, 0.26, 0, 0.37, C.sulfur[0]], [0.36, 0.18, 0.18, 0.25, C.sulfur[1]],
        [-0.3, 0.16, 0.26, 0.22, C.sulfur[2]], [0.1, 0.12, 0.44, 0.16, C.sulfur[1]],
    ]),

    [ItemID.Rabbit]: rabbit,
    [ItemID.Pheasant]: pheasant,
    [ItemID.Fox]: fox,
    [ItemID.Deer]: deer,
    [ItemID.Meat]: meat,
    [ItemID.RabbitPelt]: pelt(PALETTE.animals.pelts.rabbit),
    [ItemID.FoxPelt]: pelt(PALETTE.animals.pelts.fox, PALETTE.animals.fox.belly),
    [ItemID.DeerPelt]: pelt(PALETTE.animals.pelts.deer),
    [ItemID.Feather]: feathers,
    [ItemID.Antler]: antler,
    [ItemID.Leather]: leather,
    [ItemID.Arrow]: arrows,

    [ItemID.HealthPotion]: potion(C.potion.health),
    [ItemID.ManaPotion]: potion(C.potion.mana),
    [ItemID.SleepingDraught]: potion(C.potion.sleep, 1.18),
    [ItemID.CoughSyrup]: coughSyrup,
    [ItemID.KelpSoap]: soap,
    [ItemID.WillowBarkTea]: tea,
    [ItemID.MossBandage]: bandage,
    [ItemID.PineBalm]: jar(WOOD.barrel, C.balm, WOOD.board),
    [ItemID.SulfurOintment]: jar(PALETTE.plaster, C.sulfur[0]),
};

export const ITEM_SHAPES: Readonly<Record<string, MeshData>> = Object.fromEntries(
    Object.entries(DRAWINGS).map(([id, draw]) => [id, build(draw)]),
);

export const COIN: MeshData = build(coin);
export const SACK: MeshData = build(sack);
