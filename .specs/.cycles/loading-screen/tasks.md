# Tasks: a loading screen until the city is drawn

> Design in [`plan.md`](./plan.md). Markers: `[ ]` to do, `[-]` in progress, `[x]` done.
> **Gate:** passed. The user approved the plan on 2026-12-25.
> One task at a time, one commit per task.
> Task 1 alone is the minimum of the request.

Every task is done only when all of these hold:

- `npx vue-tsc -b --force` and `npm test` pass.
- The running game shows the change with no console errors.
- `three` and `@tresjs/core` are still imported only in `.vue` files, and stay out of the
  first bundle.

---

- [ ] **1. Black behind the city.**
  - `bg-grass` becomes `bg-black` in `src/Layout.vue`. Remove `--color-grass` from
    `src/style.css`.
  - Done when: no green shows while the city loads, or when it cannot load.
  - Commit: `fix(ui): black main area until the city is drawn`

- [ ] **2. Know when the city is on screen.**
  - `CityGlobalView3D.vue` says `drawn` on its first `@render`.
  - Add `src/components/environment/CityStage.vue`. It loads the city, says `settled`, and
    shows the message with "Try again" when the city fails.
  - Done when: with the city file blocked, and with WebGL off, the message shows on the dev
    server and in the build, and a panel still opens.
  - Commit: `feat(city): say when the city is drawn or cannot load`

- [ ] **3. The loading screen.**
  - Add it to `index.html`, with its own CSS. `App.vue` fades it out on `settled`.
  - Done when: it is the first thing on the page, the stones keep lighting up until the city
    shows, nothing flashes in between, `Tab` reaches no hidden button, nothing blinks under
    reduced motion, and the city is drawn as early as in the plan's table.
  - Commit: `feat(ui): loading screen until the city is drawn`

- [ ] **4. Docs.**
  - `CLAUDE.md`, `.specs/architecture.md`, the cycle index, and
    `.specs/features/interface-controls/README.md`, which still says "over plain green".
    As-built deltas in `plan.md`.
  - Done when: `npm run build` passes and the docs describe what the game does now.
  - Commit: `docs(ui): record the loading screen`
