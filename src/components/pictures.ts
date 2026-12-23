import type { BuildingID } from "../game/city/buildings/common/Building.ts";
import type { ItemID } from "../modules/items/id.ts";

/**
 * The pictures the panels show. They are image files drawn from the city's own shapes
 * by `src/tools/IconStudio.vue`, so they load with the app and need no `three`.
 */

const FILES = import.meta.glob<string>("../assets/pictures/**/*.webp", { eager: true, query: "?url", import: "default" });

const find = (path: string): string | undefined => FILES[`../assets/pictures/${path}.webp`];

function need(path: string): string {
    const file = find(path);
    if (!file) throw new Error(`[pictures] there is no ${path}.webp`);
    return file;
}

export const COIN = need("coin");
export const VILLAGER = need("people/Villager");
const SACK = need("sack");

/** A sack stands for any item without a picture of its own. */
export function itemPicture(id: ItemID): string {
    return find(`items/${id}`) ?? SACK;
}

/** By a worker's label, like "Smith 1", or an adventurer's name. */
export function portrait(name: string): string {
    return find(`people/${name.replace(" ", "-")}`) ?? VILLAGER;
}

export function buildingPicture(id: BuildingID): string {
    return need(`buildings/${id}`);
}
