import { test } from "node:test";
import assert from "node:assert/strict";
import type { GoodLedger } from "../inventory/common.ts";
import { ItemID } from "../items/id.ts";
import { nextToMake, type ProductLine } from "./rounds.ts";

const LINES: ProductLine[] = [
    { product: ItemID.IronSword, baseline: 3 },
    { product: ItemID.IronShield, baseline: 2 },
    { product: ItemID.IronSpear, baseline: 1 },
];

function stock(sword: number, shield: number, spear: number): GoodLedger {
    return new Map([[ItemID.IronSword, sword], [ItemID.IronShield, shield], [ItemID.IronSpear, spear]]);
}

test("below the baseline, the fewest in stock comes first", () => {
    assert.equal(nextToMake(LINES, stock(2, 1, 0))?.product, ItemID.IronSpear);
    assert.equal(nextToMake(LINES, stock(2, 0, 1))?.product, ItemID.IronShield);
});

test("a tie keeps the order of the list, and nothing in stock counts as zero", () => {
    assert.equal(nextToMake(LINES, stock(1, 1, 1))?.product, ItemID.IronSword);
    assert.equal(nextToMake(LINES, new Map())?.product, ItemID.IronSword);
});

test("a product at its baseline is left alone, even with the fewest in stock", () => {
    assert.equal(nextToMake(LINES, stock(2, 2, 1))?.product, ItemID.IronSword);
});

test("nothing is next when every product is at its baseline", () => {
    assert.equal(nextToMake(LINES, stock(3, 2, 1)), null);
});
