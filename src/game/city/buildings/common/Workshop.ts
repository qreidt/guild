import {BaseBuilding} from "./Building.ts";
import {Action, TransportAction, WaitAction} from "./Action.ts";
import {BuyFromMarketAction} from "../actions/BuyFromMarketAction.ts";
import marketService from "../../../../modules/market/market.service.ts";
import type {GoodLedger} from "../../../../modules/inventory/common.ts";
import {nextToMake, surplusOf, type ProductLine} from "../../../../modules/production/rounds.ts";
import {shoppingList, type MaterialLine} from "../../../../modules/production/shopping.ts";

export interface WorkshopProduct extends ProductLine {
    action: new () => Action;
}

/**
 * A building that buys materials on the Market, makes its products in rounds, as the
 * Blacksmith does, and sells what is above the baselines.
 *
 * It has one worker. A second one would have to know what the first is making, buying and
 * selling. Without that, both would sell the same goods, and the second sale throws and
 * stops the game. `BlackSmith.ts` shows how.
 */
export abstract class Workshop extends BaseBuilding {
    /** When two products tie, the earlier one goes first. */
    protected abstract readonly products: readonly WorkshopProduct[];
    /** The ones that are hardest to get come first, so the gold goes to them. */
    protected abstract readonly materials: readonly MaterialLine[];

    protected chooseNextAction(): Action {
        const shelf = this.inventory.getCountByGoodId();

        const surplus = surplusOf(this.products, shelf);
        if (surplus.size === this.products.length) return new SellSurplusAction(this, surplus);

        const action = new (nextToMake(this.products, shelf).action)();
        if (this.inventory.validateLedger(action.input!)) return action;

        const preparation = this.prepareMaterial(shelf);
        if (preparation) return preparation;

        const trip = (gold: number): GoodLedger =>
            shoppingList(this.materials, shelf, marketService.getStock(), gold, (item) => marketService.getPrice(item));
        const affordable = trip(this.money);
        if (affordable.size > 0) return new BuyFromMarketAction(this, affordable, TRIP_TICKS);

        // Too poor for what the Market has. A round that is not finished sells only then, as
        // the next one starts from the top of the list.
        if (surplus.size > 0 && trip(Infinity).size > 0) return new SellSurplusAction(this, surplus);

        return new WaitAction();
    }

    /** Work that a material needs before it goes into a product, or null when there is none. */
    protected prepareMaterial(_shelf: GoodLedger): Action | null {
        return null;
    }
}

const TRIP_TICKS = 4; // 2 hours, the Market is inside the walls

/** One trip to the Market with everything above the baselines. */
class SellSurplusAction extends TransportAction {
    static name = 'SellSurplus';

    total_ticks = TRIP_TICKS;

    private readonly building: BaseBuilding;

    constructor(building: BaseBuilding, surplus: GoodLedger) {
        super();
        this.building = building;
        this.input_origin = building.id;
        this.input = surplus;
    }

    protected getBuilding(): BaseBuilding {
        return this.building;
    }

    protected finished() {
        super.finished();
        console.debug(`${this.building.static.name} sold its surplus for ${this.value} g.`);
    }
}
