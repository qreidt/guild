import { ItemID } from '../items/id.ts';
import type { GoodLedger } from '../inventory/common.ts';

/**
 * With less gold than this, the Market exports what it holds above its reserves.
 *
 * Otherwise it runs out of gold for good. The Apothecary then cannot sell, stops
 * posting quests, and adventurers have nothing to do.
 */
export const EXPORT_BELOW = 200;

/**
 * The reserves the Market starts with. An item that is not here has a reserve of 0.
 *
 * An export would otherwise take the ore that the Blacksmith is about to buy.
 */
export const STARTING_RESERVES: ReadonlyMap<ItemID, number> = new Map([
    [ItemID.IronOre, 100],
]);

/** What an export may take: everything above the reserves. */
export function exportable(stock: GoodLedger, reserves: ReadonlyMap<ItemID, number>): GoodLedger {
    const goods: GoodLedger = new Map();

    for (const [item, amount] of stock) {
        const above = amount - (reserves.get(item) ?? 0);
        if (above > 0) goods.set(item, above);
    }

    return goods;
}

/**
 * True when the Market needs an export and its reserves leave nothing to take. It may
 * soon be unable to pay sellers, and only lower reserves change that (ADR 0011).
 */
export function cannotRaiseGold(money: number, stock: GoodLedger, reserves: ReadonlyMap<ItemID, number>): boolean {
    return money < EXPORT_BELOW && exportable(stock, reserves).size === 0;
}
