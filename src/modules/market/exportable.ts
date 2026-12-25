import { ItemID } from '../items/id.ts';
import type { GoodLedger } from '../inventory/common.ts';

/**
 * How much of an item the Market keeps for buyers in the city.
 *
 * An export would otherwise take the ore that the Blacksmith is about to buy.
 */
const KEPT_FOR_THE_CITY: Partial<Record<ItemID, number>> = {
    [ItemID.IronOre]: 100,
};

/** What an export may take: everything above what the Market keeps for the city. */
export function exportable(stock: GoodLedger): GoodLedger {
    const goods: GoodLedger = new Map();

    for (const [item, amount] of stock) {
        const above = amount - (KEPT_FOR_THE_CITY[item] ?? 0);
        if (above > 0) goods.set(item, above);
    }

    return goods;
}
