import { test } from "node:test";
import assert from "node:assert/strict";
import { setWorldSeed } from "../../../modules/random/random.ts";
import { ItemID } from "../../../modules/items/id.ts";
import { Attribute, Proficiency } from "../../../modules/progression/stats.ts";
import { Location } from "../../../modules/world/location.ts";
import { Adventurer } from "../Adventurer.ts";
import { ShootAction } from "./ShootAction.ts";
import { TrackAction } from "./TrackAction.ts";

// Tick the actions directly; the controller's timers would keep the process alive.

const PREY = [ItemID.Rabbit, ItemID.Pheasant, ItemID.Fox, ItemID.Deer];

/** Level 50 takes this much experience. */
const LEVEL_50 = 50 * 50 ** 2;

function hunter(experience = 0): Adventurer {
    const adventurer = new Adventurer("Test");
    adventurer.location = Location.Forest;
    adventurer.experience.set(Proficiency.Tracking, experience);
    adventurer.experience.set(Proficiency.Bow, experience);
    return adventurer;
}

/** Ticks the adventurer to the end of the action. The board is empty, so what they pick after it is a wait. */
function work<A extends TrackAction | ShootAction>(adventurer: Adventurer, action: A): A {
    action.start();
    adventurer.active_action = action;
    while (!action.isDone()) adventurer.handleTick();
    return action;
}

const track = (who: Adventurer, prey: ItemID) => work(who, new TrackAction(who, prey, Location.Forest));
const shoot = (who: Adventurer, prey: ItemID) => work(who, new ShootAction(who, prey, Location.Forest));

test("a shot takes 1 tick, for every animal and at every level", () => {
    setWorldSeed(1);
    for (const experience of [0, LEVEL_50]) {
        for (const prey of PREY) {
            const who = hunter(experience);
            for (let i = 0; i < 20; i++) assert.equal(shoot(who, prey).ticks_worked, 1);
        }
    }
});

test("a hit brings one animal and a miss none, and both end being close to it", () => {
    setWorldSeed(1);
    const who = hunter();
    let [hits, misses] = [0, 0];

    for (let i = 0; i < 40; i++) {
        who.tracked = ItemID.Deer;
        if (shoot(who, ItemID.Deer).hit) hits++;
        else misses++;

        assert.equal(who.tracked, null);
        assert.equal(who.inventory.getCount(ItemID.Deer), hits);
    }
    assert.ok(hits > 0 && misses > hits, `${hits} hits and ${misses} misses`);
});

test("tracking ends in the tick the hunter gets close, or after a full shift", () => {
    setWorldSeed(1);
    const who = hunter();
    let [close, lost] = [0, 0];

    for (let i = 0; i < 40; i++) {
        who.tracked = null;
        const { ticks_worked, total_ticks } = track(who, ItemID.Deer);

        if (who.tracked === ItemID.Deer) close++;
        else {
            lost++;
            assert.equal(ticks_worked, total_ticks);
        }
    }
    assert.ok(close > lost && lost > 0, `close ${close} times and lost ${lost}`);
});

test("someone at level 50 needs fewer ticks and fewer shots for the same deer", () => {
    /** Ticks of tracking and shots for `count` deer. */
    const effort = (who: Adventurer, count: number) => {
        let [ticks, shots] = [0, 0];
        while (who.inventory.getCount(ItemID.Deer) < count) {
            who.tracked = null;
            while (!who.tracked) ticks += track(who, ItemID.Deer).ticks_worked;
            shoot(who, ItemID.Deer);
            shots++;
        }
        return { ticks, shots };
    };

    setWorldSeed(1);
    const [novice, seasoned] = [effort(hunter(), 30), effort(hunter(LEVEL_50), 30)];
    assert.ok(seasoned.ticks < novice.ticks / 2, `${seasoned.ticks} and ${novice.ticks} ticks`);
    assert.ok(seasoned.shots < novice.shots, `${seasoned.shots} and ${novice.shots} shots`);
});

test("a miss teaches as much Bow as a hit, and tracking teaches by the tick", () => {
    setWorldSeed(1);
    const archer = hunter();
    for (let shots = 1; shots <= 10; shots++) {
        shoot(archer, ItemID.Deer);
        assert.equal(archer.experience.get(Proficiency.Bow), 30 * shots);
        assert.equal(archer.experience.get(Attribute.Dexterity), 6 * shots);
    }

    const tracker = hunter();
    const { ticks_worked } = track(tracker, ItemID.Fox);
    assert.equal(tracker.experience.get(Proficiency.Tracking), 10 * ticks_worked);
    assert.equal(tracker.experience.get(Attribute.Stealth), 2 * ticks_worked);
});
