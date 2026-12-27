# Plan: show the date and time in place of the tick counter

> Implements [`request.md`](./request.md). Tasks are in [`tasks.md`](./tasks.md).
> **Status: implemented** on 2026-12-27, on branch `feat/game-datetime`.

The top right shows the date and the time, then a pause button and the speeds. The footer is gone.

![The top bar with the date, the pause button and the speeds](./mock-ups/built.jpg)

## Decisions

The request settles the start, the place and the buttons. These are the choices it left open.

| #  | Question | Decision |
|----|----------|----------|
| D1 | How long are a month and a year? | 30 days and 12 months. The user confirmed this on 2026-12-27. Both are constants at the top of `calendar.ts`. |
| D2 | How is it written? | "Day 1, Month 1, Year 1" and "06:00", on a 24-hour clock. |
| D3 | What becomes of the footer? | Nothing was left in it, so it is gone and the city is 60 px taller. |
| D4 | What does the button show while the game is paused? | A play icon. The tooltip and the name for screen readers say "Pause" or "Resume". |
| D5 | Does the simulation use the date? | No. The engine still counts ticks, and the date is worked out from them. |

## As-built delta

- 2026-12-27: the user found the pause and speed buttons too tight against the edge. The pause
  button went from 44 to 36 px. The speeds went from 44 to 32 px, with a 4 px edge around them, so
  they are as tall as the other pills in the top bar.

## Code

Paths are under `src/`.

| File | Change |
|------|--------|
| `modules/calendar/calendar.ts`, new | `dateAt(tick)` and `formatTime(date)`, with a test beside it. |
| `components/GameClock.vue`, new | The date and time. It keeps room for a two-digit day and month, so the top bar stays still while the clock runs. |
| `components/PauseButton.vue`, new | The icon button. |
| `App.vue`, `Layout.vue` | The controls move to the top bar, and the footer goes. |
| `game/controllers/GameController.ts` | Only a comment. The body of `isNight()` that waits to be switched on now reads the hour from the calendar, because tick 0 is 06:00 and no longer midnight. |

## Checked

The production build in headless Chrome on 2026-12-27.

- It starts at 06:00 on day 1, and at 12x day 2 begins right after 23:30.
- Pause holds the time and Resume goes on.
- At 1280 and 1024 px wide, the top bar fits with "Day 28, Month 12, Year 10".

## Left out

- Day and night. `isNight()` still returns `false`.
- The console harness still counts in ticks. `nextTick(true)` stays in the controller for it.
