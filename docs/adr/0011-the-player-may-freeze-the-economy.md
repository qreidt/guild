# The player may freeze the economy

The player sets how much of each item the Market keeps when it exports: its reserve. An
export never goes below a reserve, not even when the Market is out of gold. The Market's
panel warns when it has less than 200 gold and nothing above the reserves.

**Why it can freeze.** The Market pays sellers with the same gold that its stock ties up.
Reserves that are too high keep that gold in the stalls. Sales then fail, the Apothecary
posts fewer quests, and adventurers have less to do.

These are 60 days with the same reserve for every item, except for iron ore, which stayed at
100. After day 30 the reserves went back to 0. The two numbers are from two seeds:

| Reserve of each item | Warning at tick | First failed sale at tick | Quests fulfilled, days 1 to 30 | Days 31 to 60 |
| -- | -- | -- | -- | -- |
| 0 | never | never | 106, 102 | 114, 116 |
| 5 | 504, 561 | 585, 684 | 90, 70 | 114, 111 |
| 10 | 314, 292 | 347, 347 | 50, 46 | 112, 107 |
| 20 | 281, 244 | 347, 333 | 46, 38 | 115, 107 |
| 100 | 188, 187 | 277, 281 | 37, 36 | 112, 108 |

**Why the Market does not break a reserve.** Exporting kept goods below 200 gold would
prevent every failed sale. But then the number on screen would not be true at the one moment
it matters. The player decides, the panel says what is wrong, and lower reserves bring the
city back.

**Why iron ore can go to 0 too.** Nothing freezes without that reserve. The Blacksmith
sometimes finds no ore to buy, and has about 415 to 515 gold after 60 days and not 830.

## Consequences

The warning came 33 to 123 ticks before the first failed sale, and only the Market's panel
shows it. A player who has another panel open does not see it.

A reserve holds back exports only. The Blacksmith can still buy the ore, so the Market may
hold less than a reserve.

A high reserve of a single item did no harm in 60 days: 300 planks, 20 swords or 20 soaps.

The reserves start again at 100 iron ore and 0 for the rest after a reload, because the game
saves nothing yet.
