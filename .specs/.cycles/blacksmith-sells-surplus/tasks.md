# Tasks: the Blacksmith sells its surplus

> Design in [`plan.md`](./plan.md). Markers: `[ ]` to do, `[-]` in progress, `[x]` done.
> One task at a time, one commit per task. Paths are under `src/`. Nothing gets pushed.

Every task is done only when all of these hold:

- `npx vue-tsc -b --force` and `npm test` pass.
- The check in the task gives the number it names, in `npm run console`. `tick 1488` plays a
  month of 31 days at once.
- When the change is on screen, the running game shows it with no console errors.

---

- [x] **1. New prices.**
  - Mail 15g, Shield and Pants 20g, Plate 30g, in `modules/items/values/armor.ts`.
  - Done when: one of each product sells for 145g, and a month still has 53 fulfilled quests.
  - Commit: `feat(items): price iron armor by the iron it takes`

- [x] **2. The Market exports equipment and keeps 100 ore.**
  - `export()` stops skipping equipment. `exportAll()` leaves 100 ore for buyers in the city.
  - The button in the panel shows the gold for what really leaves.
  - Done when: after an export the Market holds 100 ore or all it had, whichever is less, and
    three months still have 53, 52 and 54 fulfilled quests.
  - Commit: `feat(market): export equipment and keep ore for the city`

- [x] **3. Iron Daggers.**
  - `MakeIronDaggerAction`, a row with 8, the shape and the picture.
  - Done when: after `tick 1488` the Blacksmith holds 8 daggers and 20 ingots, and its panel
    shows a dagger instead of a sack.
  - Commit: `feat(blacksmith): make Iron Daggers`

- [x] **4. The lowest stock first.**
  - Add `modules/production/rounds.ts` with its tests. `desired_amount` becomes `baseline`.
  - The smiths count what the other one is making.
  - Done when: on the way to the baselines, no product gets more than one ahead of another
    that is still below its own.
  - Commit: `feat(blacksmith): make what is lowest in stock first`

- [x] **5. Rounds, sales and ore.**
  - One of each above the baseline, then a sale. One seller and one ore buyer at a time.
  - Done when: `tick 4464` matches the table in the plan, and no baseline is ever sold.
  - Commit: `feat(blacksmith): sell the surplus and buy ore with it`

- [ ] **6. Docs and the production build.**
  - ADR 0009 and the glossary. The city-market and buildings-economy specs, the other docs
    these tasks touch, and the cycle index. As-built deltas in `plan.md`.
  - Done when: `npm run build` passes, the built page opens and plays, and the docs describe
    what the game does now.
  - Commit: `docs(blacksmith): record the surplus sales`
