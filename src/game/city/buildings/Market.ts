import { BaseBuilding, BuildingID } from './common/Building.ts';
import { WaitAction } from './common/Action.ts';
import { InventoryAccountService } from '../../../modules/inventory/inventory.service.ts';
import { EXPORT_BELOW, STARTING_RESERVES } from '../../../modules/market/exportable.ts';
import marketService from '../../../modules/market/market.service.ts';
import type { GoodLedger } from '../../../modules/inventory/common.ts';
import type { Action } from './common/Action.ts';
import type { City } from '../City.ts';

const MARKET_INITIAL_MONEY = 1000;

export class Market extends BaseBuilding {
    static name = 'Market';
    static building_id = BuildingID.Market;

    public level = 1;
    public money = MARKET_INITIAL_MONEY;
    /** How much of each item an export leaves here. The player sets it. */
    public reserves: GoodLedger = new Map(STARTING_RESERVES);

    constructor() {
        super();
        this.inventory = InventoryAccountService.init(BuildingID.Market);
        this.workers = [];
    }

    public handleTick(city: City, tick: number): void {
        super.handleTick(city, tick);

        if (this.money < EXPORT_BELOW) marketService.exportAll();
    }

    /** Never asked: the Market has no workers. Its one piece of work is in `handleTick`. */
    protected chooseNextAction(): Action {
        return new WaitAction();
    }
}
