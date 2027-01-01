import {BaseBuilding, BuildingID, type ActionMakers} from "./common/Building.ts";
import {Worker} from "./common/Worker.ts";
import {Action, TransportAction, WaitAction} from "./common/Action.ts";
import {InventoryAccountService} from "../../../modules/inventory/inventory.service.ts";
import type {GoodLedger} from "../../../modules/inventory/common.ts";
import {ItemID} from "../../../modules/items/id.ts";
import {ItemRegistry} from "../../../modules/items/registry.ts";
import {surplusOf, type ProductLine} from "../../../modules/production/rounds.ts";
import type {Wallet} from "../../../modules/quests/common.ts";
import questService from "../../../modules/quests/quest.service.ts";
import {gatherQuantityFor} from "../../../modules/quests/sizing.ts";
import {huntLocationFor} from "../../../modules/world/hunting.ts";

/**
 * Asks for animals, cuts them up and sells the meat. It keeps a few pelts, feathers and
 * antlers for the workshops that will need them, and sells what is above that.
 *
 * Its workers never hunt. Adventurers bring the animals, through quests.
 */
export class HuntersLodge extends BaseBuilding {
    level = 1;
    money = 200;

    static name = "Hunter's Lodge";

    static building_id = BuildingID.HuntersLodge;

    public inventory: InventoryAccountService = InventoryAccountService.init(
        BuildingID.HuntersLodge, {
            stacks: new Map(),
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
     * Sell, or cut up the next animal, or wait. Selling comes first because meat should
     * not lie around.
     *
     * Only one hunter sells at a time. `TransportAction` leaves the goods on the shelf
     * until it finishes, so a second seller would take the same goods. That sale would
     * throw, and nothing between here and the tick loop catches it.
     */
    protected chooseNextAction(): Action {
        const shelf = this.inventory.getCountByGoodId();

        const surplus = surplusOf(KEPT, shelf);
        if (surplus.size > 0 && !this.workers.some(isSelling)) return new SellSurplusAction(surplus);

        for (const [animal, parts] of CUTS) {
            if ((shelf.get(animal) ?? 0) > 0) return new CutUpAnimalAction(animal, parts);
        }

        return new WaitAction();
    }

    /** One quest for each kind of animal, once none of that kind is left on the shelf. */
    protected reviewQuests(): void {
        const shelf = this.inventory.getCountByGoodId();

        for (const animal of CUTS.keys()) {
            if ((shelf.get(animal) ?? 0) > 0) continue;
            if (questService.getOutstandingFor(animal, this.id).length > 0) continue;

            const location = huntLocationFor(animal);
            if (!location) continue;

            const { value } = ItemRegistry[animal];
            const quantity = gatherQuantityFor(value, 1);

            questService.post(
                this.id,
                this.wallet,
                { kind: 'hunt', item: animal, quantity, location },
                value * quantity,
            );
        }
    }

    public get actions(): ActionMakers {
        return {
            [CutUpAnimalAction.name]: () => new CutUpAnimalAction(ItemID.Rabbit, new Map()),
            [SellSurplusAction.name]: () => new SellSurplusAction(new Map()),
        };
    }

    private get wallet(): Wallet {
        return {
            get: () => this.money,
            add: (n: number) => { this.money += n; },
        };
    }
}

/** What each animal gives. The lodge asks for every animal in here. */
const CUTS: ReadonlyMap<ItemID, GoodLedger> = new Map<ItemID, GoodLedger>([
    [ItemID.Rabbit, new Map([[ItemID.Meat, 2], [ItemID.RabbitPelt, 1]])],
    [ItemID.Pheasant, new Map([[ItemID.Meat, 2], [ItemID.Feather, 3]])],
    [ItemID.Fox, new Map([[ItemID.FoxPelt, 1]])],
    [ItemID.Deer, new Map([[ItemID.Meat, 8], [ItemID.DeerPelt, 1], [ItemID.Antler, 1]])],
]);

/** How many of each the lodge keeps. A part that is not in here never gets sold. */
const KEPT: readonly ProductLine[] = [
    { product: ItemID.Meat, baseline: 0 },
    { product: ItemID.RabbitPelt, baseline: 4 },
    { product: ItemID.FoxPelt, baseline: 2 },
    { product: ItemID.DeerPelt, baseline: 4 },
    { product: ItemID.Feather, baseline: 10 },
    { product: ItemID.Antler, baseline: 4 },
];

function isSelling({ active_action }: Worker): boolean {
    return active_action instanceof SellSurplusAction && !active_action.isDone();
}

class CutUpAnimalAction extends Action {
    static name = 'CutUpAnimal';
    static building_id = BuildingID.HuntersLodge;
    total_ticks = 4; // 2 hours

    input_origin = BuildingID.HuntersLodge;
    output_destination = BuildingID.HuntersLodge;

    constructor(animal: ItemID, parts: GoodLedger) {
        super();
        this.input = new Map([[animal, 1]]);
        this.output = new Map(parts);
    }
}

/** One trip to the Market with everything the lodge does not keep. */
class SellSurplusAction extends TransportAction {
    static name = 'SellSurplus';
    static building_id = BuildingID.HuntersLodge;

    total_ticks = 4; // 2 hours

    input_origin = BuildingID.HuntersLodge;

    constructor(surplus: GoodLedger) {
        super();
        this.input = surplus;
    }

    protected finished() {
        super.finished();
        console.debug(`Hunter's Lodge sold meat and more for ${this.value} g.`);
    }
}
