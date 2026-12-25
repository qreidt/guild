# Plan: the guild keeps a cut

> Implements [`request.md`](./request.md). Tasks are in [`tasks.md`](./tasks.md).
> **Status: implemented** on 2026-12-25, on branch `feat/guild-cut`.

The Adventurers' Guild keeps 10% of a reward when a quest is fulfilled, rounded up to whole
gold, and the adventurer gets the rest. With one adventurer the guild earns about 119g a
month.

## Decisions

The user asked for the cut and decided D2 and D3. The other rows are suggestions that came
with the work.

| #  | Question | Decision |
|----|----------|----------|
| D1 | Who pays for it? | The adventurer. It comes out of the reward, so the poster pays the same as before. |
| D2 | How big is it? | 10%. It is one number, `GUILD_CUT_PERCENT` in `src/modules/quests/cut.ts`, so it can change after some playing. **Suggested, and kept by the user 2026-12-25.** |
| D3 | What about fractions? | The cut is rounded up to whole gold. A reward of 20g leaves the guild 2g, and one of 21g, 24g or 27g leaves it 3g. **Decided by the user 2026-12-25.** |
| D4 | When is it paid? | When the quest is fulfilled, in the call that moves the goods and pays the adventurer (ADR 0003). |
| D5 | What does the player see? | The quest cards still show the full reward. A line on the guild's board says how much of it the guild keeps. |
| D6 | And without a city? | Nobody takes a cut. The board can run without one (ADR 0002). |

## Three months, before and after

One adventurer at the default seed.

|                                   | Month 1 | Month 2 | Month 3 |
|-----------------------------------|---------|---------|---------|
| Guild's gold before               | 100g    | 100g    | 100g    |
| Guild's gold now                  | 219g    | 335g    | 456g    |
| Wren's gold before                | 1,209g  | 2,285g  | 3,402g  |
| Wren's gold now                   | 1,090g  | 2,050g  | 3,046g  |
| Fulfilled quests, before and now  | 53      | 52      | 54      |

Nothing else changes. Apart from those two purses, every tick of the three months is the same
as before. That also holds for three adventurers at seed 7, and for a selfish one at seed 42.

## Other sizes

The guild's gold with the same quests. Nothing in the game reads it yet, so the size changes
only the two purses.

| Cut | Month 1 | Month 2 | Month 3 | Month 3 with three adventurers |
|-----|---------|---------|---------|--------------------------------|
| 5%  | 166g    | 230g    | 297g    | 605g                           |
| 10% | 219g    | 335g    | 456g    | 968g                           |
| 15% | 274g    | 442g    | 617g    | 1,333g                         |
| 20% | 327g    | 547g    | 776g    | 1,696g                         |
| 25% | 380g    | 652g    | 935g    | 2,059g                         |

Rounding up means that every quest earns the guild at least 1g, at any size. It also makes
the real part a little larger than the percentage. At 10% the guild kept 356g of 3,302g,
which is 10.8%.

## Code

Paths are under `src/`.

| File                                                   | Change |
|--------------------------------------------------------|--------|
| `modules/quests/cut.ts`, new                           | The percentage, and the cut of a reward in whole gold. |
| `modules/quests/cut.test.ts`, new                      | The cut is whole gold, rounded up, at any percentage. |
| `modules/quests/quest.service.ts`                      | `init()` takes the guild. `fulfil()` splits the reward. |
| `game/city/City.ts`                                    | Hands the guild to the board, as it hands the Market to its service. |
| `game/adventurer/actions/DeliverAction.test.ts`, new   | One delivery in the real city pays the guild its cut and the adventurer the rest. |
| `game/adventurer/actions/DeliverAction.ts`, `console.ts` | Their messages no longer say that the adventurer got the whole reward. |
| `components/panels/QuestPanel.vue`                     | The line about the cut. |

## Left out

- Anything for the guild to spend its gold on, such as quests that the player posts.
- The Selfish trait still compares full rewards. The cut is the same part of every quest, so
  only its rounding could change the order.
