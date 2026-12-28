import { test } from "node:test";
import assert from "node:assert/strict";
import { ItemID } from "../items/id.ts";
import { findPreyChance, hitChance, huntLocationFor, type Hunter } from "./hunting.ts";
import { Location } from "./location.ts";

/** Someone with this level in everything. */
const hunter = (level: number): Hunter => ({ level: () => level });

/** The chances in percent, to compare them without rounding errors. */
function percent(prey: ItemID, level: number): [number, number] {
    const [find, hit] = [findPreyChance, hitChance].map((chance) => chance(Location.Forest, prey, hunter(level)));
    return [Math.round(find * 100), Math.round(hit * 100)];
}

test("the small animals get away from 1 shot in 4 at first, and from 1 in 50 at level 50", () => {
    for (const prey of [ItemID.Rabbit, ItemID.Pheasant]) {
        assert.equal(percent(prey, 0)[1], 75);
        assert.equal(percent(prey, 50)[1], 98);
    }
});

test("a deer is the hardest to hit, and as hard to find as a fox", () => {
    assert.deepEqual(percent(ItemID.Deer, 0), [18, 40]);
    assert.deepEqual(percent(ItemID.Fox, 0), [18, 50]);
    assert.deepEqual(percent(ItemID.Deer, 50), [45, 75]);
});

test("in the dark an animal is half as easy to find", () => {
    assert.equal(findPreyChance(Location.Forest, ItemID.Rabbit, hunter(0), true), 0.45 / 2);
});

test("the levels between lie on a straight line, and it goes on above 50, up to 98%", () => {
    assert.equal(findPreyChance(Location.Forest, ItemID.Deer, hunter(25)), (0.18 + 0.45) / 2);
    assert.deepEqual(percent(ItemID.Deer, 80), [61, 96]);
    assert.deepEqual(percent(ItemID.Deer, 100), [72, 98]);
});

test("Tracking helps to find and Bow helps to hit, and neither does both", () => {
    const only = (stat: string): Hunter => ({ level: (asked) => (asked === stat ? 50 : 0) });

    assert.equal(findPreyChance(Location.Forest, ItemID.Deer, only('Tracking')), 0.45);
    assert.equal(hitChance(Location.Forest, ItemID.Deer, only('Tracking')), 0.4);
    assert.equal(findPreyChance(Location.Forest, ItemID.Deer, only('Bow')), 0.18);
    assert.equal(hitChance(Location.Forest, ItemID.Deer, only('Bow')), 0.75);
});

test("an animal lives in the forest, and nothing else can be hunted there", () => {
    assert.equal(huntLocationFor(ItemID.Rabbit), Location.Forest);
    assert.equal(huntLocationFor(ItemID.Mint), null);
    assert.equal(findPreyChance(Location.Town, ItemID.Rabbit, hunter(50)), 0);
    assert.equal(hitChance(Location.Forest, ItemID.Mint, hunter(50)), 0);
});
