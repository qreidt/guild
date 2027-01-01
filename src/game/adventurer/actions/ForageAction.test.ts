import { test } from "node:test";
import assert from "node:assert/strict";
import { setWorldSeed } from "../../../modules/random/random.ts";
import { ItemID } from "../../../modules/items/id.ts";
import { Proficiency } from "../../../modules/progression/stats.ts";
import { Location } from "../../../modules/world/location.ts";
import { Adventurer } from "../Adventurer.ts";
import { ForageAction } from "./ForageAction.ts";

// Tick the action directly; the controller's timers would keep the process alive.

const HELD = 8;
const QUANTITY = 10;

/** An adventurer standing at the Forest, two Bloodroot short of a quest for ten. */
function twoShort(): Adventurer {
    const adventurer = new Adventurer("Test");
    adventurer.location = Location.Forest;
    adventurer.inventory.putGood(ItemID.Bloodroot, HELD);
    return adventurer;
}

test("a capped shift finishes in the tick the adventurer holds the quantity", () => {
    // Seed 63 puts this adventurer's second find on the third of six ticks. None of the
    // three rolls is near the chance of 0.5, so a small change to it moves nothing. The
    // stream is keyed by the adventurer's id, so keep this case first in the file.
    setWorldSeed(63);
    const adventurer = twoShort();
    const shift = new ForageAction(adventurer, ItemID.Bloodroot, Location.Forest, QUANTITY);

    shift.start();
    for (let tick = 1; tick <= 3; tick++) shift.tick();

    assert.equal(shift.isDone(), true);
    assert.equal(adventurer.inventory.getCount(ItemID.Bloodroot), QUANTITY);
});

test("a shift without a count runs its full length", () => {
    setWorldSeed(1);
    const adventurer = twoShort();
    const shift = new ForageAction(adventurer, ItemID.Bloodroot, Location.Forest);

    shift.start();
    for (let tick = 1; tick < shift.total_ticks; tick++) {
        shift.tick();
    }
    assert.equal(shift.isDone(), false, "finished before the last tick");

    shift.tick();

    assert.equal(shift.isDone(), true);
    assert.equal(adventurer.inventory.getCount(ItemID.Bloodroot), HELD + shift.found);
});

/** Ticks the adventurer to the end of the shift. The board is empty, so what they pick after it is a wait. */
function work(adventurer: Adventurer, shift: ForageAction): void {
    shift.start();
    adventurer.active_action = shift;
    while (!shift.isDone()) adventurer.handleTick();
}

test("a shift teaches Herbalism by the ticks it took, so an early end teaches less", () => {
    setWorldSeed(1);
    const full = twoShort();
    work(full, new ForageAction(full, ItemID.Bloodroot, Location.Forest));
    assert.equal(full.experience.get(Proficiency.Herbalism), 60);

    // They hold enough after one more find, whichever tick that is.
    const early = twoShort();
    const shift = new ForageAction(early, ItemID.Bloodroot, Location.Forest, HELD + 1);
    work(early, shift);
    assert.ok(shift.ticks_worked < shift.total_ticks, "the shift did not end early");
    assert.equal(early.experience.get(Proficiency.Herbalism), 10 * shift.ticks_worked);
});

test("a shift teaches nothing before it finishes", () => {
    const adventurer = twoShort();
    adventurer.active_action = new ForageAction(adventurer, ItemID.Bloodroot, Location.Forest);
    adventurer.active_action.start();

    for (let tick = 1; tick < adventurer.active_action.total_ticks; tick++) adventurer.handleTick();

    assert.equal(adventurer.experience.size, 0);
});
