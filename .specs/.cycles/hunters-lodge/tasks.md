# Tasks: the Hunter's Lodge, phase 1

> Design in [`plan.md`](./plan.md). Markers: `[ ]` to do, `[-]` in progress, `[x]` done.
> One task at a time, one commit per task, and then one PR. Paths are under `src/`.

Every task is done only when all of these hold:

- `npx vue-tsc -b --force` and `npm test` pass.
- The check in the task gives the number it names, in `npm run console`. `tick 1488` plays a
  month of 31 days at once.
- When the change is on screen, the running game shows it with no console errors.

---

- [x] **1. Animals and goods.**
  - Rabbit, pheasant, fox and deer. Meat, three pelts, feather and antler. Values as in the plan.
  - Shapes from `visual-plan/animals.ts`, and their pictures saved from the icons page.
  - Done when: the picture tests pass, and a month still has 53 fulfilled quests.
  - Commit: `feat(items): add game animals and what they give`

- [x] **2. Track and shoot.**
  - `modules/world/hunting.ts` with its tests, and `TrackAction` and `ShootAction` with their
    lessons. This was task 3. The adventurer has to handle every step a quest can ask for, or the
    code does not compile, so the actions come before the objective.
  - Tests: a new hunter and level 50 get the numbers in the plan. Under a pinned seed, a shot is 1
    tick for every animal, at level 0 and at level 50. A hit brings one animal, a miss brings none
    and leads back to tracking, and both teach.
  - Done when: `npm test` passes. No quest asks for a hunt yet.
  - Commit: `feat(adventurers): track and shoot`

- [x] **3. The hunt objective.**
  - The `hunt` kind with its resolver, and the adventurer turns its steps into the actions.
  - Tests: four rabbits need four, and the steps come in the right order.
  - Done when: `npm test` passes, and a hunt posted by hand ends with the animals delivered.
  - Commit: `feat(quests): add the hunt objective`

- [x] **4. The lodge stands in the city.**
  - The building with two waiting workers, the plot, the path, the longhouse and its colors.
  - The pictures of the lodge and of Hunter 1 and Hunter 2.
  - Done when: a click on the lodge opens its panel, and the camera shows the building beside it.
  - Commit: `feat(city): build the Hunter's Lodge at the wood's edge`

- [x] **5. The lodge works.**
  - It posts quests, cuts up animals and sells. One seller at a time.
  - Done when: after `tick 1488` with Wren alone there are 54 fulfilled quests, 13 of them hunts,
    and the lodge has about 176g and no meat older than one sale.
  - Commit: `feat(lodge): post hunts and sell the meat`

- [x] **6. Ash, the Archer.**
  - Ash joins the roster, with a portrait. An Archer likes hunting.
  - Done when: after `tick 1488` there are about 113 fulfilled quests, 53 of them hunts, and
    `tick 4464` matches the table in the plan.
  - Commit: `feat(adventurers): add Ash, an Archer who hunts`

- [x] **7. Docs and the production build.**
  - ADR 0010 and the glossary. `CLAUDE.md`, the roadmap, the other docs these tasks touch, and the
    cycle index. As-built deltas in `plan.md`.
  - Done when: `npm run build` passes, the built page opens and plays, and the docs describe what
    the game does now.
  - Commit: `docs(lodge): record the Hunter's Lodge`
