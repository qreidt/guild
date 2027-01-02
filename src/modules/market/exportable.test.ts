import { test } from "node:test";
import assert from "node:assert/strict";
import { ItemID } from "../items/id.ts";
import { ItemRegistry } from "../items/registry.ts";
import { cannotRaiseGold, EXPORT_BELOW, exportable, STARTING_RESERVES } from "./exportable.ts";

test("at the start, an export leaves 100 iron ore in the Market", () => {
    const stock = new Map([[ItemID.IronOre, 240]]);
    assert.deepEqual([...exportable(stock, STARTING_RESERVES)], [[ItemID.IronOre, 140]]);
});

test("at the start, what no building buys leaves whole, equipment included, and sold out items do not", () => {
    const stock = new Map([[ItemID.Meat, 80], [ItemID.IronSword, 3], [ItemID.KelpSoap, 0]]);
    assert.deepEqual([...exportable(stock, STARTING_RESERVES)], [[ItemID.Meat, 80], [ItemID.IronSword, 3]]);
});

test("the reserves at the start cannot keep the Market from getting its gold", () => {
    // What its gold and goods are worth together never changes, so it has this much at any time.
    const worth = 1000;
    let kept = 0;
    for (const [item, amount] of STARTING_RESERVES) kept += ItemRegistry[item].value * amount;
    assert.ok(kept + EXPORT_BELOW < worth, `the reserves are worth ${kept}g`);
});

test("an export leaves the reserve of each item, and takes nothing of an item at or below it", () => {
    const reserves = new Map([[ItemID.WoodPlank, 30], [ItemID.IronSword, 3], [ItemID.KelpSoap, 20]]);
    const stock = new Map([[ItemID.WoodPlank, 80], [ItemID.IronSword, 3], [ItemID.KelpSoap, 5]]);
    assert.deepEqual([...exportable(stock, reserves)], [[ItemID.WoodPlank, 50]]);
});

test("iron ore leaves whole when its reserve is 0", () => {
    const stock = new Map([[ItemID.IronOre, 80]]);
    assert.deepEqual([...exportable(stock, new Map([[ItemID.IronOre, 0]]))], [[ItemID.IronOre, 80]]);
});

test("the Market cannot raise gold when it is low on gold and holds nothing above its reserves", () => {
    const reserves = new Map([[ItemID.WoodPlank, 80]]);
    const kept = new Map([[ItemID.WoodPlank, 80]]);
    const above = new Map([[ItemID.WoodPlank, 81]]);

    assert.equal(cannotRaiseGold(EXPORT_BELOW - 1, kept, reserves), true);
    assert.equal(cannotRaiseGold(EXPORT_BELOW, kept, reserves), false, "it has enough gold");
    assert.equal(cannotRaiseGold(EXPORT_BELOW - 1, above, reserves), false, "it can export a plank");
});
