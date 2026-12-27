# Request: start by itself, with 1x, 6x and 12x

|            |                                                                    |
|------------|--------------------------------------------------------------------|
| **Source** | [CQR-287](https://linear.app/cqr/issue/CQR-287), read on 2026-12-27 |
| **Branch** | `t3/game-speed-controls`, cut from `main` at `db08214`             |
| **Type**   | Feature. The clock and the footer. No change to the simulation.    |

> This file records the brief **as received**. Decisions and deviations go in
> [`plan.md`](./plan.md), not here.

## The brief, in the user's words

> Start by itself, with 1x, 6x and 12x buttons. 1x is today's pace of one tick a second. At
> 12x, a game day takes 4 seconds.

The issue holds the details and the acceptance criteria.

## Where it stood

Read from the code on 2026-12-27, at `db08214`.

- The game started paused, and the player had to press Resume.
- One tick took one second, from a constant. Nothing on the page could change it.
