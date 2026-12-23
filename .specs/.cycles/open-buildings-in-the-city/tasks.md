# Tasks: open the buildings in the city

> Design in [`plan.md`](./plan.md). Markers: `[ ]` to do, `[-]` in progress, `[x]` done.
> One task at a time, one commit per task. Paths are under `src/components/` unless they
> start with `src/`. `city/` is `src/components/environment/views/city/`.

Every task is done only when all of these hold:

- `npx vue-tsc -b --force` and `npm test` pass.
- The running game shows the change with no console errors.
- `three` and `@tresjs/core` are still imported only in `.vue` files, and stay out of the
  first bundle.

---

- [x] **1. Readable names.**
  - Building names: "Lumber Mill", "Blacksmith". The sidebar uses the building's own name.
  - `resolveTaskLabel` turns `MakeIronShield` into "Make iron shield".
  - The view-model also gives what the new panels need: the item, place and reward of a
    quest on the roster, and trades with the name of the building.
  - Done when: no class name shows anywhere on the page, and the mapper tests cover it.
  - Commit: `feat(ui): readable building and action names`

- [x] **2. Pictures.**
  - Add `city/kit/items.ts`, `city/kit/portraits.ts` and the page that draws them. Save
    pictures of the items, workers, buildings and the coin. Add the lookup, with a sack for
    items without a picture.
  - Done when: every item a building can hold has its own picture, and the test that pairs
    shapes with files passes.
  - Commit: `feat(ui): pictures for items, workers and buildings`

- [ ] **3. The frame of the page.**
  - Fonts, colors, top bar, sidebar with pictures, footer and buttons.
  - Done when: the three bars match the mock-ups, and the sidebar rows are real buttons.
  - Commit: `feat(ui): teal page frame with building pictures`

- [ ] **4. House panel and workshops.**
  - Add the house panel and the panel for the four buildings with workers. Remove
    `BuildingInterior2D.vue` and their 2D views.
  - Done when: all four match the mock-ups, a hand-off still shows the next action, and
    the contrast test passes.
  - Commit: `feat(ui): house-shaped panels for the workshops`

- [ ] **5. Quest board, Market and adventurers.**
  - Move the three other screens into the house panel. Remove the last 2D view and the
    registry.
  - Done when: export works, fulfilled quests fold and unfold, and an empty list says so.
  - Commit: `feat(ui): house-shaped panels for quests, market and adventurers`

- [ ] **6. The city stays, and the camera flies.**
  - Keep the city mounted behind every panel. Add flights and framing to `camera-rig.ts`,
    with tests.
  - Done when: each building lands in the free part of the canvas, closing returns the
    camera per D3, and reduced motion jumps.
  - Commit: `feat(city): fly to a building when its panel opens`

- [ ] **7. Open a building from the city.**
  - Clicks on buildings, signs above the roofs, and `Escape` to close.
  - Done when: a click opens the right building, a drag never does, and signs stay on
    their buildings while the camera moves.
  - Commit: `feat(city): open a building with a click or its sign`

- [ ] **8. Performance and docs.**
  - Measure the frame time with a panel open. Check the page at 1024 px and 1440 px.
  - Update `CLAUDE.md`, `.specs/architecture.md`, `.specs/README.md`,
    `.specs/features/interface-controls/README.md`, the 2D-vs-3D decision and the cycle
    index. Record as-built deltas in `plan.md`.
  - Done when: `npm run build` passes and the docs describe what the game does now.
  - Commit: `docs(city): record the building panels`
