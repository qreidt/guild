import { BuildingID } from "../../../../game/city/buildings/common/Building.ts";
import { mulberry32 } from "../../../../modules/random/random.ts";
import { insideCoast, shoreX } from "./coast.ts";
import {
    blockCenter,
    buildOccupancy,
    CELL,
    cellCenter,
    key,
    mergeHouses,
    occupantCovers,
    type Cell,
    type PlacedOccupant,
    type Terrain,
} from "./grid.ts";
import { QUAY, QUAY_ROADS } from "./harbor.ts";
import { cornersOf, LANES, lineWithHouses, overlaps, type Footprint } from "./lanes.ts";

/**
 * Authored "level design" for the 3D city-global view — now expressed on a
 * GRID. The town is built from integer cells (see `grid.ts`, `CELL = 3`): walls,
 * roads, houses and the main buildings each occupy a whole number of cells,
 * at most one occupant per cell (enforced by `buildOccupancy` at load). Trees and
 * the houses along the winding lanes (`lanes.ts`) are non-occupying decoration.
 * Pure data: no Vue, no `three`.
 *
 * Everything is computed ONCE at module load (fixed seed) so the reactive per-tick
 * re-render never rebuilds meshes. The
 * exported render arrays (`WALLS`, `ROADS`, `DIRT`, `FIELDS`, `HERO_PLOTS`,
 * `DECORATIVE_HOUSES`, `DENSE_HOUSES`, `TREES`) are derived from the grid so the
 * renderer stays "iterate data, not geometry". The shore is in `coast.ts`.
 */

/**
 * COMPASS CONVENTION (per design decision — all directional names in this file
 * follow this; the 3D geometry itself does not depend on the labels):
 *
 *     NORTH = -x   (mountains / forest, behind the town)
 *     SOUTH = +x   (the sea — the open, wall-less side)
 *     EAST  = -z   (the farm fields)
 *     WEST  = +z
 */

export type Vec2 = [number, number]; // (x, z) on the ground plane

export interface HeroPlot {
    /** (x, z) plot centre (block centre + per-model offset). */
    position: Vec2;
    /** Size multiplier for the building model. */
    scale: number;
    /** Turns the model's front, which faces +z, around the vertical axis. */
    rotationY: number;
    /** Legend swatch colour. */
    tone: string;
}

export interface HouseTransform {
    id: string;
    position: Vec2;
    /** A whole number of quarter turns. */
    rotationY: number;
}

export interface DenseHouseTransform {
    id: string;
    /** (x, z) centre of the 2×2 block. */
    position: Vec2;
    seed: number;
}

export interface TreeTransform {
    id: string;
    position: Vec2;
    scale: number;
}

/** One cell of the town wall. `kit/walls.ts` builds the stones. */
export interface WallPiece {
    kind: "wall" | "tower";
    x: number;
    z: number;
    /** The way a wall runs. A tower is square. */
    axis: "x" | "z";
}

/** A rectangle on the ground, by its centre. */
export interface GroundRect {
    x: number;
    z: number;
    /** Size along x and z. */
    w: number;
    d: number;
}

/** A straight stretch of road. */
export interface Road {
    from: Vec2;
    to: Vec2;
    width: number;
}

export interface Mountain {
    id: string;
    /** (x, z) base centre. */
    position: Vec2;
    radius: number;
    height: number;
}

// ---------------------------------------------------------------------------
// Town extents — an INLAND rectangle, not a symmetric ring. The town grew north
// (-x) and sideways (±z) rather than uniformly: water starts at world x = 14,
// i.e. cell column i = 5, so growing south too would pull sea into the interior.
// Later the west wall moved out to the end of the west road, which almost doubled
// the town. Winding lanes and their houses fill that part (`lanes.ts`). Room for new
// buildings is in the north-east, i -8..-5 and j -6..-1, around the Adventurers'
// Guild, and along the east wall.
// Everything downstream (walls, gates, roads) derives from these four bounds.
// ---------------------------------------------------------------------------

/** Inclusive interior cell bounds — 13 × 25 buildable cells inside the walls. */
const INTERIOR_MIN_I = -8; // north-most interior row (world x = -24)
const INTERIOR_MAX_I = 4; // south-most interior row (world x = +12)
const INTERIOR_MIN_J = -6; // east-most interior column (world z = -18)
const INTERIOR_MAX_J = 18; // west-most interior column (world z = +54)

/** Wall lines, one cell outside the interior. South is open to the sea. */
const WALL_N_I = INTERIOR_MIN_I - 1; // -9  (world x = -27)
const WALL_E_J = INTERIOR_MIN_J - 1; // -7  (world z = -21)
const WALL_W_J = INTERIOR_MAX_J + 1; // +19 (world z = +57)

/** Where a side wall ends: a tower in the shallows, past the 2 units of sand below the shore line. */
const seaEnd = (j: number): Cell => [Math.ceil((shoreX(j * CELL) + 2.8) / CELL), j];
const WALL_E_END = seaEnd(WALL_E_J); // i = +7   (world x = +21)
const WALL_W_END = seaEnd(WALL_W_J); // i = +10  (world x = +30)

// ---------------------------------------------------------------------------
// Background mountains (off-grid scenery to the NORTH/-x).
// ---------------------------------------------------------------------------

export const MOUNTAINS: Mountain[] = [
    { id: "mtn-1", position: [-38, -36], radius: 10, height: 16 },
    { id: "mtn-2", position: [-29, -43], radius: 7, height: 11 },
    { id: "mtn-3", position: [-44, -31], radius: 6.5, height: 10 },
];

// ---------------------------------------------------------------------------
// Main (hero) buildings — each a 2×2 plot anchored at its min-corner cell.
// Positions carried over from the old free-form layout (snapped, ≤ 1 cell drift).
// ---------------------------------------------------------------------------

interface BuildingPlot {
    anchor: Cell;
    /** Per-model centring nudge (x, z) in world units (some meshes are authored off-origin). */
    offset: Vec2;
    scale: number;
    /** 0 when left out. The yard does not turn with the model. */
    rotationY?: number;
    tone: string;
    /** Bare dirt around the building. `x` and `z` are measured from the block centre. */
    yard: GroundRect;
}

const BUILDING_PLOTS: Partial<Record<BuildingID, BuildingPlot>> = {
    [BuildingID.Market]: { anchor: [2, 2], offset: [0, 0], scale: 1.0, tone: "#b5524a", yard: { x: 0, z: 0, w: 6.6, d: 6.6 } },
    [BuildingID.BlackSmith]: { anchor: [-2, -2], offset: [0, 0], scale: 1.05, tone: "#3b3f44", yard: { x: 0, z: 0, w: 5.6, d: 5.2 } },
    // Pushed 2 cells further north when the town grew — the north wall now sits
    // at i = -9, and the mill would otherwise be welded to the ramparts. It stands
    // on the east side of the forest road, with its door and saw bench toward it.
    [BuildingID.LumberMill]: { anchor: [-13, -2], offset: [-1.0, 0], scale: 1.0, tone: "#8a6038", yard: { x: -0.1, z: 0.9, w: 7.2, d: 5.8 } },
    // At the end of the forest road, against the foot of the mountains. Turned so
    // the way in faces the road.
    [BuildingID.IronMine]: {
        anchor: [-22, 0], offset: [0, 0], scale: 1.1, rotationY: Math.PI / 2, tone: "#8a8f94",
        yard: { x: 0, z: 0, w: 8.6, d: 7 },
    },
    // Immediately inside the north gate on the forest side the herbs come from,
    // abutting the extended j=0 road — no trail extension needed. One of the
    // plots the expansion opened up.
    [BuildingID.Apothecary]: { anchor: [-8, 1], offset: [0, 0], scale: 1.0, tone: "#4a6b46", yard: { x: 0, z: 0, w: 5.8, d: 5.2 } },
    // At the wood's edge, outside the north gate. The hunters come out of the forest behind
    // it, and a short path joins it to the road to the mine.
    [BuildingID.HuntersLodge]: { anchor: [-18, 5], offset: [0, 0], scale: 1.0, tone: "#7a2f4a", yard: { x: 0, z: 0, w: 7, d: 6.8 } },
    // By the east wall, as far from the homes as the town allows, because of the smell.
    [BuildingID.Tannery]: { anchor: [-7, -5], offset: [0, 0], scale: 1.0, tone: "#4a2f2a", yard: { x: 0, z: 0, w: 6.4, d: 6.2 } },
    // Just inside the north gate, across the road from the Apothecary.
    [BuildingID.Fletcher]: { anchor: [-8, -2], offset: [0, 0], scale: 1.0, tone: "#2b6e5c", yard: { x: 0, z: 0, w: 5.8, d: 5.6 } },
    // In the north-east, inside the north gate. It stood beside the Market until the
    // harbor took that ground.
    [BuildingID.AdventurersGuild]: { anchor: [-6, -2], offset: [0, 0], scale: 1.0, tone: "#c2a15a", yard: { x: 0, z: 0, w: 6.2, d: 6.2 } },
};

// ---------------------------------------------------------------------------
// Decorative authored structures (not game buildings) — the old port, its storage
// house and the houses of the harbor, on the southern band next to the sea.
// Each is a grid occupant (collision-checked, must be on grass) rendered by a
// model-keyed mesh in CityGlobalView3D.vue.
// ---------------------------------------------------------------------------

interface StructurePlot {
    anchor: Cell;
    w: number;
    d: number;
    /** Mesh key (see STRUCTURE_MODELS in the view). */
    model: string;
    /** Per-model centring nudge (x, z) in world units. */
    offset: Vec2;
    scale: number;
    rotationY: number;
    yard: GroundRect;
    /** A pier. Only its landward row of cells has to be on land. */
    overWater?: boolean;
}

const STRUCTURE_PLOTS: StructurePlot[] = [
    // Port — south edge by the sea (its dock + boat extend +x into the water).
    {
        anchor: [3, -2], w: 2, d: 2, model: "port", offset: [0, 0], scale: 1.0, rotationY: 0,
        yard: { x: -1.7, z: 0.1, w: 4, d: 4.2 }, overWater: true,
    },
    // Storage warehouse — just east of the port, nearest the SE corner / farm.
    {
        anchor: [3, -4], w: 2, d: 2, model: "storage", offset: [0, 0], scale: 1.0, rotationY: 0,
        yard: { x: -0.3, z: 0, w: 6.2, d: 5.8 },
    },
    // The harbor, south of the Market. The quay, piers and lighthouse are in `harbor.ts`.
    {
        anchor: [3, 4], w: 2, d: 2, model: "warehouses", offset: [0.1, 0], scale: 1.0, rotationY: Math.PI / 2,
        yard: { x: 0.4, z: 0, w: 6.6, d: 6.4 },
    },
    {
        anchor: [4, 1], w: 1, d: 1, model: "harbormaster", offset: [-0.4, 0.2], scale: 1.0, rotationY: Math.PI / 2,
        yard: { x: 0.4, z: 0.4, w: 3.4, d: 3.4 },
    },
    {
        anchor: [3, 6], w: 2, d: 1, model: "boatyard", offset: [-0.2, 0.2], scale: 1.0, rotationY: 0,
        yard: { x: 0.2, z: 0.2, w: 6.4, d: 3.6 },
    },
];

// ---------------------------------------------------------------------------
// Roads — one cell per tile. Vertical gate path + horizontal E–W road.
// ---------------------------------------------------------------------------

const ROAD_CELLS: Cell[] = [];
// E–W road (row i=0): the full interior width, up to the EAST gate (0,-7) and
// the WEST gate (0,+19).
for (let j = INTERIOR_MIN_J; j <= INTERIOR_MAX_J; j++) ROAD_CELLS.push([0, j]);
// N–S road (column j=0): from the NORTH gate (i=-9) down toward the sea (i=+4).
for (let i = INTERIOR_MIN_I; i <= INTERIOR_MAX_I; i++) if (i !== 0) ROAD_CELLS.push([i, 0]);

// A narrower TRAIL from the north gate (-9,0) out past the LumberMill, which stands
// beside it. A building on a road or trail cell throws at load.
const TRAIL_CELLS: Cell[] = [];
for (let i = WALL_N_I; i >= -13; i--) TRAIL_CELLS.push([i, 0]);

// terrainAt treats roads AND the trail as non-buildable + tree-free. ROADS below is
// what gets painted.
const ROAD_SET = new Set([...ROAD_CELLS, ...TRAIL_CELLS].map(([i, j]) => key(i, j)));
const LANE_ROADS: Road[] = LANES.flatMap(({ points, width }) =>
    points.slice(1).map((to, i) => ({ from: points[i], to, width })),
);
/** True on a road or trail cell, and on a cell that a winding lane cuts into. */
const isRoad = (i: number, j: number): boolean => {
    if (ROAD_SET.has(key(i, j))) return true;
    const [x, z] = cellCenter(i, j);
    return LANE_ROADS.some((r) => distanceToRoad(x, z, r) < r.width / 2 + 1.2);
};

// ---------------------------------------------------------------------------
// Terrain — every cell classified. Only grass is buildable.
// ---------------------------------------------------------------------------

interface Rect {
    x0: number;
    x1: number;
    z0: number;
    z1: number;
}
// Sea (south/+x), two farm fields (east/-z). The fields sit ~6 units further
// EAST than the original plates so the enlarged town's east wall (j = -7, world
// z = -21) lands on grass instead of crossing farmland. The sea rect only marks
// cells nobody can build on. What the camera sees is the shore line in `coast.ts`.
const SEA: Rect = { x0: 14, x1: 36, z0: -32, z1: 32 };
const FIELD_1: Rect = { x0: -15, x1: 1, z0: -33.5, z1: -24.5 };
const FIELD_2: Rect = { x0: 3, x1: 15, z0: -33, z1: -25 };
const inRect = (x: number, z: number, r: Rect): boolean => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;
const onMountain = (x: number, z: number): boolean =>
    MOUNTAINS.some((m) => Math.hypot(m.position[0] - x, m.position[1] - z) < m.radius);

export function terrainAt(i: number, j: number): Terrain {
    const [x, z] = cellCenter(i, j);
    if (isRoad(i, j)) return "road";
    if (inRect(x, z, SEA)) return "water";
    if (inRect(x, z, FIELD_1) || inRect(x, z, FIELD_2)) return "field";
    if (onMountain(x, z)) return "mountain";
    return "grass";
}

// ---------------------------------------------------------------------------
// Perimeter walls — one tile per cell on the interior rectangle's outer ring.
// N/E/W gates open; corner + bastion towers; the SOUTH (sea, +x) side is open.
// The two side walls run on past the ring, across the beach and into the sea.
// ---------------------------------------------------------------------------

interface WallCell {
    cell: Cell;
    variant: "wall" | "tower";
    axis?: "x" | "z";
}

function buildWallCells(): WallCell[] {
    const cells: WallCell[] = [];

    // Two corner towers, and the two that end the side walls.
    cells.push({ cell: [WALL_N_I, WALL_E_J], variant: "tower" });
    cells.push({ cell: [WALL_N_I, WALL_W_J], variant: "tower" });
    cells.push({ cell: WALL_E_END, variant: "tower" });
    cells.push({ cell: WALL_W_END, variant: "tower" });

    // North wall (i = -9), runs along z; central gate at j=0, bastions at j=±1.
    for (let j = INTERIOR_MIN_J; j <= INTERIOR_MAX_J; j++) {
        if (j === 0) continue; // gate
        cells.push(
            Math.abs(j) === 1
                ? { cell: [WALL_N_I, j], variant: "tower" }
                : { cell: [WALL_N_I, j], variant: "wall", axis: "z" },
        );
    }

    // East wall (j = -7), runs along x down to the sea; gate at i=0, bastions at i=±1.
    for (let i = INTERIOR_MIN_I; i < WALL_E_END[0]; i++) {
        if (i === 0) continue; // gate
        cells.push(
            Math.abs(i) === 1
                ? { cell: [i, WALL_E_J], variant: "tower" }
                : { cell: [i, WALL_E_J], variant: "wall", axis: "x" },
        );
    }

    // West wall (j = +19), runs along x down to the sea; gate at i=0, no bastions.
    for (let i = INTERIOR_MIN_I; i < WALL_W_END[0]; i++) {
        if (i === 0) continue; // gate
        cells.push({ cell: [i, WALL_W_J], variant: "wall", axis: "x" });
    }

    // South side: open to the sea — no wall tiles.

    return cells;
}

const WALL_CELLS = buildWallCells();

// ---------------------------------------------------------------------------
// Houses — 1×1 grass cells; clean 2×2 blocks merge into a dense "5+" mesh.
// Hand-authored interior cluster (kept clear of plots, roads and gates).
// ---------------------------------------------------------------------------

// A denser interior, confined to i ∈ [-4, 2] so the southern rows (i ≥ 3) stay
// open toward the sea for the port. Clear of the road plus (i=0, j=0), the
// Market plot (2..3, 2..3) and the Blacksmith plot (-2..-1, -2..-1).
//
// Housing is deliberately MODEST relative to the enlarged interior: the northern
// band (i ≤ -5) is the reserve the expansion was built for — the Apothecary plot
// at [-8, 1] plus room for future buildings — and every house cell costs free 2×2
// anchors there. That band is dressed with (non-occupying) trees instead.
const HOUSE_CELLS: Cell[] = [
    // NW quadrant (north-west): i=-4..-1, j=1..4
    [-4, 1], [-3, 1], [-2, 1], [-1, 1],
    [-4, 2], [-3, 2], [-2, 2],
    [-4, 3], [-3, 3], [-2, 3], [-1, 3],
    [-4, 4], [-3, 4], [-2, 4], [-1, 4],
    // NE quadrant (north-east): i=-4..-1, j=-4..-1 (minus the Blacksmith plot)
    [-4, -1], [-3, -1],
    [-4, -2], [-3, -2],
    [-4, -3], [-3, -3], [-2, -3], [-1, -3],
    [-4, -4], [-3, -4], [-2, -4], [-1, -4],
    // SW quadrant (south-west): i=1..2, j=1..4 (minus the Market plot)
    [1, 1], [1, 2], [1, 3], [1, 4],
    [2, 1], [2, 4],
    // SE quadrant (south-east): i=1..2, j=-4..-1
    [1, -1], [1, -2], [1, -3], [1, -4],
    [2, -1], [2, -2], [2, -3], [2, -4],
    // West band (j=5..6) — two 5+ blocks flanking the road out to the west gate.
    // NEVER extend this into (-8,1) (-7,1) (-8,2) (-7,2): the Apothecary plot.
    [-2, 5], [-1, 5], [-2, 6], [-1, 6],
    [1, 5], [2, 5], [1, 6], [2, 6],
];

const { dense: DENSE_ANCHORS, singles: HOUSE_SINGLES } = mergeHouses(HOUSE_CELLS);

// ---------------------------------------------------------------------------
// Assemble + assert the single-occupant invariant (throws at load on conflict).
// ---------------------------------------------------------------------------

const PLACED: PlacedOccupant[] = [
    ...WALL_CELLS.map((w) => ({
        anchor: w.cell,
        w: 1,
        d: 1,
        occ: { kind: "wall" as const, variant: w.variant, axis: w.axis },
    })),
    ...Object.entries(BUILDING_PLOTS).map(([id, plot]) => ({
        anchor: plot.anchor,
        w: 2,
        d: 2,
        occ: { kind: "building" as const, id: id as BuildingID },
    })),
    ...STRUCTURE_PLOTS.map((s) => ({
        anchor: s.anchor,
        w: s.w,
        d: s.d,
        occ: { kind: "structure" as const, model: s.model },
    })),
    ...DENSE_ANCHORS.map((anchor) => ({ anchor, w: 2, d: 2, occ: { kind: "house-dense" as const } })),
    ...HOUSE_SINGLES.map((anchor) => ({ anchor, w: 1, d: 1, occ: { kind: "house" as const } })),
];

const OCCUPANCY = buildOccupancy(PLACED, terrainAt);

// Everything placed must also stand on land, but for the walls, which run into the
// sea on purpose. The grid cannot see the curved shore.
for (const { anchor, w, d, occ } of PLACED) {
    if (occ.kind === "wall") continue;
    const pier = occ.kind === "structure" && STRUCTURE_PLOTS.some((s) => s.model === occ.model && s.overWater);
    for (let di = 0; di < (pier ? 1 : w); di++) {
        for (let dj = 0; dj < d; dj++) {
            const [x, z] = cellCenter(anchor[0] + di, anchor[1] + dj);
            if (!insideCoast(x, z)) throw new Error(`[town] ${occ.kind} at cell ${key(anchor[0] + di, anchor[1] + dj)} is in the sea`);
        }
    }
}

// ---------------------------------------------------------------------------
// Deterministic scatter (stable, no flicker across renders).
//
// `mulberry32` used to be declared here. It now lives in `modules/random`, so
// the simulation's forage rolls and this scenery share one implementation (ADR
// 0005). The seeds below are unchanged, so the town is placed identically.
// ---------------------------------------------------------------------------

/** Stable per-cell seed. */
const cellSeed = (i: number, j: number): number => (Math.imul(i | 0, 73856093) ^ Math.imul(j | 0, 19349663) ^ 0x9e3779b9) >>> 0;

// ---------------------------------------------------------------------------
// Derived RENDER ARRAYS (consumed by CityGlobalView3D.vue).
// ---------------------------------------------------------------------------

/** The hero buildings, keyed by id (position = block centre + offset). */
export const HERO_PLOTS: Partial<Record<BuildingID, HeroPlot>> = Object.fromEntries(
    Object.entries(BUILDING_PLOTS).map(([id, plot]) => {
        const [cx, cz] = blockCenter(plot.anchor[0], plot.anchor[1], 2, 2);
        return [id, {
            position: [cx + plot.offset[0], cz + plot.offset[1]] as Vec2,
            scale: plot.scale,
            rotationY: plot.rotationY ?? 0,
            tone: plot.tone,
        }];
    }),
) as Partial<Record<BuildingID, HeroPlot>>;

export interface StructureTransform {
    id: string;
    model: string;
    position: Vec2;
    rotationY: number;
    scale: number;
}

/** Decorative authored structures (the port, storage, the harbor's houses), ready to render. */
export const STRUCTURES: StructureTransform[] = STRUCTURE_PLOTS.map((s) => {
    const [cx, cz] = blockCenter(s.anchor[0], s.anchor[1], s.w, s.d);
    return {
        id: `struct-${s.model}-${s.anchor[0]}-${s.anchor[1]}`,
        model: s.model,
        position: [cx + s.offset[0], cz + s.offset[1]],
        rotationY: s.rotationY,
        scale: s.scale,
    };
});

/** The wall and tower cells, ready to build. */
export const WALLS: WallPiece[] = WALL_CELLS.map(({ cell, variant, axis }) => {
    const [x, z] = cellCenter(cell[0], cell[1]);
    return { kind: variant, x, z, axis: axis ?? "x" };
});

/** Half the ground a wall piece takes up along x and z, with some room. */
function wallReach({ kind, axis }: WallPiece): Vec2 {
    if (kind === "tower") return [1.75, 1.75];
    return axis === "x" ? [CELL / 2 + 0.5, 0.95] : [0.95, CELL / 2 + 0.5];
}

/** The two farm fields. */
export const FIELDS: GroundRect[] = [FIELD_1, FIELD_2].map((f) => ({
    x: (f.x0 + f.x1) / 2,
    z: (f.z0 + f.z1) / 2,
    w: f.x1 - f.x0,
    d: f.z1 - f.z0,
}));

const GATE_N = WALL_N_I * CELL; // -27
const GATE_E = WALL_E_J * CELL; // -21
const GATE_W = WALL_W_J * CELL; // +57
const FARM_TRACK_Z = -23.4; // between the east wall and the fields

/** Roads and tracks to paint. The two town roads follow ROAD_CELLS, a little narrower than a cell. */
export const ROADS: Road[] = [
    { from: [0, GATE_E - 4.5], to: [0, GATE_W + 3.5], width: 2.3 },
    { from: [GATE_N - 3, 0], to: [15.6, 0], width: 2.3 },
    // North gate, past the Lumber Mill, then on through the forest to the mine.
    { from: [-39, -0.5], to: [GATE_N - 2, 0], width: 1.5 },
    { from: [-39, -0.5], to: [-53, 4], width: 1.4 },
    { from: [-53, 4], to: [-61, 1.6], width: 1.4 },
    // To the Hunter's Lodge.
    { from: [-52, 3.8], to: [-51.2, 9], width: 1.4 },
    { from: [-51.2, 9], to: [-52, 14], width: 1.4 },
    // Out of the west gate and into the forest, where the painted ground fades out.
    { from: [0, GATE_W + 3], to: [4, GATE_W + 27], width: 2 },
    // Along the fields.
    { from: [-15, FARM_TRACK_Z - 0.2], to: [0, FARM_TRACK_Z], width: 1.4 },
    { from: [0, FARM_TRACK_Z], to: [14, FARM_TRACK_Z], width: 1.4 },
    ...QUAY_ROADS,
    ...LANE_ROADS,
];

/** Bare dirt under everything on the grid. */
const GRID_DIRT: GroundRect[] = [
    ...DENSE_ANCHORS.map(([i, j]) => rectAt(blockCenter(i, j, 2, 2), { x: 0, z: 0, w: 6.3, d: 5.7 })),
    ...HOUSE_SINGLES.map(([i, j]) => rectAt(cellCenter(i, j), { x: 0, z: 0, w: 2.9, d: 2.9 })),
    ...Object.values(BUILDING_PLOTS).map((p) => rectAt(blockCenter(p.anchor[0], p.anchor[1], 2, 2), p.yard)),
    ...STRUCTURE_PLOTS.map((s) => rectAt(blockCenter(s.anchor[0], s.anchor[1], s.w, s.d), s.yard)),
    ...FIELDS.map((f) => ({ ...f, w: f.w + 1.2, d: f.d + 0.8 })),
    // Under the quay, and a strip of bare ground in front of the Market
    { ...QUAY, x: QUAY.x - 0.5, w: QUAY.w + 1, d: QUAY.d + 0.6 },
    { x: 11.8, z: 7.6, w: 3.4, d: 7 },
];

function rectAt([x, z]: Vec2, r: GroundRect): GroundRect {
    return { x: x + r.x, z: z + r.z, w: r.w, d: r.d };
}

/** The west road past the old houses. It gets houses too, but it is already a road above. */
const WEST_ROAD = { points: [[0, 19.5], [0, GATE_W - 2]] as Vec2[], width: 2.3 };

/**
 * Houses along the west road and the lanes. They hold no cells, so a plot added to
 * the grid later replaces the ones in its way. A plot on a lane throws at load.
 */
export const LANE_HOUSES: Footprint[] = lineWithHouses([WEST_ROAD, ...LANES], (house) => {
    const corners = cornersOf(house);
    const spots: Vec2[] = [[house.x, house.z], ...corners];
    corners.forEach(([x, z], i) => {
        const [nx, nz] = corners[(i + 1) % 4];
        spots.push([(x + nx) / 2, (z + nz) / 2]);
    });
    return (
        spots.every(([x, z]) => insideTown(x, z) && insideCoast(x, z, 1.2)) &&
        !GRID_DIRT.some((r) => overlaps(house, { ...r, turn: 0 })) &&
        !WALLS.some((w) => overlaps(house, { x: w.x, z: w.z, w: 2 * wallReach(w)[0], d: 2 * wallReach(w)[1], turn: 0 })) &&
        !ROADS.some((r) => spots.some(([x, z]) => distanceToRoad(x, z, r) < r.width / 2 + 0.05))
    );
});

/** Bare dirt under everything that stands on the ground. A lane house has a little at its door. */
export const DIRT: GroundRect[] = [
    ...GRID_DIRT,
    ...LANE_HOUSES.map(({ x, z, turn }) => ({ x: x + Math.sin(turn) * 0.35, z: z + Math.cos(turn) * 0.35, w: 2.3, d: 2.3 })),
];

/** Distance to the middle line of a road. */
export function distanceToRoad(x: number, z: number, { from, to }: Road): number {
    const dx = to[0] - from[0];
    const dz = to[1] - from[1];
    const t = Math.min(1, Math.max(0, ((x - from[0]) * dx + (z - from[1]) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - from[0] - dx * t, z - from[1] - dz * t);
}

/** True inside the walls, down to the sea. */
export function insideTown(x: number, z: number): boolean {
    return x > GATE_N && z > GATE_E && z < GATE_W;
}

/** True on grass that nothing stands on, `margin` units clear of dirt and the shore. */
export function isOpenGrass(x: number, z: number, margin = 0, road_margin = margin): boolean {
    return (
        insideCoast(x, z, margin) &&
        !DIRT.some((r) => Math.abs(x - r.x) < r.w / 2 + margin && Math.abs(z - r.z) < r.d / 2 + margin) &&
        !ROADS.some((r) => distanceToRoad(x, z, r) < r.width / 2 + road_margin) &&
        !WALLS.some((w) => Math.abs(x - w.x) < wallReach(w)[0] && Math.abs(z - w.z) < wallReach(w)[1]) &&
        !onMountain(x, z)
    );
}

/** Single houses (1×1). `kit/houses.ts` picks their model and colors. */
export const DECORATIVE_HOUSES: HouseTransform[] = HOUSE_SINGLES.map(([i, j]) => ({
    id: `house-${i}-${j}`,
    position: cellCenter(i, j),
    rotationY: Math.round(mulberry32(cellSeed(i, j))() * 3) * (Math.PI / 2),
}));

/** Dense "5+" housing blocks (2×2) — centre of each merged block. */
export const DENSE_HOUSES: DenseHouseTransform[] = DENSE_ANCHORS.map(([i, j]) => ({
    id: `dense-${i}-${j}`,
    position: blockCenter(i, j, 2, 2),
    seed: cellSeed(i, j),
}));

// ---------------------------------------------------------------------------
// Trees — non-occupying decoration. Generated near the old forest/edge regions,
// then snapped to cells and filtered: grass/field terrain, no occupant, and a
// clearance ring around the outside hero buildings (Mill / Mine).
// ---------------------------------------------------------------------------

/** True when a cell lies inside the walled interior rectangle. */
const insideWalls = (i: number, j: number): boolean =>
    i >= INTERIOR_MIN_I && i <= INTERIOR_MAX_I && j >= INTERIOR_MIN_J && j <= INTERIOR_MAX_J;

const OUTSIDE_HEROES: Vec2[] = Object.values(BUILDING_PLOTS)
    .filter(({ anchor: [i, j] }) => !insideWalls(i, j))
    .map(({ anchor: [i, j] }) => blockCenter(i, j, 2, 2));

function treeCellOk(x: number, z: number, allowInterior = false): boolean {
    const i = Math.round(x / CELL);
    const j = Math.round(z / CELL);
    const t = terrainAt(i, j);
    if (t !== "grass" && t !== "field") return false;
    if (occupantCovers(OCCUPANCY, i, j)) return false;
    if (LANE_HOUSES.some((h) => Math.hypot(h.x - x, h.z - z) < 2.1)) return false;
    // Only the deliberate interior-greenery band may plant inside the walls. The
    // forest bands sit just beyond them and would otherwise seed a wood in town.
    if (!allowInterior && insideWalls(i, j)) return false;
    if (OUTSIDE_HEROES.some((p) => Math.hypot(p[0] - x, p[1] - z) < 5)) return false;
    // Keep the southern interior band (toward the sea and the port) open.
    if (i >= 3 && insideWalls(i, j)) return false;
    return true;
}

function buildTrees(seed: number): TreeTransform[] {
    const rnd = mulberry32(seed);
    const trees: TreeTransform[] = [];
    const tooClose = (x: number, z: number, min: number): boolean =>
        trees.some((t) => Math.hypot(t.position[0] - x, t.position[1] - z) < min);
    const push = (x: number, z: number, scale: number, allowInterior = false): void => {
        if (!treeCellOk(x, z, allowInterior)) return;
        trees.push({ id: `tree-${trees.length}`, position: [x, z], scale });
    };

    // Forest belt just beyond the north wall (i = -9, world x = -27) — it used to
    // start at x = -23, which now falls INSIDE the enlarged town.
    let made = 0;
    let attempts = 0;
    while (made < 60 && attempts < 3200) {
        attempts++;
        const x = -29 - rnd() * 9; // -29 .. -38
        const z = -24 + rnd() * 84; // -24 .. 60
        if (tooClose(x, z, 1.6)) continue;
        const before = trees.length;
        push(x, z, 0.85 + rnd() * 0.7);
        if (trees.length > before) made++;
    }

    // A dense scatter out toward the mountains (north), likewise pushed clear of
    // the new wall line.
    made = 0;
    attempts = 0;
    while (made < 36 && attempts < 3600) {
        attempts++;
        const x = -29 - rnd() * 17; // -29 .. -46
        const z = -13 - rnd() * 30; // -13 .. -43
        if (tooClose(x, z, 2.0)) continue;
        const before = trees.length;
        push(x, z, 0.8 + rnd() * 0.7);
        if (trees.length > before) made++;
    }

    // Greenery inside the walls, over the full 13×25 interior. The north-east is left
    // unhoused, as room for future buildings, so trees keep it from being bare grass.
    // In the west they fill the gaps between the houses. Trees do not occupy cells,
    // so they cost nothing in buildable 2×2 anchors.
    made = 0;
    attempts = 0;
    while (made < 48 && attempts < 3700) {
        attempts++;
        const x = (INTERIOR_MIN_I + rnd() * (INTERIOR_MAX_I - INTERIOR_MIN_I)) * CELL; // -24 .. 12
        const z = (INTERIOR_MIN_J + rnd() * (INTERIOR_MAX_J - INTERIOR_MIN_J)) * CELL; // -18 .. 54
        if (tooClose(x, z, 2.2)) continue;
        const before = trees.length;
        push(x, z, 0.7 + rnd() * 0.45, true);
        if (trees.length > before) made++;
    }

    // Edges of the map (skipping the sea side, south/+x).
    made = 0;
    attempts = 0;
    while (made < 30 && attempts < 3000) {
        attempts++;
        const x = (rnd() * 2 - 1) * 46; // -46 .. 46
        const z = (rnd() * 2 - 1) * 46;
        if (Math.hypot(x, z) < 34) continue; // only out near the edges
        if (tooClose(x, z, 2.6)) continue;
        const before = trees.length;
        push(x, z, 0.8 + rnd() * 0.7);
        if (trees.length > before) made++;
    }

    return trees;
}

/** The last scatter band reaches past the curved shore, so drop what landed on the beach or in the sea. */
export const TREES: TreeTransform[] = buildTrees(1344).filter((t) => insideCoast(t.position[0], t.position[1], 1));
