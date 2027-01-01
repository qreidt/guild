import type {Action} from "./Action.ts";

/**
 * Is available in the building inside an array
 * Using a worker allows the building to have many workers in parallel.
 */
export class Worker {
    public active_action: null | Action = null;

    /** The action that finished in the last tick, for the panels to show. Nothing else reads it. */
    public finished_action: null | Action = null;

    public tick(): void {
        this.finished_action = null;

        if (! this.active_action) {
            return;
        }

        this.active_action.tick();
    }

    public isAvailable() {
        return this.active_action === null
            || this.active_action.isDone();
    }
}
