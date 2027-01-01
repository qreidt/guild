# Guild canonical spec

Snapshot date: 2026-12-27. First snapshot: 2026-04-06.

This directory is the canonical product and architecture spec for the current `guild` repository state. It describes what the prototype is trying to be, what is already implemented, what is only partially implemented, and which parts are still planned.

## Current status

- Product type: browser-based fantasy city management prototype
- Frontend stack: Vue 3 + TypeScript + Vite + Tailwind CSS v4. Three.js and TresJS load in one lazy chunk, for the 3D city only
- Playable surface: a 3D city that is always on screen, a panel over it for each building and for the adventurers, a clock with pause and speed controls, and a field per item for what the Market keeps
- Simulation scope: city state, seven buildings with workers and time-based actions, in-memory inventory accounts, a Market that buys, sells and exports at catalog prices, a quest board with rewards paid up front and a cut for the guild, and two adventurers who get better at their work
- Buildings: Lumber Mill, Iron Mine, Blacksmith, Apothecary, Hunter's Lodge, Adventurers' Guild, Market
- Quests: the board, posting and settlement rules ship (CQR-60), and adventurers claim, forage and deliver against it (CQR-61). There are two objective kinds, gather and hunt
- Adventurers: Wren, a Scout, and Ash, an Archer, are there from the start, in one panel. Finished work teaches them skills and attributes. Their traits choose their quests, and an Archer likes to hunt. Recruitment, parties, combat, rank progression, equipping and wages are all later work
- Randomness: one seeded stream per actor, pinned with the console `seed` command (ADR 0005)
- Headless harness: `npm run console` drives the same simulation from a terminal
- Implemented but not player-facing yet: equipment stats and slots, transaction-based inventory plumbing
- Saving: the whole game in local storage, as one JSON text with a version (ADR 0013)
- Not implemented yet: recruitment, combat, expeditions, dungeon exploration
- Build status: `npm run build` passes as of 2026-12-27. The lazy 3D chunk is 943 kB minified and trips Vite's chunk-size warning

## Document map

- [product.md](./product.md): game vision, player fantasy, domain glossary, and scope boundaries
- [architecture.md](./architecture.md): technical architecture, runtime flow, state ownership, and known technical gaps
- [roadmap.md](./roadmap.md): planned product evolution derived from the README and design notes
- [.cycles/README.md](./.cycles/README.md): the index of work cycles, one folder per Linear issue, each with its request, requirements, plan and tasks
- [apothecary-herb-catalog.md](./apothecary-herb-catalog.md): the foraged-herb and potion catalog that CQR-59 turned into items
- [features/city-simulation/README.md](./features/city-simulation/README.md): global game loop, city state, tick rules, and current simulation behavior
- [features/buildings-economy/README.md](./features/buildings-economy/README.md): buildings, workers, actions, goods, and inventory accounting
- [features/city-market/README.md](./features/city-market/README.md): the Market building, its sell, buy and export flows, and the Market panel
- [features/interface-controls/README.md](./features/interface-controls/README.md): current screen layout and player controls
- [features/environment-interfaces/2d-vs-3d-decision.md](./features/environment-interfaces/2d-vs-3d-decision.md): the measured 2D-vs-3D comparison from CQR-53, and what replaced its choice
- [features/adventurers-equipment/README.md](./features/adventurers-equipment/README.md): adventurer model, equipment rules, and gear definitions
- [features/world-expeditions/README.md](./features/world-expeditions/README.md): planned world, mission, monster, and zone systems
- [features/console-harness/README.md](./features/console-harness/README.md): the headless `npm run console` entrypoint for driving and inspecting the simulation from a terminal
- [review-2026-04-03.md](./review-2026-04-03.md) and [discovery-next-feature-2026-06-08.md](./discovery-next-feature-2026-06-08.md): dated working notes, kept for history
- Architecture decision records live outside this folder, in [../docs/adr/](../docs/adr/)

## Source of truth rules

- The checked-out repository state is the source of truth for implemented behavior.
- `README.md`, `_.md`, and `src/game/**/docs/*.md` are treated as intent and roadmap inputs when they do not match code.
- When intent and code differ, this spec records both:
  - implemented behavior
  - intended behavior
  - known implementation gaps

## Current implementation summary

- The app is one page: a top bar, and a sidebar beside the 3D city.
- A loading screen covers the page until the city is drawn. If the city cannot load, the main area says so and the rest of the page keeps working.
- The top bar shows the gold of the Adventurers' Guild, the date and time, a pause button and the speeds 1x, 4x, 6x, 8x and 12x. Clicking `City` closes the open panel.
- The sidebar lists the seven buildings under "Buildings" and the adventurers under "People", each with a picture.
- The 3D city is an authored grid map with walls, roads, houses and one model per building. A click on a building or its sign opens its panel, and the camera flies there.
- The panel of a production building shows its money, one progress row per worker and the inventory. The Adventurers' Guild shows its quest board instead.
- The Market's panel shows the stock with unit prices, how much the Market keeps of each item, and one line that says why goods disappear. It is the only panel with a control: the player sets the kept amounts. The Market exports by itself when it has less than 200g, and never below those amounts. They start at 100 for iron ore, so the Blacksmith can buy some, and at 0 for the rest. The panel warns when the Market needs gold and has nothing above them.
- The Adventurers panel shows each adventurer's class, location, money, traits, current action, progress, skills, attributes, claimed quest and carried goods.
- Buildings work from 06:00 to 18:00. Adventurers come home in the evening and sleep. The city is dark from 19:30 to 05:30, with light in the windows.
- The game starts by itself when the loading screen goes away.
- The game saves itself in the browser and goes on after a reload. `Start over` in the sidebar begins a new one, after a confirmation.

## Items and inventory refactor (PR #1)

The following structural changes were introduced in the inventory and items refactor:

- All item definitions moved from `src/game/` to a dedicated `src/modules/items/` module.
- A proper class hierarchy is now in place: `Item` → `ItemInstance` → `EquippableItem` → `Weapon` / `Armor`.
- `ItemID` enum and `ItemRegistry` provide a single lookup map from ID to class constructor.
- `City.inventory` migrated from the legacy `Inventory` class to `InventoryAccountService`.
- `Adventurer.inventory` migrated from the legacy `Inventory` class to `InventoryAccountService` keyed as `adventurer:{id}`.
- TypeScript build errors from `review-2026-04-03.md` are resolved; `npm run build` now passes.
