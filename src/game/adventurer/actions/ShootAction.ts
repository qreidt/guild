import { Action } from "../../city/buildings/common/Action.ts";
import type { ItemID } from "../../../modules/items/id.ts";
import { SHOOTING } from "../../../modules/progression/lessons.ts";
import { hitChance } from "../../../modules/world/hunting.ts";
import type { Location } from "../../../modules/world/location.ts";
// Type-only on purpose — see the note in `TravelAction.ts`.
import type { Adventurer } from "../Adventurer.ts";
import type { ActionDetails } from "../../save/format.ts";

/**
 * One shot at the animal the hunter got close to.
 *
 * It takes 1 tick, for every animal and at every level. Practice makes a shot hit more
 * often, never faster. Hit or miss, the hunter is no longer close to an animal, so a miss
 * leads back to tracking.
 */
export class ShootAction extends Action {
    static name = 'Shoot';

    public total_ticks = 1;
    public teaches = SHOOTING;

    /** Known once the shot is done. */
    public hit = false;

    constructor(
        private readonly adventurer: Adventurer,
        public readonly prey: ItemID,
        public readonly location: Location,
    ) {
        super();
    }

    protected details(): ActionDetails {
        return { item: this.prey, location: this.location, hit: this.hit };
    }

    protected finished(): void {
        this.adventurer.tracked = null;
        this.hit = this.adventurer.random.chance(hitChance(this.location, this.prey, this.adventurer));
        if (this.hit) this.adventurer.inventory.putGood(this.prey, 1);

        console.debug(`[${this.adventurer.name}] shot at a ${this.prey} and ${this.hit ? 'hit' : 'missed'}.`);
    }
}
