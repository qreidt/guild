import { test } from "node:test";
import assert from "node:assert/strict";
import { ItemID } from "../../modules/items/id.ts";
import { Proficiency } from "../../modules/progression/stats.ts";
import questService from "../../modules/quests/quest.service.ts";
import { setWorldSeed } from "../../modules/random/random.ts";
import { Location } from "../../modules/world/location.ts";
import { BuildingID } from "../city/buildings/common/Building.ts";
import gameController from "../controllers/GameController.ts";
import { Adventurer } from "./Adventurer.ts";
import { ForageAction } from "./actions/ForageAction.ts";
import { SleepAction } from "./actions/SleepAction.ts";
import { TravelAction } from "./actions/TravelAction.ts";

// Tick the adventurer directly; the controller's timers would keep the process alive.

const PURSE = { get: () => 1000, add: () => {} };

/** Someone in town who has claimed a quest for more herbs than they find in a day. */
function forager(): Adventurer {
    setWorldSeed(1);
    const who = new Adventurer("Test");
    const quest = questService.post(BuildingID.Apothecary, PURSE, {
        kind: "gather", item: ItemID.Bloodroot, quantity: 100, location: Location.Forest,
    }, 1)!;
    who.claimed_quest_id = questService.claim(quest.id, who.gid).id;
    return who;
}

/** Every tick from one to just before another. */
function live(who: Adventurer, from: number, to: number): void {
    for (let tick = from; tick < to; tick++) {
        gameController.tick = tick;
        who.handleTick();
    }
}

test("someone who arrives shows the walk beside the shift they take up", () => {
    const who = forager();
    live(who, 0, 4);

    assert.ok(who.finished_action instanceof TravelAction);
    assert.ok(who.active_action instanceof ForageAction);
    assert.equal(who.active_action.ticks_worked, 0);

    live(who, 4, 5);
    assert.equal(who.finished_action, null);
    assert.equal(who.active_action.ticks_worked, 1);
});

test("a finished shift teaches once, before the next one is picked", () => {
    const who = forager();
    live(who, 0, 10);
    assert.ok(who.finished_action instanceof ForageAction);
    assert.equal(who.experience.get(Proficiency.Herbalism), 60);

    // Five more ticks of the next shift add nothing until it is finished too.
    live(who, 10, 15);
    assert.equal(who.experience.get(Proficiency.Herbalism), 60);
    live(who, 15, 16);
    assert.equal(who.experience.get(Proficiency.Herbalism), 120);
});

test("someone who goes to bed at a hand-off still wakes at 05:30", () => {
    const who = new Adventurer("Test");

    // A wait ends in the tick before 19:30, so the sleep is picked there and begins at 19:30.
    live(who, 26, 27);
    assert.ok(who.active_action instanceof SleepAction);
    assert.equal(who.active_action.total_ticks, 20);

    live(who, 27, 47);
    assert.ok(who.finished_action instanceof SleepAction);
    assert.ok(!(who.active_action instanceof SleepAction));
});

test("an error at the hand-off leaves both slots empty, teaches once, and the next tick goes on", (t) => {
    const who = forager();
    live(who, 0, 9);

    const error = t.mock.method(console, "error", () => {});
    const get = t.mock.method(questService, "get", () => { throw new Error("no board"); });
    live(who, 9, 10);

    assert.equal(error.mock.callCount(), 1);
    assert.deepEqual([who.finished_action, who.active_action], [null, null]);
    assert.equal(who.experience.get(Proficiency.Herbalism), 60);

    get.mock.restore();
    live(who, 10, 11);
    assert.ok(who.active_action instanceof ForageAction);
    assert.equal(who.active_action.ticks_worked, 1);
    assert.equal(who.experience.get(Proficiency.Herbalism), 60);
});
