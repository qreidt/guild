import { test } from "node:test";
import assert from "node:assert/strict";
import { ItemID } from "../../../modules/items/id.ts";
import { GUILD_CUT_PERCENT } from "../../../modules/quests/cut.ts";
import questService from "../../../modules/quests/quest.service.ts";
import { Location } from "../../../modules/world/location.ts";
import { Adventurer } from "../Adventurer.ts";
import { BuildingID } from "../../city/buildings/common/Building.ts";
import gameController from "../../controllers/GameController.ts";
import { DeliverAction } from "./DeliverAction.ts";

// Tick the action directly; the controller's timers would keep the process alive.

test("a delivery pays the guild its cut and the adventurer the rest", () => {
    // The real city, because it is the one that tells the board who the guild is.
    const guild = gameController.city.buildings.get(BuildingID.AdventurersGuild)!;
    const adventurer = new Adventurer("Test");
    const [guild_before, adventurer_before] = [guild.money, adventurer.money];

    const quest = questService.post(
        BuildingID.Apothecary,
        { get: () => 100, add: () => {} },
        { kind: 'gather', item: ItemID.Bloodroot, quantity: 9, location: Location.Forest },
        100,
    )!;
    questService.claim(quest.id, adventurer.gid);
    adventurer.inventory.putGood(ItemID.Bloodroot, 9);

    const delivery = new DeliverAction(adventurer, quest.id);
    delivery.start();
    delivery.tick();

    // The reward is 100g, so the percentage is also the gold.
    assert.equal(delivery.isDone(), true);
    assert.equal(guild.money - guild_before, GUILD_CUT_PERCENT);
    assert.equal(adventurer.money - adventurer_before, 100 - GUILD_CUT_PERCENT);
});
