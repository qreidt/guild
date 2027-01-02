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
    Tannery = 'Tannery',
    Fletcher = 'Fletcher',
    AdventurersGuild = 'AdventurersGuild',
    Market = 'market',
}

export interface IBuilding {
    name: string;
    building_id: BuildingID;
}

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
     *
     * Whoever finishes gets their next action in the same tick (ADR 0007). The last tick of
     * the day is the exception: nobody takes up work, or takes goods for it, to go home. Those
     * workers are free in the morning and pick from what is on the shelf then.
     *
     * Pick and start stay together in both loops, one worker at a time. `start()` throws when
     * goods are missing and nothing catches it, so the second worker has to see what the
     * first one took.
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

        if (! isOpen(tick + 1)) return;

        for (const worker of this.workers) {
            if (! worker.active_action?.isDone()) continue;

            worker.finished_action = worker.active_action;
            worker.active_action = this.chooseNextAction();
            worker.active_action.start();
        }
    }

    /**
     * Once-per-tick review of what this building needs from the outside world,
     * and the only place a building posts a quest. A no-op by default; override
     * it to join the quest system.
     *
     * Deliberately NOT part of `chooseNextAction()`. That runs only when a
     * worker is free, so posting from there would fall silent exactly when both
     * workers are busy consuming the very stock that is running out — the moment
     * the building most needs help. Running it here means a fully-occupied
     * building keeps asking.
     */
    protected reviewQuests(): void {
        //
    }

    protected abstract chooseNextAction(): Action;
}
