import { test } from "node:test";
import assert from "node:assert/strict";
import { distanceToRoad, ROADS } from "./town-layout.ts";
import { WALKERS, walkerAt } from "./walkers.ts";

const loopLength = (w: (typeof WALKERS)[number]): number => w.loop.at[w.loop.at.length - 1];

test("walkers never leave the roads", () => {
    for (const [i, w] of WALKERS.entries()) {
        const lap = loopLength(w) / w.speed;
        for (let t = 0; t < lap; t += 0.25) {
            const { x, z } = walkerAt(w, t, 12);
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
            const a = walkerAt(w, t, 12);
            const b = walkerAt(w, t + step, 12);
            const [dx, dz] = [b.x - a.x, b.z - a.z];
            assert.ok(Math.hypot(dx, dz) <= w.speed * step + 1e-9);
            facing += (dx * Math.sin(a.rotationY ?? 0) + dz * Math.cos(a.rotationY ?? 0)) / (w.speed * step);
            frames++;
        }
        assert.ok(facing / frames > 0.95, `faces ${(facing / frames).toFixed(2)} of the way it walks`);
    }
});

/** How many walkers are out at an hour. */
const out = (hour: number): number => WALKERS.filter((w) => (walkerAt(w, 0, hour).scale ?? 1) > 0.1).length;

test("all walkers are out by day, and one in six at night", () => {
    assert.equal(out(12), WALKERS.length);
    for (const hour of [0, 4.5, 22]) assert.equal(out(hour), Math.ceil(WALKERS.length / 6));
});

test("walkers go in and come out a few at a time", () => {
    for (let hour = 0; hour < 24; hour += 0.5) {
        assert.ok(Math.abs(out(hour + 0.5) - out(hour)) <= WALKERS.length / 3, `a crowd vanishes or appears at ${hour}`);
    }
});
