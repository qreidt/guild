import { test } from "node:test";
import assert from "node:assert/strict";
import { BuildingKit } from "./building-kit.ts";
import { HARBOR_MESH, SHIPS } from "./harbor.ts";
import { HOUSE_MODELS, HOUSES, placeHouses } from "./houses.ts";
import { cross, dot, Kit, sub, type Vec3 } from "./kit.ts";
import { BOAT, LANDMARKS, STRUCTURE_MODELS } from "./landmarks.ts";
import { CROP_PLOTS, CROPS, CROPS_MESH } from "./crops.ts";
import { FOLK_MODELS } from "./folk.ts";
import { COIN, ITEM_SHAPES, SACK } from "./items.ts";
import { PORTRAITS } from "./portraits.ts";
import { PUFF } from "./smoke.ts";
import type { MeshData } from "./mesh-data.ts";
import { byArea, MOUNTAINS_MESH, PLANTINGS } from "./nature.ts";
import { WALLS_MESH } from "./walls.ts";
import { insideCoast } from "../coast.ts";
import { FIELDS, HERO_PLOTS, STRUCTURES } from "../town-layout.ts";

type Triangle = { points: Vec3[]; normals: Vec3[] };

function triangles(mesh: MeshData): Triangle[] {
    const read = (from: Float32Array, v: number): Vec3 => [from[v * 3], from[v * 3 + 1], from[v * 3 + 2]];
    const out: Triangle[] = [];
    for (let v = 0; v < mesh.position.length / 3; v += 3) {
        const at = [v, v + 1, v + 2];
        out.push({ points: at.map((i) => read(mesh.position, i)), normals: at.map((i) => read(mesh.normal, i)) });
    }
    return out;
}

const facing = ({ points: [a, b, c] }: Triangle): Vec3 => cross(sub(b, a), sub(c, a));

/** Finite numbers, unit normals, and corners ordered so the lit side is the visible side. */
function checkMesh(name: string, mesh: MeshData): void {
    assert.ok(mesh.position.length > 0, `${name} is empty`);
    assert.equal(mesh.normal.length, mesh.position.length);
    assert.equal(mesh.color?.length, mesh.position.length);
    for (const list of [mesh.position, mesh.normal, mesh.color ?? []]) {
        for (const v of list) assert.ok(Number.isFinite(v), `${name} has a value that is not a number`);
    }
    for (const t of triangles(mesh)) {
        const n = facing(t);
        const area = Math.hypot(...n);
        for (const m of t.normals) {
            assert.ok(Math.abs(Math.hypot(...m) - 1) < 1e-4, `${name} has a normal that is not unit length`);
            if (area > 1e-6) assert.ok(dot(n, m) / area > -0.05, `${name} has a triangle lit from behind`);
        }
    }
}

const PARTS: Record<string, (k: BuildingKit) => void> = {
    box: (k) => k.box(1, 2, 0.5, 0, 0, 0, "#808080", { skew: 0.03, taper: 0.8 }),
    cylinder: (k) => k.cylinder(0.5, 0.3, 1, 0, 0, 0, "#808080"),
    cone: (k) => k.cylinder(0.5, 0, 1, 0, 0, 0, "#808080"),
    rock: (k) => k.blob(0.6, 0, 0, 0, "#808080", { detail: 0 }),
    leaves: (k) => k.blob(0.6, 0, 0, 0, "#808080", { smooth: true }),
    tile: (k) => k.tile(0.4, 0.6, 0.12, "#808080"),
    roof: (k) => k.roof(2, 1.6, 1, 0, "#808080"),
    walls: (k) => k.walls(2, 1.6, 1.2),
    window: (k) => k.window(0, 0, 0, 0),
    door: (k) => k.door(0, 0, 0),
    chimney: (k) => k.chimney(0, 0, 0, 1),
};

for (const [name, draw] of Object.entries(PARTS)) {
    test(`${name} is a sound mesh, also when turned and scaled`, () => {
        const k = new BuildingKit(1);
        draw(k);
        k.push(3, 1, -2, 0.4, 1.1, -0.3, 0.7);
        draw(k);
        checkMesh(name, k.build());
    });
}

for (const name of ["box", "cylinder", "cone", "rock", "leaves"]) {
    test(`every side of a ${name} faces out`, () => {
        const k = new BuildingKit(1);
        PARTS[name](k);
        const all = triangles(k.build());
        const points = all.flatMap((t) => t.points);
        const middle = [0, 1, 2].map((axis) => points.reduce((sum, p) => sum + p[axis], 0) / points.length) as Vec3;
        for (const t of all) {
            if (Math.hypot(...facing(t)) > 1e-6) assert.ok(dot(facing(t), sub(t.points[0], middle)) > 0);
        }
    });
}

test("pop returns to the frame before push", () => {
    const k = new Kit(1);
    k.push(5, 0, 0).pop().pop(9);
    k.box(1, 1, 1, 0, 0, 0, "#808080");
    assert.ok(k.build().position.every((v) => Math.abs(v) <= 1));
});

test("the same seed builds the same shape", () => {
    const build = (seed: number): MeshData => {
        const k = new BuildingKit(seed);
        k.walls(2, 1.6, 1.2);
        return k.build();
    };
    assert.deepEqual(build(4), build(4));
    assert.notDeepEqual(build(4), build(5));
});

test("house models are sound and the town places them the same way each time", () => {
    HOUSE_MODELS.forEach((m, i) => {
        checkMesh(`house ${i} frame`, m.frame);
        checkMesh(`house ${i} plaster`, m.plaster);
        checkMesh(`house ${i} roof`, m.roof);
    });
    assert.deepEqual(placeHouses(), HOUSES);
    assert.ok(HOUSES.every((h) => HOUSE_MODELS[h.model]));
});

test("every plot in the layout has a sound model", () => {
    for (const id of Object.keys(HERO_PLOTS)) assert.ok(LANDMARKS[id as keyof typeof LANDMARKS], `no model for ${id}`);
    for (const { model } of STRUCTURES) assert.ok(STRUCTURE_MODELS[model], `no model for ${model}`);
    for (const [name, mesh] of Object.entries({ ...LANDMARKS, ...STRUCTURE_MODELS, boat: BOAT })) checkMesh(name, mesh);
});

test("the harbor and its ships are sound", () => {
    checkMesh("harbor", HARBOR_MESH);
    for (const [name, mesh] of Object.entries(SHIPS)) checkMesh(name, mesh);
});

test("walls, mountains and plants are sound, and nothing grows in the sea", () => {
    checkMesh("walls", WALLS_MESH);
    checkMesh("mountains", MOUNTAINS_MESH);
    for (const { id, data, instances } of PLANTINGS) {
        checkMesh(id, data);
        assert.ok(instances.length > 0, `no ${id} was planted`);
        assert.ok(instances.every((it) => insideCoast(it.x, it.z)));
    }
});

test("splitting copies by area keeps every copy", () => {
    const all = PLANTINGS.flatMap((p) => p.instances);
    const areas = byArea(all, 40);
    assert.equal(areas.flat().length, all.length);
    for (const area of areas) {
        const xs = area.map((it) => it.x);
        assert.ok(Math.max(...xs) - Math.min(...xs) <= 40);
    }
});

test("both fields hold every crop, at mixed stages, inside their edges", () => {
    checkMesh("crops", CROPS_MESH);
    const inside = (f: (typeof FIELDS)[number], x: number, z: number): boolean =>
        Math.abs(x - f.x) <= f.w / 2 && Math.abs(z - f.z) <= f.d / 2;
    for (const field of FIELDS) {
        const plots = CROP_PLOTS.filter((p) => inside(field, p.x, p.z));
        for (const crop of CROPS) {
            const stages = new Set(plots.filter((p) => p.crop === crop).map((p) => p.stage));
            assert.ok(stages.size >= 2, `${crop} shows ${stages.size} stage(s) in the field at x ${field.x}`);
        }
    }
    for (let i = 0; i < CROPS_MESH.position.length; i += 3) {
        const [x, , z] = CROPS_MESH.position.slice(i, i + 3);
        assert.ok(FIELDS.some((f) => inside(f, x, z)), `a plant leaves the field at ${x}, ${z}`);
    }
});

test("townsfolk and smoke are sound", () => {
    FOLK_MODELS.forEach((mesh, i) => checkMesh(`person ${i}`, mesh));
    checkMesh("puff", PUFF);
});

test("items and portraits are sound", () => {
    for (const [name, mesh] of Object.entries({ ...ITEM_SHAPES, ...PORTRAITS, coin: COIN, sack: SACK })) checkMesh(name, mesh);
});
