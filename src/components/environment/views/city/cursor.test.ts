import { test } from "node:test";
import assert from "node:assert/strict";
import { groundAt, type Pose } from "./camera-rig.ts";
import { plotUnder } from "./cursor.ts";
import type { Vec2 } from "./town-layout.ts";

const POSE: Pose = { x: 0, z: 0, yaw: Math.PI / 4, zoom: 0.5 };
const ASPECT = 4 / 3;

test("the pointer finds a building by its base and by its roof", () => {
    const plots: Vec2[] = [[0, 0]];
    assert.deepEqual(plotUnder(POSE, ASPECT, 0, 0, plots), [0, 0]);

    // Go up the screen from the plot. For a while the ground there is behind the building.
    let ny = 0;
    const behind = (y: number): number => {
        const at = groundAt(POSE, ASPECT, 0, y);
        return at ? Math.hypot(at.x, at.z) : Infinity;
    };
    while (behind(ny) < 3.5) ny += 0.01;
    assert.deepEqual(plotUnder(POSE, ASPECT, 0, ny, plots), [0, 0]);
});

test("open ground is no building", () => {
    assert.equal(plotUnder(POSE, ASPECT, 0, 0, []), null);
    assert.equal(plotUnder(POSE, ASPECT, 0, 0, [[12, 12], [-9, 3]]), null);
});

test("a point above the ground is nearer to the camera", () => {
    const low = groundAt(POSE, ASPECT, 0.2, 0.1);
    const high = groundAt(POSE, ASPECT, 0.2, 0.1, 3);
    assert.ok(low && high);
    // The camera stands on the +x, +z side of the target at this yaw.
    assert.ok(high.x + high.z > low.x + low.z);
});
