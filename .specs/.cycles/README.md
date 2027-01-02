# `.cycles`: one folder per cycle of work

A cycle is one Linear issue worth of work. Each cycle folder holds the full spec for
that work:

1. `request.md`: the brief as received. Nobody edits it after intake.
2. `refined-brief.md`, optional: the output of the `refine-request` command, one round
   of critique and questions on the request.
3. `requirements.md`, `plan.md` and `tasks.md`: the spec, authored in the cycle folder.
   `tasks.md` uses the `[ ]`, `[-]` and `[x]` markers.

Name the folder `cqr-<n>-<slug>`, after the Linear issue. If the cycle starts before the
issue exists, name the folder `<slug>` alone. Rename it when the issue exists.

When the build deviates from the spec, record the deviation as an as-built delta on the
affected requirement. Do not rewrite the original brief.

The other files under `.specs/` are the canonical current-state docs. Update them in the
same change that ships the code.

## The spec-workflow MCP server

The `spec-workflow` MCP server reads `.spec-workflow/specs/<name>/` only. It does not see
the cycle folders here, so its `spec-status` tool reports every CQR cycle as "not found".
The one spec it tracks is `city-market`, authored in April 2026 before the cycle folders
existed. To track a future cycle with the server, author that cycle under
`.spec-workflow/specs/` instead.

## Cycles

- [CQR-53](https://linear.app/cqr/issue/CQR-53/read-only-environment-interfaces-2d-vs-3d-bake-off-vertical-slice),
  folder [cqr-53-read-only-environment-interfaces/](./cqr-53-read-only-environment-interfaces/).
  Read-only environment interfaces, the 2D-vs-3D bake-off.
  **Status: implemented** on 2026-07-30, merged as `16e0c36`. All 7 tasks complete, plus
  the two sub-features below. Outcome: 2D interiors for buildings, a 3D backdrop for the
  city. The measured comparison is in
  [features/environment-interfaces/2d-vs-3d-decision.md](../features/environment-interfaces/2d-vs-3d-decision.md).
  - Sub-feature [2d-buildings-interface/](./cqr-53-read-only-environment-interfaces/2d-buildings-interface/):
    the Blacksmith interior with vertical progress rows, then extracted into the shared
    `BuildingInterior2D` shell for the Lumber Mill and Iron Mine. 7 tasks complete.
  - Sub-feature [3d-city-grid/](./cqr-53-read-only-environment-interfaces/3d-city-grid/):
    the 3D city as an authored grid map with walls, roads and one occupant per cell.
    10 tasks complete. CQR-59 Phase A superseded its wall coordinates. The as-built notes
    in its `plan.md` and `requirements.md` point there.
- [CQR-59](https://linear.app/cqr/issue/CQR-59), folder
  [cqr-59-apothecary-herbs-and-potions/](./cqr-59-apothecary-herbs-and-potions/).
  The Apothecary building: the foraged-herb catalog as items, health and mana potion
  brewing, and 2D/3D parity with the CQR-53 environments. One combined spec, phased
  A (city expansion) then B (Apothecary).
  **Status: implemented** on 2026-07-31, branch `feat/CQR-59`. All 9 tasks complete.
  Phase A grew the walled interior to `i −8…4` × `j −6…6` (41 free 2×2 anchors).
  Phase B shipped 35 items, the `Apothecary` building with two brew actions, a violet
  2D interior and a 3D hero mesh at `[-8, 1]`. As-built deltas are on the affected
  requirements in [requirements.md](./cqr-59-apothecary-herbs-and-potions/requirements.md).
  - Sub-feature [city-expansion/](./cqr-59-apothecary-herbs-and-potions/city-expansion/):
    grow the walled town inland. The interior was full, with 0 free plots, so the
    Apothecary could not sit inside the walls. Folded into the combined brief as Phase A.
- [CQR-60](https://linear.app/cqr/issue/CQR-60), folder
  [cqr-60-adventurers-guild-quest-system/](./cqr-60-adventurers-guild-quest-system/).
  The Adventurers' Guild and the quest board. A building that needs something it cannot
  make posts a funded quest for it. Phase 1 of two: the board, the posting and the
  settlement rules, but not the adventurer who does the work.
  **Status: implemented** on 2026-07-31, branch `CQR-60`. All 6 tasks complete.
  New `src/modules/quests/` board service and `src/modules/world/location.ts`. A
  `reviewQuests()` per-tick hook on `BaseBuilding` that the Apothecary overrides. The
  `AdventurersGuild` building at anchor `[3, 4]`, a read-only board panel, a 3D hero
  mesh, and the `quests`, `claim` and `fulfil` console commands. As-built deltas are on
  the affected requirements in
  [requirements.md](./cqr-60-adventurers-guild-quest-system/requirements.md).
  The seeded-random prefactor moved to [CQR-65](https://linear.app/cqr/issue/CQR-65).
  It would have shipped dead here.
- [CQR-61](https://linear.app/cqr/issue/CQR-61), folder
  [cqr-61-basic-adventurer/](./cqr-61-basic-adventurer/).
  The basic adventurer, Phase 2 of the quest work. One Scout claims the first open
  gather quest, walks to the Forest, forages over repeated shifts, walks home, delivers
  the goods to the poster and collects the reward the poster paid up front. Includes CQR-65, one seeded
  random stream per actor.
  **Status: implemented** on 2026-08-02, branch `CQR-61`, merged as `3413c7a`. All 6
  tasks complete. New `src/modules/adventurers/` roster service, ticked as a sibling of
  the city, `src/modules/random/`, three adventurer actions (travel, forage, deliver),
  the roster screen, and the `adventurers` and `seed` console commands. As-built deltas
  are on the affected requirements in
  [requirements.md](./cqr-61-basic-adventurer/requirements.md).
- No Linear issue yet, folder
  [show-completed-action-state/](./show-completed-action-state/).
  Show the completed action state. A finished action stays on its worker for one tick
  and the view reports it as "idle, 0%", so the bar never reaches 100%. The request: show
  100% for that tick, together with the next action at 0%.
  **Status: implemented** on 2027-01-01, branch `claude/project-thread-1xanai`. All 5 tasks
  complete. The decisions are in
  [refined-brief.md](./show-completed-action-state/refined-brief.md), the as-built deltas and
  the runs before and after in [plan.md](./show-completed-action-state/plan.md). The hand-off
  timing is ADR 0007.
- No Linear issue yet, folder
  [forage-stops-at-the-quest-quantity/](./forage-stops-at-the-quest-quantity/).
  Forage stops at the quest quantity. The last forage shift of a gather quest runs its
  full six ticks after the adventurer already holds the quantity, so they carry a
  surplus home. At `seed 7`, Wren ends two quests for 10 with 11 and 12. The request:
  end the shift when the quantity is held, when the forage serves a gather quest.
  **Status: implemented** on 2026-09-13, branch `fix/max-garthering`. All 3 tasks
  complete. The forage step carries `until`, the shift finishes in the tick the count is
  held, and `ForageAction.test.ts` is the first engine test. At `seed 7` Wren now
  forages `2 + 4 + 1 + 3` Bloodroot and `4 + 3 + 2 + 1` Manabloom, 10 each, and carries
  nothing home. The decisions of the grilling round are folded into
  [request.md](./forage-stops-at-the-quest-quantity/request.md).
- [CQR-118](https://linear.app/cqr/issue/CQR-118/add-everyday-apothecary-items-ingredients-and-recipes),
  folder [cqr-118-everyday-apothecary-items/](./cqr-118-everyday-apothecary-items/).
  Everyday apothecary items, ingredients and recipes. Seven cheap items the Apothecary
  makes for townsfolk — soap, syrup, tea, a bandage, a balm, a draught, an ointment —
  each built on an ingredient adventurers gather, so the board has more to ask for than
  Bloodroot and Manabloom.
  **Status: implemented** on 2026-10-24, branch
  `feat/add-everyday-apothecary-items-ingredients-and-recipes`. All 6 tasks complete. Two
  refinement rounds and 9 decisions are folded into
  [request.md](./cqr-118-everyday-apothecary-items/request.md). 15 items, 8 forage-table
  entries, 7 make actions and a sell action, and per-recipe quest quantities and rewards
  derived from a 20g floor. Locations stay documentation only and the pantry ingredients
  were dropped, so no new `Location` and no new machinery. Products are sold the moment
  they are made, which gives the Apothecary its first income line and amends ADR 0004 —
  for everyday goods only; selling potions stays forbidden, and `EVERYDAY_GOODS` is an
  explicit list so a whole-inventory snapshot cannot breach that by accident.
  At `seed 1`, `tick 300`: money **1000 → 1139**, twelve sales totalling 490g, the first
  the full shelf at 176g, all seven products made and sold, potions untouched at 3 and 3.
  Three things carry the design and each fails silently: `desired_amount` stays at 1
  because it is the rotation, the sell check runs after the production scan and not
  before it, and a second concurrent sell throws out of `handleTick` — verified by
  disabling the guard, which reproduces the throw. Deriving quest quantities uniformly
  also moved the potion quests from 10 Bloodroot at 45g to 9 at 27g, so the forage
  cycle's seed-7 trace belongs to the old world. Two as-built deltas are on
  [requirements.md](./cqr-118-everyday-apothecary-items/requirements.md) R7.1 and R9.1:
  `gatherQuantityFor` lives in `modules/quests/sizing.ts`, not on the Apothecary,
  because `Action`/`Building`/`City` form an import cycle and no test can enter the
  graph at a building. The Linear ticket's tables are a lossy copy of the handoff and
  still need correcting. How the Apothecary decides when to post is deferred to a
  sibling issue.
- No Linear issue yet, folder [cropout-city-look/](./cropout-city-look/).
  Give the 3D city the look and the camera of Epic's Cropout sample, ahead of a later
  UE 5 port. Visuals only, no engine change.
  **Status: implemented** on 2026-12-22, branch `feat/cropout-city-look`, merged as `05822d5`.
  All 9 tasks complete. As-built deltas and the measured frame rate are in
  [plan.md](./cropout-city-look/plan.md). The plan's pictures come from a throwaway prototype in
  [visual-plan/](./cropout-city-look/visual-plan/), which the game does not import.
- No Linear issue yet, folder
  [open-buildings-in-the-city/](./open-buildings-in-the-city/).
  Open the buildings in the city. The building screens still had the look from before the
  3D city changed. Now the camera flies to a building and its details open in a
  house-shaped panel over the city.
  **Status: implemented** on 2026-12-23, branch `feat/open-buildings-in-the-city`, merged as
  `3408344`.
- No Linear issue yet, folder [adventurer-progression/](./adventurer-progression/).
  Adventurer progression. Adventurers learn from their work: skills and attributes earn
  experience when an action finishes. Personality traits earn none and choose the quests.
  **Status: implemented** on 2026-12-24, branch `feat/adventurer-progression`, merged as
  `f0dbb46`. All 7 tasks complete. Foraging, travelling and delivering now teach Herbalism,
  Perception and Wisdom, and five of the 12 traits decide which quest someone claims. The Market exports by itself,
  because without it the quests stopped after two weeks. Reading is left out for now. The
  as-built deltas are in [plan.md](./adventurer-progression/plan.md), and the rule behind the
  experience is ADR 0008.
- No Linear issue yet, folder [blacksmith-sells-surplus/](./blacksmith-sells-surplus/).
  The Blacksmith sells its surplus. Both smiths stop on the tenth day, because every product is
  at its limit and nobody buys any. Now the Blacksmith keeps a baseline of each product, sells
  what it makes above that to the Market, and buys ore with the gold.
  **Status: implemented** on 2026-12-24, branch `feat/blacksmith-sells-surplus`, merged as
  `c06be37`. All 6 tasks complete. The as-built deltas are in
  [plan.md](./blacksmith-sells-surplus/plan.md), and the decision to trade equipment is ADR 0009.
- No Linear issue yet, folder [guild-cut/](./guild-cut/).
  The guild keeps a cut. The adventurer got the whole reward of every quest, so the
  Adventurers' Guild earned nothing. Now it keeps 10% of each reward when a quest is
  fulfilled, rounded up to whole gold, and the adventurer gets the rest.
  **Status: implemented** on 2026-12-25, branch `feat/guild-cut`, merged as `db3a0f0`. All 3
  tasks complete. The decisions are in [plan.md](./guild-cut/plan.md), and the change to the
  payment is in ADR 0003.
- No Linear issue yet, folder [loading-screen/](./loading-screen/).
  A loading screen until the city is drawn. The main area was plain green until the 3D city
  showed, which takes 1.8 s at full speed and 5 s or more on a slow computer. Now a loading
  screen covers the page for that time, and a city that cannot load says so.
  **Status: implemented** on 2026-12-25, branch `t3/fix-initial-loading-screen`, merged as
  `e750ca2`. All 4 tasks complete. The colors waited for the redesign below. The as-built deltas are in
  [plan.md](./loading-screen/plan.md).
- No Linear issue yet, folder [charcoal-and-campfire/](./charcoal-and-campfire/).
  A new main color and a new game icon. The page frame and the loading screen were deep teal,
  and the icon was a city gate. Now the frame is charcoal, the loading screen shows three
  adventurers around a campfire, and the browser tab shows the fire.
  **Status: implemented** on 2026-12-25, branch `feat/charcoal-and-campfire`. All 4 tasks
  complete. The colors before and after are in [plan.md](./charcoal-and-campfire/plan.md).
- No Linear issue yet, folder
  [bigger-port-and-varied-houses/](./bigger-port-and-varied-houses/).
  A bigger port and houses that differ. The Adventurers' Guild moved to the north-east and left
  the lawn south of the Market free. A stone quay with piers, ships and a lighthouse now stands
  there, and the homes have seven models and new roof and wall colors.
  **Status: implemented** on 2026-12-25, branch `feat/bigger-port-and-varied-houses`. All 6 tasks
  complete. The as-built deltas are in [plan.md](./bigger-port-and-varied-houses/plan.md).
- No Linear issue yet, folder [hunters-lodge/](./hunters-lodge/).
  The Hunter's Lodge. A new building that posts quests for animals, cuts up what comes in and
  sells the meat. Ash, an Archer, joins Wren to do the hunting. Boars, wolves and bears wait for
  combat, which is phase 2.
  **Status: phase 1 implemented** on 2026-12-26, branch `t3/hunters-lodge-brainstorm`. All 7
  tasks complete. The as-built deltas are in [plan.md](./hunters-lodge/plan.md).
- [CQR-287](https://linear.app/cqr/issue/CQR-287), folder
  [cqr-287-game-speed/](./cqr-287-game-speed/).
  The game starts by itself and has three speeds. It used to start paused, at one tick a second.
  Now it starts when the loading screen goes away, and the footer offers 1x, 6x and 12x.
  **Status: implemented** on 2026-12-27, branch `t3/game-speed-controls`. All 4 tasks complete.
  The decisions and the measured speeds are in [plan.md](./cqr-287-game-speed/plan.md).
- No Linear issue yet, folder [game-datetime/](./game-datetime/).
  The date and time in place of the tick counter. The game starts at 06:00 on day 1, month 1,
  year 1. The date, a pause button with an icon and the speeds are in the top right. The footer
  and the Next tick button are gone.
  **Status: implemented** on 2026-12-27, branch `feat/game-datetime`. All 3 tasks complete. The
  decisions are in [plan.md](./game-datetime/plan.md).
- No Linear issue yet, folder [day-and-night/](./day-and-night/).
  Day and night. Buildings close at 18:00, adventurers walk home and sleep, and the city is dark from
  19:30 to 05:30 with light in the windows. The player also gets 4x and 8x.
  **Status: implemented** on 2026-12-27, branch `t3/day-night-cycle`. All 8 tasks complete. The decisions, what night costs and the as-built deltas are in [plan.md](./day-and-night/plan.md).
- No Linear issue yet, folder [tannery-and-fletcher/](./tannery-and-fletcher/).
  The Tannery and the Fletcher. Two workshops that buy pelts, planks, feathers and antlers on the
  Market and make leather armor, bows and arrows. The Hunter's Lodge now sells everything.
  **Status: implemented** on 2027-01-02, branch `claude/project-thread-19na3j`. All 3 tasks
  complete. The decisions and three months of play are in [plan.md](./tannery-and-fletcher/plan.md).
