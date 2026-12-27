# City Simulation Feature

## Status

Prototype, partially implemented

## Goal

Model a city as the root simulation object that advances over time, owns buildings, and exposes enough top-level state for the player to understand the settlement's condition.

## Current player-facing behavior

- The player sees a city header with money and citizen count.
- The player sees the date and time in the game.
- The player can pause and resume the simulation.
- The player can run it at 1x, 6x or 12x.
- The player can select a building from the sidebar to inspect it.

## Initial state

At application startup, the game controller creates one city with:

- `citizens_count = 100`
- `money = 500`
- `tick = 0`
- `running = false`
- `speed = 1`
- buildings:
  - `LumberMill`
  - `IronMine`
  - `BlackSmith`
  - `Apothecary`
  - `HuntersLodge`
  - `AdventurersGuild`
  - `Market`

## Tick rules

- The controller starts paused. The page resumes it when the loading screen goes away, also when the city could not load. The console harness leaves it paused.
- `Resume` enables auto-ticking.
- `Pause` stops auto-ticking and clears the pending timeout.
- `nextTick(true)` forces one simulation step even while paused. Only the console harness uses it.
- At 1x, one tick takes one second. The game starts at 1x.
- A new speed applies to the current tick too. While the game is paused, it stays paused.
- A late timer does not slow the game down, because the next tick counts from when the last one was due. After a longer wait, as in a hidden tab, the game goes on from there and does not catch up.

| Speed | One tick | One day, 48 ticks |
|---|---|---|
| 1x | 1 s | 48 s |
| 6x | 167 ms | 8 s |
| 12x | 83 ms | 4 s |

## Tick execution order

1. Clear any existing scheduled timeout.
2. Abort if the game is paused and the tick was not forced.
3. Let the city process one tick.
4. Let each building process one tick.
5. Increment the global tick counter.
6. Schedule the next timeout when running.

## Calendar

`src/modules/calendar/calendar.ts` works out the date and time from the tick. The page shows them,
and nothing in the simulation reads them.

- Tick 0 is 06:00 on day 1, month 1, year 1.
- A tick is 30 minutes, so a day is 48 ticks (ADR 0001).
- A month has 30 days, and a year has 12 months.

## Time-of-day model

The controller exposes an `isNight()` API and the action classes call it before progressing work. However, the current implementation always returns `false`.

Current consequence:

- all actions that depend on daylight are effectively allowed on every tick
- no sleeping or overnight slowdown behavior is active

## City-owned systems

### Buildings

The city stores buildings in a `Map<BuildingID, BaseBuilding>` and delegates work to each building every tick.

### Money

The city has a top-level `money` value, but no current gameplay system changes it. Only the console harness shows it. The top bar shows the gold of the Adventurers' Guild.

### Citizens

The city has a top-level citizen count, but no current gameplay system consumes or changes it. Only the console harness shows it.

### Inventory

The city owns a legacy `Inventory` instance, but the active economic flow in the prototype is driven by the newer inventory-account system used by buildings and actions.

## Known implementation gaps

- The city has no growth, upkeep, hunger, happiness, defense, or event systems yet.
- The top-level money display does not currently reflect building-level sales automatically.
- The city inventory model is not the same model used by the active building economy.
- The day/night API is stubbed and does not change behavior.
