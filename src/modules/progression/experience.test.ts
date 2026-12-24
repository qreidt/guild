import { test } from "node:test";
import assert from "node:assert/strict";
import { levelFor, levelProgress } from "./experience.ts";

test("level n takes 50 × n × n experience, and not a point less", () => {
    assert.equal(levelFor(0), 0);
    assert.equal(levelFor(49), 0);
    assert.equal(levelFor(50), 1);
    assert.equal(levelFor(4_999), 9);
    assert.equal(levelFor(5_000), 10);
    assert.equal(levelFor(500_000), 100);
});

test("progress starts at 0 with each level and fills up towards the next one", () => {
    // Level 1 starts at 50 and level 2 at 200, so 125 is halfway.
    assert.equal(levelProgress(0), 0);
    assert.equal(levelProgress(50), 0);
    assert.equal(levelProgress(125), 0.5);
    assert.equal(levelProgress(200), 0);
});

test("level 100 is the last one", () => {
    assert.equal(levelFor(10_000_000), 100);
    assert.equal(levelProgress(500_000), 1);
    assert.equal(levelProgress(10_000_000), 1);
});
