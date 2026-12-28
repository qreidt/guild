import { mulberry32, type RandomFn } from "../../../../../modules/random/random.ts";
import { PALETTE } from "../palette.ts";
import { DECORATIVE_HOUSES, DENSE_HOUSES, LANE_HOUSES } from "../town-layout.ts";
import { BuildingKit } from "./building-kit.ts";
import type { Vec3 } from "./kit.ts";
import type { Instance, MeshData } from "./mesh-data.ts";

/**
 * The homes. Seven models, each split into frame, plaster and roof so every copy can
 * have its own wall and roof color. A single cell gets one house and a dense 2×2 block
 * gets a terrace of six. The houses along the lanes bring their own place and angle.
 */

export interface HouseModel {
    /** Timber, stone, door and windows. No copy changes these colors. */
    frame: MeshData;
    /** White plaster. The copy's wall color tints it. */
    plaster: MeshData;
    /** White tiles or straw. The copy's roof color tints it. */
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
    lamp: number;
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

    walls(w: number, d: number, h: number, foot = true): void {
        this.k.walls(w, d, h, { plaster: WHITE, fill: this.fill, foot });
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

/** Two floors, the upper one wider, with its gable to the street. */
function townhouse(seed: number): HouseModel {
    const h = new HouseKit(seed);
    const { k } = h;
    const [low, high] = [1.1, 1.05];
    k.box(1.5, low, 1.4, 0, 0, 0, PALETTE.stone, { bevel: 0.05, skew: 0.02 });
    k.box(1.66, 0.24, 1.56, 0, 0, 0, PALETTE.stoneDark, { bevel: 0.06, skew: 0.025 });
    h.at(0, low, 0, 0, () => h.walls(1.72, 1.66, high, false));
    k.box(1.9, 0.16, 1.84, 0, low - 0.08, 0, PALETTE.timber, { bevel: 0.05, skew: 0.015 });
    h.at(0, 0, 0, QUARTER, () => h.roof(1.66, 1.72, 1.2, low + high, 3, 5, 0.2));

    k.door(-0.3, 0.75, 0, 1, PALETTE.doorTeal);
    k.window(0.38, 0.48, 0.74, 0, 0.85);
    for (const x of [-0.42, 0.42]) k.window(x, low + 0.34, 0.87, 0, 0.85);
    k.window(0, low + high + 0.2, 0.86, 0, 0.75);
    for (const s of [-1, 1]) k.window(s * 0.9, low + 0.34, 0.1, s * QUARTER, 0.95);
    k.window(0.79, 0.45, -0.1, QUARTER, 0.8);
    k.chimney(0.5, low + high + 0.2, -0.42, 1.1);
    return h.build([0.5, low + high + 1.5, -0.42]);
}

/** A long house with a wing that comes forward under its own gable. */
function gabled(seed: number): HouseModel {
    const h = new HouseKit(seed);
    const { k } = h;
    h.at(0, 0, -0.3, 0, () => {
        h.walls(2, 1.2, 1.15);
        h.roof(2, 1.2, 0.85, 1.15, 3, 6, 0.18);
    });
    h.at(-0.45, 0, 0.32, QUARTER, () => {
        h.walls(1.15, 1, 1.35);
        h.roof(1.15, 1, 0.8, 1.35, 3, 3, 0.16);
    });
    k.window(-0.45, 0.5, 0.93, 0, 1);
    k.shutters(-0.45, 0.5, 0.92, 0, 1, PALETTE.door);
    k.window(-0.45, 1.42, 0.92, 0, 0.6);
    k.door(0.42, 0.36, 0, 0.95, PALETTE.doorRed);
    k.window(1.04, 0.5, -0.3, QUARTER, 0.95);
    k.window(-1.04, 0.5, 0.1, -QUARTER, 0.95);
    k.box(0.55, 0.3, 0.3, 0.78, 0, 0.62, PALETTE.wood.counter, { bevel: 0.04, skew: 0.02 });
    for (let i = 0; i < 3; i++) k.blob(0.12, 0.62 + i * 0.16, 0.36, 0.62, PALETTE.herbs[i], { lumps: 0.15 });
    k.chimney(0.7, 1.35, -0.55, 0.95);
    return h.build([0.7, 2.5, -0.55]);
}

/** Low and round, under thick straw. */
function thatched(seed: number): HouseModel {
    const h = new HouseKit(seed);
    const { k } = h;
    h.walls(1.8, 1.5, 0.98);
    h.tiles.thatch(1.8, 1.5, 0.98, 0.98, WHITE);
    for (const end of [-1, 1]) {
        const x = end * 0.9;
        h.fill.face([[x, 0.98, -0.75], [x, 0.98, 0.75], [x, 1.86, 0]], h.fill.tint(WHITE), [0, 0.98, 0], { shade: () => 0.9 });
    }
    k.door(0.1, 0.79, 0, 0.95);
    k.window(-0.55, 0.42, 0.78, 0, 0.8);
    k.window(0.72, 0.42, 0.78, 0, 0.7);
    k.window(0.94, 0.42, -0.1, QUARTER, 0.9);
    k.window(-0.94, 0.42, 0, -QUARTER, 0.9);
    k.chimney(-0.5, 1.45, -0.22, 0.95, 1.05);
    k.blob(0.2, -0.95, 0.12, 0.95, PALETTE.leaves[1], { smooth: true });
    k.blob(0.15, -0.7, 0.1, 1.02, PALETTE.leaves[2], { smooth: true });
    return h.build([-0.5, 2.55, -0.22]);
}

/** A steep roof with a dormer window, and a shed for firewood at its side. */
function dormer(seed: number): HouseModel {
    const h = new HouseKit(seed);
    const { k, fill } = h;
    h.at(0.25, 0, 0, 0, () => {
        h.walls(1.55, 1.6, 1.1);
        h.roof(1.55, 1.6, 1.5, 1.1, 4, 4, 0.2);
        // The dormer looks out of the front slope.
        fill.box(0.62, 0.72, 0.6, 0, 1.4, 0.38, WHITE, { bevel: 0.03 });
        for (const s of [-1, 1]) k.box(0.1, 0.74, 0.1, s * 0.31, 1.4, 0.67, PALETTE.timber, { bevel: 0.02 });
        k.window(0, 1.52, 0.69, 0, 0.8);
        h.at(0, 0, 0.32, QUARTER, () => h.roof(0.72, 0.66, 0.36, 2.1, 2, 2, 0.12));
        k.door(0.2, 0.85, 0, 1, PALETTE.timberDark);
        k.window(-0.42, 0.5, 0.84, 0, 0.8);
        k.window(0.81, 0.5, 0, QUARTER, 0.95);
        k.shutters(0.8, 0.5, 0, QUARTER, 0.95, PALETTE.doorTeal);
        k.window(0.8, 1.3, 0, QUARTER, 0.7);
        k.chimney(0.42, 1.7, -0.42, 1.25);
    });
    // Firewood under a slanted board roof
    for (const z of [-0.5, 0.45]) k.box(0.1, 0.72, 0.1, -1.05, 0, z, PALETTE.timber, { bevel: 0.02 });
    k.box(0.72, 0.09, 1.3, -0.82, 0.84, 0, PALETTE.wood.trim, { bevel: 0.02, rz: 0.38, centered: true });
    for (let row = 0; row < 3; row++) {
        for (let i = 0; i < 5 - row; i++) {
            k.cylinder(0.09, 0.09, 0.4, -1.02, 0.1 + row * 0.15, -0.36 + row * 0.09 + i * 0.18, PALETTE.wood.bark, { sides: 7, rz: -QUARTER, cap: PALETTE.wood.cut });
        }
    }
    return h.build([0.67, 3.15, -0.42]);
}

const { homeRoofs: ROOFS, homeWalls: WALLS } = PALETTE;

export const HOUSE_MODELS: readonly HouseModel[] = [
    cottage(0, 1.75, 1.55, 1.2, 1, true),
    cottage(1, 1.6, 1.7, 1.55, 1.05, false),
    cottage(2, 1.9, 1.5, 1.1, 0.95, true),
    townhouse(3),
    gabled(4),
    thatched(5),
    dormer(6),
];
const THATCHED = 5;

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
    if (model === THATCHED) return { model, wall, roof: pick(rnd, ROOFS.straw) };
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

/** Seven homes in ten have light. */
const LIT = 0.72;
/** The last of them lights up when the lamps are half lit. */
const LAST_LAMP = 0.5;

/** Every house in the town. Same layout, same result. */
export function placeHouses(): HousePlacement[] {
    const out: HousePlacement[] = [];
    // Looks and lamps have their own random streams, so a new color never moves a house.
    const looks = mulberry32(4021);
    const lamps = mulberry32(1905);
    const lamp = (): number => {
        const at = lamps() / LIT;
        return at < 1 ? at * LAST_LAMP : 2;
    };
    const put = (at: { x: number; z: number; rotationY: number; scale: number }): void => {
        out.push({ ...at, ...chooseLook(looks, at.x, at.z, out), lamp: lamp() });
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
