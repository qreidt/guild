import {BuildingID} from "./common/Building.ts";
import {Worker} from "./common/Worker.ts";
import {Action} from "./common/Action.ts";
import {Workshop, type WorkshopProduct} from "./common/Workshop.ts";
import {InventoryAccountService} from "../../../modules/inventory/inventory.service.ts";
import type {MaterialLine} from "../../../modules/production/shopping.ts";
import {ItemID} from "../../../modules/items/id.ts";

/**
 * Makes arrows and bows from the Lumber Mill's planks and from the feathers and antlers
 * that the Hunter's Lodge sells.
 */
export class Fletcher extends Workshop {
    level = 1;
    money = 200;

    static name = "Fletcher";

    static building_id = BuildingID.Fletcher;

    /** Enough for the baselines, so there is work before the first hunt. */
    public inventory: InventoryAccountService = InventoryAccountService.init(
        BuildingID.Fletcher, {
            stacks: new Map([
                [ItemID.WoodPlank, 28],
                [ItemID.Feather, 16],
                [ItemID.Antler, 2],
            ]),
        });

    protected readonly products = PRODUCTION_LIST;
    protected readonly materials = MATERIALS;

    constructor() {
        super();

        this.setup();
        this.workers = [
            new Worker(),
        ];
    }
}

/** Two rounds' worth of each. */
const MATERIALS: readonly MaterialLine[] = [
    { material: ItemID.Antler, fill_to: 2 },
    { material: ItemID.Feather, fill_to: 16 },
    { material: ItemID.WoodPlank, fill_to: 28 },
];

/** A dozen arrows. */
class MakeArrowsAction extends Action {
    static name = 'MakeArrows';
    static building_id = BuildingID.Fletcher;
    total_ticks = 6; // 3 hours

    input_origin = BuildingID.Fletcher;
    input = new Map([[ItemID.WoodPlank, 2], [ItemID.Feather, 8]]);

    output_destination = BuildingID.Fletcher;
    output = new Map([[ItemID.Arrow, 12]]);
}

class MakeWoodBowAction extends Action {
    static name = 'MakeWoodBow';
    static building_id = BuildingID.Fletcher;
    total_ticks = 8; // 4 hours

    input_origin = BuildingID.Fletcher;
    input = new Map([[ItemID.WoodPlank, 6]]);

    output_destination = BuildingID.Fletcher;
    output = new Map([[ItemID.WoodBow, 1]]);
}

/** A bow with strips of antler along its belly. */
class MakeReinforcedWoodBowAction extends Action {
    static name = 'MakeReinforcedWoodBow';
    static building_id = BuildingID.Fletcher;
    total_ticks = 12; // 6 hours

    input_origin = BuildingID.Fletcher;
    input = new Map([[ItemID.WoodPlank, 6], [ItemID.Antler, 1]]);

    output_destination = BuildingID.Fletcher;
    output = new Map([[ItemID.ReinforcedWoodBow, 1]]);
}

const PRODUCTION_LIST: readonly WorkshopProduct[] = [
    { product: ItemID.Arrow, baseline: 24, action: MakeArrowsAction },
    { product: ItemID.WoodBow, baseline: 2, action: MakeWoodBowAction },
    { product: ItemID.ReinforcedWoodBow, baseline: 2, action: MakeReinforcedWoodBowAction },
];
