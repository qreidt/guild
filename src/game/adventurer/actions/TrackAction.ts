import gameController from "../../controllers/GameController.ts";
import { Action } from "../../city/buildings/common/Action.ts";
import type { ItemID } from "../../../modules/items/id.ts";
import { TRACKING } from "../../../modules/progression/lessons.ts";
import { findPreyChance } from "../../../modules/world/hunting.ts";
import type { Location } from "../../../modules/world/location.ts";
// Type-only on purpose — see the note in `TravelAction.ts`.
import type { Adventurer } from "../Adventurer.ts";

/** Three hours at most, as long as a forage shift. */
const TRACK_SHIFT_TICKS = 6;

/**
 * Following one kind of animal until the hunter is close enough to shoot.
 *
 * It rolls once per tick and ends in the tick it works. Without luck it ends after the
 * full shift, and another one follows. This is the long part of a hunt, and the part that
 * gets shorter with practice.
 */
export class TrackAction extends Action {
    static name = 'Track';

    public total_ticks = TRACK_SHIFT_TICKS;
    public teaches = TRACKING;

    constructor(
        private readonly adventurer: Adventurer,
        public readonly prey: ItemID,
        public readonly location: Location,
    ) {
        super();
    }

    /** Nobody follows a trail in the dark. */
    protected shouldTick(): boolean {
        return !gameController.isNight();
    }

    protected afterTick(): void {
        if (!this.adventurer.random.chance(findPreyChance(this.location, this.prey, this.adventurer))) return;

        this.adventurer.tracked = this.prey;
        this.finishNow();
    }

    protected finished(): void {
        const outcome = this.adventurer.tracked === this.prey ? 'got close to' : 'found no';
        console.debug(`[${this.adventurer.name}] ${outcome} ${this.prey} in the ${this.location}.`);
    }
}
