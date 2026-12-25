import { test } from "node:test";
import assert from "node:assert/strict";
import { ItemID } from "../items/id.ts";
import { exportable } from "./exportable.ts";

test("an export leaves 100 iron ore in the Market", () => {
    assert.deepEqual([...exportable(new Map([[ItemID.IronOre, 240]]))], [[ItemID.IronOre, 140]]);
});

test("with 100 iron ore or less, none leaves", () => {
    for (const ore of [0, 80, 100]) {
        assert.equal(exportable(new Map([[ItemID.IronOre, ore]])).size, 0, `with ${ore} ore`);
    }
});

test("everything else leaves whole, equipment included, and sold out items do not", () => {
    const stock = new Map([[ItemID.WoodPlank, 80], [ItemID.IronSword, 3], [ItemID.KelpSoap, 0]]);
    assert.deepEqual([...exportable(stock)], [[ItemID.WoodPlank, 80], [ItemID.IronSword, 3]]);
});
