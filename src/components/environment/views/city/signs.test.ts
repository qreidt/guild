import { test } from "node:test";
import assert from "node:assert/strict";
import { spreadSigns, type SignSpot } from "./signs.ts";

const sign = (x: number, y: number, width = 120): SignSpot => ({ x, y, width, height: 46 });

const covers = (a: SignSpot, b: SignSpot): boolean =>
    Math.abs(a.x - b.x) < (a.width + b.width) / 2 && a.y > b.y - b.height && b.y > a.y - a.height;

test("signs with room stay where they are", () => {
    const spots = [sign(100, 200), sign(400, 200), sign(100, 300)];
    spreadSigns(spots);
    assert.deepEqual(spots.map((s) => s.y), [200, 200, 300]);
});

test("the nearest sign stays and the ones behind it go up until none covers another", () => {
    const spots = [sign(500, 280), sign(520, 300, 180), sign(470, 290), sign(600, 262)];
    spreadSigns(spots);
    assert.equal(spots[1].y, 300);
    for (const a of spots) for (const b of spots) if (a !== b) assert.ok(!covers(a, b), JSON.stringify([a, b]));
});

test("a sign near the top of the canvas shows in full", () => {
    const spots = [sign(300, 12)];
    spreadSigns(spots);
    assert.ok(spots[0].y >= spots[0].height);
});
