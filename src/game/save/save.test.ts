import { test } from "node:test";
import assert from "node:assert/strict";
import gameController from "../controllers/GameController.ts";
import { AdventurerEquipmentSlot } from "../adventurer/Adventurer.ts";
import { BuildingID } from "../city/buildings/common/Building.ts";
import adventurerService from "../../modules/adventurers/adventurer.service.ts";
import inventoryRepository from "../../modules/inventory/inventory.repository.ts";
import { ItemID } from "../../modules/items/id.ts";
import Weapons from "../../modules/items/values/weapons.ts";
import marketService from "../../modules/market/market.service.ts";
import questService from "../../modules/quests/quest.service.ts";
import { setWorldSeed } from "../../modules/random/random.ts";
import { parseSave, type Save } from "./format.ts";
import { loadGame, SAVE_KEY, saveGame, UNREADABLE_KEY, type SaveStorage } from "./storage.ts";
import { captureWorld, resetWorld } from "./world.ts";

// Every tick and every quest writes a line, and here there are thousands.
console.debug = () => {};
console.warn = () => {};

class MemoryStorage implements SaveStorage {
    public readonly items = new Map<string, string>();
    getItem(key: string): string | null { return this.items.get(key) ?? null; }
    setItem(key: string, value: string): void { this.items.set(key, value); }
    removeItem(key: string): void { this.items.delete(key); }
}

const state = (): string => JSON.stringify(captureWorld());

function newGame(seed?: number): void {
    resetWorld();
    if (seed !== undefined) setWorldSeed(seed);
}

function run(ticks: number): void {
    for (let i = 0; i < ticks; i++) gameController.nextTick(true);
}

/** A storage that holds the game as it is now, and then that game is gone. */
function saveAndLeave(): MemoryStorage {
    const storage = new MemoryStorage();
    assert.ok(saveGame(storage));
    newGame();
    return storage;
}

/** Long enough for every kind of action, and for the Market to export. */
const TICKS = 48 * 30;

/** The kinds of action that were in progress at some point, by who did them. */
function kindsIn(save: Save, seen: Set<string>): void {
    for (const [id, { workers }] of save.buildings) {
        for (const { action } of workers) if (action) seen.add(`${id} ${action.name}`);
    }
    for (const { action } of save.adventurers) if (action) seen.add(action.name);
}

for (const seed of [1, 7]) {
    test(`a game that is saved and loaded before every tick is the same as one without a break, at seed ${seed}`, () => {
        newGame(seed);
        const unbroken: string[] = [];
        const seen = new Set<string>();
        for (let i = 0; i < TICKS; i++) {
            run(1);
            unbroken.push(state());
            kindsIn(captureWorld(), seen);
        }

        newGame(seed);
        for (let i = 0; i < TICKS; i++) {
            const storage = saveAndLeave();
            assert.equal(loadGame(storage), "continued");
            run(1);
            // Not `assert.equal`, which would print both games.
            assert.ok(state() === unbroken[i], `the games differ after tick ${i}`);
        }

        // Otherwise the run above would prove little.
        for (const kind of [
            "LumberMill TakeDownTree", "LumberMill MakeWood", "LumberMill SellWood",
            "IronMine MineOres", "IronMine SellOres",
            "BlackSmith MakeIngot", "BlackSmith MakeIronPlate", "BlackSmith SellSurplus", "BlackSmith BuyFromMarket",
            "Apothecary BrewHealthPotion", "Apothecary MakeKelpSoap", "Apothecary SellEverydayGoods",
            "HuntersLodge CutUpAnimal", "HuntersLodge SellSurplus",
            "Travel", "Forage", "Track", "Shoot", "Deliver", "Sleep", "Wait",
        ]) assert.ok(seen.has(kind), `nobody did ${kind}`);
        assert.ok(marketService.recentTrades.some(({ side }) => side === "export"));
    });
}

test("what the player and the console change is saved too", () => {
    newGame();
    run(10);
    gameController.setSpeed(8);
    marketService.setReserve(ItemID.Meat, 12);
    const [wren] = adventurerService.getAll();
    wren.equipItem(AdventurerEquipmentSlot.FirstArm, new Weapons.IronSword(30));
    inventoryRepository.putEquipment(wren.gid, new Weapons.WoodBow(5));
    const before = state();

    loadGame(saveAndLeave());

    assert.equal(state(), before);
    assert.equal(gameController.speed, 8);
    assert.equal(marketService.getReserve(ItemID.Meat), 12);
    const sword = adventurerService.getAll()[0].equipment.get(AdventurerEquipmentSlot.FirstArm);
    assert.ok(sword instanceof Weapons.IronSword && sword.current_wear === 30);
});

test("the gold of a claimed quest stays set aside", () => {
    newGame();
    run(3);
    const claimed = questService.getAll().find(({ claimant }) => claimant !== null)!;
    const poster = gameController.getBuilding(claimed.poster)!.money;

    loadGame(saveAndLeave());

    assert.deepEqual(questService.get(claimed.id), claimed);
    assert.equal(gameController.getBuilding(claimed.poster)!.money, poster);
});

test("without a save, a new game starts", () => {
    newGame();
    const fresh = state();
    assert.equal(loadGame(new MemoryStorage()), "new");
    assert.equal(state(), fresh);
});

/** Ways to break a save. Each one gets a good save from the middle of a day. */
const BROKEN: Record<string, (save: Save) => unknown> = {
    "another version": (save) => ({ ...save, version: 2 }),
    "no version": (save) => ({ ...save, version: undefined }),
    "an unknown item": (save) => { save.inventories.accounts[0][1].stacks[0] = ["Unobtainium" as ItemID, 1]; return save; },
    "an amount below 0": (save) => { save.inventories.accounts[0][1].stacks[0][1] = -1; return save; },
    "a missing building": (save) => { save.buildings.pop(); return save; },
    "a missing worker": (save) => { save.buildings[0][1].workers.pop(); return save; },
    "an unknown action": (save) => { save.buildings[0][1].workers[0].action!.name = "Juggle"; return save; },
    "goods that are gone": (save) => { save.inventories.transactions = []; return save; },
    "a quest that is gone": (save) => { save.quests.board = []; return save; },
    "adventurers that are broken, at the very end": (save) => { save.adventurers[1].action = { ...save.adventurers[1].action!, name: "Forage", details: {} }; return save; },
    "nothing but null": () => null,
    "a list": () => [],
};

test("a save that cannot be used starts a whole new game, and is kept aside", () => {
    newGame();
    const fresh = state();

    newGame(7);
    run(100);
    const good = state();

    const broken = Object.entries(BROKEN).map(([name, breakIt]) => [name, JSON.stringify(breakIt(parseSave(good)))]);
    for (const [name, json] of [...broken, ["half a save", good.slice(0, good.length / 2)], ["an empty text", ""]]) {
        const storage = new MemoryStorage();
        storage.setItem(SAVE_KEY, json);

        assert.equal(loadGame(storage), "unreadable", name);
        assert.equal(state(), fresh, name);
        assert.equal(storage.getItem(SAVE_KEY), null, name);
        assert.equal(storage.getItem(UNREADABLE_KEY), json, name);
    }

    run(1);
    assert.equal(gameController.tick, 1);
});

test("a browser that stores nothing does not stop the game", () => {
    newGame();
    const refuse = (): never => { throw new Error("no"); };
    const storage: SaveStorage = { getItem: refuse, setItem: refuse, removeItem: refuse };

    assert.equal(loadGame(storage), "unreadable");
    assert.equal(saveGame(storage), false);
    assert.equal(gameController.city.buildings.get(BuildingID.Market)!.money, 1000);
});
