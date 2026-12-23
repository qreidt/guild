import { test } from "node:test";
import assert from "node:assert/strict";
import { distanceToRoad, ROADS } from "./town-layout.ts";
import { WALKERS, walkerAt } from "./walkers.ts";

const loopLength = (w: (typeof WALKERS)[number]): number => w.loop.at[w.loop.at.length - 1];

test("walkers never leave the roads", () => {
    for (const [i, w] of WALKERS.entries()) {
        const lap = loopLength(w) / w.speed;
        for (let t = 0; t < lap; t += 0.25) {
            const { x, z } = walkerAt(w, t);
            assert.ok(
                ROADS.some((r) => distanceToRoad(x, z, r) <= r.width / 2),
                `walker ${i} is off the road at ${x.toFixed(2)}, ${z.toFixed(2)}`,
            );
        }
    }
});

test("walkers move at their own speed, face where they go, and never jump", () => {
    const step = 1 / 60;
    for (const w of WALKERS) {
        const lap = loopLength(w) / w.speed;
        let facing = 0;
        let frames = 0;
        for (let t = 0; t < lap; t += step) {
            const a = walkerAt(w, t);
            const b = walkerAt(w, t + step);
            const [dx, dz] = [b.x - a.x, b.z - a.z];
            assert.ok(Math.hypot(dx, dz) <= w.speed * step + 1e-9);
            facing += (dx * Math.sin(a.rotationY ?? 0) + dz * Math.cos(a.rotationY ?? 0)) / (w.speed * step);
            frames++;
        }
        assert.ok(facing / frames > 0.95, `faces ${(facing / frames).toFixed(2)} of the way it walks`);
    }
});
