import { Action } from "../../city/buildings/common/Action.ts";

/**
 * Asleep in town, until the morning. It teaches nothing.
 *
 * Someone who comes home late sleeps less, because everyone gets up at the same time.
 */
export class SleepAction extends Action {
    static name = 'Sleep';

    constructor(public total_ticks: number) {
        super();
    }
}
