# Tasks: give the 3D city the Cropout look

> Design in [`plan.md`](./plan.md). Markers: `[ ]` to do, `[-]` in progress, `[x]` done.
> **Gate:** task 1 starts after the user approves the plan.
> One task at a time, one commit per task. Paths are under
> `src/components/environment/views/` unless they start with `src/`.

Every task is done only when all of these hold:

- `npx vue-tsc -b --force` and `npm test` pass.
- The running game shows the change with no console errors.
- `three` and `@tresjs/core` are still imported only in `.vue` files.
- A tick does not rebuild the town.

---

- [ ] **1. Camera rig.**
  - Add `city/camera-rig.ts`: zoom to distance, tilt, field of view and pan speed; pan,
    rotate, soft map limit, edge scroll. Add `city/camera-rig.test.ts`.
  - Add `CityCameraRig.vue`. Remove the fixed `TresPerspectiveCamera`.
  - Done when: zoom 0 and zoom 1 give the exact Cropout values in the plan's table, zoom 1.6
    fits the town, farms, mill and mine in a 16:9 window, wheel, drag, keys and edge scroll
    work, the page does not scroll while the pointer is over the
    canvas, and the camera cannot leave the map.
  - Commit: `feat(city): Cropout camera rig with zoom, pan and rotate`

- [ ] **2. Light and color.**
  - Fix the shadow setup in `CityGlobalView3D.vue`. Side sun, sky fill, shadow area that
    follows the camera. New `PALETTE`. `SHOW_GRID = false`.
  - Done when: the live light reports `castShadow: true`, shadows fall across the ground at
    every zoom, and the grid is gone.
  - Commit: `feat(city): side light, working shadows and the new palette`

- [ ] **3. Coast, land and ground.**
  - Add `city/coast.ts` with a test, `LandMesh.vue`, `WaterMesh.vue`,
    `GroundCover.vue`. Remove `GROUND_PATCHES`. Drop trees that fall in the sea.
  - Done when: no map edge is visible anywhere the camera can go, every occupant is inside
    the coast by a check at module load, and roads and dirt have ragged edges.
  - Commit: `feat(city): curved coast, open land and painted ground`

- [ ] **4. Part kit and houses.**
  - Add `city/kit/kit.ts` with a test, `city/kit/houses.ts`, `KitMesh.vue`,
    `KitInstances.vue`. Remove `HouseDenseMesh.vue`. `HouseMesh.vue` stays until task 5,
    because the main buildings use it.
  - Done when: the test shows finite values and outward normals for every part, all houses
    draw as instances, and the same seed gives the same town.
  - Commit: `feat(city): part kit and chunky timber houses`

- [ ] **5. Main buildings.**
  - Add `city/kit/landmarks.ts` for the six game buildings, the port and storage. Remove
    their old meshes and `HouseMesh.vue`.
  - Done when: each building still appears only if `CityView` lists it, and each has the
    roof color in the plan.
  - Commit: `feat(city): rebuild the main buildings, port and storage`

- [ ] **6. Walls, trees and rocks.**
  - Add `city/kit/nature.ts` and `city/kit/walls.ts`. Remove `TreeMesh.vue` and
    `MountainMesh.vue`.
  - Plant the forest to the north and west, and build the mountain ridge behind it.
  - Done when: walls and towers stand on the same cells as today, the gates are open, and
    forest or ridge fills the land to the edge of the farthest view.
  - Commit: `feat(city): stone walls, forest, rocks and a mountain ridge`

- [ ] **7. Crops.**
  - Add `city/kit/crops.ts`.
  - Done when: both fields show wheat, pumpkin and cabbage at mixed stages, inside the
    current field rectangles.
  - Commit: `feat(city): crop fields with growth stages`

- [ ] **8. Townsfolk, smoke and the cursor ring.**
  - Add `Townsfolk.vue`, `ChimneySmoke.vue`, `CursorRing.vue`.
  - Done when: walkers stay on the roads, the ring widens over a main building, and all
    motion stops under `prefers-reduced-motion`.
  - Commit: `feat(city): townsfolk, chimney smoke and the cursor ring`

- [ ] **9. Focus blur, performance and docs.**
  - Blur at the top and bottom of the canvas. Measure frame time and tune.
  - Update `CLAUDE.md` (camera, coast, kit), `.specs/architecture.md`,
    `.specs/features/interface-controls/README.md` and `.specs/.cycles/README.md`. Record
    as-built deltas in `plan.md`.
  - Done when: the frame rate on this machine is recorded in `plan.md`, `npm run build`
    passes, and `three` is still absent from the initial bundle.
  - Commit: `feat(city): focus blur, performance pass and docs`

- [ ] **10. Numbers on the 3D view. Only if the user picks it (D4).**
  - Add `CityHud.vue`, plain DOM with no `three` import. Add `money` and `citizens` to
    `CityView` and `mapCityView()`, with a test. Hide both in the `App.vue` header while the
    city view shows.
  - Update `.specs/features/interface-controls/README.md`, and record the change to
    requirement 12 in the `3d-city-grid` spec.
  - Done when: each number shows in exactly one place on every screen, the numbers follow the
    tick, and dragging the map still works when it starts on top of a number.
  - Commit: `feat(city): show money and citizens on the 3D view`
