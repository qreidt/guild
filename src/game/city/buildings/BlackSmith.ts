import {BaseBuilding, BuildingID} from "./common/Building.ts";
import {Worker} from "./common/Worker.ts";
import {Action, WaitAction} from "./common/Action.ts";
import {InventoryAccountService} from "../../../modules/inventory/inventory.service.ts";
import {ItemID} from "../../../modules/items/id.ts";
import inventoryRepository from "../../../modules/inventory/inventory.repository.ts";
import {BuyFromMarketAction} from "./actions/BuyFromMarketAction.ts";
import marketService from "../../../modules/market/market.service.ts";
import type {GoodLedger} from "../../../modules/inventory/common.ts";
import {nextToMake, type ProductLine} from "../../../modules/production/rounds.ts";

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

    protected chooseNextAction(): Action {
        const ironOreCount = this.inventory.getCount(ItemID.IronOre);
        const ORE_BUY_THRESHOLD = 80;
        const ORE_BUY_BATCH = 80;
        const orePrice = marketService.getPrice(ItemID.IronOre);
        if (ironOreCount < ORE_BUY_THRESHOLD && this.money >= orePrice * ORE_BUY_BATCH) {
            return new BuyFromMarketAction(this, new Map([[ItemID.IronOre, ORE_BUY_BATCH]]), 14);
        }

        const next = nextToMake(PRODUCTION_LIST, this.countWithUnderway());
        if (next) {
            const action = new next.action();
            if (this.inventory.validateLedger(action.input!)) return action;
        }

        if (this.inventory.getCount(ItemID.IronOre) >= 2) return new MakeIngotAction();

        return new WaitAction();
    }

    /** The shelf, plus what the smiths are making right now. */
    private countWithUnderway(): GoodLedger {
        const counted = this.inventory.getCountByGoodId();

        for (const { active_action } of this.workers) {
            if (!active_action || active_action.isDone()) continue;

            active_action.output?.forEach((amount, item) => {
                counted.set(item, (counted.get(item) ?? 0) + amount);
            });
        }

        return counted;
    }
}

class MakeIngotAction extends Action {
    static name = 'MakeIngot';
    static building_id = BuildingID.BlackSmith;
    total_ticks = 2; // 1h

    input_origin = BuildingID.BlackSmith;
    input = new Map([
        [ItemID.IronOre, 2],
    ]);

    static output_destination = BuildingID.BlackSmith;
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

interface ProductionRow extends ProductLine {
    action: new () => Action;
}

/** Everything the Blacksmith makes. When two products tie, the earlier row goes first. */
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
