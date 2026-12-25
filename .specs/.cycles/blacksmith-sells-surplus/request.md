# Request: the Blacksmith sells what it makes above its baseline

Handoff written on 2026-12-24. Nothing here is built yet. There is no Linear issue.

## Goal

The Blacksmith never runs out of work. It keeps a baseline of each product, goes on producing
above it, and sells the surplus to the Market. It also makes Iron Daggers.

## Why it stops today

Both smiths end up waiting forever because every product is at its limit and nobody buys any.

- `chooseNextAction` in `src/game/city/buildings/BlackSmith.ts` makes each product up to its
  `desired_amount`, turns the leftover ore into ingots, and then returns `WaitAction`.
- Filling every limit takes 172 ingots. The 400 ore it starts with makes 200. After a month it
  has every product at its limit, 28 ingots, 0 ore and 100g.
- It cannot buy more ore either. It buys in batches of 80, which cost 160g, and it has no income.

The Iron Mine's ore passes it by. In a month the Market exports 560 ore out of the city, and the
Blacksmith buys none.

So more ore or more gold alone does not fix it. It has to sell.

## What to build

The user decided rules 1 to 5 on 2026-12-24.

1. **Below the baseline, the lowest stock first.** `desired_amount` becomes the baseline, the
   amount it keeps. While any product is below its own, the smiths make the one with the fewest
   in stock. Today they fill the list from top to bottom. A tie keeps the list order.
2. **Above the baseline, one of each.** Once every product is at its baseline, they make one of
   each, and then start the next round.
3. **Sell everything above the baseline.** This holds for every product the Blacksmith makes,
   and the Market has to accept them all. The baseline itself is never sold.
4. **Iron Dagger.** Add `MakeIronDaggerAction` and a row in `production_list`. The item, its
   10g value and the Dagger skill exist already. Suggestion: 1 ingot, 8 ticks, baseline 8.

5. **New prices.** Mail goes from 10g to 15g, Shield and Pants to 20g, and Plate to 30g. Change
   `value` of `IronMail`, `IronShield`, `IronPants` and `IronPlate` in
   `src/modules/items/values/armor.ts`. The other iron products stay at 10g.

The income then pays for ore from the Market, which is where the Iron Mine sells it.

Two details that follow from these rules:

- Sell when a round is finished, or when there are no ingots or ore left for the next product.
  Selling after every item would restart the round at the top of the list each time. Waiting
  only for a full round could block it forever.
- Count what the other smith is already making, or both make the same product.

## What to watch out for

- **Without the new prices, one of each loses money.** Today every iron product is worth 10g, whatever it
  takes to make. A round of all ten sells for 100g and uses 108g of ore, so the Blacksmith goes
  broke again, only later. With the new prices a round earns 37g. They are 5g per ingot, the price of
  an ingot itself, and at least 10g.

  | Product                        | Ingots | Ore cost | Price today | New price       |
  |--------------------------------|--------|----------|-------------|-----------------|
  | Spear, Dagger (suggested)      | 1      | 4g       | 10g         | 10g             |
  | Sword, Helmet, Boots, Gauntlet | 2      | 8g       | 10g         | 10g             |
  | Mail                           | 3      | 12g      | 10g         | 15g             |
  | Shield, Pants                  | 4      | 16g      | 10g         | 20g             |
  | Plate                          | 6      | 24g      | 10g         | 30g             |
  | **One of each**                | 27     | 108g     | 100g        | 145g            |

- **The Market cannot export equipment.** `export()` in `src/modules/market/market.service.ts`
  skips every item that is not `stackable`. Sold gear would pile up there and drain its gold.
  Below 200g the Market exports on every tick, so it would also log a warning per product per
  tick. That gold also pays the Apothecary, whose quests keep adventurers busy.
- **Equipment is stored as stacks today.** The Blacksmith's output goes into `stacks`, not
  `instances`, so `marketService.sell()` should accept it as it is. Transactions with
  `instances` throw "To be implemented". `inventory.getCount()` reads only `instances` for
  equipment and returns 0 here, so count with `getCountByGoodId()`.
- **Only one smith may sell at a time.** `TransportAction` leaves the goods on the shelf until it
  finishes, so two sellers would sell the same goods twice and the second would throw.
  `isSelling` and `SellEverydayGoodsAction` in `Apothecary.ts` show the pattern to copy.
- **Both smiths can buy ore at once.** The buy check has no such guard.
- **The dagger has no picture.** Add its shape to `city/kit/items.ts`, then save the picture from
  `/guild/icons.html` on the dev server. Without one it shows a sack.
- **Buildings cannot be imported in tests**, because `Action.ts`, `Building.ts` and `City.ts`
  import each other. Put the choice of what to make and what to sell in a pure function under
  `src/modules/` and test that.

## Scope

- Selling all products includes the Market exporting them, because nobody in the city buys gear
  yet. Without the export they pile up in the Market.
- Only the Blacksmith changes. ADR 0004 still keeps the Apothecary's potions off the Market. It
  says nothing about equipment, so record this decision there or in a new ADR.

## Done when

- After three months (`tick 4464` in `npm run console`) both smiths still find work, and the
  Blacksmith keeps buying ore and does not lose gold from month to month.
- It never sells below a baseline, and daggers are made and sold.
- The Market does not run out of gold, and a month still has about 53 fulfilled quests.
- `npx vue-tsc -b --force`, `npm test` and `npm run build` pass, and the built page opens.
- `.specs/features/city-market/README.md`, which lists equipment trading as out of scope, and
  `.specs/features/buildings-economy/README.md` describe the new behavior.

## Before starting

The automatic Market export and the 53 quests come from `feat/adventurer-progression`. Start
from `main` once that is merged, or from that branch.
