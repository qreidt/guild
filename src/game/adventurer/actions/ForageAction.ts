import gameController from "../../controllers/GameController.ts";
import { Action } from "../../city/buildings/common/Action.ts";
import transactionService from "../../../modules/inventory/transaction.service.ts";
import type { ItemID } from "../../../modules/items/id.ts";
import { FORAGING } from "../../../modules/progression/lessons.ts";
import { Proficiency } from "../../../modules/progression/stats.ts";
import { forageFindChance, type Forager } from "../../../modules/world/forage.ts";
import type { Location } from "../../../modules/world/location.ts";
// Type-only on purpose — see the note in `TravelAction.ts`.
import type { Adventurer } from "../Adventurer.ts";

/** One shift of searching: three hours, then you take stock of what you have. */
const FORAGE_SHIFT_TICKS = 6;

/** Below this herbalism, an adventurer waits out the night rather than searching. */
const NIGHT_FORAGE_HERBALISM = 3;

/** May this forager work after dark at all? */
export function canForageAtNight(forager: Forager): boolean {
    return forager.level(Proficiency.Herbalism) >= NIGHT_FORAGE_HERBALISM;
}

/**
 * Searching a location for one item, over a shift of fixed maximum length. A shift
 * that carries `until` finishes early, in the tick the inventory count plus this
 * shift's finds reach it, so a gather quest never over-gathers.
 *
 * **Rolls once per tick**, so progress is smooth and visible rather than a
 * single verdict at the end, and a shift that comes up short simply leads to
 * another shift — a bad roll costs time, never the quest.
 *
 * **Settlement is deferred.** A per-tick roll does not know its yield until the
 * shift ends, so this creates no transaction at start (there is no input to
 * escrow) and creates *and* commits one in `finished()`, once the total is
 * known. The alternative — opening a transaction up front and topping up its
 * goods map as finds come in — would appear to work only because the
 * transaction store keeps the same map reference it was handed, which is exactly
 * the implicit coupling that has produced bugs here before.
 *
 * Night is the existing global check every LumberMill and IronMine action
 * already guards on, not a second daylight rule. It still returns false
 * unconditionally, so none of this runs in play yet; flipping it turns night on
 * for buildings and foraging together, in one place.
 */
export class ForageAction extends Action {
    static name = 'Forage';

    public total_ticks = FORAGE_SHIFT_TICKS;
    public teaches = FORAGING;

    /** Units found this shift. Zero until the first lucky tick; often zero. */
    public found = 0;

    constructor(
        private readonly adventurer: Adventurer,
        public readonly item: ItemID,
        public readonly location: Location,
        public readonly until?: number,
    ) {
        super();
        this.output_destination = adventurer.gid;
    }

    /**
     * Night **stalls** the shift for a novice: ticks stop counting down, so they
     * wait out the dark at the forest and resume at dawn, losing time rather
     * than progress. Night is an inconvenience, not a punishment.
     */
    protected shouldTick(): boolean {
        return !gameController.isNight() || canForageAtNight(this.adventurer);
    }

    protected afterTick(): void {
        const chance = forageFindChance(
            this.location,
            this.item,
            this.adventurer,
            gameController.isNight(),
        );

        if (this.adventurer.random.chance(chance)) {
            this.found++;

            // The base class finishes an action on `ticks_remaining <= 0`, right
            // after this hook.
            // ponytail: sets the base counter directly; add Action.finishNow() when a
            // second action needs an early finish.
            const held = this.adventurer.inventory.getCount(this.item) + this.found;
            if (this.until !== undefined && held >= this.until) this.ticks_remaining = 0;
        }
    }

    protected finished(): void {
        console.debug(
            `[${this.adventurer.name}] searched the ${this.location} and found ` +
            `${this.found} × ${this.item}.`
        );

        if (this.found <= 0) return;

        this.output = new Map([[this.item, this.found]]);

        // Origin null: foraged goods come from the world, not another account.
        const transaction_id = transactionService.createTransaction(
            null,
            this.output_destination!,
            null,
            { stacks: new Map(this.output) },
        );

        transactionService.commitTransaction(transaction_id);
    }
}
