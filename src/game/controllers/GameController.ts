import {City} from "../city/City.ts";
import {BaseBuilding, type BuildingID} from "../city/buildings/common/Building.ts";
import adventurerService from "../../modules/adventurers/adventurer.service.ts";

/** Seconds between two ticks at 1x. */
const autoTickInterval = 1;

/** The speeds a player can pick. A day of 48 ticks takes 48 seconds at 1x and 4 at 12x. */
export const SPEEDS = [1, 4, 6, 8, 12] as const;
export type Speed = typeof SPEEDS[number];

export class GameController {
    public running: boolean = false;
    public tick = 0;
    public speed: Speed = 1;

    // Built on first access rather than in the constructor. This module sits in an
    // import cycle (GameController -> City -> LumberMill/IronMine/Action/market.service
    // -> GameController), and the singleton below is constructed at module scope. Native
    // ESM evaluates City first so a constructor call would be safe in dev, but Rollup
    // orders the bundle the other way and `new City()` then hits City's temporal dead
    // zone — a blank page in every production build. Deferring the call moves it past
    // module evaluation, where every class in the cycle is initialised.
    private _city: City | null = null;
    public get city(): City {
        return (this._city ??= new City(100, 500));
    }

    constructor(public auto_tick_interval: number) {
    }

    /** How long a tick takes at the current speed. */
    public get tick_ms(): number {
        return this.auto_tick_interval * 1000 / this.speed;
    }

    private timeout_id: null | ReturnType<typeof setTimeout> = null;

    /** When the current tick began, on the clock of `performance.now()`. */
    private tick_began_at = 0;

    /** Plan the next tick, in place of any planned one. A paused game plans none. */
    private autoTick(): void {
        this.clearTimeout();
        if (! this.running || this.auto_tick_interval === 0) {
            return;
        }

        const wait = this.tick_began_at + this.tick_ms - performance.now();
        this.timeout_id = setTimeout(() => this.nextTick(), Math.max(0, wait));
    }

    public nextTick(force: boolean = false): void {
        this.clearTimeout();

        console.debug(`[Tick: ${this.tick}] [Running: ${this.running}] [Night: ${this.isNight() ? 'true' : 'false'}]`);

        if (! this.running && ! force) {
            return;
        }

        // Count from when this tick was due, or every late timer would slow the game down a
        // little. After a long wait, as in a hidden tab, start over and do not rush to catch up.
        const now = performance.now();
        const due = this.tick_began_at + this.tick_ms;
        this.tick_began_at = ! force && now - due < this.tick_ms ? due : now;

        this.city.handleTick();

        // A sibling to the city, not a part of it: adventurers are inhabitants
        // of the world, not city property, and ticking them from inside
        // `City.handleTick()` would smuggle that dependency back in.
        //
        // After the city, so a quest posted this tick is on the board before
        // anyone looks at it — the board should never be a tick stale.
        adventurerService.handleTick();

        this.tick++;
        this.autoTick();
    }

    public pause(): void {
        this.running = false;
        this.clearTimeout();
    }

    public resume(): void {
        this.running = true;
        this.tick_began_at = performance.now();
        this.autoTick();
    }

    /** Applies to the current tick too. A paused game stays paused. */
    public setSpeed(speed: Speed): void {
        this.speed = speed;
        this.autoTick();
    }

    private clearTimeout(): void {
        if (this.timeout_id) clearTimeout(this.timeout_id);
    }

    /**
     * If it's between 20h and 05h, it's night and some people should be sleeping.
     *
     * Still inert — it returns `false` unconditionally. The commented body is
     * kept in step with the date on the page (one tick is 30 minutes, ADR 0001,
     * and the game starts at 06:00) so that switching the cycle on is a small
     * change. It is not free: every `LumberMill` and `IronMine` action already
     * guards on `shouldTick(): !isNight()`, so enabling it costs those two
     * buildings ~37% of their output (18 of 48 ticks) the moment it happens.
     */
    public isNight(): boolean {
        return false;
        // const { hour } = dateAt(this.tick); // modules/calendar/calendar.ts
        // return hour >= 20 || hour < 5;
    }

    public getBuilding(id: BuildingID): null|BaseBuilding {
        return this.city.buildings.get(id) ?? null;
    }
}

export default new GameController(autoTickInterval);