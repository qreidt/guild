# Plan: start by itself, with 1x, 6x and 12x

> Implements [`request.md`](./request.md). Tasks are in [`tasks.md`](./tasks.md).
> **Status: implemented** on 2026-12-27, on branch `t3/game-speed-controls`.

The game starts when the loading screen goes away. The footer has three buttons for the speed.

![The footer with the speeds, and the Blacksmith open at 12x](./mock-ups/built.jpg)

## Decisions

The issue settles what to build. These are the choices it left open.

| #  | Question | Decision |
|----|----------|----------|
| D1 | What happens to the current tick when the speed changes? | It takes the length of the new speed, counted from when it began. If that has already passed, the next tick comes at once. |
| D2 | How do 6x and 12x stay exact? | The next tick counts from when the last one was due, not from when it ran. Otherwise every late timer would slow the game down a little. |
| D3 | And after a long wait, as in a hidden tab? | The game goes on from there. It does not rush through the ticks it missed. |
| D4 | How does the player see the current speed? | It is cream on a dark strip. Gold stays with Pause, the main action of the footer. |
| D5 | How do the progress bars keep up? | They take 300 ms as before, but never longer than a tick. `App.vue` gives the panels the length of a tick as `--tick`. |

## Code

Paths are under `src/`.

| File | Change |
|------|--------|
| `game/controllers/GameController.ts` | `speed`, `setSpeed()` and `tick_ms`. `autoTick()` is the only place that sets a timer. It clears the planned one first, and plans none while the game is paused. |
| `components/SpeedPicker.vue`, new | The three buttons. |
| `App.vue` | Shows them, starts the game in `showPage()`, and sets `--tick`. |
| `components/panels/ProgressBar.vue` | D5. |

## Measured

The production build in headless Chrome on 2026-12-27, in a window of 1280 by 800.

| | 1x | 6x | 12x |
|---|---|---|---|
| Ticks a second | 1 | 5.99 | 11.98 |

| Frames a second | Normal | CPU 4 times slower |
|---|---|---|
| 1x, Adventurers open | 60 | 50 |
| 12x, Adventurers open | 60 | 32 |
| 12x, Blacksmith open | 60 | 37 to 45 |
| 12x, all fulfilled quests of 90 days unfolded | 60 | 30, at 10 ticks a second |

- One of the runs with Adventurers open had a single frame of 83 ms. It did not come back in a
  second, longer run.
- On the slow CPU the time goes into redrawing the panel. Without any animation on the bars it
  was as slow.
- When the next tick came, the bars were off by 0.9% of their length on average and 6% at worst.
  With a fixed 300 ms it was 1.3% and 11%.

## Left out

- The walkers, ships and smoke keep their own pace, and the speed is not kept after a reload.
  Both are out of scope in the issue.
- No automated test for the clock. Tests sit only at the agreed seams, and the controller is not
  one of them.
