import type { GoodLedger } from '../inventory/common.ts';
import type { ItemID } from '../items/id.ts';

/** Something a building makes, and how many of it the building keeps for itself. */
export interface ProductLine {
    product: ItemID;
    baseline: number;
}

/**
 * What to make next: of the products below their baseline, the one with the fewest.
 * A tie keeps the order of `lines`. Null when every product is at its baseline.
 *
 * `counted` has to include what other workers are making right now. Without it, two
 * workers would both start on the same product.
 */
export function nextToMake<Line extends ProductLine>(lines: readonly Line[], counted: GoodLedger): Line | null {
    let next: Line | null = null;
    let fewest = Infinity;

    for (const line of lines) {
        const count = counted.get(line.product) ?? 0;
        if (count < line.baseline && count < fewest) {
            next = line;
            fewest = count;
        }
    }

    return next;
}
