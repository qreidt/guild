# Tasks: day and night

> Design in [`plan.md`](./plan.md). Markers: `[ ]` to do, `[-]` in progress, `[x]` done.
> One task at a time, one commit per task, and then one PR. Paths are under `src/`.

Every task is done only when `npx vue-tsc -b --force` and `npm test` pass. When the change is on screen,
the running game shows it with no console errors.

---

- [x] **1. Five speeds.**
  - `SPEEDS` becomes 1, 4, 6, 8 and 12. It comes first because the user wants to try the speeds.
  - Done when: each speed runs at its number of ticks a second, and the top bar fits in 1024 px on
    day 28, month 12, year 10.
  - Commit: `feat(clock): add 4x and 8x`

- [x] **2. The hours, and buildings that close.**
  - `modules/calendar/day.ts` with its tests, `isNight()` for real, and buildings that work from 06:00
    to 18:00. `shouldTick()` leaves the mill, the mine and `Action`.
  - Foraging and tracking stop waiting for the morning in this task too, because they use the same
    check. In the dark both have half the chance.
  - Tests: each hour at its edges, 05:00, 05:30, 06:00, 17:30, 18:00 and 19:30. Work that is half done
    at 18:00 has the same ticks left at 06:00.
  - Done when: in `npm run console`, `inspect LumberMill` shows the same action and the same ticks left
    at 18:00 and at 05:30.
  - Commit: `feat(city): close the buildings at night`

- [x] **3. Adventurers go home and sleep.**
  - `SleepAction` and the four rules in `Adventurer.ts`.
  - Tests, under a pinned seed: someone free in the forest at 17:30 walks home. A shift that began at
    17:00 is finished first. Someone close to an animal shoots before they go. Nobody sets out at 15:30.
    Sleep ends at 05:30 and teaches nothing.
  - Done when: 90 days at seeds 1, 7 and 42 give 168, 167 and 170 fulfilled quests, nobody comes home
    after 22:00, and nothing throws. If the numbers differ, find out why before going on.
  - Commit: `feat(adventurers): sleep at night`

- [x] **4. The panels.**
  - "Home for the night" for workers. "Sleep" for adventurers comes with task 3.
  - Tests: the mapper says `resting` for a closed building, with and without half-done work.
  - Done when: at 22:00 the Blacksmith and the adventurers read right, and at 06:00 they are back at work.
  - Commit: `feat(ui): show who is home for the night`

- [x] **5. The light.**
  - `city/daylight.ts` with its tests, `CityLight.vue`, the glowing panes and the pools of light.
  - Tests: the table covers the whole day and joins at midnight. The sun has no strength when its
    direction changes. No step of one frame at 12x changes the light by more than a set amount. The hour
    holds while the game is paused.
  - Done when: the city looks like `visual-plan/stills/the-day.jpg` at the same hours. Nothing jumps at
    any speed, or when the player pauses or changes the speed. With less motion it stays day. The frames
    a second at night are within 10% of the day, at full speed and with the CPU 4 times slower. The
    pictures from `icons.html` have not changed.
  - Commit: `feat(city): add day and night to the light`

- [x] **6. Life in the dark.**
  - Fewer walkers, workshops without smoke, the forge, the lighthouse and the foam.
  - Done when: at 22:00 the forge is dark, only homes smoke and one walker in six is out. People do not
    vanish in front of the camera all at once.
  - Commit: `feat(city): quiet the city at night`

- [x] **7. Docs.**
  - ADR 0012, notes in ADR 0001 and 0008, the glossary, `CLAUDE.md`, `product.md`, `architecture.md`,
    the cycle index, and the features docs for the simulation, the controls and the console.
  - Done when: a search for "isNight", "always returns" and "6x or 12x" finds nothing out of date.
  - Commit: `docs: record day and night`

- [x] **8. The user picks the speeds.** All five stay. **Decided by the user 2026-12-27.**
  - The user plays with all five and says which ones stay.
  - Done when: `SPEEDS` and the docs hold only those.
  - Commit: `feat(clock): keep the speeds the user chose`
