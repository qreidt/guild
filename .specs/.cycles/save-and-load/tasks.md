# Tasks: save and load the game

> Design in [`plan.md`](./plan.md). Markers: `[ ]` to do, `[-]` in progress, `[x]` done.
> Paths are under `src/`.

- [x] **1. Save and restore the engine.**
  - `game/save/` with its tests, and the changes to the actions, buildings, adventurers and services.
  - Done when: a game that is saved and loaded before every tick has the same state at each tick as
    one that ran without a break.

- [x] **2. Save by itself, and start over.**
  - `autosave.ts`, `main.ts`, and the two components.
  - Done when: in the built page a reload continues the game, a corrupt save starts a new one, and
    "start over" works, with no console errors.

- [x] **3. Docs.**
  - ADR 0013, the glossary, the specs that say a reload resets the game, and the cycle index.
  - Done when: `npx vue-tsc -b --force`, `npm test` and `npm run build` pass, and the docs describe
    what the game does now.
