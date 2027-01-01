# Architecture Spec

## Stack

- Vue 3 with Single File Components
- TypeScript in `type: module` mode
- Vite for dev/build tooling
- Tailwind CSS v4 through `@tailwindcss/vite`
- No backend and no database. The game is saved in the browser's local storage

## Runtime model

The application is a client-only SPA.

- `index.html` holds the loading screen as plain HTML and CSS, so it shows before any script runs. `App.vue` fades it out and starts the game once the city is drawn or has failed
- `src/main.ts` loads the save, mounts `App.vue` and starts the automatic saving. After that it gives the first adventurer the traits in `?traits=`, if the address has it
- `App.vue` wraps singleton class instances in Vue reactivity
- gameplay state lives in plain TypeScript classes rather than a store library
- a reload continues from the last save, or starts a new game when there is none that can be read

## High-level module map

### UI layer

- `App.vue`: top-level screen and bindings between UI and game state
- `Layout.vue`: the page frame. A top bar, then the sidebar beside the main area
- `components/GameClock.vue`, `components/PauseButton.vue`, `components/SpeedPicker.vue`: the date and time, pause and resume, and the game's speeds, all in the top bar
- `components/Button.vue`, `components/GoldAmount.vue`: a button with text, and money as a coin with a number
- `components/left-menu/`: the sidebar with the buildings and the adventurers
- `components/panels/`: what opens over the city. `HousePanel.vue` is the frame, `OpenPanel.vue` picks the content, and `panels.ts` holds the ids, colors and size
- `components/pictures.ts`: finds the image file for an item, a person or a building
- `components/environment/useEnvironmentView.ts`: makes the view-model reactive, once per tick
- `components/environment/CityStage.vue`: loads the 3D city after the page, so `three` stays out of the first bundle. It says when the city is on screen, and shows a message when the city cannot load
- `components/environment/views/CityGlobalView3D.vue`: the 3D city, always on screen. It reads the shared `CityView` and which panel is open. It says when its first frame is drawn and which building the player picked
- `components/environment/views/city/*.vue`: the parts of the 3D city that touch `three`: camera, light, land, water, houses, nature, townsfolk, smoke, fires, pools of lamplight and the cursor ring
- `components/environment/views/city/*.ts`: the plain, tested half: the grid and town layout, the shore, the camera math, the signs, the walkers' routes, the light through the day, the lamps and the palette
- `components/environment/views/city/kit/`: builds every shape in the city as plain arrays, which `KitMesh.vue` and `KitInstances.vue` draw. Its items and portraits are only drawn by `tools/IconStudio.vue`, a page for developers that saves the image files

### Game domain layer

- `game/controllers/GameController.ts`: global simulation clock, its speed, and pause/resume behavior
- `modules/calendar/`: `calendar.ts` turns a tick into a date and time, and `day.ts` says what each hour means: when it is night, when buildings are open and when adventurers turn back (ADR 0012)
- `game/city/City.ts`: root city aggregate
- `game/city/buildings/**`: concrete building implementations, workers, and actions
- `game/adventurer/Adventurer.ts`: the adventurer, with rank, class, experience, traits, equipment, wallet, inventory, and the loop from claiming a quest to delivering it. Adds up what each finished action teaches (ADR 0008). Maps an `ObjectiveStep` to an `Action`. The only objective kind it names is the one an Archer likes
- `game/adventurer/actions/**`: `TravelAction` (table cost), `ForageAction` (per-tick roll, deferred settlement, finishes early at the quest quantity), `TrackAction` (per-tick roll, ends when the hunter is close), `ShootAction` (1 tick, hit or miss), `DeliverAction` (settles the quest), `SleepAction` (until 05:30, teaches nothing). All extend the building `Action` base, and each says in `teaches` what a tick of it is worth

### Saving

- `autosave.ts`: saves every 10 seconds and when the page is hidden or closed, and starts over. The only code that touches `localStorage`
- `game/save/format.ts`: the version and the shape of a save, and `check.ts` the checks it is built from
- `game/save/world.ts`: takes the state out of the engine, puts it back and resets the engine. Nothing in the engine imports it
- `game/save/storage.ts`: reads and writes the save, and falls back to a new game (ADR 0013)
- `components/StartOver.vue`, `components/SaveNotice.vue`: the button with its confirmation, and the message when a save cannot be read or written

### Items module

- `modules/items/id.ts`: `ItemID` enum covering all goods, weapons, and armor
- `modules/items/item.ts`: abstract base classes — `Item`, `ItemInstance`, `EquippableItem`
- `modules/items/registry.ts`: `ItemRegistry` mapping every `ItemID` to its class constructor
- `modules/items/values/goods.ts`: stackable goods, in authored sections: raw and worked materials (Lumber, WoodPlank, IronOre, IronIngot), the Apothecary's herb catalog, its everyday ingredients and everyday goods, potions, and the animals with what they give
- `modules/items/values/weapons.ts`: weapon classes, `WeaponType`, `WeaponID`, `WeaponRegistry`
- `modules/items/values/armor.ts`: armor classes, `ArmorType`, `ArmorID`, `ArmorRegistry`

### Quests module

- `modules/quests/common.ts`: `QuestStatus`, the `Objective` union, `Quest`, `QuestClaimant`, the `ObjectiveStep` union, and the board's errors — all plain, serializable shapes
- `modules/quests/objectives.ts`: the resolver registry keyed by objective `kind`, mirroring `ItemRegistry`. It answers whether an objective is done, what to do next, and how hard and how long it is for this claimant
- `modules/quests/choice.ts`: which open quest suits someone's traits and class. Each trait scores the open quests, and a quest gains weight with every quest posted after it, so nothing waits forever
- `modules/quests/quest.service.ts`: the public quest board — post (escrowing the reward), claim, fulfil (which moves the goods *and* pays the adventurer and the guild), and the board queries. A reactive singleton, like `marketService`. `City` tells it which guild keeps the cut
- `modules/quests/cut.ts`: how much of a reward the guild keeps, a percentage rounded up to whole gold. Pure policy over numbers
- `modules/quests/sizing.ts`: how big a gather or a hunt quest should be — a minimum value per quest, and the quantity derived from it as a whole number of recipe batches. Pure policy over numbers. It sits here rather than on the posting building because a building module cannot be imported on its own: `common/Action.ts`, `common/Building.ts` and `City.ts` form an import cycle

### Adventurers module

- `modules/adventurers/adventurer.service.ts`: the roster. A reactive singleton mirroring `questService`, ticked by `GameController` as a **sibling to the city** — adventurers belong to no building and are not city property. Seeds its roster lazily, for the same import-cycle reason `GameController.city` does

### Progression module

- `modules/progression/stats.ts`: the names of the eight attributes and 16 skills. The code calls a skill a proficiency
- `modules/progression/experience.ts`: turns experience into a level from 0 to 100, and into the progress towards the next one. Level `n` takes `50 × n × n`
- `modules/progression/lessons.ts`: what a tick of each kind of work teaches
- `modules/progression/traits.ts`: the 12 traits, which ones are opposites, the roll for a new adventurer, and the reader for traits typed by hand

### Random module

- `modules/random/random.ts`: `mulberry32`, `actorSeed`, and `RandomStream` — one private stream per actor, seeded from its id. The project's only source of randomness; `Math.random` is absent from the simulation (ADR 0005). An adventurer has a second stream, only for the roll of their traits

### Calendar module

- `modules/calendar/calendar.ts`: turns a tick into a date and time. Pure, and only the page reads it. The engine counts ticks

### World module

- `modules/world/location.ts`: the `Location` enum, travel costs (`TRAVEL_COST` authors one-way legs *from the town*; `travelCost` derives the rest), `buildingLocation`, and the forage table (difficulty per location/item pair), which now feeds the Apothecary's everyday production as well as its potions. Only `Town` and `Forest` exist, so everything forages from the Forest; the authored spot for each item — Beach, Shore rocks, Mountain springs — is a comment on its forage row, waiting for a world that has those places. `Zone` is reserved and unmodelled
- `modules/world/forage.ts`: the chance to find an item in one tick, from its base chance in the forage table and the forager's Herbalism and Perception. The forage action rolls against it, and the choice of a quest reads it
- `modules/world/hunting.ts`: which animals live where, and the chances to get close to one and to hit it, from the hunter's Tracking and Bow. The track and shoot actions roll against them, and the choice of a quest reads them (ADR 0010)

### Inventory/accounting layer

- `modules/inventory/common.ts`: account and transaction types
- `modules/inventory/inventory.repository.ts`: in-memory account repository plus transaction storage
- `modules/inventory/inventory.service.ts`: account-scoped service wrapper
- `modules/inventory/transaction.service.ts`: transaction creation and commit workflow

## State ownership

### Global game state

Owned by the `GameController` singleton:

- `running`
- `tick`
- `speed`
- `city`
- timer lifecycle for auto-ticking

### City state

Owned by `City`:

- `citizens_count`
- `money`
- `buildings`
- legacy `inventory`

### Building state

Owned by each `BaseBuilding` subclass:

- `building_id`
- `name`
- `level`
- `money`
- `workers`
- `inventory` account service

### Inventory state

Owned by `InventoryRepository`:

- account map keyed by string inventory IDs
- transaction map keyed by generated transaction IDs

## Tick lifecycle

1. `GameController.nextTick()` clears any previous timeout.
2. If the game is paused and the tick was not forced, no simulation occurs.
3. `City.handleTick()` runs.
4. `City` delegates to every building with `building.handleTick(city)`.
5. Each building:
   - finds available workers
   - assigns a new action to each available worker
   - starts those actions
   - ticks every worker's active action
6. Actions decrement `ticks_remaining` when allowed to tick.
7. Finished actions commit their side effects.
8. The adventurers tick after the city, in the same way. When an action finishes, its adventurer gains the experience it teaches.
9. The controller increments the global tick and schedules the next auto-tick when running.

## UI data flow

- `App.vue` reads the singleton `GameController` and `inventoryRepository` through `reactive(...)`.
- `city` and `buildings` are taken directly from the controller's city instance.
- the currently selected building ID is held in a local Vue `ref`.
- the active building is a computed lookup against the city's building map.

This keeps the prototype simple, but it tightly couples the UI to mutable singleton class instances.

## Build and deployment

- `npm run dev`: local Vite development server
- `npm run build`: `vue-tsc -b && vite build`
- `npm run console` (planned): run `src/console.ts` via `tsx` for a headless REPL that drives the same `GameController` singleton the browser uses. See [features/console-harness](./features/console-harness/README.md).
- Vite base path: `/guild/`
- The configured base path indicates intended GitHub Pages deployment under a repository subpath

## Non-functional characteristics

- Persistence: one JSON text in local storage, 19 kB after a month in the game and 138 kB after a year
- Testing: no automated test runner; a headless console harness (`npm run console`, planned) provides a manual REPL against the same domain singletons used by the UI
- Networking: none at runtime
- Save compatibility: a save of another version starts a new game
- Performance: trivial current state; all simulation is local and low-volume

## Known technical gaps

### Architectural limitations

- Fulfilled quests are never dropped, so the board and the save grow with time.
- Two tabs with the game share one save, and the last one to write wins.
- No formal state management library is used, so cross-component growth will increase coupling pressure.
- Several action classes rely on partially configured transaction metadata, so accounting behavior is not yet robust enough to serve as a stable economy foundation.
- `validateLedger` in `InventoryRepository` uses `forEach` with an early `return false` inside the callback, which exits only the callback — validation always returns `true`. Economy integrity is not enforced until this is fixed.
- Equipment stats (damage, armor value, weight) are uniform placeholders across all item classes, and so is the value of most; differentiation by tier is needed before combat or crafting comparisons are meaningful.
- `damage_value` and `armor_value` are computed once in the constructor and never updated; they should be getters so they reflect wear changes over time.
- `common/Action.ts`, `common/Building.ts` and `City.ts` form an import cycle. The app's own entry order resolves it, but entering the graph at a building module throws `ReferenceError: Cannot access 'Action' before initialization` from `IronMine.ts`. **No test can import a building directly**, so building logic worth testing has to be lifted into `modules/` first — as CQR-118 did with `quests/sizing.ts`.
- `TransportAction` does not debit its goods at `start()`, so two concurrent sellers from one building snapshot the same stock and the second throws `InsufficientGoodsError` out of `takeGoods` — uncaught, killing the tick loop. The Apothecary, the Blacksmith and the Hunter's Lodge guard against this; the LumberMill is only safe because its second worker is commented out. A building that gains a second worker and a sales line inherits the bug.

## Intended evolution

The architecture is already pointing toward a layered simulation:

- city as aggregate root
- buildings as production subsystems
- adventurers as downstream consumers of produced equipment
- expeditions as value-generating external loops

The next architectural milestone should be to stabilize typing and economic accounting before expanding content breadth.
