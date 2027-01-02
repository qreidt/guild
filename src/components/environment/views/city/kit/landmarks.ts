import { BuildingID } from "../../../../../game/city/buildings/common/Building.ts";
import { PALETTE } from "../palette.ts";
import { BuildingKit } from "./building-kit.ts";
import type { Vec3 } from "./kit.ts";
import type { MeshData } from "./mesh-data.ts";
import { HARBOR_HOUSES } from "./harbor.ts";
import { huntersLodge, LODGE_SMOKE } from "./lodge.ts";
import { fletcher, FLETCHER_SMOKE, tannery, TANNERY_SMOKE } from "./workshops.ts";
import { barrel, crate, flag, logs, posts, steps } from "./props.ts";

/**
 * The buildings a player can open, plus the port, the storage house and the boat.
 * Each is one mesh around its plot centre, front toward +z.
 */

const QUARTER = Math.PI / 2;
const { wood: WOOD, goods: GOODS } = PALETTE;

/** A cone of roof tiles laid in rings around a tower, over a plain cone that fills the gaps. */
function tiledSpire(k: BuildingKit, x: number, top: number, z: number, hex: string, ring: (row: number) => SpireRing): void {
    for (let row = 0; row < 4; row++) {
        const { count, tilt, down, w } = ring(row);
        for (let i = 0; i < count; i++) {
            k.push(x, top, z, 0, (i / count) * Math.PI * 2).push(0, 0, 0, tilt).push(0, 0, down, 0.05);
            k.tile(w, 0.62, 0.13, hex);
            k.pop(3);
        }
    }
}

interface SpireRing {
    count: number;
    tilt: number;
    /** Distance down the slope from the tip. */
    down: number;
    w: number;
}

/** The town's landmark: a hall on a stone base with a spire and a quest board. */
function adventurersGuild(k: BuildingKit): void {
    const roof = PALETTE.roofGuild;
    k.box(5.2, 0.62, 4.4, 0, 0, -0.2, PALETTE.stone, { bevel: 0.14, taper: 0.95, skew: 0.04 });

    k.push(-0.5, 0.6, -0.35);
    k.walls(3.1, 2.4, 1.75);
    k.roof(3.1, 2.4, 1.45, 1.75, roof, { rows: 4, columns: 8, overhang: 0.28 });
    k.window(-0.95, 0.7, 1.24, 0, 1.05);
    k.window(0.95, 0.7, 1.24, 0, 1.05);
    k.window(1.6, 0.7, 0.3, QUARTER, 1.05);
    k.chimney(-0.9, 2, -0.7, 1.35, 1.2);
    k.pop();

    // Porch
    k.push(-0.5, 0.6, 1.15);
    k.door(0, -0.22, 0, 1.3, PALETTE.doorRed);
    k.push(0, 0, 0, 0, QUARTER);
    k.roof(1, 1.75, 0.8, 1.6, roof, { overhang: 0.2, rows: 3, columns: 3 });
    k.pop();
    posts(k, 0.19, 1.62, 0, 0.76, 0.42);
    k.pop();

    // Tower
    k.push(1.6, 0.6, -0.7);
    k.box(1.35, 0.3, 1.35, 0, 0, 0, PALETTE.stoneDark, { bevel: 0.07, skew: 0.03 });
    k.box(1.15, 3.1, 1.15, 0, 0.15, 0, PALETTE.plaster, { bevel: 0.04 });
    for (const a of [-1, 1]) {
        for (const b of [-1, 1]) k.box(0.2, 3.2, 0.2, a * 0.56, 0.1, b * 0.56, PALETTE.timber, { bevel: 0.04, skew: 0.02 });
    }
    for (const y of [1.6, 3.15]) k.box(1.4, 0.18, 1.4, 0, y, 0, PALETTE.timber, { bevel: 0.05, skew: 0.02 });
    k.window(0, 2.15, 0.6, 0, 1.05);
    k.window(0.6, 2.15, 0, QUARTER, 1.05);
    k.window(0, 0.65, 0.6, 0, 0.95);
    // Four flat sides of tiles, one row shorter each step up.
    for (let side = 0; side < 4; side++) {
        for (let row = 0; row < 4; row++) {
            for (let c = 0; c < 4 - row; c++) {
                k.push(0, 5.35, 0, 0, side * QUARTER).push(0, 0, 0, 1.17).push((c - (3 - row) / 2) * 0.42, 0, 1.6 - row * 0.52, 0.06);
                k.tile(0.42, 0.62, 0.12, roof);
                k.pop(3);
            }
        }
    }
    k.cylinder(0.98, 0.02, 2, 0, 3.3, 0, PALETTE.roofGuildDark, { sides: 4, ry: Math.PI / 4 });
    k.cylinder(0.13, 0.02, 0.62, 0, 5.15, 0, PALETTE.brass, { sides: 6 });
    k.pop();

    steps(k, -0.5, 2.05, 3, 1.9);
    for (const s of [-1, 1]) k.box(0.32, 0.86, 0.9, -0.5 + s * 1.12, 0, 2.2, PALETTE.stoneDark, { bevel: 0.07, skew: 0.03 });
    flag(k, -2.25, 0.6, 1.5, PALETTE.brass, 2.3);

    // Quest board
    k.push(1.55, 0, 2.25, 0, -0.35);
    posts(k, 0.13, 1.35, 0, 0.52, 0);
    k.box(1.25, 0.85, 0.12, 0, 0.52, 0, WOOD.board, { bevel: 0.03, skew: 0.02 });
    const NOTES = [[-0.35, 0.95], [0, 1.02], [0.34, 0.9], [-0.18, 0.62], [0.2, 0.6]];
    NOTES.forEach(([x, y], i) => {
        k.box(0.24, 0.27, 0.03, x, y, 0.075, PALETTE.paper[i % 2], { bevel: 0.01, rz: (i - 2) * 0.06 });
    });
    k.pop();
}

/** Five striped stalls around the market cross. */
function market(k: BuildingKit): void {
    k.cylinder(1.05, 1, 0.24, 0, 0, 0, PALETTE.stone, { sides: 12 });
    k.cylinder(0.72, 0.68, 0.24, 0, 0.24, 0, PALETTE.stoneLight, { sides: 12 });
    k.box(0.34, 1.7, 0.34, 0, 0.46, 0, PALETTE.stone, { taper: 0.8, bevel: 0.06 });
    k.box(0.95, 0.28, 0.28, 0, 1.75, 0, PALETTE.stone, { bevel: 0.06 });
    k.cylinder(0.2, 0.02, 0.4, 0, 2.15, 0, PALETTE.brass, { sides: 6 });

    const STALLS = [
        { x: -1.9, z: -1.7, ry: 0 },
        { x: 1.7, z: -1.9, ry: 0.15 },
        { x: -2, z: 1.5, ry: QUARTER },
        { x: 2, z: 1.2, ry: QUARTER + 0.1 },
        { x: 0, z: 2.35, ry: -0.08 },
    ];
    STALLS.forEach(({ x, z, ry }, n) => {
        k.push(x, 0, z, 0, ry);
        k.box(1.45, 0.62, 0.8, 0, 0, 0, WOOD.counter, { bevel: 0.05, skew: 0.02 });
        k.box(1.58, 0.1, 0.94, 0, 0.6, 0, WOOD.cut, { bevel: 0.03 });
        for (const a of [-1, 1]) {
            k.box(0.11, 1.72, 0.11, a * 0.7, 0, -0.42, PALETTE.timber, { bevel: 0.02 });
            k.box(0.11, 1.4, 0.11, a * 0.7, 0, 0.45, PALETTE.timber, { bevel: 0.02 });
        }
        for (let i = 0; i < 6; i++) {
            const stripe = i % 2 ? PALETTE.canvas : PALETTE.awnings[n];
            k.box(0.29, 0.13, 1.35, (i - 2.5) * 0.29, 1.52, 0.03, stripe, { bevel: 0.04, rx: 0.3, centered: true });
        }
        for (let i = 0; i < 5; i++) {
            const along = ((i * 7) % 3) * 0.14 - 0.14;
            k.blob(0.12, -0.55 + i * 0.27, 0.78, along, GOODS[(i + n) % GOODS.length], { lumps: 0.05, smooth: true });
        }
        k.pop();
    });

    crate(k, 0.95, 0, -2.6, 0.5, 0.3);
    crate(k, 1, 0.5, -2.58, 0.4, 0.8);
    barrel(k, -0.8, 0, -2.5);
    barrel(k, 2.6, 0, 2.5);
}

/** Where the forge burns. The view puts a glowing block there. */
export const FORGE: Vec3 = [2.15, 0.78, 0.35];

function blacksmith(k: BuildingKit): void {
    const roof = PALETTE.roofSmith;
    k.push(-0.3, 0, -0.5);
    k.walls(3, 2.3, 1.7, { plaster: PALETTE.plasterDark });
    k.roof(3, 2.3, 1.3, 1.7, roof, { rows: 4, columns: 8, overhang: 0.28 });
    k.door(-0.8, 1.2, 0, 1.2, PALETTE.timberDark);
    k.window(1.54, 0.6, 0.1, QUARTER, 1.1);
    k.pop();

    // Smokestack
    k.box(1.3, 1.5, 1.3, 1.35, 0, -0.9, PALETTE.stoneDark, { bevel: 0.1, taper: 0.85, skew: 0.03 });
    k.box(0.85, 2.7, 0.85, 1.35, 1.4, -0.9, PALETTE.stoneDark, { bevel: 0.08, taper: 0.88, skew: 0.03 });
    k.box(1.1, 0.26, 1.1, 1.35, 4.05, -0.9, PALETTE.stone, { bevel: 0.06, skew: 0.03 });
    k.box(0.55, 0.05, 0.55, 1.35, 4.3, -0.9, PALETTE.soot);

    // A lean-to over the anvil, with the forge in the open so its glow shows from above
    k.push(0.7, 0, 1.35, 0, QUARTER);
    k.roof(1.4, 2.1, 0.55, 1.45, roof, { overhang: 0.16, rows: 3, columns: 4 });
    k.pop();
    posts(k, 0.17, 1.45, 0.7, 0.92, 1.95);
    k.box(1, 0.72, 0.8, FORGE[0], 0, FORGE[2], PALETTE.stoneDark, { bevel: 0.08, skew: 0.03 });
    k.box(0.3, 0.42, 0.3, 0.15, 0, 1.75, WOOD.bark);
    k.box(0.66, 0.2, 0.26, 0.15, 0.42, 1.75, PALETTE.iron, { bevel: 0.04 });
    barrel(k, -1.6, 0, 1.35, 1.1);
    k.blob(0.42, 2.3, 0.12, 1.45, PALETTE.coal, { sy: 0.7 });
    k.blob(0.28, 1.85, 0.08, 1.8, PALETTE.coal, { sy: 0.7 });
}

/** A violet house with a round tower and herb boxes at the door. */
function apothecary(k: BuildingKit): void {
    const roof = PALETTE.roofHerb;
    const [tx, tz] = [-1.45, 0.35];
    k.push(0.35, 0, -0.2);
    k.walls(2.6, 2.2, 1.6);
    k.roof(2.6, 2.2, 1.75, 1.6, roof, { rows: 4, columns: 7, overhang: 0.26 });
    k.door(0.55, 1.16, 0, 1.15, PALETTE.doorTeal);
    k.window(-0.55, 0.55, 1.14, 0, 1.3);
    k.window(1.34, 0.55, 0, QUARTER, 1.1);
    k.pop();

    k.cylinder(0.95, 0.88, 2.5, tx, 0, tz, PALETTE.plaster, { sides: 12 });
    k.cylinder(1.05, 1, 0.3, tx, 0, tz, PALETTE.stoneDark, { sides: 12 });
    k.cylinder(0.99, 0.99, 0.16, tx, 1.5, tz, PALETTE.timber, { sides: 12 });
    tiledSpire(k, tx, 4.35, tz, roof, (row) => ({ count: 12 - row * 2, tilt: 1.02, down: 1.62 - row * 0.46, w: 0.56 - row * 0.07 }));
    k.cylinder(1.12, 0.02, 1.85, tx, 2.4, tz, PALETTE.roofHerbDark, { sides: 12 });
    k.blob(0.17, tx, 4.42, tz, PALETTE.copper, { smooth: true, lumps: 0 });
    k.push(tx, 0, tz);
    k.window(0, 0.75, 0.93, 0, 1);
    k.window(0.92, 1.75, 0, QUARTER, 0.8);
    k.pop();
    k.chimney(1.15, 2.1, -0.7, 1.7, 1.25);

    const PLANTERS = [[-0.1, 1.9], [0.45, 2.05], [2.05, 1.2]];
    PLANTERS.forEach(([x, z], i) => {
        k.box(0.62, 0.3, 0.42, x, 0, z, WOOD.counter, { bevel: 0.04, skew: 0.02 });
        for (let j = 0; j < 3; j++) k.blob(0.14, x - 0.18 + j * 0.18, 0.4, z, PALETTE.herbs[(i + j) % 3], { lumps: 0.15 });
    });
}

function lumberMill(k: BuildingKit): void {
    k.push(1.1, 0, -0.5);
    k.walls(2.6, 2, 1.45, { plaster: WOOD.siding });
    k.roof(2.6, 2, 1.15, 1.45, PALETTE.roofMill, { rows: 3, columns: 7 });
    k.door(0, 1.05, 0, 1.1, PALETTE.timberDark);
    k.window(1.34, 0.45, 0, QUARTER, 1);
    k.pop();

    logs(k, -1.6, 0.9, 4, 2.3, QUARTER);
    logs(k, -1.5, -1.6, 3, 2.2, QUARTER);

    // Saw bench and a stack of cut boards
    k.box(1.9, 0.14, 0.8, 1.2, 0.36, 1.75, WOOD.cut);
    for (const s of [-1, 1]) k.box(0.16, 0.38, 0.7, 1.2 + s * 0.7, 0, 1.75, PALETTE.timber);
    k.cylinder(0.42, 0.42, 0.05, 1.2, 0.5, 1.78, PALETTE.steel, { sides: 14, rx: QUARTER });
    for (let i = 0; i < 4; i++) k.box(1.8, 0.1, 0.5, 2.7, i * 0.12, 1.6, WOOD.cut, { ry: 1.3 + i * 0.06 });
}

/** A crag with a timbered way in, rails and an ore cart. It has no roof. */
function ironMine(k: BuildingKit): void {
    const CRAG = [
        { x: -0.5, z: -1.2, r: 2.3, sy: 1.05 },
        { x: 1.6, z: -1.6, r: 1.6, sy: 0.95 },
        { x: -2.3, z: -0.4, r: 1.3, sy: 0.8 },
        { x: 0.6, z: -2.8, r: 1.9, sy: 1.35 },
        { x: 2.6, z: -0.2, r: 0.9, sy: 0.7 },
    ];
    for (const { x, z, r, sy } of CRAG) k.blob(r, x, 0.15, z, PALETTE.stoneDark, { sy, lumps: 0.16 });

    k.box(1.35, 1.35, 0.5, 0, 0, 0.75, PALETTE.soot, { bevel: 0.02 });
    for (const s of [-1, 1]) k.box(0.27, 1.55, 0.3, s * 0.78, 0, 1, PALETTE.timber, { bevel: 0.05, skew: 0.03 });
    k.box(2.05, 0.3, 0.36, 0, 1.45, 1, PALETTE.timber, { bevel: 0.05, skew: 0.03 });

    for (const s of [-1, 1]) k.box(0.08, 0.07, 2.3, s * 0.3, 0.06, 2.2, PALETTE.steelDark, { bevel: 0.01 });
    for (let i = 0; i < 6; i++) k.box(0.95, 0.07, 0.17, 0, 0.02, 1.3 + i * 0.38, PALETTE.timberDark, { bevel: 0.02 });

    k.box(0.78, 0.46, 0.95, 0, 0.26, 2.3, PALETTE.steelDark, { bevel: 0.05, taper: 1.15 });
    for (let i = 0; i < 5; i++) {
        k.blob(0.18, -0.2 + (i % 3) * 0.2, 0.78, 2.05 + (i % 2) * 0.35, PALETTE.ore[i % 2], { detail: 0 });
    }
    [[1.7, 1.5], [2.1, 1.9], [-1.7, 1.6]].forEach(([x, z], i) => k.blob(0.34, x, 0.12, z, PALETTE.ore[i % 2], { detail: 0 }));
}

function storage(k: BuildingKit): void {
    k.push(0, 0, 0, 0, QUARTER);
    k.walls(4.1, 3.2, 1.9, { plaster: WOOD.board });
    k.roof(4.1, 3.2, 1.6, 1.9, PALETTE.roofStore, { rows: 4, columns: 10, overhang: 0.3 });
    for (let i = -1; i < 2; i++) k.window(i * 1.2, 0.7, 1.64, 0, 1);
    k.pop();

    // Barn doors
    k.push(0, 0, 2.1);
    k.box(1.7, 1.6, 0.14, 0, 0.05, 0, PALETTE.timberDark);
    for (const s of [-1, 1]) {
        k.box(0.74, 1.42, 0.12, s * 0.39, 0.1, 0.06, WOOD.cut, { bevel: 0.03 });
        k.box(0.12, 1.5, 0.08, s * 0.39, 0.1, 0.14, PALETTE.timber, { rz: s * 0.45 });
    }
    k.pop();

    crate(k, 2.35, 0, 1.5, 0.66, 0.2);
    crate(k, 2.4, 0.66, 1.5, 0.5, 0.5);
    crate(k, 2.4, 0, 0.7, 0.55, -0.1);
    barrel(k, 2.35, 0, -0.1, 1.15);
    barrel(k, 2.4, 0, -0.75, 1.15);
}

/** Harbor house on land, with a plank dock and a crane that reach out over the water (+x). */
function port(k: BuildingKit): void {
    k.push(-1.75, 0, 0.1, 0, QUARTER);
    k.walls(2.2, 1.8, 1.4);
    k.roof(2.2, 1.8, 1.05, 1.4, PALETTE.roofStore, { rows: 3, columns: 6 });
    k.window(0.4, 0.5, 0.94, 0, 1);
    k.door(-0.5, 0.95, 0, 1.05, PALETTE.roofGuild);
    k.pop();

    for (let i = 0; i < 17; i++) {
        k.box(0.34, 0.12, 2.5 + (i % 3) * 0.12, 0.35 + i * 0.36, 0.02, 0.2, WOOD.dock[i % 2], { bevel: 0.03, skew: 0.02 });
    }
    for (let i = 0; i < 5; i++) {
        for (const s of [-1, 1]) {
            const [x, z] = [0.6 + i * 1.35, 0.2 + s * 1.25];
            k.cylinder(0.15, 0.14, 2.6, x, -2.1, z, PALETTE.timberDark, { sides: 7 });
            k.cylinder(0.18, 0.16, 0.1, x, 0.5, z, PALETTE.canvas, { sides: 7 });
        }
    }

    k.box(0.28, 2.6, 0.28, 1.4, 0.1, -0.6, PALETTE.timber);
    k.box(2.6, 0.24, 0.24, 2.4, 2.75, -0.6, PALETTE.timber, { rz: 0.32, centered: true });
    k.cylinder(0.03, 0.03, 1.5, 3.5, 1.6, -0.6, WOOD.rope, { sides: 4 });
    crate(k, 3.5, 1.05, -0.6, 0.55, 0.4);
    crate(k, 2.2, 0.14, 0.9, 0.5, 0.2);
    barrel(k, 3, 0.14, 1);
    barrel(k, 5.4, 0.14, -0.3);
}

/** A small sailing boat along x, its waterline at y = 0. */
function boat(k: BuildingKit): void {
    const halfWidth = (x: number): number => 0.62 * Math.sqrt(Math.max(0, 1 - (Math.abs(x) / 1.75) ** 2.6));
    for (let i = 0; i < 9; i++) {
        const x = -1.5 + i * 0.375;
        const width = halfWidth(x) * 2 + 0.15;
        const lift = (Math.abs(x) / 1.6) ** 3 * 0.35;
        k.box(0.4, 0.55, width, x, -0.15 + lift, 0, WOOD.hull[i % 2], { taper: 1.15 });
        if (i > 0 && i < 8) k.box(0.4, 0.06, width * 0.8, x, 0.4 + lift, 0, WOOD.deck, { bevel: 0.01 });
    }
    k.cylinder(0.08, 0.06, 2.5, 0, 0.35, 0, PALETTE.timberDark, { sides: 7 });
    for (let i = 0; i < 5; i++) {
        const belly = 0.1 + Math.sin((i / 4) * Math.PI) * 0.22;
        k.box(0.1, 0.32, 1.55 - i * 0.1, belly, 0.85 + i * 0.31, 0, i % 2 ? PALETTE.canvas : PALETTE.roofGuild, { bevel: 0.03 });
    }
}

function build(seed: number, draw: (k: BuildingKit) => void): MeshData {
    const k = new BuildingKit(seed);
    draw(k);
    return k.build();
}

/** A distinct model per building the game can report. */
export const LANDMARKS: Partial<Record<BuildingID, MeshData>> = {
    [BuildingID.AdventurersGuild]: build(208, adventurersGuild),
    [BuildingID.Market]: build(78, market),
    [BuildingID.BlackSmith]: build(130, blacksmith),
    [BuildingID.Apothecary]: build(131, apothecary),
    [BuildingID.HuntersLodge]: build(301, huntersLodge),
    [BuildingID.Tannery]: build(302, tannery),
    [BuildingID.Fletcher]: build(303, fletcher),
    [BuildingID.LumberMill]: build(132, lumberMill),
    [BuildingID.IronMine]: build(104, ironMine),
};

/** Chimney tops that smoke, in the building's own space. */
export const CHIMNEYS: Partial<Record<BuildingID, readonly Vec3[]>> = {
    [BuildingID.BlackSmith]: [[1.35, 4.45, -0.9]],
    [BuildingID.Apothecary]: [[1.15, 4.05, -0.7]],
    [BuildingID.HuntersLodge]: [LODGE_SMOKE],
    [BuildingID.Tannery]: [TANNERY_SMOKE],
    [BuildingID.Fletcher]: [FLETCHER_SMOKE],
};

/** Decorative structures, keyed by the `model` of their plot in `town-layout.ts`. */
export const STRUCTURE_MODELS: Record<string, MeshData> = {
    port: build(28, port),
    storage: build(49, storage),
    ...HARBOR_HOUSES,
};

export const BOAT: MeshData = build(61, boat);
