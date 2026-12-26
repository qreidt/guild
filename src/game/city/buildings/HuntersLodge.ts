import {BaseBuilding, BuildingID} from "./common/Building.ts";
import {Worker} from "./common/Worker.ts";
import {type Action, WaitAction} from "./common/Action.ts";

/** Asks for animals, cuts them up and sells the meat. It does none of that yet. */
export class HuntersLodge extends BaseBuilding {
    level = 1;
    money = 200;

    static name = "Hunter's Lodge";

    static building_id = BuildingID.HuntersLodge;

    constructor() {
        super();

        this.setup();
        this.workers = [
            new Worker(),
            new Worker(),
        ];
    }

    protected chooseNextAction(): Action {
        return new WaitAction();
    }
}
