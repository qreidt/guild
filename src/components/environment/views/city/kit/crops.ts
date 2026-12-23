import { mulberry32 } from "../../../../../modules/random/random.ts";
import { PALETTE } from "../palette.ts";
import { FIELDS } from "../town-layout.ts";
import { Kit } from "./kit.ts";
import type { MeshData } from "./mesh-data.ts";

/**
 * The farm fields as one mesh: square plots of soil, each with a crop at a fixed
 * stage. The stages are decoration. They do not follow the game's tick.
 */

export const CROPS = ["wheat", "pumpkin", "cabbage"] as const;
export type Crop = (typeof CROPS)[number];

/** 0 is bare soil, 1 sprouts, 2 half grown, 3 ripe. */
export type Stage = 0 | 1 | 2 | 3;

export interface CropPlot {
    x: number;
    z: number;
    crop: Crop;
    stage: Stage;
}

export const PLOT_SIZE = 2;
const TOP = 0.1; // where plants meet the soil
const FURROWS = [-0.6, 0, 0.6];
const COLORS = PALETTE.crops;

function layPlots(): CropPlot[] {
    const rnd = mulberry32(8);
    const out: CropPlot[] = [];
    FIELDS.forEach((field, f) => {
        const columns = Math.floor(field.w / PLOT_SIZE);
        const rows = Math.floor(field.d / PLOT_SIZE);
        for (let i = 0; i < columns; i++) {
            // One block per crop, in a different order in each field.
            const block = Math.floor((i * CROPS.length) / columns);
            for (let j = 0; j < rows; j++) {
                // The far rows are ripest, and a few plots lie bare.
                const ripeness = 3 - Math.floor((j * 0.8 + rnd() * 1.3) / 1.25);
                const stage = rnd() < 0.06 ? 0 : (Math.min(3, Math.max(1, ripeness)) as Stage);
                out.push({
                    x: field.x + (i - (columns - 1) / 2) * PLOT_SIZE,
                    z: field.z + (j - (rows - 1) / 2) * PLOT_SIZE,
                    crop: CROPS[(block + f) % CROPS.length],
                    stage,
                });
            }
        }
    });
    return out;
}

function soil(k: Kit): void {
    k.box(1.92, 0.2, 1.92, 0, -0.04, 0, PALETTE.soil, { bevel: 0.07, skew: 0.04 });
    for (const z of FURROWS) k.cylinder(0.24, 0.24, 1.82, -0.91, TOP, z, PALETTE.soilLight, { sides: 8, rz: -Math.PI / 2 });
}

function sprout(k: Kit, x: number, z: number): void {
    for (const s of [-1, 1]) k.box(0.13, 0.05, 0.3, x, 0.3, z + s * 0.12, COLORS.sprout, { bevel: 0.02, rx: s * -0.6 });
}

function cabbage(k: Kit, x: number, z: number, s: number): void {
    for (let i = 0; i < 5; i++) {
        const a = i * 1.257;
        k.blob(0.15 * s, x + Math.cos(a) * 0.14 * s, 0.28, z + Math.sin(a) * 0.14 * s, COLORS.leaf, { sy: 0.6, detail: 0 });
    }
    k.blob(0.17 * s, x, 0.36, z, COLORS.cabbage, { smooth: true, lumps: 0.05 });
}

function pumpkin(k: Kit, x: number, z: number, s: number): void {
    for (let i = 0; i < 5; i++) {
        const a = i * 1.257;
        k.blob(0.17 * s, x + Math.cos(a) * 0.1 * s, 0.33, z + Math.sin(a) * 0.1 * s, COLORS.pumpkin, { sy: 0.9, smooth: true, lumps: 0.03 });
    }
    k.box(0.06, 0.14, 0.06, x, 0.46, z, COLORS.stalk, { bevel: 0.01 });
    for (const side of [-1, 1]) k.box(0.2, 0.04, 0.26, x + side * 0.3, 0.24, z + 0.1, COLORS.vine, { bevel: 0.02, rz: side * 0.3 });
}

/** Four thick blocks of stalks. Ripe wheat has a few ears standing out of the top. */
function wheat(k: Kit, ripe: boolean): void {
    const height = ripe ? 0.98 : 0.62;
    const color = ripe ? COLORS.wheat : COLORS.wheatYoung;
    for (const x of [-0.47, 0.47]) {
        for (const z of [-0.47, 0.47]) k.box(0.92, height, 0.92, x, TOP, z, color, { bevel: 0.09, skew: 0.05, taper: 0.97, ao: 0.32 });
    }
    if (!ripe) return;
    for (let i = 0; i < 7; i++) {
        const x = (k.rnd() - 0.5) * 1.5;
        const z = (k.rnd() - 0.5) * 1.5;
        k.cylinder(0.05, 0.1, 0.2, x, 1.02, z, COLORS.ear, { sides: 5 });
        k.cylinder(0.1, 0.01, 0.28, x, 1.22, z, COLORS.ear, { sides: 5 });
    }
}

function grid(spots: number[], plant: (x: number, z: number) => void): void {
    for (const x of spots) for (const z of spots) plant(x, z);
}

function plot(k: Kit, { x, z, crop, stage }: CropPlot): void {
    k.push(x, 0, z);
    soil(k);
    const size = stage === 3 ? 1.25 : 0.8;
    const sway = (): number => (k.rnd() - 0.5) * 0.1;
    if (stage === 1) grid(FURROWS, (px, pz) => sprout(k, px, pz));
    else if (stage > 1 && crop === "wheat") wheat(k, stage === 3);
    else if (stage > 1 && crop === "pumpkin") grid([-0.48, 0.48], (px, pz) => pumpkin(k, px + sway(), pz, size));
    else if (stage > 1) grid([-0.56, 0, 0.56], (px, pz) => cabbage(k, px + sway(), pz, size));
    k.pop();
}

export const CROP_PLOTS: readonly CropPlot[] = layPlots();

export const CROPS_MESH: MeshData = (() => {
    const k = new Kit(70);
    for (const p of CROP_PLOTS) plot(k, p);
    return k.build();
})();
