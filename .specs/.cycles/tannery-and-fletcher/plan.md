# Plan: the Tannery and the Fletcher

> Implements [`request.md`](./request.md). Tasks are in [`tasks.md`](./tasks.md).
> **Status: built** on 2027-01-02. The user has not confirmed the decisions below yet.

Two workshops inside the walls. The Tannery tans pelts and makes leather armor. The Fletcher
makes arrows and bows from planks, feathers and antlers. Both buy on the Market and sell there.

![The Tannery](./stills/tannery.jpg)

![The Fletcher](./stills/fletcher.jpg)

## Decisions

| #  | Question | Decision |
|----|----------|----------|
| D1 | Where do the materials come from? | From the Market, like the Blacksmith's ore. Buildings have no other way to trade with each other, and the player can hold materials back or let them go with "Keep". |
| D2 | What does the Hunter's Lodge keep now? | Nothing. It kept a few pelts, feathers and antlers until these two existed (D6 of its plan). Nobody would ever take those, so now it sells them too. |
| D3 | Why does the Market not export the materials first? | It starts with a reserve for each: 40 planks, 12 rabbit pelts, 4 deer pelts, 24 feathers and 4 antlers, besides the 100 ore. All reserves together are worth 416g. |
| D4 | What about fox pelts? | They are still exported. One costs 38g, more than any leather armor sells for. |
| D5 | How many workers? | One each. They still wait about half of the time, because hunters bring too little for more. |
| D6 | What do they make, and when? | Rounds, by the Blacksmith's rule: first the baselines, then one of each, then a sale. |
| D7 | What if a material is missing? | The worker waits for it. Going on with what there is would turn every plank in the city into plain bows. A round that is not finished is sold only when there is no gold for materials that the Market has. |
| D8 | Do they post quests? | No. Hunters already bring all of this to the Lodge. |
| D9 | Where do they stand? | The Tannery by the east wall at `[-7, -5]`, away from the homes because of the smell. The Fletcher inside the north gate at `[-8, -2]`, across the road from the Apothecary. |

## Recipes

Each workshop starts with 200g.

| Tannery       | Takes         | Ticks | Gives     | Sells for | Baseline |
|---------------|---------------|------:|-----------|----------:|---------:|
| Tan a pelt    | 1 rabbit pelt |     2 | 1 leather |         - |        - |
| Tan a pelt    | 1 deer pelt   |     4 | 3 leather |         - |        - |
| Leather Helmet | 2 leather    |     8 | 1         |       10g |        1 |
| Leather Chest | 5 leather     |     8 | 1         |       25g |        1 |
| Leather Pants | 4 leather     |     8 | 1         |       20g |        1 |
| Leather Boots | 2 leather     |     8 | 1         |       10g |        1 |
| Leather Glove | 2 leather     |     8 | 1         |       10g |        1 |

A round takes 15 leather, which costs 60g to 70g in pelts, and sells for 75g. The Tannery starts
with 15 leather, enough for its baselines.

| Fletcher            | Takes                | Ticks | Gives | Sells for | Baseline |
|---------------------|----------------------|------:|------:|----------:|---------:|
| Arrows              | 2 planks, 8 feathers |     6 |    12 |       24g |       24 |
| Wood Bow            | 6 planks             |     8 |     1 |       10g |        2 |
| Reinforced Wood Bow | 6 planks, 1 antler   |    12 |     1 |       18g |        2 |

A round costs 36g and sells for 52g. The Fletcher starts with 28 planks, 16 feathers and 2
antlers, enough for two rounds.

Leather (5g) and Arrow (2g) are new items. The Leather Chest, the Leather Pants and the
Reinforced Wood Bow cost 10g before, like everything that nobody made. Now they cost what goes
into them.

## Three months, before and after

`tick 4464` at the default seed.

|                                  | Before | After  |
|----------------------------------|-------:|-------:|
| Fulfilled quests                 |    175 |    175 |
| Tannery's gold                   |      - |   245g |
| Fletcher's gold                  |      - |   458g |
| Hunter's Lodge's gold            | 1,524g | 1,716g |
| Market's lowest gold             |   202g |   201g |
| Time the tanner waits            |      - |    57% |
| Time the fletcher waits          |      - |    53% |

The Blacksmith, the Apothecary, the Lumber Mill and the Iron Mine end with the same gold as
before. Seeds 7 and 99 give 172 and 176 quests, 251g and 244g for the Tannery, and 490g and 486g
for the Fletcher.

## Code

| File, under `src/` | What |
|------|------|
| `game/city/buildings/common/Workshop.ts` | What both share: make, prepare, buy, sell or wait. |
| `game/city/buildings/Tannery.ts`, `Fletcher.ts` | Recipes, baselines and materials. |
| `modules/production/shopping.ts` | What one trip to the Market brings back. Pure. |
| `modules/market/exportable.ts` | The reserves at the start. |
| `components/environment/views/city/kit/workshops.ts` | The two models. |

## Left out

- Fox fur, wood shields and the wood staff. Each needs a building that wants it.
- Buyers. Nobody in the city uses armor, bows or arrows yet, so the surplus is exported like the
  Blacksmith's. The baselines wait for adventurers who buy gear.
- Wolf and boar pelts, which come with combat, phase 2 of the Hunter's Lodge.

## Risks

- **A second worker would stop the game.** A `Workshop` does not look at what another worker is
  selling. Its comment says so, and `BlackSmith.ts` shows how to do it.
- **Both depend on hunters.** Without Ash there would be almost nothing to work with.
- **A player who sets the "Keep" of a material to 0** lets the export take it. The workshop then
  gets less of it, and nothing breaks.
