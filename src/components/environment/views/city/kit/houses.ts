import { mulberry32 } from "../../../../../modules/random/random.ts";
import { PALETTE } from "../palette.ts";
import { DECORATIVE_HOUSES, DENSE_HOUSES, LANE_HOUSES } from "../town-layout.ts";
import { BuildingKit } from "./building-kit.ts";
import type { Vec3 } from "./kit.ts";
import type { Instance, MeshData } from "./mesh-data.ts";

/**
 * The homes. Three models, each split into walls and roof so every copy can have
 * its own roof color. A single cell gets one house and a dense 2×2 block gets a
 * terrace of six. The houses along the lanes bring their own place and angle.
 */

export interface HouseModel {
    walls: MeshData;
    /** White tiles. The copy's color tints them. */
    roof: MeshData;
    /** Where smoke leaves the chimney. */
    chimney: Vec3;
}

export interface HousePlacement extends Instance {
    model: number;
    rotationY: number;
    scale: number;
    color: string;
}

interface Shape {
    w: number;
    d: number;
    walls: number;
    roof: number;
    /** A tiled porch at the door. The house without one has a crate at its side. */
    porch: boolean;
}

const SHAPES: readonly Shape[] = [
    { w: 1.75, d: 1.55, walls: 1.2, roof: 1.0, porch: true },
    { w: 1.6, d: 1.7, walls: 1.55, roof: 1.05, porch: false },
    { w: 1.9, d: 1.5, walls: 1.1, roof: 0.95, porch: true },
];

const WHITE = "#ffffff";
const QUARTER = Math.PI / 2;

function buildHouse({ w, d, walls, roof, porch }: Shape, i: number): HouseModel {
    const k = new BuildingKit(10 + i);
    const tiles = new BuildingKit(20 + i);
    const front = d / 2 + 0.04;
    k.walls(w, d, walls);
    k.roof(w, d, roof, walls, WHITE, { tiles });

    k.door(porch ? 0 : 0.3, d / 2 + 0.05, 0);
    k.window(-w * 0.3, 0.55, front, 0, 0.8);
    if (porch) k.window(w * 0.33, 0.55, front, 0, 0.8);
    k.window(w / 2 + 0.04, 0.5, -0.15, QUARTER, 0.95);
    k.window(-w / 2 - 0.04, 0.5, 0, -QUARTER, 0.95);
    k.window(w / 2 + 0.03, walls + 0.12, 0, QUARTER, 0.6);
    k.chimney(w * 0.26, walls + 0.25, -d * 0.22, roof + 0.05);

    if (porch) {
        for (const part of [k, tiles]) part.push(0, 0, d / 2 + 0.22, 0, QUARTER);
        k.roof(0.5, 0.95, 0.42, 1, WHITE, { overhang: 0.12, rows: 2, columns: 2, tiles });
        for (const part of [k, tiles]) part.pop();
        for (const s of [-1, 1]) k.box(0.13, 1, 0.13, s * 0.42, 0.05, d / 2 + 0.42, PALETTE.timber, { bevel: 0.03, skew: 0.015 });
    } else {
        k.box(0.5, 0.42, 0.45, -w / 2 - 0.35, 0, 0.35, PALETTE.wood.counter, { bevel: 0.05, skew: 0.02 });
    }
    return { walls: k.build(), roof: tiles.build(), chimney: [w * 0.26, walls + roof + 0.45, -d * 0.22] };
}

export const HOUSE_MODELS: readonly HouseModel[] = SHAPES.map(buildHouse);

/** Every house in the town. Same layout, same result. */
export function placeHouses(): HousePlacement[] {
    const out: HousePlacement[] = [];

    for (const { position: [x, z], rotationY } of DECORATIVE_HOUSES) {
        const rnd = mulberry32(Math.round(x * 31 + z * 17 + 900));
        out.push({
            model: Math.floor(rnd() * SHAPES.length),
            x,
            z,
            rotationY: rotationY + (rnd() - 0.5) * 0.2,
            scale: 1.12 + rnd() * 0.12,
            color: PALETTE.roofs[Math.floor(rnd() * PALETTE.roofs.length)],
        });
    }

    for (const { position: [x, z], seed } of DENSE_HOUSES) {
        const rnd = mulberry32(seed);
        const sideways = rnd() < 0.5;
        for (const row of [-1.42, 1.42]) {
            for (const slot of [-2, 0, 2]) {
                const model = Math.floor(rnd() * SHAPES.length);
                const [dx, dz] = sideways ? [row, slot] : [slot, row];
                const at = { x: x + dx + (rnd() - 0.5) * 0.2, z: z + dz + (rnd() - 0.5) * 0.2 };
                const faces_back = rnd() < 0.45 && row < 0;
                out.push({
                    model,
                    ...at,
                    rotationY: (sideways ? QUARTER : 0) + (faces_back ? Math.PI : 0) + (rnd() - 0.5) * 0.14,
                    scale: 0.95 + rnd() * 0.14,
                    color: PALETTE.roofs[Math.floor(rnd() * PALETTE.roofs.length)],
                });
            }
        }
    }

    for (const { x, z, turn } of LANE_HOUSES) {
        const rnd = mulberry32(Math.round(x * 310 + z * 170 + 9000));
        out.push({
            model: Math.floor(rnd() * SHAPES.length),
            x,
            z,
            rotationY: turn,
            scale: 0.94 + rnd() * 0.14,
            color: PALETTE.roofs[Math.floor(rnd() * PALETTE.roofs.length)],
        });
    }
    return out;
}

export const HOUSES: readonly HousePlacement[] = placeHouses();

/** Where smoke leaves a house's chimney, in the town. */
function chimneyTop({ model, x, z, rotationY = 0, scale = 1 }: HousePlacement): Vec3 {
    const [cx, cy, cz] = HOUSE_MODELS[model].chimney;
    const [cos, sin] = [Math.cos(rotationY), Math.sin(rotationY)];
    return [x + (cx * cos + cz * sin) * scale, cy * scale, z + (cz * cos - cx * sin) * scale];
}

/** One fire in five is lit. */
export const SMOKING_CHIMNEYS: readonly Vec3[] = HOUSES.filter((_, i) => i % 5 === 2).map(chimneyTop);
