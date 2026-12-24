import type { ItemID } from "../items/id.ts";
import type { TradeRecord } from "../market/common.ts";
import type { BuildingID } from "../../game/city/buildings/common/Building.ts";
import type { ClaimantID, QuestID, QuestStatus } from "../quests/common.ts";
import type { Location } from "../world/location.ts";

/**
 * Render-agnostic contract for the read-only environment interfaces.
 *
 * These are plain, serializable-shaped DTOs with no methods and no engine
 * references. Any renderer (2D SVG/CSS, 3D Three.js, or plain HTML) consumes
 * the same shapes so the data layer stays shared and only the art differs.
 */

export type WorkerStatus = 'idle' | 'working' | 'finished';

/**
 * What someone does, judged the same way for a worker and an adventurer.
 *
 * `finished` is the one tick in which an action finishes and the next action
 * has not yet received a tick: the hand-off (CONTEXT.md). `next` is non-null
 * only then.
 */
export interface Activity {
    /** What the action is called on screen, e.g. "Make iron shield". Null when idle. */
    task: string | null;
    /** Clamped to 0..1. `1` for a finished action. */
    progress: number;
    status: WorkerStatus;
    /** Name of the next action, non-null only at a hand-off. */
    next: string | null;
}

export interface WorkerView extends Activity {
    /** Index-based label, e.g. "Smith 1". */
    label: string;
}

export interface InventoryRow {
    itemId: ItemID;
    /** ItemRegistry[itemId].name */
    name: string;
    count: number;
    /** ItemRegistry[itemId].value */
    unitValue: number;
}

export interface EnvironmentView {
    id: BuildingID;
    /** building.static.name */
    name: string;
    /** building.money */
    funds: number;
    workers: WorkerView[];
    inventory: InventoryRow[];
}

export interface CityBuildingSummary {
    id: BuildingID;
    /** building.static.name */
    name: string;
}

export interface CityView {
    buildings: CityBuildingSummary[];
}

/** A skill or an attribute, once it has earned something. */
export interface StatView {
    /** e.g. "Herbalism". */
    name: string;
    /** From 0 to 100. */
    level: number;
    /** How far along the next level is, from 0 to 1. */
    progress: number;
}

/**
 * One line of the roster.
 *
 * The `Activity` fields are the same ones a `WorkerView` carries, and mean the
 * same things. An adventurer's work is judged the same way a worker's is, even
 * though they are nothing alike otherwise. `carrying` reuses `InventoryRow` for
 * the same reason.
 */
export interface AdventurerView extends Activity {
    id: ClaimantID;
    name: string;
    /** Enum name, e.g. "Scout". */
    class: string;
    /** Enum name, e.g. "Iron". */
    rank: string;
    /** A named place, never a coordinate. */
    location: Location;
    /** Their purse. */
    funds: number;
    /** What they are like, e.g. "Loner". */
    traits: readonly string[];
    /** Skills and attributes show only once they have earned something. */
    skills: StatView[];
    attributes: StatView[];
    /** The quest they hold; null when they have none. */
    quest: QuestSummary | null;
    /** What they are carrying right now. */
    carrying: InventoryRow[];
}

/**
 * What a quest asks and pays, wherever it is shown. The objective arrives
 * pre-summarised by its resolver, so the board renders a `hunt` quest the day one
 * exists without the panel learning a second shape.
 */
export interface QuestSummary {
    id: QuestID;
    /** Resolver-produced one-liner, e.g. "Gather 10 × Bloodroot". */
    objective: string;
    /** The item it asks for. */
    item: ItemID;
    /** Where the work happens. */
    location: Location;
    /** Escrowed gold, already paid out of the poster's wallet. */
    reward: number;
    /** Name of the building that posted it, or the raw id when it is not a city building. */
    posterName: string;
}

/** One line of the quest board. */
export interface QuestRow extends QuestSummary {
    status: QuestStatus;
    /** The building that posted it. */
    poster: BuildingID;
    /** The adventurer that claimed it; null while Open. */
    claimant: ClaimantID | null;
    /** Their name, or the raw id when nobody on the roster answers to it. */
    claimantName: string | null;
}

/** One line of the Market's trade history. */
export interface TradeRow {
    tick: number;
    side: TradeRecord['side'];
    /** The building that traded. Null for an export, which leaves the city. */
    building: BuildingID | null;
    /** e.g. "Apothecary sold goods". */
    text: string;
    total: number;
}
