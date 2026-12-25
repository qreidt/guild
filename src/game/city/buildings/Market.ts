import { BaseBuilding, BuildingID } from './common/Building.ts';
import { WaitAction } from './common/Action.ts';
import { InventoryAccountService } from '../../../modules/inventory/inventory.service.ts';
import marketService from '../../../modules/market/market.service.ts';
import type { Action } from './common/Action.ts';
import type { City } from '../City.ts';

const MARKET_INITIAL_MONEY = 1000;

/**
 * With less gold than this, the Market exports its stock, except for what it keeps
 * for buyers in the city (`modules/market/exportable.ts`).
 *
 * Otherwise it runs out of gold for good. The Apothecary then cannot sell, stops
 * posting quests, and adventurers have nothing to do.
 */
const EXPORT_BELOW = 200;

export class Market extends BaseBuilding {
    static name = 'Market';
    static building_id = BuildingID.Market;

    public level = 1;
    public money = MARKET_INITIAL_MONEY;

    constructor() {
        super();
        this.inventory = InventoryAccountService.init(BuildingID.Market);
        this.workers = [];
    }

    public handleTick(city: City): void {
        super.handleTick(city);

        if (this.money < EXPORT_BELOW) marketService.exportAll();
    }

    /** Never asked: the Market has no workers. Its one piece of work is in `handleTick`. */
    protected chooseNextAction(): Action {
        return new WaitAction();
    }
}
