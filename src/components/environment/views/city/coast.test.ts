import { test } from "node:test";
import assert from "node:assert/strict";
import { COAST, insideCoast, LAND_BACK_X, landSheet, shoreBand, shoreX } from "./coast.ts";
import type { MeshData } from "./kit/mesh-data.ts";

/** Smallest upward share of any triangle's normal, from its corner order. */
function lowestFacing(mesh: MeshData): number {
    const p = mesh.position;
    const index = mesh.index ?? [];
    let lowest = 1;
    for (let t = 0; t < index.length; t += 3) {
        const [a, b, c] = [index[t] * 3, index[t + 1] * 3, index[t + 2] * 3];
        const u = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]];
        const v = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]];
        const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        lowest = Math.min(lowest, n[1] / Math.hypot(...n));
    }
    return lowest;
}

test("z only grows along the coast, so every z has one shore", () => {
    for (let i = 1; i < COAST.length; i++) assert.ok(COAST[i].z > COAST[i - 1].z, `at point ${i}`);
});

test("normals are unit length and point out to sea", () => {
    for (const p of COAST) {
        assert.ok(Math.abs(Math.hypot(p.nx, p.nz) - 1) < 1e-9);
        assert.ok(p.nx > 0);
    }
});

test("the town square is on land and the open sea is not", () => {
    assert.equal(insideCoast(0, 0), true);
    assert.equal(insideCoast(-200, 200), true);
    assert.equal(insideCoast(60, 0), false);
    assert.equal(insideCoast(shoreX(10) - 1, 10), true);
    assert.equal(insideCoast(shoreX(10) - 1, 10, 2), false);
});

test("shore bands and land face up", () => {
    const beach = shoreBand({ out: 0.24, y: -0.24, color: "#ecd3a0" }, { out: 2.1, y: -0.52, color: "#ecd3a0" });
    assert.ok(lowestFacing(beach) > 0);
    assert.ok(lowestFacing(landSheet(0, LAND_BACK_X, (x, z) => [x, z])) > 0.99);
});
