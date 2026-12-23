import { mulberry32, type RandomFn } from "../../../../../modules/random/random.ts";
import { MAP_CENTER } from "../camera-rig.ts";
import { PALETTE } from "../palette.ts";
import { insideTown, isOpenGrass, MOUNTAINS, TREES } from "../town-layout.ts";
import { Kit, type Vec3 } from "./kit.ts";
import type { Instance, MeshData } from "./mesh-data.ts";

/**
 * Trees, bushes, rocks and mountains. Leaves are white in the models, and each
 * copy brings its own color. Near the middle of the map the trees are detailed. Beyond
 * `DETAIL_RADIUS` a simple shape stands in, since the camera sees it from far out.
 */

const TAU = Math.PI * 2;
const WHITE = "#ffffff";
const TRUNK = PALETTE.wood.barrel;
const DETAIL_RADIUS = 70;

// ---- models ----------------------------------------------------------------

/** Stacked skirts of needles with a ragged hem. */
function conifer(seed: number, skirts: number, rise: number): MeshData {
    const k = new Kit(seed);
    const points = 18;
    k.cylinder(0.2, 0.12, 1, 0, 0, 0, TRUNK, { sides: 7 });
    for (let s = 0; s < skirts; s++) {
        const up = s / skirts;
        const radius = 1.02 - 0.68 * up;
        const h = 1 - 0.25 * up;
        const y = 0.62 + s * rise;
        const turn = k.rnd() * 6;
        const color = k.tint(WHITE, 0.06);
        const tip: Vec3 = [(k.rnd() - 0.5) * 0.08, y + h, (k.rnd() - 0.5) * 0.08];
        const center: Vec3 = [0, y + h * 0.3, 0];
        const ring = (at: (i: number) => { r: number; y: number }): Vec3[] =>
            Array.from({ length: points }, (_, i): Vec3 => {
                const a = turn + (i / points) * TAU;
                const p = at(i);
                return [Math.cos(a) * p.r, p.y, Math.sin(a) * p.r];
            });
        const hem = ring((i) => {
            const out = i % 2 === 0;
            return { r: radius * (out ? 1 : 0.7) * (0.92 + k.rnd() * 0.16), y: y + (out ? -0.05 : 0.16) };
        });
        const waist = ring(() => ({ r: radius * 0.52, y: y + h * 0.52 }));
        const shade = (p: Vec3): number => 0.62 + 0.42 * Math.min(1, Math.max(0, (p[1] - y) / h)) + up * 0.12;
        for (let i = 0; i < points; i++) {
            const next = (i + 1) % points;
            k.face([hem[i], hem[next], waist[next], waist[i]], color, center, { shade });
            k.face([waist[i], waist[next], tip], color, center, { shade });
            k.face([hem[i], hem[next], [0, y + 0.2, 0]], color, [0, y + 1, 0], { shade: () => 0.45 });
        }
    }
    return k.build();
}

function clump(k: Kit, balls: [number, number, number, number][], lumps: number, ao?: number): void {
    for (const [x, y, z, r] of balls) k.blob(r, x, y, z, WHITE, { lumps, ao });
}

function roundTree(): MeshData {
    const k = new Kit(32);
    k.cylinder(0.2, 0.13, 1, 0, 0, 0, TRUNK, { sides: 7 });
    clump(
        k,
        [
            [0, 1.55, 0, 0.78], [0.45, 1.25, 0.2, 0.5], [-0.42, 1.3, -0.2, 0.52],
            [0.05, 1.2, -0.45, 0.48], [-0.1, 1.2, 0.45, 0.48], [0.1, 2.1, 0.05, 0.5],
        ],
        0.13,
        0.42,
    );
    return k.build();
}

function farTree(): MeshData {
    const k = new Kit(35);
    k.cylinder(0.2, 0.14, 0.8, 0, 0, 0, TRUNK, { sides: 5 });
    k.cylinder(1, 0.45, 1.3, 0, 0.6, 0, "#e6e6e6", { sides: 7 });
    k.cylinder(0.75, 0.02, 1.7, 0, 1.6, 0, WHITE, { sides: 7 });
    return k.build();
}

function bush(): MeshData {
    const k = new Kit(41);
    clump(k, [[0, 0.22, 0, 0.36], [0.32, 0.16, 0.12, 0.27], [-0.28, 0.17, 0.1, 0.28], [0.02, 0.15, -0.3, 0.26]], 0.12);
    return k.build();
}

function rock(): MeshData {
    const k = new Kit(42);
    k.blob(0.62, 0, 0.18, 0, PALETTE.stone, { sy: 0.8, lumps: 0.2 });
    k.blob(0.36, 0.62, 0.08, 0.28, PALETTE.stoneDark, { sy: 0.8, lumps: 0.2 });
    k.blob(0.2, -0.5, 0.05, 0.42, PALETTE.stone, { lumps: 0.2 });
    return k.build();
}

// ---- mountains ---------------------------------------------------------------

interface Peak {
    x: number;
    z: number;
    r: number;
    snow: boolean;
}

/** The ridge behind the forest, to the north. The layout's own MOUNTAINS stand in front of it. */
const RIDGE: Peak[] = (
    [
        [-60, -40, 11, 1], [-53, -57, 9, 0], [-72, -26, 12, 1], [-69, -52, 13, 1], [-84, -40, 14, 1], [-80, -10, 9, 0],
        [-86, 16, 11, 1], [-95, -6, 13, 1], [-92, 36, 12, 0], [-70, -72, 11, 1], [-90, -68, 14, 1], [-104, 14, 14, 1],
        [-106, -30, 15, 1], [-104, 44, 13, 1], [-52, -76, 8, 0], [-112, -56, 14, 1], [-108, 70, 13, 0],
    ] as const
).map(([x, z, r, snow]) => ({ x, z, r, snow: snow === 1 }));

function mountains(): MeshData {
    const k = new Kit(43);
    /** One tall lump with five lower ones around it. */
    const crag = (x: number, z: number, r: number, top: number, spread: number, tall: number, turn: number): void => {
        for (let i = 0; i < 6; i++) {
            const a = i * 1.1 + turn;
            const out = i ? r * spread : 0;
            const size = (i ? 0.42 : top) * r;
            const tone = i % 2 ? PALETTE.stone : PALETTE.stoneDark;
            k.blob(size, x + Math.cos(a) * out, size * 0.3, z + Math.sin(a) * out, tone, { sy: i ? 0.95 : tall, lumps: 0.18 });
        }
    };
    for (const { x, z, r, snow } of RIDGE) {
        crag(x, z, r, 0.7, 0.6, 1.35, x);
        if (snow) k.blob(r * 0.36, x, r * 0.93, z, PALETTE.snow, { sy: 0.75, lumps: 0.16 });
    }
    for (const { position: [x, z], radius } of MOUNTAINS) crag(x, z, radius, 0.66, 0.55, 1.15, 0);
    return k.build();
}

// ---- where they grow -----------------------------------------------------------

/** The last two tones are for round trees and bushes only, so the forest stays green. */
const LEAVES = PALETTE.leaves;
const CONIFER_TONES = 4;

function grow(rnd: RandomFn, x: number, z: number, scale: number, tones: number): Instance {
    return { x, z, rotationY: rnd() * TAU, scale, color: LEAVES[Math.floor(rnd() * tones)] };
}

/** How wooded a place is. The north and the far west are thickest. */
function woodiness(x: number, z: number): number {
    return (
        Math.sin(x * 0.085 + 1.3) +
        Math.sin(z * 0.07 + x * 0.03) +
        (x < -48 ? 0.9 : 0) +
        (z > 32 ? 0.5 : 0) -
        (z < -44 && x > -30 ? 0.5 : 0)
    );
}

function plantTrees(): { near: [Instance[], Instance[], Instance[]]; far: Instance[] } {
    const near: [Instance[], Instance[], Instance[]] = [[], [], []];
    const far: Instance[] = [];

    // The layout's own trees, in and around the town.
    const town = mulberry32(9);
    for (const { position: [x, z], scale } of TREES) {
        const kind = town() < 0.42 ? 0 : town() < 0.5 ? 1 : 2;
        if (isOpenGrass(x, z, 0.2)) near[kind].push(grow(town, x, z, scale, kind === 2 ? LEAVES.length : CONIFER_TONES));
    }

    // The forest beyond, out to the farthest ground the camera can see.
    const rnd = mulberry32(10);
    for (let i = 0; i < 10250; i++) {
        const x = -181 + rnd() * 206;
        const z = -150 + rnd() * 324;
        const around_town = x > -50 && x < 20 && z > -48 && z < 34;
        if (around_town || insideTown(x, z) || woodiness(x, z) < 0.35 + rnd() * 0.9) continue;
        if (RIDGE.some((p) => Math.hypot(x - p.x, z - p.z) < p.r * 0.95)) continue;
        if (!isOpenGrass(x, z, 1, 2)) continue;
        const tree = grow(rnd, x, z, 0.95 + rnd() * 0.55, CONIFER_TONES);
        if (Math.hypot(x - MAP_CENTER.x, z - MAP_CENTER.z) < DETAIL_RADIUS) near[rnd() < 0.6 ? 0 : 1].push(tree);
        else far.push(tree);
    }
    return { near, far };
}

function scatter(seed: number, count: number, make: (rnd: RandomFn, x: number, z: number) => Instance): Instance[] {
    const rnd = mulberry32(seed);
    const out: Instance[] = [];
    for (let i = 0; i < count * 8 && out.length < count; i++) {
        const x = -90 + rnd() * 112;
        const z = -71 + rnd() * 172;
        if (isOpenGrass(x, z, 0.8)) out.push(make(rnd, x, z));
    }
    return out;
}

/** Split copies into square areas, so the renderer can skip the ones out of view. */
export function byArea(instances: Instance[], size: number): Instance[][] {
    const areas = new Map<string, Instance[]>();
    for (const it of instances) {
        const id = `${Math.floor(it.x / size)},${Math.floor(it.z / size)}`;
        const area = areas.get(id);
        if (area) area.push(it);
        else areas.set(id, [it]);
    }
    return [...areas.values()];
}

export interface Planting {
    id: string;
    data: MeshData;
    instances: Instance[];
}

function plantAll(): Planting[] {
    const { near, far } = plantTrees();
    const far_tree = farTree();
    return [
        { id: "conifer", data: conifer(30, 4, 0.56), instances: near[0] },
        { id: "tall-conifer", data: conifer(31, 5, 0.5), instances: near[1] },
        { id: "round-tree", data: roundTree(), instances: near[2] },
        ...byArea(far, 80).map((instances, i) => ({ id: `far-${i}`, data: far_tree, instances })),
        {
            id: "bush",
            data: bush(),
            instances: scatter(44, 240, (rnd, x, z) => grow(rnd, x, z, 0.8 + rnd() * 0.7, LEAVES.length)),
        },
        {
            id: "rock",
            data: rock(),
            instances: scatter(45, 110, (rnd, x, z) => ({ x, z, rotationY: rnd() * TAU, scale: 0.6 + rnd() * 0.9 })),
        },
    ];
}

export const PLANTINGS: readonly Planting[] = plantAll();
export const MOUNTAINS_MESH: MeshData = mountains();
