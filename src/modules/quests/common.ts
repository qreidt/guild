import type { ItemID } from "../items/id.ts";
import type { InventoryAccountService } from "../inventory/inventory.service.ts";
import type { Stat } from "../progression/stats.ts";
import type { BuildingID } from "../../game/city/buildings/common/Building.ts";
import type { Location } from "../world/location.ts";

/**
 * The quest vocabulary. See `CONTEXT.md` for the words themselves — a quest is
 * **posted** by a building, **claimed** by an adventurer, and **fulfilled** when
 * its objective is satisfied. Nothing here carries behaviour.
 */

/**
 * Exactly three states, one direction of travel:
 *
 *     Open -> Claimed -> Fulfilled
 *
 * There is deliberately no `Failed`, `Abandoned` or `Expired`. Those are not
 * states, they are unanswered policy questions (does the escrowed reward unlock?
 * does the poster re-post? who eats the loss?) and nothing in the game can
 * currently generate them. The enum grows in the cycle that introduces the
 * mechanic — see ADR 0003.
 */
export enum QuestStatus {
    Open = 'Open',
    Claimed = 'Claimed',
    Fulfilled = 'Fulfilled',
}

/** Stable id of a quest for the process lifetime, e.g. `quest:7`. */
export type QuestID = string;

/** Stable id of whoever claimed a quest, e.g. `adventurer:3`. */
export type ClaimantID = string;

/**
 * What must be true of the world for a quest to count as done — a serializable
 * discriminated union, never a class. The logic that reads an objective lives in
 * the resolver registry keyed by `kind` (`objectives.ts`), so the board and the
 * claim flow never learn what a kind asks for. See ADR 0002.
 */
export type Objective = GatherObjective | HuntObjective;

/**
 * Shared by every objective kind: work always happens *somewhere*, and the
 * board always shows where. Declaring it once means a new kind cannot forget
 * it, and the board can read `objective.location` off the union forever.
 */
interface ObjectiveBase {
    location: Location;
}

/** End up holding `quantity` of `item`. Says nothing about how. */
export interface GatherObjective extends ObjectiveBase {
    kind: 'gather';
    item: ItemID;
    quantity: number;
}

/**
 * End up holding `quantity` of an animal. Unlike a gather, it does say how: only somebody
 * who tracks and shoots gets one. See ADR 0010.
 */
export interface HuntObjective extends ObjectiveBase {
    kind: 'hunt';
    item: ItemID;
    quantity: number;
}

export type ObjectiveKind = Objective['kind'];

/** Plain, inspectable board data — no methods, no engine references. */
export interface Quest {
    id: QuestID;
    /** The building that posted it. */
    poster: BuildingID;
    /** The adventurer that claimed it; null while Open. */
    claimant: ClaimantID | null;
    objective: Objective;
    /**
     * Gold, already debited from the poster — a posted quest is a funded one. The
     * claimant gets it less the guild's cut (`cut.ts`).
     */
    reward: number;
    status: QuestStatus;
}

/**
 * Whatever a resolver may inspect about the claimant. Kept deliberately narrow —
 * what they carry, where they are and how skilled they are. That is everything a
 * gather objective needs to decide "is this done?", "what next?" and "how hard is
 * it?", and narrow enough that an `Adventurer` is not the only thing that can ever
 * satisfy the shape.
 */
export interface QuestClaimant {
    id: ClaimantID;
    inventory: InventoryAccountService;
    /** Where they are standing right now. */
    location: Location;
    /** The animal they are close enough to shoot at. */
    tracked?: ItemID | null;
    /** Their level in a skill or an attribute. */
    level(stat: Stat): number;
}

/**
 * The next thing a claimant should do about a quest — an answer, not an order.
 *
 * Deliberately a **descriptor, not an `Action` instance**. The resolvers live in
 * `modules/`, which is framework- and engine-agnostic; constructing engine
 * actions here would drag `game/` into every quest consumer and close a real
 * import cycle (`quest.service` -> `objectives` -> `DeliverAction` ->
 * `quest.service`), a failure mode this repo has already shipped once. The
 * adventurer maps a step to an action; it never learns an objective *kind*.
 * See ADR 0006.
 *
 * The verbs are shared across objective kinds by design: a hunt also travels and
 * delivers, and adds only the two steps nothing else needs.
 */
export type ObjectiveStep =
    /** Go somewhere. The only step whose cost is a distance. */
    | { step: 'travel'; to: Location }
    /**
     * Search where you stand for one item. Repeatable; may find nothing. `until` is
     * the total count to hold; the shift finishes early when it is reached. Without
     * it, the shift runs its full length.
     */
    | { step: 'forage'; item: ItemID; at: Location; until?: number }
    /** Follow an animal until close enough to shoot. Repeatable; may find nothing. */
    | { step: 'track'; prey: ItemID; at: Location }
    /** One shot at the animal they are close to. Repeatable; may miss. */
    | { step: 'shoot'; prey: ItemID; at: Location }
    /**
     * Hand the objective's goods to the poster and settle the quest. Carries no
     * payload: settlement is by quest, and the caller already has the quest in
     * hand — naming the poster here as well would leave two sources for one fact
     * and no way to tell which is authoritative.
     */
    | { step: 'deliver' }
    /** Nothing left to do — the quest is Fulfilled. */
    | { step: 'done' };

export type { Wallet } from "../market/common.ts";

export class QuestNotFoundError extends Error {
    constructor(id: QuestID) {
        super(`No quest '${id}' on the board`);
        this.name = 'QuestNotFoundError';
    }
}

export class QuestNotClaimableError extends Error {
    constructor(id: QuestID, status: QuestStatus) {
        super(`Quest '${id}' cannot be claimed — it is ${status}, not ${QuestStatus.Open}`);
        this.name = 'QuestNotClaimableError';
    }
}

export class QuestNotFulfillableError extends Error {
    constructor(id: QuestID, reason: string) {
        super(`Quest '${id}' cannot be fulfilled — ${reason}`);
        this.name = 'QuestNotFulfillableError';
    }
}
