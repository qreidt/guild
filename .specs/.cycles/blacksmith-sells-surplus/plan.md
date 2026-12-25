# Plan: the Blacksmith sells its surplus

> Implements [`request.md`](./request.md). Tasks are in [`tasks.md`](./tasks.md).
> **Status: implemented** on 2026-12-24, on branch `feat/blacksmith-sells-surplus`. The user
> reviewed this plan as a document, set the Market's minimum of ore and kept the Iron Mine at
> one miner. What came out differently is in [As-built deltas](#as-built-deltas).

The Blacksmith keeps a baseline of each product, makes one of each above it, and sells that
surplus to the Market. The gold pays for ore. In a throwaway copy of the game it goes from
stuck at 100g to 1,420g in three months, and it buys ore every month.

The numbers in the plan come from that copy, run for 4,464 ticks at the default seed.

## Decisions

| #  | Question | Decision |
|----|----------|----------|
| D1 | What does a smith make below the baseline? | The product with the fewest in stock. A tie keeps the list order. **Decided by the user 2026-12-24.** |
| D2 | And above the baseline? | One of each, then the next round. **Decided by the user 2026-12-24.** |
| D3 | What is sold? | Everything above the baseline, of every product. Never the baseline itself. **Decided by the user 2026-12-24.** |
| D4 | What does an Iron Dagger take? | 1 ingot and 8 ticks, with a baseline of 8. The user's suggestion. It goes last in the list. |
| D5 | What do the products cost? | Mail 15g, Shield and Pants 20g, Plate 30g. The rest stays at 10g. **Decided by the user 2026-12-24.** |
| D6 | How much ore stays in the Market? | At least 100. Only the ore above that can be exported, by the automatic export and by the button. **Decided by the user 2026-12-24**, in a comment on this plan. |
| D7 | Does the Iron Mine get a second miner? | No. **Decided by the user 2026-12-24.** The smiths then wait for ore 39% of the time in month 2 and 35% in month 3. A second miner would bring that to 0%. |
| D8 | When is an unfinished round sold? | Only when the Blacksmith cannot afford its next 80 ore. This is narrower than the request, which sells whenever the ore runs out. |

D8 exists because 80 ore last about one and a half rounds. Selling at every shortage starts
the list again from the top each time, and in month 3 that sold 26 swords and only 9
daggers. With D8, month 3 sells 13 of each. The Blacksmith still cannot get stuck, because
it always sells when it needs the gold.

## What a smith does when free

The first line that applies wins.

1. **Buy 80 ore** when fewer than 80 are left, the Blacksmith has 160g, the Market has 80 to
   sell, and the other smith is not already buying.
2. **Sell the surplus** when every product is above its baseline, which means a round is
   finished, and the other smith is not already selling.
3. **Make the next product** when there are enough ingots for it.
   - While any product is below its baseline, that is the one with the fewest in stock.
   - After that, it is the one with the smallest surplus. This is what makes one of each.
   - What the other smith is making counts as stock. Goods on their way to the Market do not.
4. **Melt an ingot** when there is ore.
5. **Sell an unfinished round** when the Blacksmith cannot afford more ore (D8).
6. **Wait.**

A sale takes 4 ticks, like the Apothecary's.

## Three months, today and with this plan

|                                       | Month 1 | Month 2 | Month 3 |
|---------------------------------------|---------|---------|---------|
| Blacksmith's gold today               | 100g    | 100g    | 100g    |
| Blacksmith's gold, this plan          | 515g    | 815g    | 1,420g  |
| Ore bought today                      | 0       | 0       | 0       |
| Ore bought, this plan                 | 560     | 720     | 640     |
| Time waiting today                    | 70%     | 100%    | 100%    |
| Time waiting, this plan               | 16%     | 39%     | 35%     |
| Market's lowest gold, this plan       | 208g    | 207g    | 200g    |
| Fulfilled quests, today and this plan | 53      | 52      | 54      |

Two of the request's points are essential. With the old prices the Blacksmith stops for good
in the first month, at 140g. If the Market cannot export equipment, it runs down to 5g in the
first month, and after that nobody can sell and no quest is fulfilled.

## Code

Paths are under `src/`.

| File                                            | Change |
|-------------------------------------------------|--------|
| `modules/items/values/armor.ts`                 | The four prices. |
| `modules/market/market.service.ts`              | `export()` no longer skips equipment. `exportAll()` leaves 100 ore in the Market. |
| `components/panels/MarketPanel.vue`             | The export button shows the gold for what really leaves, and is off when nothing can. |
| `modules/production/rounds.ts`, new             | Two pure functions: which product comes next, and what is above the baseline. |
| `modules/production/rounds.test.ts`, new        | Tests for both, without importing a building. |
| `game/city/buildings/BlackSmith.ts`             | The steps above, `MakeIronDaggerAction` and `SellSurplusAction`. `desired_amount` becomes `baseline`. |
| `components/environment/views/city/kit/items.ts` | The dagger's shape. |
| `assets/pictures/items/IronDagger.webp`, new    | Its picture, saved from the icons page. |

The decision to trade equipment gets its own record, ADR 0009. ADR 0004 is about the
Apothecary's potions and stays as it is.

## Left out

- A second miner (D7).
- Adventurers buying gear, potions on the Market, and prices that move with supply.

## Risks

- **The Blacksmith's gold only grows**, by about 440g a month. Nothing in the city takes it
  yet.
- **The export counts goods, not single items.** The Blacksmith's gear is stored as counts,
  so that works. Gear with its own wear, such as an adventurer's, still cannot go through the
  Market.
- **Two smiths share one shelf.** A sale leaves the goods there until it finishes. Without the
  one-seller rule, the second sale throws and stops the game.

## As-built deltas

The finished game gives the same numbers as the table above, for all three months. The
decisions are built as written. These details came on top:

- **The button is now called "Export stock".** It was "Export all stock", and that is no longer
  true with 100 ore staying behind.
- **What an export may take is a file of its own**, `modules/market/exportable.ts`, with tests.
  The plan had it inside the Market's service, where a test would need a whole city.
- **Only the first sale is an unfinished round.** The Blacksmith starts with 100g and needs 160g
  for ore. So on the eleventh day, when the first 400 ore run out, it sells the five products it
  has. The other 35 sales in the three months are full rounds.
- **A year was played too**, once at the default seed and once at seed 7 with the player
  exporting every 37 ticks. No baseline was sold, no two smiths sold or bought at once, and the
  kept ore stayed. The Market never had less than 200g. The Blacksmith ended both with 5,630g.
