import { test } from "node:test";
import assert from "node:assert/strict";
import type { GoodLedger } from "../inventory/common.ts";
import { ItemID } from "../items/id.ts";
import { nextToMake, surplusOf, type ProductLine } from "./rounds.ts";

const LINES: ProductLine[] = [
    { product: ItemID.IronSword, baseline: 3 },
    { product: ItemID.IronShield, baseline: 2 },
    { product: ItemID.IronSpear, baseline: 1 },
];

function stock(sword: number, shield: number, spear: number): GoodLedger {
    return new Map([[ItemID.IronSword, sword], [ItemID.IronShield, shield], [ItemID.IronSpear, spear]]);
}

test("below the baseline, the fewest in stock comes first", () => {
    assert.equal(nextToMake(LINES, stock(2, 1, 0)).product, ItemID.IronSpear);
    assert.equal(nextToMake(LINES, stock(2, 0, 1)).product, ItemID.IronShield);
});

test("a tie keeps the order of the list, and nothing in stock counts as zero", () => {
    assert.equal(nextToMake(LINES, stock(1, 1, 1)).product, ItemID.IronSword);
    assert.equal(nextToMake(LINES, new Map()).product, ItemID.IronSword);
});

test("a product at its baseline is left alone, even with the fewest in stock", () => {
    assert.equal(nextToMake(LINES, stock(2, 2, 1)).product, ItemID.IronSword);
});

test("above the baselines, one of each is made before a second of any", () => {
    const counted = stock(3, 2, 1);
    const made: ItemID[] = [];

    for (let i = 0; i < 6; i++) {
        const { product } = nextToMake(LINES, counted);
        counted.set(product, counted.get(product)! + 1);
        made.push(product);
    }

    const round = [ItemID.IronSword, ItemID.IronShield, ItemID.IronSpear];
    assert.deepEqual(made, [...round, ...round]);
});

test("a product that falls below its baseline comes before the round", () => {
    assert.equal(nextToMake(LINES, stock(3, 3, 0)).product, ItemID.IronSpear);
});

test("the surplus is what stands above the baseline, never the baseline itself", () => {
    assert.deepEqual([...surplusOf(LINES, stock(5, 2, 2))], [[ItemID.IronSword, 2], [ItemID.IronSpear, 1]]);
    assert.equal(surplusOf(LINES, stock(3, 2, 1)).size, 0);
    assert.equal(surplusOf(LINES, stock(1, 0, 0)).size, 0);
});

test("the surplus leaves out what the building does not make", () => {
    assert.equal(surplusOf(LINES, new Map([[ItemID.IronIngot, 40]])).size, 0);
});
