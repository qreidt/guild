import { PALETTE } from "../palette.ts";
import type { BuildingKit } from "./building-kit.ts";
import type { Vec3 } from "./kit.ts";
import { arrow, barrel, bow, hide, hideFrame, posts } from "./props.ts";

/** The Tannery and the Fletcher. Both stand in town and have a yard full of work at the front. */

const QUARTER = Math.PI / 2;
const { wood: WOOD, animals: ANIMALS, items: ITEMS } = PALETTE;

/** Where the smoke leaves each chimney. */
export const TANNERY_SMOKE: Vec3 = [-2.05, 3.75, -1.5];
export const FLETCHER_SMOKE: Vec3 = [1.05, 3.85, -1.35];

/** A house with an open shed where hides hang, and round vats to soak them in. */
export function tannery(k: BuildingKit): void {
    const roof = PALETTE.roofTannery;
    k.push(-1.1, 0, -1.05);
    k.walls(2.5, 2.3, 1.7, { plaster: PALETTE.plasterDark });
    k.roof(2.5, 2.3, 1.45, 1.7, roof, { rows: 4, columns: 7, overhang: 0.26 });
    k.door(-0.5, 1.2, 0, 1.2, PALETTE.timberDark);
    k.window(0.55, 0.6, 1.19, 0, 1.15);
    k.window(-1.29, 0.6, 0, -QUARTER, 1.1);
    k.pop();
    k.chimney(-2.05, 2, -1.5, 1.6, 1.3);

    // The drying shed
    k.push(1.45, 0, -1.15);
    for (const z of [-0.85, 0.95]) posts(k, 0.18, 1.75, 0, 1.05, z);
    k.roof(2.3, 2, 0.75, 1.72, roof, { rows: 3, columns: 6, overhang: 0.2, plaster: WOOD.siding });
    for (const [z, hides] of [[0.95, [ANIMALS.pelts.deer[0], ANIMALS.pelts.rabbit[1], ITEMS.leather[0]]], [-0.1, [ITEMS.leather[1], ANIMALS.pelts.deer[1]]]] as const) {
        k.cylinder(0.045, 0.045, 2.2, -1.1, 1.5, z, PALETTE.timber, { sides: 7, rz: -QUARTER });
        hides.forEach((hex, i) => {
            k.push((i - (hides.length - 1) / 2) * 0.68, 1.02, z + 0.06);
            hide(k, hex, 0.78);
            k.pop();
        });
    }
    k.pop();

    // The vats
    const VATS = [[-1.75, 1.35], [-0.5, 1.75], [-1.6, 2.5]];
    VATS.forEach(([x, z], i) => {
        k.cylinder(0.62, 0.58, 0.4, x, 0, z, WOOD.barrel, { sides: 12, cap: ITEMS.tan[i] });
        k.cylinder(0.64, 0.64, 0.09, x, 0.16, z, PALETTE.stoneDark, { sides: 12 });
        k.cylinder(0.5, 0.5, 0.02, x, 0.4, z, ITEMS.tan[i], { sides: 12, ao: 0 });
    });
    // A pole to stir with, and a hide over the edge of a vat.
    k.stick([-0.65, 0.3, 1.65], [0.05, 1.5, 1.5], 0.04, 0.035, PALETTE.timber);
    k.box(0.4, 0.06, 0.5, -1.22, 0.38, 2.45, ANIMALS.pelts.deer[1], { bevel: 0.02, rz: -0.25 });

    hideFrame(k, 1.15, 1.75, 0.25, 0.95, ITEMS.leather[0]);
    hideFrame(k, 2.35, 1.35, 0.5, 0.95, ANIMALS.pelts.rabbit[1]);
    barrel(k, 0.25, 0, 0.45, 1.1);
    barrel(k, 2.45, 0, 2.45);
}

/** A tall, narrow house with bows along its front, and a target to shoot at. */
export function fletcher(k: BuildingKit): void {
    const roof = PALETTE.roofFletcher;
    k.push(0.15, 0, -0.85);
    k.walls(2.7, 2.1, 1.75);
    k.roof(2.7, 2.1, 1.65, 1.75, roof, { rows: 4, columns: 7, overhang: 0.28 });
    k.door(-0.75, 1.1, 0, 1.2, PALETTE.doorTeal);
    k.window(1.39, 0.6, 0, QUARTER, 1.1);
    k.pop();
    k.chimney(1.05, 2.1, -1.35, 1.6, 1.25);

    // A bench under a lean-to, with bows on the wall behind it
    k.push(0.95, 1.95, 0.72, 0.42);
    k.box(1.7, 0.09, 1.35, 0, -0.05, 0.1, PALETTE.timberDark, { bevel: 0.02, centered: true });
    for (let row = 1; row >= 0; row--) {
        for (let i = 0; i < 4; i++) {
            k.push((i - 1.5) * 0.42, 0.02, -0.58 + row * 0.62, 0.06);
            k.tile(0.41, 0.72, 0.12, roof);
            k.pop();
        }
    }
    k.pop();
    posts(k, 0.14, 1.5, 0.95, 0.74, 1.28);
    k.box(1.3, 0.1, 0.5, 0.95, 0.52, 0.95, WOOD.cut, { bevel: 0.03 });
    for (const s of [-1, 1]) k.box(0.1, 0.52, 0.4, 0.95 + s * 0.5, 0, 0.95, WOOD.counter, { bevel: 0.02 });
    for (const [x, wood] of [[0.5, WOOD.board], [1, WOOD.bark], [1.4, WOOD.cut]] as const) {
        k.push(x - 0.1, 0.62, 0.3);
        bow(k, 0.95, wood, ITEMS.leather[1], 0.04);
        k.pop();
    }

    // Staves that lean on the wall, and a barrel of arrows
    for (let i = 0; i < 5; i++) k.stick([-1.75 - (i % 2) * 0.12, 0, -1.4 + i * 0.28], [-1.24, 1.55, -1.35 + i * 0.26], 0.05, 0.04, WOOD.log[i % 3]);
    barrel(k, 2.2, 0, 1.15, 1.2);
    for (const [x, z, tilt, vane] of [[-0.1, 0, 0.16, 0], [0.08, 0.08, -0.14, 1], [0.02, -0.1, 0.03, 2], [0.12, -0.04, -0.24, 2]]) {
        k.push(2.2 + x, 0.35, 1.15 + z, 0, 0, tilt);
        arrow(k, 0.95, [PALETTE.awnings[0], PALETTE.brass, PALETTE.snow][vane]);
        k.pop();
    }

    // The target: rings on a round of straw, with two arrows in it
    k.push(-1.1, 0, 1.6, 0, 0.45);
    for (const s of [-1, 1]) k.stick([s * 0.6, 0, 0.12], [s * 0.18, 1.75, -0.12], 0.06, 0.05, PALETTE.timber);
    k.stick([0, 0, -0.85], [0, 1.55, -0.14], 0.06, 0.05, PALETTE.timberDark);
    k.push(0, 0.95, 0.06, QUARTER - 0.14);
    const RINGS = [[0.66, 0.2, PALETTE.folk.straw], [0.56, 0.23, PALETTE.canvas], [0.4, 0.25, PALETTE.awnings[0]], [0.24, 0.27, PALETTE.canvas], [0.11, 0.29, PALETTE.awnings[0]]] as const;
    for (const [r, h, hex] of RINGS) k.cylinder(r, r, h, 0, 0, 0, hex, { sides: 18, ao: 0.1 });
    for (const [x, z, tilt] of [[0.06, 0.05, 0.1], [-0.22, -0.18, -0.12]]) {
        k.push(x, 0.2, z, 0.08, 0, tilt);
        arrow(k, 0.85, PALETTE.snow);
        k.pop();
    }
    k.pop(2);
}
