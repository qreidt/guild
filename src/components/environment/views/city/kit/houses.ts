import { mulberry32, type RandomFn } from "../../../../../modules/random/random.ts";
import { PALETTE } from "../palette.ts";
import { DECORATIVE_HOUSES, DENSE_HOUSES, LANE_HOUSES } from "../town-layout.ts";
import { BuildingKit } from "./building-kit.ts";
import type { Vec3 } from "./kit.ts";
import type { Instance, MeshData } from "./mesh-data.ts";

/**
 * The homes. Three models, each split into frame, plaster and roof so every copy can
 * have its own wall and roof color. A single cell gets one house and a dense 2×2 block
 * gets a terrace of six. The houses along the lanes bring their own place and angle.
 */

export interface HouseModel {
    /** Timber, stone, door and windows. No copy changes these colors. */
    frame: MeshData;
    /** White plaster. The copy's wall color tints it. */
    plaster: MeshData;
    /** White tiles. The copy's roof color tints it. */
    roof: MeshData;
    /** Where smoke leaves the chimney. */
    chimney: Vec3;
}

export interface HousePlacement extends Instance {
    model: number;
    rotationY: number;
    scale: number;
    roof: string;
    wall: string;
}

const WHITE = "#ffffff";
const QUARTER = Math.PI / 2;

/** The three kits of one house. They always share a frame. */
class HouseKit {
    readonly k: BuildingKit;
    readonly tiles: BuildingKit;
    readonly fill: BuildingKit;

    constructor(seed: number) {
        this.k = new BuildingKit(10 + seed);
        this.tiles = new BuildingKit(20 + seed);
        this.fill = new BuildingKit(30 + seed);
    }

    /** Draw inside a moved and turned frame. */
    at(x: number, y: number, z: number, ry: number, draw: () => void): void {
        const kits = [this.k, this.tiles, this.fill];
        for (const kit of kits) kit.push(x, y, z, 0, ry);
        draw();
        for (const kit of kits) kit.pop();
    }

    walls(w: number, d: number, h: number): void {
        this.k.walls(w, d, h, { plaster: WHITE, fill: this.fill });
    }

    roof(w: number, d: number, h: number, y: number, rows = 3, columns = 5, overhang = 0.22): void {
        this.k.roof(w, d, h, y, WHITE, { tiles: this.tiles, fill: this.fill, plaster: WHITE, rows, columns, overhang });
    }

    build(chimney: Vec3): HouseModel {
        return { frame: this.k.build(), plaster: this.fill.build(), roof: this.tiles.build(), chimney };
    }
}

/** A plain house: a door in front, a chimney behind, and a porch or a crate. */
function cottage(seed: number, w: number, d: number, walls: number, roof: number, porch: boolean): HouseModel {
    const h = new HouseKit(seed);
    const { k } = h;
    const front = d / 2 + 0.04;
    h.walls(w, d, walls);
    h.roof(w, d, roof, walls);

    k.door(porch ? 0 : 0.3, d / 2 + 0.05, 0);
    k.window(-w * 0.3, 0.55, front, 0, 0.8);
    if (porch) k.window(w * 0.33, 0.55, front, 0, 0.8);
    k.window(w / 2 + 0.04, 0.5, -0.15, QUARTER, 0.95);
    k.window(-w / 2 - 0.04, 0.5, 0, -QUARTER, 0.95);
    k.window(w / 2 + 0.03, walls + 0.12, 0, QUARTER, 0.6);
    k.chimney(w * 0.26, walls + 0.25, -d * 0.22, roof + 0.05);

    if (porch) {
        h.at(0, 0, d / 2 + 0.22, QUARTER, () => h.roof(0.5, 0.95, 0.42, 1, 2, 2, 0.12));
        for (const s of [-1, 1]) k.box(0.13, 1, 0.13, s * 0.42, 0.05, d / 2 + 0.42, PALETTE.timber, { bevel: 0.03, skew: 0.015 });
    } else {
        k.box(0.5, 0.42, 0.45, -w / 2 - 0.35, 0, 0.35, PALETTE.wood.counter, { bevel: 0.05, skew: 0.02 });
    }
    return h.build([w * 0.26, walls + roof + 0.45, -d * 0.22]);
}

const { homeRoofs: ROOFS, homeWalls: WALLS } = PALETTE;

export const HOUSE_MODELS: readonly HouseModel[] = [
    cottage(0, 1.75, 1.55, 1.2, 1, true),
    cottage(1, 1.6, 1.7, 1.55, 1.05, false),
    cottage(2, 1.9, 1.5, 1.1, 0.95, true),
];

type Look = Pick<HousePlacement, "model" | "roof" | "wall">;

/** Tiled roofs by how often they come up. Red stays the most common, so the town keeps its character. */
const TILED: readonly (readonly [colors: readonly string[], share: number])[] = [
    [ROOFS.red, 0.46], [ROOFS.brown, 0.2], [ROOFS.moss, 0.17], [ROOFS.clay, 0.17],
];
/** Cream comes up as often as any two others. */
const PLASTERS = [WALLS[0], ...WALLS];

const pick = <T>(rnd: RandomFn, from: readonly T[]): T => from[Math.floor(rnd() * from.length)];

function randomLook(rnd: RandomFn): Look {
    const model = Math.floor(rnd() * HOUSE_MODELS.length);
    const wall = pick(rnd, PLASTERS);
    let at = rnd();
    const colors = TILED.find(([, share]) => (at -= share) < 0)?.[0] ?? ROOFS.red;
    return { model, wall, roof: pick(rnd, colors) };
}

const familyOf = (roof: string): number => Object.values(ROOFS).findIndex((colors) => colors.includes(roof));

/** Houses closer than this count as neighbors. */
export const NEAR = 3.4;

/** How much two looks have in common. */
function alike(a: Look, b: Look): number {
    return (a.model === b.model ? 2 : 0) + (familyOf(a.roof) === familyOf(b.roof) ? 1.5 : 0) + (a.wall === b.wall ? 1 : 0);
}

/** A few tries, and the one that looks least like the houses beside it wins. */
function chooseLook(rnd: RandomFn, x: number, z: number, placed: readonly HousePlacement[]): Look {
    const near = placed.filter((h) => Math.hypot(h.x - x, h.z - z) < NEAR);
    const tries = Array.from({ length: 5 }, () => randomLook(rnd));
    const cost = (look: Look): number => near.reduce((sum, h) => sum + alike(look, h), 0);
    return tries.reduce((best, look) => (cost(look) < cost(best) ? look : best));
}

/** Every house in the town. Same layout, same result. */
export function placeHouses(): HousePlacement[] {
    const out: HousePlacement[] = [];
    // Looks have their own random stream, so a new color never moves a house.
    const looks = mulberry32(4021);
    const put = (at: { x: number; z: number; rotationY: number; scale: number }): void => {
        out.push({ ...at, ...chooseLook(looks, at.x, at.z, out) });
    };

    for (const { position: [x, z], rotationY } of DECORATIVE_HOUSES) {
        const rnd = mulberry32(Math.round(x * 31 + z * 17 + 900));
        put({ x, z, rotationY: rotationY + (rnd() - 0.5) * 0.2, scale: 1.12 + rnd() * 0.12 });
    }

    for (const { position: [x, z], seed } of DENSE_HOUSES) {
        const rnd = mulberry32(seed);
        const sideways = rnd() < 0.5;
        for (const row of [-1.42, 1.42]) {
            for (const slot of [-2, 0, 2]) {
                const [dx, dz] = sideways ? [row, slot] : [slot, row];
                const at = { x: x + dx + (rnd() - 0.5) * 0.2, z: z + dz + (rnd() - 0.5) * 0.2 };
                const faces_back = rnd() < 0.45 && row < 0;
                put({
                    ...at,
                    rotationY: (sideways ? QUARTER : 0) + (faces_back ? Math.PI : 0) + (rnd() - 0.5) * 0.14,
                    scale: 0.95 + rnd() * 0.14,
                });
            }
        }
    }

    for (const { x, z, turn } of LANE_HOUSES) {
        const rnd = mulberry32(Math.round(x * 310 + z * 170 + 9000));
        put({ x, z, rotationY: turn, scale: 0.94 + rnd() * 0.14 });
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
