import type { GoodLedger } from '../inventory/common.ts';
import type { ItemID } from '../items/id.ts';

/** Something a building makes, and how many of it the building keeps for itself. */
export interface ProductLine {
    product: ItemID;
    baseline: number;
}

/**
 * What to make next.
 *
 * While any product is below its baseline, it is the one of those with the fewest in
 * stock. After that, it is the one with the smallest surplus, and that makes one of
 * each before a second of any: a round. A tie keeps the order of `lines`.
 *
 * `counted` has to include what other workers are making right now. Without it, two
 * workers would both start on the same product.
 */
export function nextToMake<Line extends ProductLine>(lines: readonly Line[], counted: GoodLedger): Line {
    const count = (line: Line) => counted.get(line.product) ?? 0;
    const short = lines.filter((line) => count(line) < line.baseline);

    return short.length > 0
        ? lowest(short, count)
        : lowest(lines, (line) => count(line) - line.baseline);
}

/**
 * What stands above the baselines, and so may be sold. A round is finished when every
 * product is in it.
 */
export function surplusOf(lines: readonly ProductLine[], shelf: GoodLedger): GoodLedger {
    const surplus: GoodLedger = new Map();

    for (const { product, baseline } of lines) {
        const above = (shelf.get(product) ?? 0) - baseline;
        if (above > 0) surplus.set(product, above);
    }

    return surplus;
}

/** The first line with the lowest number. */
function lowest<Line>(lines: readonly Line[], number: (line: Line) => number): Line {
    return lines.reduce((best, line) => (number(line) < number(best) ? line : best));
}
