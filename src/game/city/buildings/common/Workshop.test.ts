import { test } from "node:test";
import assert from "node:assert/strict";
import { ItemID } from "../../../../modules/items/id.ts";
import gameController from "../../../controllers/GameController.ts";
import { BuildingID, type BaseBuilding } from "./Building.ts";

// Tick the buildings directly; the controller's timers would keep the process alive.

const { city } = gameController;
const market = city.market;
const tannery = city.buildings.get(BuildingID.Tannery)!;
const fletcher = city.buildings.get(BuildingID.Fletcher)!;

type Goods = Partial<Record<ItemID, number>>;

/** Leave exactly these goods on the shelf. */
function stock(building: BaseBuilding, goods: Goods): void {
    for (const [item, amount] of building.inventory.getCountByGoodId()) building.inventory.putGood(item, -amount);
    for (const [item, amount] of Object.entries(goods)) building.inventory.putGood(item as ItemID, amount);
}

const shelf = (building: BaseBuilding): Goods =>
    Object.fromEntries([...building.inventory.getCountByGoodId()].filter(([, amount]) => amount > 0));

/** What the worker finishes from 06:00 on, in this many ticks. */
function work(building: BaseBuilding, ticks: number): string[] {
    const [worker] = building.workers;
    worker.active_action = null;
    const names: string[] = [];
    for (let tick = 0; tick < ticks; tick++) {
        building.handleTick(city, tick);
        if (worker.finished_action) names.push(worker.finished_action.static.name);
    }
    return names;
}

const ONE_OF_EACH_ARMOR: Goods = {
    [ItemID.LeatherHelmet]: 1, [ItemID.LeatherChest]: 1, [ItemID.LeatherPants]: 1, [ItemID.LeatherBoots]: 1, [ItemID.LeatherGlove]: 1,
};

test("the tanner buys pelts, tans them and makes armor", () => {
    stock(tannery, {});
    stock(market, { [ItemID.DeerPelt]: 1, [ItemID.RabbitPelt]: 1, [ItemID.FoxPelt]: 1 });
    tannery.money = 200;

    // 4 ticks to buy, 4 for the deer pelt and 8 for a helmet.
    assert.deepEqual(work(tannery, 16), ["BuyFromMarket", "TanPelt", "MakeLeatherHelmet"]);
    assert.deepEqual(shelf(tannery), { [ItemID.LeatherHelmet]: 1, [ItemID.Leather]: 1 });
    assert.equal(tannery.workers[0].active_action!.static.name, "TanPelt");
    assert.deepEqual(shelf(market), { [ItemID.FoxPelt]: 1 });
    assert.equal(tannery.money, 200 - 14 - 4);
});

test("a workshop sells a finished round and keeps its baselines", () => {
    stock(market, {});
    stock(tannery, Object.fromEntries(Object.keys(ONE_OF_EACH_ARMOR).map((item) => [item, 2])));
    tannery.money = 0;
    market.money = 1000;

    assert.deepEqual(work(tannery, 4), ["SellSurplus"]);
    assert.deepEqual(shelf(tannery), ONE_OF_EACH_ARMOR);
    assert.equal(tannery.money, 75);
});

test("a round that is not finished waits for materials, and sells only when the gold is gone", () => {
    const shelves = { ...ONE_OF_EACH_ARMOR, [ItemID.LeatherHelmet]: 2 };
    stock(market, {});
    stock(tannery, shelves);
    tannery.money = 0;
    assert.ok(work(tannery, 4).every((name) => name === "Wait"), "there is nothing to buy");
    assert.deepEqual(shelf(tannery), shelves);

    stock(market, { [ItemID.RabbitPelt]: 1 });
    assert.deepEqual(work(tannery, 4), ["SellSurplus"]);
    assert.equal(tannery.money, 10);
});

test("the fletcher makes one batch of arrows, a bow and a reinforced bow for a round", () => {
    stock(market, {});
    stock(fletcher, {
        [ItemID.Arrow]: 24, [ItemID.WoodBow]: 2, [ItemID.ReinforcedWoodBow]: 2,
        [ItemID.WoodPlank]: 14, [ItemID.Feather]: 8, [ItemID.Antler]: 1,
    });
    assert.deepEqual(work(fletcher, 24), ["MakeArrows", "MakeWoodBow"]);

    // The reinforced bow would be ready at 19:00, so it waits half done and is not on the shelf.
    assert.deepEqual(shelf(fletcher), { [ItemID.Arrow]: 36, [ItemID.WoodBow]: 3, [ItemID.ReinforcedWoodBow]: 2 });
});
