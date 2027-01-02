import type { GoodLedger } from '../inventory/common.ts';
import type { ItemID } from '../items/id.ts';

/** Something a building buys, and how many it wants on the shelf after a trip. */
export interface MaterialLine {
    material: ItemID;
    fill_to: number;
}

/**
 * What to bring back from the Market: enough to fill the shelf, or as many as the Market
 * has and `gold` pays for. Earlier lines get the gold first. Empty when there is nothing
 * to go for.
 */
export function shoppingList(
    lines: readonly MaterialLine[],
    shelf: GoodLedger,
    stock: GoodLedger,
    gold: number,
    priceOf: (item: ItemID) => number,
): GoodLedger {
    const list: GoodLedger = new Map();

    for (const { material, fill_to } of lines) {
        const price = priceOf(material);
        const amount = Math.min(
            fill_to - (shelf.get(material) ?? 0),
            stock.get(material) ?? 0,
            Math.floor(gold / price),
        );
        if (amount <= 0) continue;

        list.set(material, amount);
        gold -= amount * price;
    }

    return list;
}
