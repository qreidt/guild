import { test } from "node:test";
import assert from "node:assert/strict";
import { ItemID } from "../../../../modules/items/id.ts";
import gameController from "../../../controllers/GameController.ts";
import { IronMine } from "../IronMine.ts";
import { LumberMill } from "../LumberMill.ts";
import type { Action } from "./Action.ts";
import { BuildingID, type BaseBuilding } from "./Building.ts";

// Tick the building directly; the controller's timers would keep the process alive.

/** The first tick at this hour. Tick 0 is 06:00. */
const at = (hour: number): number => ((hour - 6 + 24) % 24) * 2;

/** Every tick from one to just before another. */
function live(building: BaseBuilding, from: number, to: number): void {
    for (let tick = from; tick < to; tick++) building.handleTick(gameController.city, tick);
}

const nameOf = (action: Action | null): string | null => action && action.static.name;

/** What each worker just finished, and what they took up. */
const slots = (building: BaseBuilding) =>
    building.workers.map(({ finished_action, active_action }) => [nameOf(finished_action), nameOf(active_action)]);

test("a finished action is kept for one tick, beside the next one, which has had no work yet", () => {
    const mine = new IronMine();
    const [miner] = mine.workers;

    live(mine, 0, 1);
    const first = miner.active_action!;
    assert.equal(miner.finished_action, null);

    live(mine, 1, 2);
    assert.equal(miner.finished_action, first);
    assert.notEqual(miner.active_action, first);
    assert.equal(miner.active_action!.ticks_remaining, 2);

    live(mine, 2, 3);
    assert.equal(miner.finished_action, null);
    assert.equal(miner.active_action!.ticks_remaining, 1);
});

test("the hand-off costs no time: 24 ticks of 2-tick work bring 12 ore", () => {
    const mine = new IronMine();
    const before = mine.inventory.getCount(ItemID.IronOre);
    live(mine, at(6), at(18));
    assert.equal(mine.inventory.getCount(ItemID.IronOre), before + 12);
});

test("two workers who finish together do not take the same goods", () => {
    // The city's own. A second one would stock the same shelf again.
    const apothecary = gameController.city.buildings.get(BuildingID.Apothecary)!;

    // Ten Bloodroot: two brews of 3 leave 4, which is enough for one more and not for two.
    live(apothecary, 0, 12);

    assert.deepEqual(slots(apothecary), [
        ["BrewHealthPotion", "BrewHealthPotion"],
        ["BrewHealthPotion", "BrewManaPotion"],
    ]);
    assert.equal(apothecary.inventory.getCount(ItemID.Bloodroot), 1);
});

test("two workers who finish together do not sell the same goods", () => {
    const lodge = gameController.city.buildings.get(BuildingID.HuntersLodge)!;

    lodge.inventory.putGood(ItemID.Meat, 4);
    live(lodge, 0, 3);
    assert.deepEqual(slots(lodge), [[null, "SellSurplus"], ["Wait", "Wait"]]);

    // More meat comes in during the sale, so both are free with something to sell.
    lodge.inventory.putGood(ItemID.Meat, 2);
    live(lodge, 3, 4);
    assert.deepEqual(slots(lodge), [["SellSurplus", "SellSurplus"], ["Wait", "Wait"]]);

    live(lodge, 4, 8);
    assert.equal(lodge.inventory.getCount(ItemID.Meat), 0);
});

test("nobody takes up work in the last tick of the day", () => {
    const mill = new LumberMill();
    const [lumberjack] = mill.workers;

    // A tree takes 6 ticks, so one begun at 15:00 is down in the tick that ends at 18:00.
    live(mill, at(15), at(18));
    const tree = lumberjack.active_action!;
    assert.ok(tree.isDone());
    assert.equal(lumberjack.finished_action, null);

    // The lumber stays on the shelf overnight, and the morning starts with it.
    live(mill, at(18), at(5.5) + 1);
    assert.equal(mill.inventory.getCount(ItemID.Lumber), 1);
    assert.equal(lumberjack.active_action, tree);

    live(mill, 48, 49);
    assert.equal(nameOf(lumberjack.active_action), "MakeWood");
    assert.equal(lumberjack.active_action!.ticks_worked, 1);
    assert.equal(mill.inventory.getCount(ItemID.Lumber), 0);
});
