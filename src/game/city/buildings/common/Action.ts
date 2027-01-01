import {type BaseBuilding, BuildingID} from "./Building.ts";
import gameController from "../../../controllers/GameController.ts";
import {InventoryAccountService} from "../../../../modules/inventory/inventory.service.ts";
import type {GoodLedger, InventoryID} from "../../../../modules/inventory/common.ts";
import transactionService from "../../../../modules/inventory/transaction.service.ts";
import {ItemRegistry} from "../../../../modules/items/registry.ts";
import marketService from "../../../../modules/market/market.service.ts";
import {MarketInsufficientFundsError, type Wallet} from "../../../../modules/market/common.ts";
import type {Lesson} from "../../../../modules/progression/lessons.ts";
import type {ActionDetails, SavedAction} from "../../../save/format.ts";

let global_id = 0;

export enum ActionStatus {
    ACTIVE = 0,
    FINISHED = 1,
}

export interface IAction {
    name: string;
    building_id: BuildingID | null;
}

export abstract class Action {
    public gid: string;
    public static name: string = '';
    public abstract total_ticks: number;

    public status: ActionStatus;
    public ticks_remaining: number = 999;

    /**
     * Ticks of work done so far. `total_ticks` minus `ticks_remaining` is not the
     * same: an action that finishes early sets the rest to 0.
     */
    public ticks_worked: number = 0;

    /** What an adventurer learns from it once it is finished. Null teaches nothing. */
    public teaches: null | Lesson = null;

    public inventory: InventoryAccountService;

    public input: null | GoodLedger = null;

    /**
     * Where the input comes from — an INSTANCE property, mirroring
     * `output_destination`. It used to be static, which was fine while every
     * actor was a building (one origin per class, forever) and hard-blocking the
     * moment it was not: an adventurer's origin is their own inventory, so two
     * adventurers running the same action class would overwrite each other's.
     *
     * It also mirrored a live footgun in the other direction — see the comment
     * above `BrewHealthPotionAction`, where a `static output_destination` leaves
     * the instance null and the goods are consumed for nothing. Both ends of a
     * transaction are now per-instance and the asymmetry is gone.
     */
    public input_origin: null | InventoryID = null;

    public output: null | GoodLedger = null;
    public output_destination: null | InventoryID = null;

    public transaction_id: null | string = null;

    static building_id: BuildingID | null = null;

    constructor() {
        this.gid = `action:${global_id++}:${this.static.name}`;
        this.status = ActionStatus.ACTIVE;
        this.inventory = new InventoryAccountService(this.gid);
    }

    /** Shortcut to access static props from the subclass */
    get static(): IAction {
        return this.constructor as unknown as IAction;
    }

    public validateInput(): boolean {
        if (!this.input) return true;
        if (!this.input_origin) return false;

        return this.inventory.validateTransaction(this.input_origin, this.input);
    }

    public start(): void {
        this.status = ActionStatus.ACTIVE;
        this.ticks_remaining = this.total_ticks;

        if (this.input) {
            this.transaction_id = transactionService
                .createTransaction(this.input_origin, this.output_destination!,
                    { stacks: this.input },
                    this.output ? { stacks: this.output } : null
                );
        }

        this.started();
    }

    public tick(): void {
        if (this.status !== ActionStatus.ACTIVE) {
            return;
        }

        this.beforeTick();

        this.ticks_remaining--;
        this.ticks_worked++;

        this.afterTick();

        if (this.ticks_remaining <= 0) {
            this.status = ActionStatus.FINISHED;
            this.commitTransaction();
            this.finished();
        }
    }

    /** How far it is, as plain data for a save. */
    public save(): SavedAction {
        return {
            name: this.static.name,
            status: this.status,
            total_ticks: this.total_ticks,
            ticks_remaining: this.ticks_remaining,
            ticks_worked: this.ticks_worked,
            input: this.input && [...this.input],
            output: this.output && [...this.output],
            transaction: this.transaction_id,
            details: this.details(),
        };
    }

    /**
     * Go on where a save left off, in place of `start()`. What is in `details()` is not put
     * back here: whoever makes the action from a save gives it that.
     */
    public restore(saved: SavedAction): void {
        this.status = saved.status;
        this.total_ticks = saved.total_ticks;
        this.ticks_remaining = saved.ticks_remaining;
        this.ticks_worked = saved.ticks_worked;
        this.input = saved.input && new Map(saved.input);
        this.output = saved.output && new Map(saved.output);
        this.transaction_id = saved.transaction;
    }

    /** What a save needs to know about this kind of action, on top of its progress. */
    protected details(): ActionDetails {
        return {};
    }

    protected getBuilding(): BaseBuilding {
        return gameController.getBuilding(this.static.building_id!)!;
    }

    public isDone(): boolean {
        return this.status === ActionStatus.FINISHED;
    }

    protected started(): void {
        //
    }

    protected beforeTick(): void {
        //
    }

    protected afterTick(): void {
        //
    }

    /** Call this from `afterTick()` to make the tick that just ran the last one. */
    protected finishNow(): void {
        this.ticks_remaining = 0;
    }

    protected commitTransaction(): void {
        if (this.transaction_id) {
            transactionService.commitTransaction(this.transaction_id);
        }
    }

    protected finished(): void {
        //
    }
}

export abstract class TransportAction extends Action {
    public money: number = 0;

    get value(): number {
        if (!this.input) return this.money;

        let value = 0;
        this.input.forEach((amount, item_id) => {
            value += ItemRegistry[item_id].value * amount;
        });

        return value;
    }

    /** Override: goods stay with seller until finished(); MarketService handles the transaction. */
    public start(): void {
        this.status = ActionStatus.ACTIVE;
        this.ticks_remaining = this.total_ticks;
        this.started();
    }

    protected finished() {
        const building = this.getBuilding();
        const wallet: Wallet = {
            get: () => building.money,
            add: (n: number) => { building.money += n; },
        };
        try {
            marketService.sell(building.id, wallet, this.input!);
            console.debug(`TransportAction finished transporting ${this.value} g.`);
        } catch (e) {
            if (e instanceof MarketInsufficientFundsError) {
                console.warn(`[TransportAction] Market insufficient funds: ${e.message}`);
            } else {
                throw e;
            }
        }
    }
}

export class WaitAction extends Action {
    public total_ticks: number = 1;

    // Every other concrete action carries a `static name`; without one here the
    // task label falls back to the class name, which minification mangles.
    static name = 'Wait';
}

