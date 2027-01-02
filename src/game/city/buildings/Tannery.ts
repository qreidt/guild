import {BuildingID} from "./common/Building.ts";
import {Worker} from "./common/Worker.ts";
import {Action} from "./common/Action.ts";
import {Workshop, type WorkshopProduct} from "./common/Workshop.ts";
import {InventoryAccountService} from "../../../modules/inventory/inventory.service.ts";
import type {GoodLedger} from "../../../modules/inventory/common.ts";
import type {MaterialLine} from "../../../modules/production/shopping.ts";
import {ItemID} from "../../../modules/items/id.ts";

/**
 * Tans the pelts that the Hunter's Lodge sells, and makes armor from the leather.
 *
 * It takes no fox pelts. One costs 38g, more than any leather armor sells for.
 */
export class Tannery extends Workshop {
    level = 1;
    money = 200;

    static name = "Tannery";

    static building_id = BuildingID.Tannery;

    /** Enough leather for the baselines, so there is work before the first hunt. */
    public inventory: InventoryAccountService = InventoryAccountService.init(
        BuildingID.Tannery, {
            stacks: new Map([
                [ItemID.Leather, 15],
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

    protected prepareMaterial(shelf: GoodLedger): Action | null {
        for (const [pelt, { leather, ticks }] of TANNING) {
            if ((shelf.get(pelt) ?? 0) > 0) return new TanPeltAction(pelt, leather, ticks);
        }
        return null;
    }
}

/** What one pelt gives. A deer pelt is larger and takes longer. */
const TANNING: ReadonlyMap<ItemID, { leather: number; ticks: number }> = new Map([
    [ItemID.DeerPelt, { leather: 3, ticks: 4 }],
    [ItemID.RabbitPelt, { leather: 1, ticks: 2 }],
]);

const MATERIALS: readonly MaterialLine[] = [
    { material: ItemID.DeerPelt, fill_to: 4 },
    { material: ItemID.RabbitPelt, fill_to: 8 },
];

class TanPeltAction extends Action {
    static name = 'TanPelt';
    static building_id = BuildingID.Tannery;
    total_ticks: number;

    input_origin = BuildingID.Tannery;
    output_destination = BuildingID.Tannery;

    constructor(pelt: ItemID, leather: number, ticks: number) {
        super();
        this.total_ticks = ticks;
        this.input = new Map([[pelt, 1]]);
        this.output = new Map([[ItemID.Leather, leather]]);
    }
}

abstract class MakeLeatherArmorAction extends Action {
    static building_id = BuildingID.Tannery;
    total_ticks = 8; // 4 hours

    input_origin = BuildingID.Tannery;
    output_destination = BuildingID.Tannery;
}

class MakeLeatherHelmetAction extends MakeLeatherArmorAction {
    static name = 'MakeLeatherHelmet';
    input = new Map([[ItemID.Leather, 2]]);
    output = new Map([[ItemID.LeatherHelmet, 1]]);
}

class MakeLeatherChestAction extends MakeLeatherArmorAction {
    static name = 'MakeLeatherChest';
    input = new Map([[ItemID.Leather, 5]]);
    output = new Map([[ItemID.LeatherChest, 1]]);
}

class MakeLeatherPantsAction extends MakeLeatherArmorAction {
    static name = 'MakeLeatherPants';
    input = new Map([[ItemID.Leather, 4]]);
    output = new Map([[ItemID.LeatherPants, 1]]);
}

class MakeLeatherBootsAction extends MakeLeatherArmorAction {
    static name = 'MakeLeatherBoots';
    input = new Map([[ItemID.Leather, 2]]);
    output = new Map([[ItemID.LeatherBoots, 1]]);
}

class MakeLeatherGloveAction extends MakeLeatherArmorAction {
    static name = 'MakeLeatherGlove';
    input = new Map([[ItemID.Leather, 2]]);
    output = new Map([[ItemID.LeatherGlove, 1]]);
}

const PRODUCTION_LIST: readonly WorkshopProduct[] = [
    { product: ItemID.LeatherHelmet, baseline: 1, action: MakeLeatherHelmetAction },
    { product: ItemID.LeatherChest, baseline: 1, action: MakeLeatherChestAction },
    { product: ItemID.LeatherPants, baseline: 1, action: MakeLeatherPantsAction },
    { product: ItemID.LeatherBoots, baseline: 1, action: MakeLeatherBootsAction },
    { product: ItemID.LeatherGlove, baseline: 1, action: MakeLeatherGloveAction },
];
