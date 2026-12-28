import { test } from "node:test";
import assert from "node:assert/strict";
import gameController from "../../../controllers/GameController.ts";
import { LumberMill } from "../LumberMill.ts";

// Tick the building directly; the controller's timers would keep the process alive.

/** The first tick at this hour. Tick 0 is 06:00. */
const at = (hour: number): number => ((hour - 6 + 24) % 24) * 2;

/** Every tick from one hour to just before another. */
function live(mill: LumberMill, from: number, to: number): void {
    for (let tick = at(from); tick < at(to); tick++) mill.handleTick(gameController.city, tick);
}

test("work that is half done at 18:00 waits for the morning, as it was", () => {
    const mill = new LumberMill();
    live(mill, 17, 18);

    const action = mill.workers[0].active_action;
    assert.ok(action && !action.isDone());
    const left = action.ticks_remaining;

    live(mill, 18, 5.5);
    assert.equal(mill.workers[0].active_action, action);
    assert.equal(action.ticks_remaining, left);

    live(mill, 6, 6.5);
    assert.equal(action.ticks_remaining, left - 1);
});

test("nobody starts work in a closed building", () => {
    const mill = new LumberMill();
    live(mill, 18, 5.5);
    assert.equal(mill.workers[0].active_action, null);
});
