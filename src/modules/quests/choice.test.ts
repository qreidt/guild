import { test } from "node:test";
import assert from "node:assert/strict";
import { BuildingID } from "../../game/city/buildings/common/Building.ts";
import { InventoryAccountService } from "../inventory/inventory.service.ts";
import { ItemID } from "../items/id.ts";
import { Trait } from "../progression/traits.ts";
import { Location } from "../world/location.ts";
import { chooseQuest } from "./choice.ts";
import { QuestStatus, type Quest, type QuestClaimant } from "./common.ts";

const wren: QuestClaimant = {
    id: 'adventurer:1',
    inventory: new InventoryAccountService('adventurer:1'),
    location: Location.Town,
    level: () => 0,
};

function open(item: ItemID, quantity: number, reward: number): Quest {
    return {
        id: `quest:${item}`,
        poster: BuildingID.Apothecary,
        claimant: null,
        objective: { kind: 'gather', item, quantity, location: Location.Forest },
        reward,
        status: QuestStatus.Open,
    };
}

function hunt(item: ItemID, quantity: number, reward: number): Quest {
    return {
        ...open(item, quantity, reward),
        poster: BuildingID.HuntersLodge,
        objective: { kind: 'hunt', item, quantity, location: Location.Forest },
    };
}

function done(item: ItemID, claimant = wren.id): Quest {
    return { ...open(item, 1, 1), claimant, status: QuestStatus.Fulfilled };
}

/** The herb they go for. A board lists its quests from the oldest to the newest. */
function pick(board: Quest[], ...traits: Trait[]): ItemID | undefined {
    return chooseQuest(board, wren, traits)?.objective.item;
}

const BOARD = [
    done(ItemID.CarrageenMoss),
    // What somebody else did is nothing Wren is used to.
    done(ItemID.Mint, 'adventurer:2'),
    done(ItemID.Mint, 'adventurer:2'),

    open(ItemID.Manabloom, 9, 27),      // the oldest, and nobody's favourite
    open(ItemID.Mint, 5, 5),            // the easiest to find
    open(ItemID.Sulfur, 2, 10),         // the hardest to find
    open(ItemID.ValerianRoot, 20, 40),  // the longest
    open(ItemID.PineResin, 8, 80),      // the best pay for the time
    open(ItemID.CarrageenMoss, 10, 20), // the one Wren did before
];

test("each of five traits goes for its own kind of quest", () => {
    assert.equal(pick(BOARD, Trait.Proud), ItemID.Sulfur);
    assert.equal(pick(BOARD, Trait.Humble), ItemID.Mint);
    assert.equal(pick(BOARD, Trait.Patient), ItemID.ValerianRoot);
    assert.equal(pick(BOARD, Trait.Selfish), ItemID.PineResin);
    assert.equal(pick(BOARD, Trait.Traditional), ItemID.CarrageenMoss);
});

test("the other traits take the oldest quest, like someone without traits", () => {
    assert.equal(pick(BOARD), ItemID.Manabloom);
    assert.equal(pick(BOARD, Trait.Curious, Trait.Restless, Trait.Loner), ItemID.Manabloom);
    assert.equal(pick(BOARD, Trait.Disciplined, Trait.Protective, Trait.Extrovert), ItemID.Manabloom);
    assert.equal(pick(BOARD, Trait.Undisciplined), ItemID.Manabloom);
});

test("two traits settle on a quest that suits both", () => {
    const board = [
        open(ItemID.Sulfur, 1, 5),         // the hardest, and the shortest
        open(ItemID.Kelp, 21, 21),         // the longest, and the easiest
        open(ItemID.ValerianRoot, 10, 40), // nearly as hard, and nearly as long
    ];

    assert.equal(pick(board, Trait.Proud), ItemID.Sulfur);
    assert.equal(pick(board, Trait.Patient), ItemID.Kelp);
    assert.equal(pick(board, Trait.Proud, Trait.Patient), ItemID.ValerianRoot);
});

test("ten newer quests weigh as much as a trait, so nothing waits forever", () => {
    const later = (count: number) => Array.from({ length: count }, () => done(ItemID.Mint));
    const easy = open(ItemID.Kelp, 21, 21);
    const hard = open(ItemID.Sulfur, 4, 20);

    // The hard one is the ninth quest after the easy one, then the tenth. A tie goes to the oldest.
    assert.equal(pick([easy, ...later(8), hard], Trait.Proud), ItemID.Sulfur);
    assert.equal(pick([easy, ...later(9), hard], Trait.Proud), ItemID.Kelp);
});

test("someone who likes to hunt takes a hunt, unless a herb has waited for ten quests", () => {
    const later = (count: number) => Array.from({ length: count }, () => done(ItemID.Mint));
    const herb = open(ItemID.Kelp, 21, 21);
    const rabbits = hunt(ItemID.Rabbit, 4, 24);
    const hunter = (board: Quest[]) => chooseQuest(board, wren, [], 'hunt')?.objective.item;

    assert.equal(pick([herb, rabbits]), ItemID.Kelp);
    assert.equal(hunter([herb, rabbits]), ItemID.Rabbit);
    assert.equal(hunter([herb, ...later(8), rabbits]), ItemID.Rabbit);
    assert.equal(hunter([herb, ...later(9), rabbits]), ItemID.Kelp);

    // With no hunt on the board they still work.
    assert.equal(hunter([herb]), ItemID.Kelp);
});

test("what someone likes weighs as much as one trait", () => {
    const board = [hunt(ItemID.Rabbit, 4, 24), hunt(ItemID.Deer, 1, 32), open(ItemID.Mint, 5, 5)];

    // Both hunts are liked, so the trait picks between them.
    assert.equal(chooseQuest(board, wren, [Trait.Proud], 'hunt')?.objective.item, ItemID.Deer);
    assert.equal(chooseQuest(board, wren, [Trait.Humble], 'hunt')?.objective.item, ItemID.Rabbit);
});

test("a board with nothing open gives nothing", () => {
    assert.equal(chooseQuest([], wren, [Trait.Proud]), null);
    assert.equal(chooseQuest([done(ItemID.Kelp)], wren, [Trait.Proud]), null);
});
