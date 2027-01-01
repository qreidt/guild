// First on purpose, as in `format.ts`.
import gameController from '../controllers/GameController.ts';
import { Adventurer } from '../adventurer/Adventurer.ts';
import { ActionStatus, WaitAction, type Action } from '../city/buildings/common/Action.ts';
import adventurerService from '../../modules/adventurers/adventurer.service.ts';
import type { InventoryAccount } from '../../modules/inventory/common.ts';
import inventoryRepository from '../../modules/inventory/inventory.repository.ts';
import { EquippableItem } from '../../modules/items/item.ts';
import { ItemRegistry } from '../../modules/items/registry.ts';
import marketService from '../../modules/market/market.service.ts';
import questService from '../../modules/quests/quest.service.ts';
import { getWorldSeed, resetWorldSeed, setWorldSeed } from '../../modules/random/random.ts';
import { BadSaveError } from './check.ts';
import {
    SAVE_VERSION,
    type Save,
    type SavedAccount,
    type SavedAction,
    type SavedAdventurer,
    type SavedEquipment,
} from './format.ts';

/**
 * Everything that makes up the game between two ticks, as plain data.
 *
 * Nothing in the engine may import this file. It knows every part of the engine, so that
 * would make the import circle bigger.
 */
export function captureWorld(): Save {
    const { city } = gameController;

    return {
        version: SAVE_VERSION,
        seed: getWorldSeed(),
        tick: gameController.tick,
        speed: gameController.speed,
        city: { citizens: city.citizens_count, money: city.money },
        buildings: [...city.buildings].map(([id, building]) => [id, {
            level: building.level,
            money: building.money,
            workers: building.workers.map(({ active_action }) => ({ action: active_action?.save() ?? null })),
        }]),
        market: {
            reserves: [...city.market.reserves],
            trades: marketService.recentTrades.map(({ tick, side, counterpartyId, items, total }) => ({
                tick, side, counterparty: counterpartyId, items: [...items], total,
            })),
        },
        inventories: {
            accounts: [...inventoryRepository.accounts].map(([id, account]) => [id, saveAccount(account)]),
            transactions: [...inventoryRepository.transactions].map(([id, transaction]) => [id, {
                origin: transaction.origin,
                destination: transaction.destination,
                input: saveAccount(transaction.input),
                output: saveAccount(transaction.output),
            }]),
            next_transaction: inventoryRepository.next_transaction,
        },
        quests: {
            board: questService.getAll().map((quest) => ({ ...quest, objective: { ...quest.objective } })),
            next: questService.next_id,
        },
        adventurers: adventurerService.getAll().map(saveAdventurer),
    };
}

/** Back to the moment before the first tick of a new game. */
export function resetWorld(): void {
    resetWorldSeed();
    inventoryRepository.reset();
    questService.reset();
    marketService.reset();
    adventurerService.reset();
    // Last, because the next look at the city builds it and fills its shelves.
    gameController.reset();
}

/**
 * Replaces the whole game with a saved one. Throws a `BadSaveError` when the parts of the save
 * do not fit together. The game is then half restored, so the caller has to reset it.
 */
export function restoreWorld(save: Save): void {
    resetWorld();
    setWorldSeed(save.seed);
    gameController.tick = save.tick;
    gameController.speed = save.speed;

    const { city } = gameController;
    city.citizens_count = save.city.citizens;
    city.money = save.city.money;

    // After the city, which puts the goods of a new game on its shelves.
    inventoryRepository.restore(
        save.inventories.accounts.map(([id, account]) => [id, loadAccount(account)]),
        save.inventories.transactions.map(([id, transaction]) => [id, {
            origin: transaction.origin,
            destination: transaction.destination,
            input: loadAccount(transaction.input),
            output: loadAccount(transaction.output),
        }]),
        save.inventories.next_transaction,
    );

    const buildings = new Map(save.buildings);
    must(buildings.size === city.buildings.size, 'the save has other buildings');

    for (const [id, building] of city.buildings) {
        const saved = buildings.get(id);
        must(saved, `the save has no ${id}`);
        must(saved.workers.length === building.workers.length, `${id} has another number of workers`);

        building.level = saved.level;
        building.money = saved.money;
        building.workers.forEach((worker, i) => {
            worker.active_action = loadAction(saved.workers[i].action, ({ name }) => building.actions[name]?.() ?? null);
        });
    }

    city.market.reserves = new Map(save.market.reserves);
    marketService.recentTrades.push(...save.market.trades.map(({ tick, side, counterparty, items, total }) => ({
        tick, side, counterpartyId: counterparty, items: new Map(items), total,
    })));

    questService.restore(save.quests.board, save.quests.next);
    adventurerService.restore(save.adventurers.map(loadAdventurer));
}

function must(fact: unknown, otherwise: string): asserts fact {
    if (!fact) throw new BadSaveError(otherwise);
}

/** `make` gives an action of the right kind, and this puts its progress back. */
function loadAction(saved: SavedAction | null, make: (saved: SavedAction) => Action | null): Action | null {
    if (!saved) return null;

    const action = saved.name === WaitAction.name ? new WaitAction() : make(saved);
    must(action, `nobody here can do '${saved.name}'`);

    if (saved.status === ActionStatus.ACTIVE) {
        must(
            saved.transaction === null || inventoryRepository.transactions.has(saved.transaction),
            `the goods of '${saved.name}' are missing`,
        );
    }

    action.restore(saved);
    return action;
}

function saveAdventurer(adventurer: Adventurer): SavedAdventurer {
    return {
        id: adventurer.id,
        name: adventurer.name,
        rank: adventurer.rank,
        class: adventurer.class,
        location: adventurer.location,
        action: adventurer.active_action?.save() ?? null,
        quest: adventurer.claimed_quest_id,
        tracked: adventurer.tracked,
        luck: adventurer.random.position,
        max_health: adventurer.max_health,
        damage: adventurer.current_damage,
        money: adventurer.money,
        experience: [...adventurer.experience],
        traits: [...adventurer.traits],
        equipment: [...adventurer.equipment].map(([slot, item]) => [slot, saveEquipment(item)]),
    };
}

function loadAdventurer(saved: SavedAdventurer): Adventurer {
    const adventurer = new Adventurer(saved.name, saved.class, saved.id);

    must(
        saved.quest === null || questService.get(saved.quest)?.claimant === adventurer.gid,
        `${saved.name} does not hold ${saved.quest}`,
    );

    adventurer.rank = saved.rank;
    adventurer.location = saved.location;
    adventurer.claimed_quest_id = saved.quest;
    adventurer.tracked = saved.tracked;
    adventurer.random.position = saved.luck;
    adventurer.max_health = saved.max_health;
    adventurer.current_damage = saved.damage;
    adventurer.money = saved.money;
    saved.experience.forEach(([stat, amount]) => adventurer.experience.set(stat, amount));
    adventurer.traits = saved.traits;
    saved.equipment.forEach(([slot, item]) => adventurer.equipment.set(slot, loadEquipment(item)));
    adventurer.active_action = loadAction(saved.action, (action) => adventurer.actionNamed(action));

    return adventurer;
}

function saveAccount({ stacks, instances }: InventoryAccount): SavedAccount {
    return { stacks: [...stacks], instances: instances.map(saveEquipment) };
}

function loadAccount({ stacks, instances }: SavedAccount): InventoryAccount {
    return { stacks: new Map(stacks), instances: instances.map(loadEquipment) };
}

function saveEquipment(item: EquippableItem): SavedEquipment {
    return { item: item.static.id, wear: item.current_wear };
}

function loadEquipment({ item, wear }: SavedEquipment): EquippableItem {
    const equipment = new ItemRegistry[item](wear);
    must(equipment instanceof EquippableItem, `nobody can wear ${item}`);
    return equipment;
}
