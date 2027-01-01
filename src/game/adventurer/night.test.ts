import { test } from "node:test";
import assert from "node:assert/strict";
import { ItemID } from "../../modules/items/id.ts";
import questService from "../../modules/quests/quest.service.ts";
import type { Objective } from "../../modules/quests/common.ts";
import { setWorldSeed } from "../../modules/random/random.ts";
import { Location } from "../../modules/world/location.ts";
import { BuildingID } from "../city/buildings/common/Building.ts";
import type { Action } from "../city/buildings/common/Action.ts";
import gameController from "../controllers/GameController.ts";
import { Adventurer } from "./Adventurer.ts";
import { ForageAction } from "./actions/ForageAction.ts";
import { ShootAction } from "./actions/ShootAction.ts";
import { SleepAction } from "./actions/SleepAction.ts";
import { TravelAction } from "./actions/TravelAction.ts";

// Tick the adventurer directly; the controller's timers would keep the process alive.

/** The first tick at this hour. Tick 0 is 06:00. */
const at = (hour: number): number => ((hour - 6 + 24) % 24) * 2;

const PURSE = { get: () => 1000, add: () => {} };
/** More than anyone finds in a day, so the quest is never the reason to stop. */
const HERBS: Objective = { kind: "gather", item: ItemID.Bloodroot, quantity: 100, location: Location.Forest };
const DEER: Objective = { kind: "hunt", item: ItemID.Deer, quantity: 100, location: Location.Forest };

/** Someone with a quest of their own, standing here. */
function adventurer(location: Location, objective: Objective = HERBS): Adventurer {
    setWorldSeed(1);
    const who = new Adventurer("Test");
    who.location = location;
    who.claimed_quest_id = questService.claim(questService.post(BuildingID.Apothecary, PURSE, objective, 1)!.id, who.gid).id;
    return who;
}

/** Lives through every tick from one hour to just before another, and says what they did, in order. */
function live(who: Adventurer, from: number, to: number): Action[] {
    const done: Action[] = [];
    for (let tick = at(from); tick % 48 !== at(to); tick++) {
        gameController.tick = tick;
        who.handleTick();
        const action = who.finished_action ?? who.active_action!;
        if (done[done.length - 1] !== action) done.push(action);
    }
    return done;
}

test("someone free in the forest at 17:30 walks home, and sleeps once it is dark", () => {
    const who = adventurer(Location.Forest);
    const [walk, ...rest] = live(who, 17.5, 20);

    assert.ok(walk instanceof TravelAction && walk.destination === Location.Town);
    assert.equal(who.location, Location.Town);
    assert.ok(rest[rest.length - 1] instanceof SleepAction);
});

test("a shift that began at 17:00 is finished first, so they come home at 22:00", () => {
    const who = adventurer(Location.Forest);
    const [shift, walk] = live(who, 17, 22);

    assert.ok(shift instanceof ForageAction && shift.ticks_worked === shift.total_ticks);
    assert.ok(walk instanceof TravelAction && walk.isDone());
    assert.equal(who.location, Location.Town);

    const [sleep] = live(who, 22, 22.5);
    assert.ok(sleep instanceof SleepAction && sleep.total_ticks === 15);
});

test("someone close to an animal shoots before they go", () => {
    const who = adventurer(Location.Forest, DEER);
    who.tracked = ItemID.Deer;
    const [shot, walk] = live(who, 17.5, 18.5);

    assert.ok(shot instanceof ShootAction);
    assert.ok(walk instanceof TravelAction && walk.destination === Location.Town);
});

test("the last one sets out at 15:00", () => {
    assert.ok(live(adventurer(Location.Town), 15, 15.5)[0] instanceof TravelAction);

    const late = adventurer(Location.Town);
    assert.ok(!live(late, 15.5, 19.5).some((action) => action instanceof TravelAction));
    assert.equal(late.location, Location.Town);
});

test("sleep ends at 05:30 and teaches nothing", () => {
    const who = adventurer(Location.Town);
    const [sleep, ...rest] = live(who, 19.5, 5.5);

    assert.ok(sleep instanceof SleepAction && sleep.isDone());
    assert.equal(rest.length, 0);
    assert.equal(who.experience.size, 0);

    assert.ok(live(who, 5.5, 6)[0] instanceof TravelAction);
});
