# Tasks: adventurer progression

> Design in [`plan.md`](./plan.md). Markers: `[ ]` to do, `[-]` in progress, `[x]` done.
> One task at a time, one commit per task. Paths are under `src/`.
>
> The numbers are the step numbers of the plan. Step 3 has two tasks, because skills and
> attributes are built one at a time.

Every task is done only when all of these hold:

- `npx vue-tsc -b --force` and `npm test` pass.
- The check in the task gives the number it names, in `npm run console`. `tick 1488` plays a
  month of 31 days at once.
- When the change is on screen, the running game shows it with no console errors.

---

- [x] **1. The Market exports by itself.**
  - When it has less than 200g at the end of its tick, it exports its whole stock.
  - The export button in the panel stays.
  - Done when: after `tick 1488`, `quests` lists 48 fulfilled quests instead of 23.
  - Commit: `feat(market): export the stock when gold runs low`

- [x] **2. Herbalism grows.**
  - Add `modules/progression/` with the names, the level math and the amounts.
  - One map of experience replaces the 25 stat fields. A finished action adds to it, by the
    ticks it took.
  - Make the find bonuses smaller, and move the find chance to `modules/world/`.
  - Show the level and its bar in the Adventurers panel, and print it in `adventurers`.
  - Done when: `adventurers` shows Herbalism 2 after `tick 48`, 6 after 336 ticks and 14 after
    1,488. The tests cover the level math and a short shift that teaches less.
  - Commit: `feat(adventurers): grow Herbalism with every forage shift`

- [x] **3a. Wisdom grows.**
  - Any finished work except waiting teaches it.
  - The panel gets the Attributes part.
  - Done when: after `tick 1488`, Wisdom is 5 and Herbalism is still 14.
  - Commit: `feat(adventurers): grow Wisdom with any finished work`

- [x] **3b. Perception grows.**
  - Foraging teaches it.
  - Done when: after `tick 1488`, Perception is 6 and Wisdom is still 5.
  - Commit: `feat(adventurers): grow Perception with foraging`

- [ ] **4. Adventurers get personality traits.**
  - Add the 12 traits and the roll, with its own random numbers.
  - Show them in the panel and in `adventurers`. Add the `traits` command and `?traits=`.
  - Done when: Wren is Loner, Traditional and Restless, and the month plays out exactly as
    after 3b. The tests cover the pairs.
  - Commit: `feat(adventurers): give adventurers personality traits`

- [ ] **5. Traits choose the quest.**
  - Each kind of quest says how hard and how long it is. Five traits score the open quests.
  - Done when: after `traits Proud` and `tick 1488`, `quests` lists 17 fulfilled Sulfur
    quests. The tests cover the quest each trait picks and the waiting rule.
  - Commit: `feat(quests): let traits choose the quest`

- [ ] **6. Docs and the production build.**
  - `CONTEXT.md` gains Experience, Level, Skill, Attribute and Trait. ADR 0008 records that
    only a finished action teaches, and that the game stores experience and not levels.
  - Update `CLAUDE.md`, `.specs/README.md`, `.specs/architecture.md`, `.specs/product.md`,
    `.specs/roadmap.md`, the feature specs these steps touch and the cycle index. Record
    as-built deltas in `plan.md`.
  - Done when: `npm run build` passes, the built page opens and plays, and the docs describe
    what the game does now.
  - Commit: `docs(adventurers): record progression and traits`
