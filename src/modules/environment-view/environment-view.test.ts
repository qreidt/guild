import { test } from "node:test";
import assert from "node:assert/strict";
import { activity, mapEnvironmentView, mapRoster, resolveTaskLabel } from "./environment-view.ts";
import { Action } from "../../game/city/buildings/common/Action.ts";
import { BuildingID, type BaseBuilding } from "../../game/city/buildings/common/Building.ts";
import type { City } from "../../game/city/City.ts";
import type { Adventurer } from "../../game/adventurer/Adventurer.ts";
import { ItemID } from "../items/id.ts";
import { Attribute, Proficiency, type Stat } from "../progression/stats.ts";
import { QuestStatus, type Quest } from "../quests/common.ts";
import { Location } from "../world/location.ts";

/**
 * A two-tick action that moves no goods, so `start()` opens no transaction and
 * the test touches nothing but the tick countdown. The mapper builds the `task`
 * field from `static name`, as every concrete action declares it.
 */
class TwoTick extends Action {
    static name = 'TwoTick';
    total_ticks = 2;
}

/** A different class, so a `next` assertion cannot pass on the wrong slot. */
class ThreeTick extends Action {
    static name = 'ThreeTick';
    total_ticks = 3;
}

function started(): TwoTick {
    const action = new TwoTick();
    action.start();
    return action;
}

function finished(): TwoTick {
    const action = started();
    action.tick();
    action.tick();
    return action;
}

test("a finished action with no next action on record reads finished at 100%", () => {
    assert.deepEqual(activity({ finished_action: null, active_action: finished() }), {
        task: 'Two tick',
        progress: 1,
        status: 'finished',
        next: null,
    });
});

test("at a hand-off, the finished action reads 100% and names the started one as next", () => {
    const next = new ThreeTick();
    next.start();

    assert.deepEqual(activity({ finished_action: finished(), active_action: next }), {
        task: 'Two tick',
        progress: 1,
        status: 'finished',
        next: 'Three tick',
    });
});

// The rows below pin behavior that predates this cycle. They pass from the
// moment `activity()` exists. They stay so the table stays whole.

test("a running action reads working, with its progress and no next action", () => {
    const action = started();
    action.tick();

    assert.deepEqual(activity({ finished_action: null, active_action: action }), {
        task: 'Two tick',
        progress: 0.5,
        status: 'working',
        next: null,
    });
});

test("no action at all reads idle at 0%", () => {
    assert.deepEqual(activity({ finished_action: null, active_action: null }), {
        task: null,
        progress: 0,
        status: 'idle',
        next: null,
    });
});

test("an action that is assigned but not started clamps its pre-start sentinel to 0%", () => {
    assert.equal(activity({ finished_action: null, active_action: new TwoTick() }).progress, 0);
});

test("an action's name reads as a sentence", () => {
    class MakeIronShieldAction extends TwoTick {
        static name = 'MakeIronShield';
    }
    class WaitAction extends TwoTick {
        static name = 'Wait';
    }

    assert.equal(resolveTaskLabel(new MakeIronShieldAction()), 'Make iron shield');
    assert.equal(resolveTaskLabel(new WaitAction()), 'Wait');
    assert.equal(resolveTaskLabel(null), null);
});

/** What a Lumber Mill's only worker reads, with this action in hand. */
function lumberjack(active_action: Action | null, open: boolean) {
    const mill = {
        id: BuildingID.LumberMill,
        static: { name: 'Lumber Mill' },
        workers: [{ active_action, finished_action: null }],
        inventory: { getCountByGoodId: () => new Map() },
    } as unknown as BaseBuilding;

    return mapEnvironmentView(mill, open).workers[0];
}

test("in a closed building, a worker rests and their half-done work waits", () => {
    const action = started();
    action.tick();

    assert.deepEqual(lumberjack(action, false), {
        label: 'Lumberjack 1',
        task: 'Two tick',
        progress: 0.5,
        status: 'resting',
        next: null,
    });
    assert.equal(lumberjack(action, true).status, 'working');
});

test("in a closed building, a worker with nothing half done just rests", () => {
    for (const action of [null, finished()]) {
        assert.deepEqual(lumberjack(action, false), {
            label: 'Lumberjack 1',
            task: null,
            progress: 0,
            status: 'resting',
            next: null,
        });
    }
});

/** As much of a city as the mappers read. The real one cannot be loaded on its own. */
const city = {
    buildings: new Map([
        [BuildingID.Apothecary, { static: { name: 'Apothecary' } }],
    ]),
} as unknown as City;

/** As much of an adventurer as the roster reads. */
function wren(more: Partial<Adventurer> = {}): Adventurer {
    return {
        gid: 'adventurer:1',
        claimed_quest_id: null,
        active_action: null,
        finished_action: null,
        experience: new Map(),
        traits: [],
        inventory: { getCountByGoodId: () => new Map() },
        ...more,
    } as unknown as Adventurer;
}

test("the roster shows a skill or an attribute once it has earned something", () => {
    const [arrived] = mapRoster([wren()], [], city);
    assert.deepEqual([arrived.skills, arrived.attributes], [[], []]);

    // Level 1 starts at 50 and level 2 at 200, so 125 is halfway.
    const experience = new Map<Stat, number>([[Attribute.Wisdom, 20], [Proficiency.Herbalism, 125]]);
    const [later] = mapRoster([wren({ experience })], [], city);
    assert.deepEqual(later.skills, [{ name: 'Herbalism', level: 1, progress: 0.5 }]);
    assert.deepEqual(later.attributes, [{ name: 'Wisdom', level: 0, progress: 0.4 }]);
});

test("the roster shows what the claimed quest asks, pays and who posted it", () => {
    const quest: Quest = {
        id: 'quest:1',
        poster: BuildingID.Apothecary,
        claimant: 'adventurer:1',
        objective: { kind: 'gather', item: ItemID.PineResin, quantity: 8, location: Location.Forest },
        reward: 24,
        status: QuestStatus.Claimed,
    };

    assert.deepEqual(mapRoster([wren({ claimed_quest_id: quest.id })], [quest], city)[0].quest, {
        id: 'quest:1',
        objective: 'Gather 8 × Pine Resin',
        item: ItemID.PineResin,
        location: Location.Forest,
        reward: 24,
        posterName: 'Apothecary',
    });
});
