import { test } from "node:test";
import assert from "node:assert/strict";
import { BuildingID } from "../../game/city/buildings/common/Building.ts";
import { InventoryAccountService } from "../inventory/inventory.service.ts";
import { ItemID } from "../items/id.ts";
import { ItemRegistry } from "../items/registry.ts";
import { Location } from "../world/location.ts";
import { QuestStatus, type HuntObjective, type Quest, type QuestClaimant } from "./common.ts";
import {
    isObjectiveObtainable,
    objectiveDelivery,
    objectiveDuration,
    planObjective,
    summarizeObjective,
} from "./objectives.ts";
import { gatherQuantityFor } from "./sizing.ts";

/** A hunt that is sized and paid by the rule the buildings use. */
function hunt(item: ItemID): Quest & { objective: HuntObjective } {
    const { value } = ItemRegistry[item];
    const quantity = gatherQuantityFor(value, 1);

    return {
        id: `quest:${item}`,
        poster: BuildingID.Apothecary,
        claimant: 'hunter',
        objective: { kind: 'hunt', item, quantity, location: Location.Forest },
        reward: value * quantity,
        status: QuestStatus.Claimed,
    };
}

let accounts = 0;

function hunter(more: Partial<QuestClaimant> = {}): QuestClaimant {
    const id = `hunter:${accounts++}`;
    return { id, inventory: new InventoryAccountService(id), location: Location.Town, level: () => 0, ...more };
}

test("each hunt asks for as many animals as make the walk worth it", () => {
    const board = [ItemID.Rabbit, ItemID.Pheasant, ItemID.Fox, ItemID.Deer].map(hunt);

    assert.deepEqual(board.map((q) => [summarizeObjective(q.objective), q.reward]), [
        ['Hunt 4 × Rabbit', 24],
        ['Hunt 3 × Pheasant', 24],
        ['Hunt 1 × Fox', 24],
        ['Hunt 1 × Deer', 32],
    ]);
});

test("a hunter walks out, tracks, shoots until four rabbits are caught, and brings all four", () => {
    const quest = hunt(ItemID.Rabbit);
    const [prey, at] = [ItemID.Rabbit, Location.Forest];
    const who = hunter();
    const plan = () => planObjective(quest, who);

    assert.deepEqual(plan(), { step: 'travel', to: at });
    who.location = at;
    assert.deepEqual(plan(), { step: 'track', prey, at });
    who.tracked = prey;
    assert.deepEqual(plan(), { step: 'shoot', prey, at });

    // A miss takes them back to tracking, and so do the first three rabbits.
    who.tracked = null;
    assert.deepEqual(plan(), { step: 'track', prey, at });
    who.inventory.putGood(prey, 3);
    assert.deepEqual(plan(), { step: 'track', prey, at });

    who.inventory.putGood(prey, 1);
    assert.deepEqual(plan(), { step: 'travel', to: Location.Town });
    who.location = Location.Town;
    assert.deepEqual(plan(), { step: 'deliver' });
    assert.deepEqual(objectiveDelivery(quest.objective), new Map([[prey, 4]]));
});

test("being close to another animal is no reason to shoot", () => {
    const who = hunter({ location: Location.Forest, tracked: ItemID.Fox });
    assert.equal(planObjective(hunt(ItemID.Deer), who).step, 'track');
});

test("a deer takes a new hunter about 13 hours and someone at level 50 about 7", () => {
    const hours = (level: number) => objectiveDuration(hunt(ItemID.Deer), hunter({ level: () => level })) / 2;

    assert.equal(Math.round(hours(0)), 13);
    assert.equal(Math.round(hours(50)), 7);
});

test("nobody can ask for a hunt where the animal does not live", () => {
    const { objective } = hunt(ItemID.Rabbit);

    assert.equal(isObjectiveObtainable(objective), true);
    assert.equal(isObjectiveObtainable({ ...objective, location: Location.Town }), false);
    assert.equal(isObjectiveObtainable({ ...objective, item: ItemID.Mint }), false);
});
