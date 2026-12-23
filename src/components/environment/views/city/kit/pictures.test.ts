import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { ItemID } from "../../../../../modules/items/id.ts";
import { ITEM_SHAPES } from "./items.ts";
import { LANDMARKS } from "./landmarks.ts";
import { PORTRAITS } from "./portraits.ts";

/**
 * A shape and its image file go together. After a change to a shape, draw the files
 * again on `/guild/icons.html`.
 */

const FOLDERS: Record<string, Readonly<Record<string, unknown>>> = {
    items: ITEM_SHAPES,
    people: PORTRAITS,
    buildings: LANDMARKS,
};

for (const [folder, shapes] of Object.entries(FOLDERS)) {
    test(`every shape in ${folder} has an image file, and every file a shape`, () => {
        const url = new URL(`../../../../../assets/pictures/${folder}/`, import.meta.url);
        const files = readdirSync(url).map((name) => name.replace(/\.webp$/, ""));
        assert.deepEqual(files.sort(), Object.keys(shapes).sort());
    });
}

test("every item shape belongs to an item", () => {
    const ids = new Set<string>(Object.values(ItemID));
    for (const id of Object.keys(ITEM_SHAPES)) assert.ok(ids.has(id), `there is no item ${id}`);
});
