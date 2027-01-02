# Guild

A browser game — Vue 3 + TypeScript + Vite. A city simulation with buildings, workers,
inventory, and a market economy.

## Commands

- `npm run dev` — Vite dev server (port 5173, autoPort).
- `npm run build` — `vue-tsc -b && vite build`. For a quick full typecheck without the
  Vite build: `npx vue-tsc -b --force` (`-b` is incremental — pass `--force` to actually
  re-check after edits, otherwise it can no-op and print nothing).
- `npm run console` — runs `src/console.ts` via tsx; handy for exercising pure functions
  or module-load assertions outside the browser.
- `npm test` — runs every `src/**/*.test.ts` file with Node's built-in `node:test` through
  tsx. No test framework is installed. Tests sit only at agreed seams: pure functions
  such as the view-model mappers, and engine actions ticked directly under a pinned
  seed (`ForageAction.test.ts`, `hunt.test.ts`, `handoff.test.ts`). Verify UI and the rest of the engine via the dev
  server, the console harness and `vue-tsc`.

## Conventions

- TypeScript strict; no new `any`. Vue 3 `<script setup>` + Composition API; **no store
  library** — reactivity flows from `reactive(GameControllerSingleton)` and a
  `controller.tick` per-tick heartbeat.
- Framework-agnostic domain/presentation logic lives in `src/modules/`; Vue UI in
  `src/components/`; the game engine in `src/game/`.
- **3D city view** (`src/components/environment/views/`): `three` / `@tresjs/core` are
  imported **only** in the `.vue` mesh components, and `CityGlobalView3D.vue` is
  lazy-loaded so `three` stays out of the first bundle. Keep it that way. The
  `.ts` files beside them are plain math and arrays, so `npm test` covers them.
- **Loading screen** (`index.html`): covers the page until the city is drawn or has failed.
  `CityStage.vue` loads the city and says `settled`. `App.vue` then fades the screen out and
  starts the game.
  The city keeps the page busy, so only `opacity` may change on the screen. It repeats four
  colors of `src/style.css`. The design is in `.specs/.cycles/loading-screen/plan.md`.
- **Clock** (`src/game/controllers/GameController.ts`): 1x is one tick a second, and `SPEEDS`
  holds what the top bar offers. `autoTick()` is the only place that sets a timer. Anything in a
  panel that animates on a tick must fit in `--tick`, the length of a tick, which `App.vue` sets.
- **Calendar** (`src/modules/calendar/calendar.ts`): turns a tick into the date and time in the top
  bar. Tick 0 is 06:00 on day 1, month 1, year 1. A month has 30 days and a year 12 months.
- **Night** (`src/modules/calendar/day.ts`): holds every hour that matters. It is dark from 19:30
  to 05:30, and buildings work from 06:00 to 18:00. The building and the adventurer decide
  who stops, and no action does (ADR 0012). `Building.ts` must not import `GameController`, or the
  modules load in the wrong order. It gets the tick as an argument.
- The city follows the look and camera of Epic's Cropout sample, ahead of a UE 5 port. The
  numbers and their sources are in `.specs/.cycles/cropout-city-look/plan.md`. All shapes
  and textures are ours. Never copy an asset or code from the sample.
  - **Camera**: `city/camera-rig.ts` holds the math, 1 world unit = 200 Unreal units.
    `CityCameraRig.vue` turns mouse and keys into its input. `city/shots.ts` says what the
    camera shows beside each panel.
  - **Shore**: `city/coast.ts` says where land ends. The `SEA` rectangle in
    `town-layout.ts` only marks cells nobody can build on.
  - **Shapes**: `city/kit/` builds them as arrays. A new game building needs a plot in
    `BUILDING_PLOTS` and a model in `kit/landmarks.ts`. A test fails if a plot has no model.
  - **Colors**: all in `city/palette.ts`. Each game building has its own roof color. Homes use
    `homeRoofs` and `homeWalls`, and a test fails if one comes too close to a game building's
    roof.
  - **Homes**: `kit/houses.ts` holds seven models. Each is three meshes, frame, plaster and roof,
    so every copy has its own colors. A home takes the look least like its neighbors, from a
    fixed seed.
  - **Harbor**: south of the Market, and scenery only. `city/harbor.ts` says where the quay,
    piers, breakwater and ships are, and `kit/harbor.ts` builds them. Its three houses are plots
    in `STRUCTURE_PLOTS`. A test fails if a ship touches a pier or a walker runs into cargo.
  - **Motion**: anything that moves by itself checks `prefersStill()` from
    `city/motion.ts`. With less motion the city also stays in daylight.
  - **Light**: `city/daylight.ts` holds the light at each hour and the `Sky`, which follows the
    game's clock on every frame. `CityLight.vue` moves it, and the rest of the city reads it. A
    part built with `glow` shines while the lamps are lit. `city/lamps.ts` places the pools of
    light. They are painted, so do not add real lights: each would slow down every surface.
- **Panels** (`src/components/panels/`): a building opens in a house-shaped panel over the
  city, which stays on screen. `open_panel` in `App.vue` is the one value that says what is
  open. `OpenPanel.vue` picks the content, and `panels.ts` holds the ids, the roof colors and
  the panel's size, which the camera also uses. Panels are read-only, except for the
  Market's "Keep" fields. The design is in `.specs/.cycles/open-buildings-in-the-city/plan.md`.
- **Progression** (`src/modules/progression/`): `stats.ts` names the skills and attributes,
  `experience.ts` turns experience into levels, `lessons.ts` holds what each action teaches,
  and `traits.ts` holds the 12 traits and their roll. Only a finished action teaches, through
  its `teaches` field (ADR 0008). Traits decide which quest someone claims, in
  `modules/quests/choice.ts`, and never what they learn from it. To try a trait, type
  `traits Proud` in the console or open `/guild/?traits=Proud`. Both change Wren, the first
  adventurer.
- **Hand-off** (`Building.ts`, `Adventurer.ts`): the next action is picked and started in the tick in
  which the current one finishes (ADR 0007), except when the building is about to close.
  `finished_action` holds the old one for a tick, and only the panels read it. Pick and start stay
  together, one worker at a time: a throw in a building's `start()` stops the game.
- **Hunting** (`src/modules/world/hunting.ts`): the chances to find and to hit each animal. A hunt
  is `TrackAction` until the hunter is close, then `ShootAction`, which always takes 1 tick. A miss
  leads back to tracking (ADR 0010). The Hunter's Lodge posts the hunts. Ash, an Archer, likes them,
  and that counts as much as one trait.
- **Production and trade**: the Blacksmith keeps a baseline of each product and sells the rest
  (ADR 0009). `src/modules/production/rounds.ts` picks what to make and what to sell.
  `src/modules/market/exportable.ts` says what an export takes: everything above the reserves.
  The player sets those, and may freeze the economy with them (ADR 0011). The Hunter's
  Lodge sells everything its animals give. Only one
  worker of a building may sell at a time, or the second sale throws and stops the game.
- **Workshops** (`common/Workshop.ts`): the Tannery and the Fletcher buy pelts, planks, feathers and
  antlers on the Market. They have one worker each, and a second one would need the Blacksmith's
  guards. A material that a building buys needs an entry in `STARTING_RESERVES`, or an export
  takes it first. The design is in `.specs/.cycles/tannery-and-fletcher/plan.md`.
- **Pictures** of items, people and buildings are image files in `src/assets/pictures/`, drawn
  from `city/kit/items.ts`, `portraits.ts` and `landmarks.ts`. After a change to a shape, open
  `/guild/icons.html` on the dev server and save them again. An item without a picture shows a
  sack.
- **Icons** (`src/assets/icons/`): one-color SVGs that take the text color. `PartyCampfire.svg` is
  the game's icon. `index.html` holds a copy of it, and `public/favicon.svg` a copy of
  `CampfireSmall.svg`, so change those too. The design is in
  `.specs/.cycles/charcoal-and-campfire/plan.md`.
- The city is an **authored grid map** (`city/grid.ts` model + `city/town-layout.ts`
  data): `CELL = 3` world units, **one occupant per cell** enforced by `buildOccupancy()`
  at module load — a bad authored placement throws on load. New authored structures must
  be added as grid occupants. Full design lives under
  `.specs/.cycles/cqr-53-read-only-environment-interfaces/3d-city-grid/`, as amended by
  `.specs/.cycles/cqr-59-apothecary-herbs-and-potions/` Phase A.
- The walled town is an **inland rectangle**, not a symmetric ring: interior cells `i −8…4`,
  `j −6…18`, walls at `i = −9` (N), `j = −7` (E) and `j = +19` (W), south open to the sea.
  The two side walls run on across the beach and end in the shallows. The town grew inland
  because water starts at world `x = 14` — cell column `i = 5` — so symmetric growth would
  pull sea into the interior. Room for new buildings is in the north-east, `i −8…−5` and
  `j −6…−1`, around the Adventurers' Guild at `[-6, -2]`, and along the east wall.
  Everything downstream derives from the four `INTERIOR_*` bounds in `town-layout.ts`; there
  is no `TOWN_HALF_CELLS`.
- The **west quarter** is off the grid on purpose. `city/lanes.ts` holds its winding lanes and
  lines them with houses at any angle. Those houses hold no cells. A new plot replaces the
  ones in its way, and a plot on a lane throws at load.
- Map compass (a labeling convention only): N = −x, S = +x (sea), E = −z (farms),
  W = +z. The source-of-truth comment is at the top of `city/town-layout.ts`.

## Agent skills

### Issue tracker

Issues live in **Linear** — team `CQR`, project "Guild Game" — via the Linear MCP
connector; GitHub holds only code and PRs. See `docs/agents/issue-tracker.md`.

### Triage labels

The five canonical roles use their own names as label strings, each paired with a Linear
workflow state. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `CONTEXT.md` is the glossary and `docs/adr/` holds the decision records,
both at the repo root. See `docs/agents/domain.md`.

## Specs

Specs are canonical under `.specs/`. Active work is organized under
`.specs/.cycles/<cycle-id>/` with `request.md`, `requirements.md`, `plan.md`, `tasks.md`
(plus optional sub-feature subdirs). Keep them in sync with the code; when reconciling
after iterations, record **as-built deltas** (note deviations) rather than rewriting the
original brief.
