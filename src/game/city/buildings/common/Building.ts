import {City} from "../../City.ts";
import {isOpen} from "../../../../modules/calendar/day.ts";
import type {Action} from "./Action.ts";
import {Worker} from "./Worker.ts";
import {InventoryAccountService} from "../../../../modules/inventory/inventory.service.ts";

export enum BuildingID {
    BlackSmith = 'BlackSmith',
    IronMine = 'IronMine',
    LumberMill = 'LumberMill',
    Apothecary = 'Apothecary',
    HuntersLodge = 'HuntersLodge',
    AdventurersGuild = 'AdventurersGuild',
    Market = 'market',
}

export interface IBuilding {
    name: string;
    building_id: BuildingID;
}

/** How to make each kind of action, by its `static name`. */
export type ActionMakers = Record<string, () => Action>;

export abstract class BaseBuilding {
    public abstract level: number;
    public abstract money: number;

    static name: string;
    static building_id: BuildingID;
    public inventory!: InventoryAccountService;

    public workers: Worker[] = [];

    /** Shortcut to access static props from the subclass */
    get static(): IBuilding {
        return this.constructor as unknown as IBuilding;
    }

    get id(): BuildingID {
        return this.static.building_id;
    }

    protected setup(): void {
        this.inventory = new InventoryAccountService(this.static.building_id.toString());
    }

    /**
     * One tick of work. A closed building does nothing at all, so half-done work waits as it
     * is and goes on in the morning (ADR 0012).
     */
    public handleTick(_city: City, tick: number): void {
        if (! isOpen(tick)) return;

        this.reviewQuests();

        const availableWorkers = this.workers.filter((w) => w.isAvailable());

        if (availableWorkers.length > 0) {
            for (const worker of availableWorkers) {
                worker.active_action = this.chooseNextAction();
                worker.active_action.start();
            }
        }

        for (const worker of this.workers) {
            worker.tick();
        }
    }

    /**
     * Once-per-tick review of what this building needs from the outside world,
     * and the only place a building posts a quest. A no-op by default; override
     * it to join the quest system.
     *
     * Deliberately NOT part of `chooseNextAction()`. That runs only when a
     * worker is idle, so posting from there would fall silent exactly when both
     * workers are busy consuming the very stock that is running out — the moment
     * the building most needs help. Running it here means a fully-occupied
     * building keeps asking.
     */
    protected reviewQuests(): void {
        //
    }

    protected abstract chooseNextAction(): Action;

    /**
     * Every kind of action that `chooseNextAction()` can return, except waiting. A save names
     * the kind, and this makes one to put the saved progress into. That also replaces the goods,
     * so it does not matter which ones are given here.
     *
     * An action that is missing here makes every save with it unreadable.
     */
    public get actions(): ActionMakers {
        return {};
    }
}
