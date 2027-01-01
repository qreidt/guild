# Plan: save and load the game

> Implements [`requirements.md`](./requirements.md). Tasks are in [`tasks.md`](./tasks.md).
> **Status: implemented** on 2027-01-01, on branch `claude/project-thread-vlj2c8`.

The whole game goes into one JSON text under `guild:save` in local storage. It is checked from top
to bottom before any of it is used. The reasons are in ADR 0013.

## Decisions

All of these are suggestions that came with the work.

| #   | Question | Decision |
|-----|----------|----------|
| D1  | When does it save? | Every 10 seconds, and when the page is hidden or closed. Saving on every tick would write 12 times a second at the top speed. |
| D2  | What about a save of another version? | It starts a new game. There is no conversion between versions yet. |
| D3  | Is a save that cannot be read deleted? | No. It moves to `guild:save:unreadable`, which holds the last one. |
| D4  | Is the speed saved? | Yes. It used to be back at 1x after a reload. |
| D5  | Is "paused" saved? | No. The game starts by itself once the city is drawn, as CQR-287 decided. |
| D6  | Does time pass while the page is closed? | No. |
| D7  | How does "start over" work? | It deletes the save and reloads the page, so nothing of the old game can stay behind. |
| D8  | Which seed does a new game get? | The default one, as today. So every new game has the same Wren and Ash. |
| D9  | Two tabs with the game? | The last one to save wins. |

## Code

Paths are under `src/`.

| File | Change |
|------|--------|
| `game/save/check.ts`, new | Small checks that turn unknown JSON into typed data, or throw. |
| `game/save/format.ts`, new | The version and the shape of a save, built from those checks. |
| `game/save/world.ts`, new | Takes the state out of the engine, puts it back, and resets the engine. |
| `game/save/storage.ts`, new | Reads, writes and deletes the save. Falls back to a new game. |
| `autosave.ts`, new | The timer, the page events and "start over". The only code that touches `localStorage`. |
| `Action.ts` | `save()` and `restore()`. Actions with facts of their own add them in `details()`. |
| `Building.ts` and each building | `actions` says how to make each kind of action its workers do. |
| `Adventurer.ts` | `actionNamed()`, the same for an adventurer. The id can be given. |
| The services, `GameController.ts`, `random.ts` | What is needed to read, set and reset their state. Counters move from the module into the service. |
| `components/StartOver.vue`, `SaveNotice.vue`, new | The button with its dialog, and the message about a problem. |

Nothing in the engine imports `world.ts` or `storage.ts`, so the import cycle does not grow.
`main.ts` loads the save before it mounts the page, and after every engine module has run.

## As built

- The Blacksmith's ingot action named its destination in a static field, so its transaction had
  none. It is an instance field now, like in every other action. Nothing in the game changes.
- The save is 19 kB after 30 days and 138 kB after 360, with 722 quests on the board.
- At seeds 1 and 7, a game of 30 days that is saved and loaded before every tick has the same state
  after each tick as one without a break.
- A save from the built page at tick 19 is the same text as the one from a run in Node.

## Left out

- Conversion of old saves, several save slots, and a file to download.
- A limit on fulfilled quests. The board keeps all of them, so the save grows with time.
