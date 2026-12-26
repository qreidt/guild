# Tasks: a bigger port and houses that differ

> Design in [`plan.md`](./plan.md). Markers: `[ ]` to do, `[-]` in progress, `[x]` done.
> **Gate:** the user approves the plan first. Approved on 2026-12-25.
> One task at a time, one commit per task. `city/` is
> `src/components/environment/views/city/`. The code of the prototype is in
> [`visual-plan/prototype.patch`](./visual-plan/prototype.patch). Take each task's part from it.

Every task is done only when all of these hold:

- `npx vue-tsc -b --force` and `npm test` pass.
- The running game shows the change with no console errors.
- `three` and `@tresjs/core` are still imported only in `.vue` files.
- A tick does not rebuild the town.

---

- [x] **0. The guild's new place.** `[3, 4]` to `[-6, -2]`, committed as `c2d457d`.

- [ ] **1. Colors for walls and roofs.**
  - `city/palette.ts`: `homeRoofs` and `homeWalls` in place of `roofs`.
  - `city/kit/building-kit.ts`: `walls()` and `roof()` can put their plaster in another kit.
  - `city/kit/houses.ts` and `HousesMesh.vue`: three meshes per model. Each home gets a roof and
    a wall color, unlike its neighbors.
  - Add `city/kit/houses.test.ts`: homes keep their distance from the roof colors of the game
    buildings, red stays the most common, and no two neighbors are the same.
  - Done when: the six game buildings, the port and the storage house look as they did before.
  - Commit: `feat(city): give homes different roof and wall colors`

- [ ] **2. Four new house models.**
  - `city/kit/building-kit.ts`: `thatch()` and `shutters()`.
  - `city/kit/houses.ts`: townhouse, gabled house, thatched cottage, dormer house.
  - Done when: all seven models stand in the town, smoke leaves each chimney at its top, and no
    house reaches onto a lane.
  - Commit: `feat(city): add four house models`

- [ ] **3. Quay, piers and the way in.**
  - Add `city/harbor.ts`, and `city/kit/harbor.ts` with the quay, piers, crane and cargo. Add
    sack, coil, bollard and lantern to `city/kit/props.ts`.
  - `city/town-layout.ts`: the quay's path in `ROADS` and its ground in `GRID_DIRT`.
    `city/walkers.ts`: the route along the quay.
  - Done when: walkers cross the quay without walking through cargo, and no grass grows through
    the stone.
  - Commit: `feat(city): build a stone quay and two piers`

- [ ] **4. Warehouses, harbor master and boatyard.**
  - Three plots in `STRUCTURE_PLOTS` and their models in `city/kit/harbor.ts`.
  - Done when: the grid accepts the plots, and no house on the lanes has moved.
  - Commit: `feat(city): add the port's warehouses, tower and boatyard`

- [ ] **5. Ships, breakwater and lighthouse.**
  - `BERTHS` in `city/harbor.ts`, the ships and the lighthouse in `city/kit/harbor.ts`.
    `BoatMesh.vue` takes a berth. The lamp glows, as the forge does.
  - Add `city/harbor.test.ts`: every ship floats clear of the quay, the piers and the others.
  - Done when: the ships bob, and stand still when the system asks for less motion.
  - Commit: `feat(city): moor ships and light a lighthouse`

- [ ] **6. Measure and update the docs.**
  - Measure draw calls and frame rate again in the finished game, and note them in `plan.md`.
  - `CLAUDE.md`: the port, the colors of the homes, and the guild's plot in the north-east.
  - The comments in `town-layout.ts` that still describe the guild beside the Market.
  - The cycle index in `.specs/.cycles/README.md`, and an as-built note in
    `cropout-city-look/plan.md` that homes are no longer always red.
  - Done when: no doc says that homes are always red or that the guild is at `[3, 4]`, apart
    from the older cycles, which record what was true then.
  - Commit: `docs(city): record the port and the new homes`
