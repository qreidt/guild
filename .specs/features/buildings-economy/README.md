# Buildings And Economy Feature

## Status

Prototype, partially implemented

## Goal

Provide the first playable economic backbone of the game through building-owned workers, time-based production actions, and inventory-backed resource flows.

## Core concepts

### Building

Each building:

- has a `BuildingID`
- has a name, level, and local money counter
- owns a building-scoped inventory account service
- owns one or more workers
- decides the next action for each available worker

### Worker

Each worker can hold one active action. When it finishes, the building picks and starts the next
one at the end of the same tick (ADR 0007). The next action gets its first work in the tick after.
Until then the worker also holds the finished one, for the panel to show.

At the start of a tick, a building also gives work to every worker who is available. A worker is
available when:

- it has no action, which is the case before its first one, or
- its action finished in the last tick before the building closed, when nobody takes up new work

Workers work from 06:00 to 18:00. While the building is closed, half-done work keeps its progress (ADR 0012).

### Action

An action:

- has a total duration in ticks
- may validate or reserve input goods
- may emit output goods
- commits side effects when finished

### TransportAction

A transport action computes sale value from the value of its input goods and, when finished, settles the trade through `MarketService.sell` — transferring goods into the city Market's inventory and crediting the building's local money counter. See `.specs/features/city-market/README.md` for the full Market spec.

> **Prior behaviour (superseded):** Before the City Market feature, `TransportAction.finished()` credited `building.money` directly with no real buyer counterparty.

## Building catalog

### Lumber Mill

Current intended role:

- gather raw lumber from trees
- convert lumber into wood planks
- sell wood planks in batches

Current worker count:

- 1

Current action selection logic:

- if `WoodPlank >= 80`, sell 80 wood planks
- else if `Lumber > 0`, convert 1 lumber into 20 wood planks
- else take down a tree

Documented design intent from `src/game/city/buildings/docs/lumber-mill.md`:

- chop tree
- transport the tree
- generate 1 lumber
- process 1 lumber into 20 wood
- transport up to 80 wood to the city and sell it

### Iron Mine

Current intended role:

- mine iron ore
- sell ore in batches

Current worker count:

- 1

Current action selection logic:

- if `IronOre >= 80`, sell 80 iron ore
- else mine more ore

### BlackSmith

Current intended role:

- refine ore into ingots
- craft iron weapons and armor
- keep a baseline of every product for the city
- sell what it makes above that to the Market, and buy ore with the gold

Current worker count:

- 2

Seeded starting inventory:

- `IronOre = 400`

Products, in list order. Each takes 8 ticks:

| Product       | Baseline | Ingots | Price |
|---------------|---------:|-------:|------:|
| Iron Sword    |       12 |      2 |   10g |
| Iron Shield   |        8 |      4 |   20g |
| Iron Helmet   |        6 |      2 |   10g |
| Iron Plate    |        4 |      6 |   30g |
| Iron Mail     |        4 |      3 |   15g |
| Iron Pants    |        8 |      4 |   20g |
| Iron Boots    |        8 |      2 |   10g |
| Iron Gauntlet |        8 |      2 |   10g |
| Iron Spear    |        4 |      1 |   10g |
| Iron Dagger   |        8 |      1 |   10g |

A round, one of each, takes 27 ingots. That is 54 ore for 108g, and the round sells for 145g.

Current action selection logic. The first line that applies wins:

1. Buy 80 ore, when fewer than 80 are left, the Blacksmith can pay for them, the Market has them, and the other smith is not already buying.
2. Sell the surplus, when every product is above its baseline and the other smith is not already selling.
3. Make the next product, when there are enough ingots. Below the baselines it is the product with the fewest in stock. Above them it is the one with the smallest surplus, so every round has one of each. A tie keeps the list order, and what the other smith is making counts as stock.
4. Make an ingot, when there is ore.
5. Sell an unfinished round, when the Blacksmith cannot pay for its next 80 ore.
6. Wait.

The baseline itself is never sold. The choice of a product and the surplus are pure functions in `src/modules/production/rounds.ts`, because no test can import a building. Why gear goes to the Market is in [ADR 0009](../../../docs/adr/0009-the-blacksmiths-surplus-is-sold-on-the-market.md).

With one miner the smiths run out of ore and wait for part of the time, 39% in the second month and 35% in the third. The Blacksmith has 1,420g after three months.

### Hunter's Lodge

Current role:

- post hunts, for adventurers to claim
- cut up the animals they bring
- sell everything they give, for the Tannery, the Fletcher and the export

Current worker count:

- 2. They are called hunters, and they never hunt

It starts with 200g and an empty shelf.

| Animal   | Quest     | Gives                         | Sells for |
|----------|-----------|-------------------------------|----------:|
| Rabbit   | 4 for 24g | 2 meat, 1 rabbit pelt         |       12g |
| Pheasant | 3 for 24g | 2 meat, 3 feathers            |       14g |
| Fox      | 1 for 24g | 1 fox pelt                    |       38g |
| Deer     | 1 for 32g | 8 meat, 1 deer pelt, 1 antler |       52g |

It keeps none of it.

Current action selection logic. The first line that applies wins:

1. Sell everything that is not an animal, in 4 ticks, when the other hunter is not already selling.
2. Cut up one animal, in 4 ticks.
3. Wait.

It posts a quest for an animal once it has none of it left and no quest out for it. So at most four of its quests are on the board.

Its hunters wait 70% of the time. After three months it has 1,716g.

### Tannery and Fletcher

Current role:

- buy materials on the Market
- make a round of products, and sell what is above the baselines

Current worker count:

- 1 each. Both share `common/Workshop.ts`, which is only safe with one worker

Each starts with 200g. The Tannery also has 15 leather, and the Fletcher 28 planks, 16 feathers and 2 antlers.

| Product             | Made in   | Takes                | Ticks | Price | Baseline |
|---------------------|-----------|----------------------|------:|------:|---------:|
| Leather Helmet      | Tannery   | 2 leather            |     8 |   10g |        1 |
| Leather Chest       | Tannery   | 5 leather            |     8 |   25g |        1 |
| Leather Pants       | Tannery   | 4 leather            |     8 |   20g |        1 |
| Leather Boots       | Tannery   | 2 leather            |     8 |   10g |        1 |
| Leather Glove       | Tannery   | 2 leather            |     8 |   10g |        1 |
| 12 Arrows           | Fletcher  | 2 planks, 8 feathers |     6 |   24g |       24 |
| Wood Bow            | Fletcher  | 6 planks             |     8 |   10g |        2 |
| Reinforced Wood Bow | Fletcher  | 6 planks, 1 antler   |    12 |   18g |        2 |

The Tannery makes 1 leather from a rabbit pelt in 2 ticks and 3 from a deer pelt in 4. It buys no fox pelts, because one costs more than any leather armor sells for.

Current action selection logic. The first line that applies wins:

1. Sell the surplus, in 4 ticks, when every product is above its baseline.
2. Make the next product, by the Blacksmith's rule, when its materials are there.
3. Tan a pelt, deer first. Only the Tannery does this.
4. Buy materials, in 4 ticks: up to 4 deer and 8 rabbit pelts, or 2 antlers, 16 feathers and 28 planks.
5. Sell an unfinished round, when there is no gold for materials that the Market has.
6. Wait.

They wait a bit more than half of the time. After three months the Tannery has 245g and the Fletcher 458g.

## Goods catalog in active economy

Items are defined in `src/modules/items/` and identified by `ItemID`. Stackable goods have `stackable = true` and are tracked by count in a `GoodLedger`. Equipment instances are tracked individually in the `instances` array. The gear the Blacksmith makes is not: it is counted in the `GoodLedger` too, and that is why the Market can trade it.

### Raw and refined materials (`modules/items/values/goods.ts`)

| ItemID    | Name       | Value | Weight |
|-----------|------------|------:|-------:|
| Lumber    | Lumber     |    10 |     20 |
| WoodPlank | Wood Plank |     1 |      1 |
| IronOre   | Iron Ore   |     2 |      1 |
| IronIngot | Iron Ingot |     5 |      1 |

### Animals and what they give (`modules/items/values/goods.ts`)

Everything weighs 1.

| ItemID     | Name        | Value |
|------------|-------------|------:|
| Rabbit     | Rabbit      |     6 |
| Pheasant   | Pheasant    |     8 |
| Fox        | Fox         |    24 |
| Deer       | Deer        |    32 |
| Meat       | Meat        |     4 |
| RabbitPelt | Rabbit Pelt |     4 |
| FoxPelt    | Fox Pelt    |    38 |
| DeerPelt   | Deer Pelt   |    14 |
| Feather    | Feather     |     2 |
| Antler     | Antler      |     6 |

Leather (5g) and Arrow (2g) are made from these. Both weigh 1 and are counted.

### Produced equipment (`modules/items/values/weapons.ts`, `armor.ts`)

The current available equipment set. Damage and armor are placeholders pending differentiation. Iron Mail, Shield, Pants and Plate are priced by the iron they take. The Leather Chest (25g), the Leather Pants (20g) and the Reinforced Wood Bow (18g) are priced by their materials too, and the Wood Staff costs 30g. Everything else costs 10g:

**Weapons:** Iron Sword, Iron Dagger, Iron Spear, Wood Bow, Reinforced Wood Bow, Wood Staff

**Armor:** Iron Helmet, Iron Plate, Iron Mail, Iron Gauntlet, Iron Pants, Iron Boots, Iron Shield, Leather Helmet, Leather Chest, Leather Pants, Leather Glove, Leather Boots, Wood Shield, Reinforced Wood Shield

## Inventory accounting model

The active economy uses an in-memory account system.

- every building and entity gets an inventory account keyed by a string `InventoryID`
- `InventoryAccount` stores stackable goods as `GoodLedger` (`Map<ItemID, number>`) and equipment as `EquippableItem[]`
- transactions reserve goods from an origin account and commit them to a destination account on completion
- equipment instance transactions are marked as not yet implemented

## Economy rules that are already present

- item value and weight are defined on item classes in the items module
- buildings can track their own earned money
- production can branch based on current inventory state
- multiple workers can run building actions in parallel

## Known implementation gaps

- The lumber mill's `TakeDownTreeAction` is coded with an input of one `WoodPlank` and no output, which does not match the documented design intent and would block the lumber loop from bootstrapping correctly.
- Some actions do not fully configure `input_origin` and `output_destination`, so transaction behavior is not yet a reliable source of truth for all recipes.
- The Blacksmith's gold only grows, by about 440g a month. Nothing in the city takes it yet.
- The Hunter's Lodge's gold only grows, by about 570g a month. The user wants that for now, because the plenty helps with testing.
- The Adventurers' Guild's gold only grows too, by about 330g a month from its cut of the rewards. It has nothing to spend it on yet.
- Transactions of single equipment pieces, the `instances`, are explicitly marked as not implemented.
