import { test } from "node:test";
import assert from "node:assert/strict";
import { ItemID } from "../items/id.ts";
import { shoppingList, type MaterialLine } from "./shopping.ts";

const LINES: readonly MaterialLine[] = [
    { material: ItemID.Antler, fill_to: 2 },
    { material: ItemID.Feather, fill_to: 16 },
];
const PRICES = new Map([[ItemID.Antler, 6], [ItemID.Feather, 2]]);
const priceOf = (item: ItemID): number => PRICES.get(item)!;

const list = (shelf: [ItemID, number][], stock: [ItemID, number][], gold: number) =>
    [...shoppingList(LINES, new Map(shelf), new Map(stock), gold, priceOf)];

const PLENTY: [ItemID, number][] = [[ItemID.Antler, 50], [ItemID.Feather, 50]];

test("a trip fills the shelf and brings no more", () => {
    assert.deepEqual(list([[ItemID.Feather, 10]], PLENTY, 100), [[ItemID.Antler, 2], [ItemID.Feather, 6]]);
    assert.deepEqual(list([[ItemID.Antler, 2], [ItemID.Feather, 20]], PLENTY, 100), []);
});

test("it takes what the Market has when that is less", () => {
    assert.deepEqual(list([], [[ItemID.Feather, 5]], 100), [[ItemID.Feather, 5]]);
});

test("it never costs more than the gold, and the first line goes first", () => {
    assert.deepEqual(list([], PLENTY, 17), [[ItemID.Antler, 2], [ItemID.Feather, 2]]);
    assert.deepEqual(list([], PLENTY, 1), []);
});
