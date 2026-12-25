# Tasks: the guild keeps a cut

> Design in [`plan.md`](./plan.md). Markers: `[ ]` to do, `[-]` in progress, `[x]` done.
> Paths are under `src/`.

- [x] **1. The cut.**
  - `modules/quests/cut.ts` with its tests. `fulfil()` splits the reward, and `City` tells the
    board who the guild is.
  - The messages of a delivery and of the console's `fulfil` say who got what.
  - Done when: after `tick 1488` the guild has 219g, 53 quests are fulfilled, and what the
    guild and Wren earned adds up to the rewards.

- [x] **2. The board says so.**
  - A line in `components/panels/QuestPanel.vue` with the percentage from `cut.ts`.
  - Done when: in the built page the gold in both panels matches the cards, with no console
    errors.

- [x] **3. Docs.**
  - The glossary, an amendment to ADR 0003, the specs that describe rewards, and the cycle
    index.
  - Done when: `npx vue-tsc -b --force`, `npm test` and `npm run build` pass, and the docs
    describe what the game does now.
