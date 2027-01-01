import {BaseBuilding, BuildingID, type ActionMakers} from "./common/Building.ts";
import {Worker} from "./common/Worker.ts";
import {Action, TransportAction, WaitAction} from "./common/Action.ts";
import {InventoryAccountService} from "../../../modules/inventory/inventory.service.ts";
import {ItemID} from "../../../modules/items/id.ts";
import inventoryRepository from "../../../modules/inventory/inventory.repository.ts";
import {BuyFromMarketAction} from "./actions/BuyFromMarketAction.ts";
import marketService from "../../../modules/market/market.service.ts";
import type {GoodLedger} from "../../../modules/inventory/common.ts";
import {nextToMake, surplusOf, type ProductLine} from "../../../modules/production/rounds.ts";

export class BlackSmith extends BaseBuilding {
    level = 1;
    money = 100;

    static name = "Blacksmith";

    static building_id = BuildingID.BlackSmith;

    public inventory: InventoryAccountService = InventoryAccountService.init(
        BuildingID.BlackSmith, {
            stacks: new Map([
                [ItemID.IronOre, 400],
            ]),
        });

    constructor() {
        super();

        this.setup();
        this.workers = [
            new Worker(),
            new Worker(),
        ];
    }

    /**
     * Buy ore, sell a finished round, or make the next product, in that order.
     *
     * Only one smith buys and only one sells at a time. `TransportAction` leaves the
     * goods on the shelf until it finishes, so two sellers would take the same goods.
     * The second sale would throw, and nothing between here and the tick loop catches
     * it. `handleTick` starts one smith before it asks for the next, so the second one
     * sees what the first is doing.
     */
    protected chooseNextAction(): Action {
        const busy = this.actionsUnderway();
        const ore = this.inventory.getCount(ItemID.IronOre);
        const canPayForOre = this.money >= marketService.getPrice(ItemID.IronOre) * ORE_BATCH;

        if (
            ore < ORE_BATCH
            && canPayForOre
            && (marketService.getStock().get(ItemID.IronOre) ?? 0) >= ORE_BATCH
            && !busy.some((action) => action instanceof BuyFromMarketAction)
        ) {
            return this.buyOre();
        }

        const sale = busy.find((action) => action instanceof SellSurplusAction);
        const shelf = this.inventory.getCountByGoodId();
        // Already sold, only not gone yet. The next round starts without them.
        sale?.input?.forEach((amount, item) => addTo(shelf, item, -amount));

        const surplus = surplusOf(PRODUCTION_LIST, shelf);
        const roundIsFinished = surplus.size === PRODUCTION_LIST.length;
        if (roundIsFinished && !sale) return new SellSurplusAction(surplus);

        const counted = new Map(shelf);
        for (const { output } of busy) {
            output?.forEach((amount, item) => addTo(counted, item, amount));
        }

        const action = new (nextToMake(PRODUCTION_LIST, counted).action)();
        if (this.inventory.validateLedger(action.input!)) return action;
        if (ore >= 2) return new MakeIngotAction();

        // Out of iron in the middle of a round. Selling now starts the next round from
        // the top of the list, and the products at its end would hardly ever get made.
        // So it only happens when the gold is needed for ore.
        if (surplus.size > 0 && !canPayForOre && !sale) return new SellSurplusAction(surplus);

        return new WaitAction();
    }

    private buyOre(): BuyFromMarketAction {
        return new BuyFromMarketAction(this, new Map([[ItemID.IronOre, ORE_BATCH]]), 14);
    }

    public get actions(): ActionMakers {
        return {
            ...Object.fromEntries(PRODUCTION_LIST.map(({action}) => [action.name, () => new action()])),
            [MakeIngotAction.name]: () => new MakeIngotAction(),
            [SellSurplusAction.name]: () => new SellSurplusAction(new Map()),
            [BuyFromMarketAction.name]: () => this.buyOre(),
        };
    }

    /** What the smiths are doing right now. */
    private actionsUnderway(): Action[] {
        return this.workers
            .map((worker) => worker.active_action)
            .filter((action): action is Action => action !== null && !action.isDone());
    }
}

/** The Blacksmith buys this much ore at a time, once it has less than that left. */
const ORE_BATCH = 80;

function addTo(ledger: GoodLedger, item: ItemID, amount: number): void {
    ledger.set(item, (ledger.get(item) ?? 0) + amount);
}

class MakeIngotAction extends Action {
    static name = 'MakeIngot';
    static building_id = BuildingID.BlackSmith;
    total_ticks = 2; // 1h

    input_origin = BuildingID.BlackSmith;
    input = new Map([
        [ItemID.IronOre, 2],
    ]);

    output_destination = BuildingID.BlackSmith;
    static output = new Map([
        [ItemID.IronIngot, 1],
    ]);

    protected finished() {
        inventoryRepository.putGood(
            this.static.building_id!,
            ItemID.IronIngot, 1
        );
        console.debug('Blacksmith melted an Iron Ingot.');
    }
}

class MakeIronSwordAction extends Action {
    static name = 'MakeIronSword';
    static building_id = BuildingID.BlackSmith;
    total_ticks = 8; // 4 hours

    good_id = ItemID.IronSword;

    input_origin = BuildingID.BlackSmith;
    input = new Map([[ItemID.IronIngot, 2]]);

    output_destination = BuildingID.BlackSmith;
    output = new Map([[ItemID.IronSword, 1]])
}

class MakeIronShieldAction extends Action {
    static name = 'MakeIronShield';
    static building_id = BuildingID.BlackSmith;
    total_ticks = 8; // 4 hours

    input_origin = BuildingID.BlackSmith;
    input = new Map([[ItemID.IronIngot, 4]]);

    output_destination = BuildingID.BlackSmith;
    output = new Map([[ItemID.IronShield, 1]])
}

class MakeIronHelmetAction extends Action {
    static name = 'MakeIronHelmet';
    static building_id = BuildingID.BlackSmith;
    total_ticks = 8; // 4 hours

    input_origin = BuildingID.BlackSmith;
    input = new Map([[ItemID.IronIngot, 2]]);

    output_destination = BuildingID.BlackSmith;
    output = new Map([[ItemID.IronHelmet, 1]])
}

class MakeIronPlateAction extends Action {
    static name = 'MakeIronPlate';
    static building_id = BuildingID.BlackSmith;
    total_ticks = 8; // 4 hours

    input_origin = BuildingID.BlackSmith;
    input = new Map([[ItemID.IronIngot, 6]]);

    output_destination = BuildingID.BlackSmith;
    output = new Map([[ItemID.IronPlate, 1]])
}

class MakeIronMailAction extends Action {
    static name = 'MakeIronMail';
    static building_id = BuildingID.BlackSmith;
    total_ticks = 8; // 4 hours

    input_origin = BuildingID.BlackSmith;
    input = new Map([[ItemID.IronIngot, 3]]);

    output_destination = BuildingID.BlackSmith;
    output = new Map([[ItemID.IronMail, 1]])
}

class MakeIronPantsAction extends Action {
    static name = 'MakeIronPants';
    static building_id = BuildingID.BlackSmith;
    total_ticks = 8; // 4 hours

    input_origin = BuildingID.BlackSmith;
    input = new Map([[ItemID.IronIngot, 4]]);

    output_destination = BuildingID.BlackSmith;
    output = new Map([[ItemID.IronPants, 1]])
}

class MakeIronBootsAction extends Action {
    static name = 'MakeIronBoots';
    static building_id = BuildingID.BlackSmith;
    total_ticks = 8; // 4 hours

    input_origin = BuildingID.BlackSmith;
    input = new Map([[ItemID.IronIngot, 2]]);

    output_destination = BuildingID.BlackSmith;
    output = new Map([[ItemID.IronBoots, 1]])
}

class MakeIronGauntletAction extends Action {
    static name = 'MakeIronGauntlet';
    static building_id = BuildingID.BlackSmith;
    total_ticks = 8; // 4 hours

    input_origin = BuildingID.BlackSmith;
    input = new Map([[ItemID.IronIngot, 2]]);

    output_destination = BuildingID.BlackSmith;
    output = new Map([[ItemID.IronGauntlet, 1]])
}

class MakeIronSpearAction extends Action {
    static name = 'MakeIronSpear';
    static building_id = BuildingID.BlackSmith;
    total_ticks = 8; // 4 hours

    input_origin = BuildingID.BlackSmith;
    input = new Map([[ItemID.IronIngot, 1]]);

    output_destination = BuildingID.BlackSmith;
    output = new Map([[ItemID.IronSpear, 1]])
}

class MakeIronDaggerAction extends Action {
    static name = 'MakeIronDagger';
    static building_id = BuildingID.BlackSmith;
    total_ticks = 8; // 4 hours

    input_origin = BuildingID.BlackSmith;
    input = new Map([[ItemID.IronIngot, 1]]);

    output_destination = BuildingID.BlackSmith;
    output = new Map([[ItemID.IronDagger, 1]])
}

/** One trip to the Market with everything above the baselines. */
class SellSurplusAction extends TransportAction {
    static name = 'SellSurplus';
    static building_id = BuildingID.BlackSmith;

    total_ticks = 4; // 2 hours, the Market is inside the walls

    input_origin = BuildingID.BlackSmith;

    constructor(surplus: GoodLedger) {
        super();
        this.input = surplus;
    }

    protected finished() {
        super.finished();
        console.debug(`Blacksmith sold its surplus for ${this.value} g.`);
    }
}

interface ProductionRow extends ProductLine {
    action: new () => Action;
}

/**
 * Everything the Blacksmith makes. It keeps `baseline` of each and sells the rest. When
 * two products tie, the earlier row goes first.
 */
const PRODUCTION_LIST: readonly ProductionRow[] = [
    { product: ItemID.IronSword, baseline: 12, action: MakeIronSwordAction },
    { product: ItemID.IronShield, baseline: 8, action: MakeIronShieldAction },
    { product: ItemID.IronHelmet, baseline: 6, action: MakeIronHelmetAction },
    { product: ItemID.IronPlate, baseline: 4, action: MakeIronPlateAction },
    { product: ItemID.IronMail, baseline: 4, action: MakeIronMailAction },
    { product: ItemID.IronPants, baseline: 8, action: MakeIronPantsAction },
    { product: ItemID.IronBoots, baseline: 8, action: MakeIronBootsAction },
    { product: ItemID.IronGauntlet, baseline: 8, action: MakeIronGauntletAction },
    { product: ItemID.IronSpear, baseline: 4, action: MakeIronSpearAction },
    { product: ItemID.IronDagger, baseline: 8, action: MakeIronDaggerAction },
];
