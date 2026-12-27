# Request: show the date and time in place of the tick counter

|            |                                                                      |
|------------|----------------------------------------------------------------------|
| **Source** | The user, in chat, on 2026-12-27. No Linear issue yet                |
| **Branch** | `feat/game-datetime`, cut from `main` at `22219bf`                   |
| **Type**   | Feature. The top bar and the footer. No change to the simulation.    |

> This file records the brief **as received**. Decisions and deviations go in
> [`plan.md`](./plan.md), not here.

## The brief, in the user's words

> Start a cycle to rework the tick counter into a datetime view into the game. Game starts at day
> 1, month 1, year one at 06 am. Show them in the top right instead of the bottom left. Also move
> the speed controls to there as well. Change the pause button text with a pause icon. Remove the
> next tick button

## Where it stood

Read from the code on 2026-12-27, at `22219bf`.

- The footer showed "Tick 12" on the left. On the right it had the speeds, a Pause or Resume
  button with text, and a Next tick button.
- One tick was 30 minutes and a day 48 ticks (ADR 0001). Nothing said how long a month or a year
  is, or what time it is at tick 0.
