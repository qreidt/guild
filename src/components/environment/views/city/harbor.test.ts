import { test } from "node:test";
import assert from "node:assert/strict";
import { insideCoast } from "./coast.ts";
import { PIERS, QUAY, QUAY_EDGE } from "./harbor.ts";
import { HARBOR_HOUSES, HARBOR_MESH } from "./kit/harbor.ts";
import type { MeshData } from "./kit/mesh-data.ts";
import { PLANTINGS } from "./kit/nature.ts";
import { overlaps, type Footprint } from "./lanes.ts";
import { LANE_HOUSES, STRUCTURES } from "./town-layout.ts";
import { WALKERS, walkerAt } from "./walkers.ts";

const flat = (r: { x: number; z: number; w: number; d: number }): Footprint => ({ ...r, turn: 0 });
const onQuay = (x: number, z: number): boolean => Math.abs(x - QUAY.x) < QUAY.w / 2 && Math.abs(z - QUAY.z) < QUAY.d / 2;

test("the piers start at the quay, and the quay reaches from land to open water", () => {
    assert.ok(insideCoast(QUAY.x - QUAY.w / 2, QUAY.z));
    assert.ok(!insideCoast(QUAY_EDGE, QUAY.z, 2));
    assert.ok(PIERS.some((p) => p.x - p.w / 2 <= QUAY_EDGE));
});

test("no house and no plant stands on the quay", () => {
    assert.ok(!LANE_HOUSES.some((h) => overlaps(h, flat(QUAY))));
    for (const { id, instances } of PLANTINGS) assert.ok(!instances.some(({ x, z }) => onQuay(x, z)), `${id} grows through the stone`);
});

test("the harbor's houses stand on dry land", () => {
    const own = STRUCTURES.filter((s) => s.model in HARBOR_HOUSES);
    assert.equal(own.length, Object.keys(HARBOR_HOUSES).length);
    for (const { position: [x, z] } of own) assert.ok(insideCoast(x, z, 2));
});

/** Corners of everything in the harbor between a walker's shins and hat, thinned out. */
function thingsInTheWay(): [number, number][] {
    const out = new Map<string, [number, number]>();
    const add = ({ position }: MeshData, x0 = 0, z0 = 0, turn = 0): void => {
        const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
        for (let i = 0; i < position.length; i += 3) {
            const [px, y, pz] = [position[i], position[i + 1], position[i + 2]];
            if (y < 0.25 || y > 1.8) continue;
            const [x, z] = [x0 + px * cos + pz * sin, z0 + pz * cos - px * sin];
            out.set(`${x.toFixed(1)} ${z.toFixed(1)}`, [x, z]);
        }
    };
    add(HARBOR_MESH);
    for (const { model, position: [x, z], rotationY } of STRUCTURES) if (model in HARBOR_HOUSES) add(HARBOR_HOUSES[model], x, z, rotationY);
    return [...out.values()];
}

test("people walk around the harbor's cargo and houses", () => {
    const things = thingsInTheWay();
    for (const w of WALKERS) {
        const lap = w.loop.at[w.loop.at.length - 1] / w.speed;
        for (let t = 0; t < lap; t += 0.2) {
            const { x, z } = walkerAt(w, t);
            if (x < 8 || Math.abs(z - QUAY.z) > 14) continue;
            const near = Math.min(...things.map(([tx, tz]) => Math.hypot(tx - x, tz - z)));
            assert.ok(near > 0.3, `someone walks into something at ${x.toFixed(2)}, ${z.toFixed(2)}`);
        }
    }
});
