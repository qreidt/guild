# Plan: give the 3D city the Cropout look

> Implements [`request.md`](./request.md). Tasks are in [`tasks.md`](./tasks.md).
> **Status: approved 2026-12-22, without task 10.**

The pictures here are renders of a throwaway prototype in [`visual-plan/`](./visual-plan/).
It loads the real layout, exported from `town-layout.ts`, so houses, walls, roads and
fields stand where the game puts them. The prototype is a reference for shape and color.
The game does not import it.

![The town and its land at the farthest zoom](./visual-plan/stills/whole-town.jpg)

## Decisions

The user approved the plan on 2026-12-22. D2, D3 and D5 keep their defaults.

| # | Question | Default | Alternative |
|---|----------|---------|-------------|
| D1 | What is at the edge of the map? | **Decided 2026-12-22.** Land carries on to the north, and the camera stops before the edge. The sea stays to the south, as today. | Dropped: an island with sea on every side. |
| D2 | Do the town walls stay? Cropout has none. | They stay, rebuilt in chunky stone. | Remove them. |
| D3 | Who walks the streets? | Decorative townsfolk of our own design. They do not mirror worker or adventurer data. | No people in this cycle. |
| D4 | Does the interface change? | **Decided 2026-12-22.** No. Money and citizens stay in the top bar. | Declined: move them onto the canvas, Cropout style, as a tenth task. The visual plan keeps the mock-up. |
| D5 | Does moving the pointer to the canvas edge scroll the map, as in Cropout? | Yes, within 50 px of the edge, and it stops when the pointer leaves the canvas. | Drag and keys only. |

One rule is not a question. **Every shape and texture is ours.** We match the style and
copy no Epic mesh, texture or code. Epic's license for using Cropout assets outside Unreal
is unconfirmed. The Fab page says "Standard License", but a search summary of the same
listing said Unreal only. In the UE 5 port the original assets can be used under Epic's
terms.

## Task 1: the camera

`lerp(near, far, a)`, where `a` is the zoom curve. One world unit equals 200 Unreal units.
At that scale a one-cell house is as wide as a Cropout house, and Cropout's map limit of
9,000 units is 45 of ours, which covers the town, farms, mill and mine.

| Setting | Cropout | Ours | Today |
|---|---|---|---|
| Distance | 800 to 40,000 | 4 to 200, then on to 506 | 58, fixed |
| Widest view, in our units | 53 | 133 | the whole town |
| Tilt | 40 to 55 degrees down | the same | about 35 degrees, fixed |
| Field of view | 20 to 15 degrees, horizontal | the same, converted to three's vertical angle | 52 degrees, vertical |
| Pan speed, per second | 1,000 to 6,000 | 5 to 30, then on to 69 | none |
| Zoom range | 0 to 1 | 0 to 1.6 | none |
| Start zoom | 0.5 | 0.5 | none |
| Map limit | 9,000 from the center, then a push back that grows over 5,000 | 45, then 25. Tightens to 12 at the farthest zoom | none |
| Edge scroll | outer 50 px | outer 50 px | none |
| Focus blur | f/3, 150 mm sensor, focused on the target | screen-space blur at top and bottom (task 9) | none |

Sources: [UnrealSharp-Cropout](https://github.com/UnrealSharp/UnrealSharp-Cropout) and
[Cropout_Clone_Cpp](https://github.com/ChoiJK/Cropout_Clone_Cpp), checked against a third
port. **Not known:** the shape of the zoom curve `C_Zoom`, which is a binary asset. The
prototype uses `a = zoom²`, matched by eye to the screenshots. To get the real one, open
`C_Zoom` in the Unreal project and send its keys.

Controls: wheel zooms, left-drag pans, WASD or arrows pan, Q and E rotate, edge scroll per
D5. The canvas takes keys and the wheel only while the pointer is over it.

**Farther out than Cropout.** The user asked for more zoom-out on 2026-12-22. Zoom 0 to 1 is
Cropout's own range. It ends at about 53 units across, too close to fit the town, farms and
mine. Ours carries on to zoom 1.6, about 133 units across, which fits all of them in a
16:9 window. Past zoom 1 only the distance and pan speed keep growing on the same curve. The
tilt and lens hold their far values, so the look does not change. The map limit tightens as
you pull back, so the town stays in view. The shadow area grows with the distance.

The math goes in `city/camera-rig.ts`, with no `three` import, and `npm test` covers it.
`CityCameraRig.vue` applies it to the camera.

## Task 2: light and color

- Set up the sun from the light's own ref callback, not `onMounted()`, so shadows turn on.
- Move the sun to the left of the view and lower it, so shadows fall across the ground.
- Fill with a sky light: pale blue from above, teal from below. Shadows go teal, not black.
- The shadow area follows the camera target and zoom, so shadows stay sharp close up.
- New `PALETTE`. Turn off the debug grid.

![Task 2, after](./visual-plan/stills/task-2-after.jpg)

## Task 3: coast, land and ground

- `city/coast.ts` holds the coastline as control points, with an `insideCoast(x, z)` test.
  At module load the layout checks that every occupant stands inside the coast, the same
  way `buildOccupancy()` rejects a bad placement today.
- The coast is one open line along the south, from east to west. The land behind it is a
  flat sheet that runs 250 units or more to the north, east and west. In the prototype the
  camera never sees past 121 units in any compass direction. That was checked at 8
  rotations, 8 positions on the map limit and four window shapes, from phone to 21:9.
- The painted texture covers a 120-unit square around the town and fades into a small
  repeating grass texture beyond it.
- Shore strips run from grass lip to sand to seabed. Water is a translucent plane with two
  moving foam lines.
- One painted canvas texture carries the grass tones, the roads and the dirt patches with
  ragged edges. It is painted once at mount.
- Instanced grass tufts and flowers. One drifting layer of cloud shadows.
- `GROUND_PATCHES` goes away. `terrainAt()` and `buildOccupancy()` do not change.

![Task 3, after](./visual-plan/stills/task-3-after.jpg)

## Task 4: the part kit and the houses

The kit is what makes the rest cheap. It builds bevelled boxes, roof tiles, cylinders and
lumps, and merges a whole building into one vertex-colored geometry. Corners get a small
random skew, so nothing is perfectly square.

- `city/kit/` is plain math: no `three`, no Vue. It returns position, normal and color
  arrays. That keeps the rule that only `.vue` files import `three`, lets `npm test` check
  the shapes, and leaves an export path for the UE 5 port.
- `KitMesh.vue` draws one geometry. `KitInstances.vue` draws many copies of one.
- Three house models, four roof tones. A dense block becomes six terraced houses.

![Task 4, after](./visual-plan/stills/task-4-after.jpg)

## Task 5: the main buildings

Roof color tells the player what a building is. Houses are always red.

| Building | Roof | Signature |
|---|---|---|
| Adventurers' Guild | blue | spire, stone steps, quest board. The town's landmark, like Cropout's town center |
| Market | striped awnings | five stalls around the market cross |
| Blacksmith | slate | tall chimney, glowing forge, anvil |
| Apothecary | violet | round turret, herb planters. Violet matches its 2D interior |
| Lumber Mill | orange | log stacks, saw bench |
| Iron Mine | none | rock crag, timber portal, ore cart on rails |
| Port and storage | straw yellow | plank dock, crane, boat |

![Task 5, after](./visual-plan/stills/task-5-after.jpg)

## Task 6: walls, trees and rocks

Stone-block walls with battlements and flagged towers, on the existing wall cells. Two
conifers and one round tree in teal, green and yellow-green. Bushes and rocks.

Beyond the town, forest spreads north and west, up to a ridge of snow-topped mountains. The
three mountains stay where they are, as rock crags in front of the ridge. Trees beyond 62
units use a simpler model, because the camera only sees them from far out.

![Task 6, after](./visual-plan/stills/task-6-after.jpg)

## Task 7: crops

The two fields become 2×2 plots of wheat, pumpkin and cabbage, each at one of four stages.
The stages are fixed decoration. They do not follow the tick.

![Task 7, after](./visual-plan/stills/task-7-after.jpg)

## Task 8: townsfolk, smoke and the cursor ring

About 22 walkers on fixed routes along the roads, some with crates. Chimney smoke. A
rocking boat. The white ring follows the pointer and widens over a main building. A click
does nothing yet. All motion stops when the system asks for reduced motion.

![Task 8, after](./visual-plan/stills/task-8-after.jpg)

## Task 9: focus blur, performance and docs

A light blur at the top and bottom of the canvas, for the miniature feel. A performance
pass. The spec and `CLAUDE.md` updates.

## Performance

| | Today | Prototype, all tasks |
|---|---|---|
| Objects drawn | 750 separate meshes | about 46 draw calls |
| Triangles | not measured | about 780,000 with everything in view |

The new town has more triangles and far fewer objects. Task 9 measures frame time in the
real game and adjusts shadow size and tuft count if needed.

Measured in the finished game on 2026-12-22, on an RTX 4060 in the desktop app's browser:

| View | Draw calls | Triangles, shadows included | Frame cost | Frame rate |
|---|---|---|---|---|
| Closest zoom | 38 | 579,000 | 3.4 ms | 60 fps |
| Start view | 43 | 664,000 | 3.2 ms | 60 fps |
| Farthest zoom | 57 | 830,000 | 4.9 ms | 60 fps |

The display caps the rate at 60. Frame cost is the time per frame over 100 renders in a
row on a 748 × 657 canvas, the slower of two runs. At 1630 × 775 the rate is also 60 fps.
The shadow pass is about 2 ms of the cost. Nothing needed cutting, so the shadow map stays
at 4096 and all the grass tufts stay. No slower computer was tested.

## What carries over to UE 5

- The camera numbers, one to one. Multiply distances by 200. For the extra zoom-out, raise
  Cropout's far arm length from 40,000 to about 101,000.
- The layout. `town.json` lists every position. Unreal's axes are `(x, z, y) × 200`.
- The roof color code and palette.
- Building geometry, if you want it, by exporting the kit's arrays. This cycle does not
  build an exporter.

The Tres components, the canvas ground texture and the water do not carry over. Cropout has
its own versions of those.

## Out of scope

Player building and placement, clicks on buildings, engine or economy changes, the 2D
interiors, sound, day and night.

## Verification

Every task ends with `npx vue-tsc -b --force`, `npm test`, a look at the running game with
no console errors, and a screenshot beside the prototype still. Then one commit.

## As-built deltas

- **Task 1.** The wheel stops at zoom 0.15, not 0. At 0 the eye is 2.6 units up, lower than
  our roofs, so it looks into a wall. The curve still gives Cropout's values at 0 and 1.
- **Task 1.** The fog is gone. It hid everything past 150 units, and the camera now sits up
  to 506 away.
- **Task 3.** With the push-back band, the camera can see ground up to 173 units out, not
  121. The land runs to 260, so no edge shows.
- **Task 3.** `KitMesh.vue` and `KitInstances.vue` came in here, because the shore and the
  grass tufts need them. The plan had them in task 4.
- **Task 5.** The forge stands beside the lean-to, not under it. Under the roof, the camera
  could not see its glow.
- **Task 6.** The forest runs out to 181 units north and 174 west, past the farthest ground
  the camera can see. Clearings stay between the woods, as in the approved still.
- **Task 6.** The far trees are split into areas 80 units wide, so the renderer skips the
  ones out of view.
- **Task 7.** Each field is split into three even blocks, one per crop. The prototype used
  blocks of three plots, which left wheat out of the smaller field.
- **Task 8.** There are 24 walkers, not 22. Each walks a closed loop, out on one side of the
  road and back on the other. The prototype's walkers jumped sideways at corners.
- **Task 8.** The ring finds a building by its roof as well as its base. The prototype only
  looked at the ground, which is behind the building when the pointer is on the roof.
- **Task 8.** The Blacksmith and the Apothecary smoke only while the game has them. The ring
  widens over the six game buildings, not over the port or the storage house.
- **Task 9.** The blur is two CSS strips over the canvas, not a render pass, so it costs no
  extra drawing in `three`. It blurs by screen position, not by distance.
- **After task 9, the mine.** The user asked to move the Iron Mine to the end of the Lumber
  Mill's road. It stands at cell `[-22, 0]`, at the foot of the mountains, turned to face
  the road. The road ends there, and the track along the fields stops at the fields.
- **After task 9, the camera.** `MAP_CENTER` moved from `(-12, -6)` to `(-17, 12)`, and the
  map limit is 49, not Cropout's 45. The camera can still rest over every building, both
  fields and the west gate. A test checks that. The painted ground, the detailed trees and
  the far forest moved with it.
- **After task 9, the height.** The view fills the page between the top and bottom bars. It
  used to be 72% of the window height, which left an empty strip below it. It never gets
  shorter than 380 pixels. In a lower window the page scrolls.
- **After task 9, the building pages.** They now load with the app, not on first click. The
  dev server had stopped while the game was open, and every page except the Market came up
  empty. This adds about 26 kB to the first load, before compression. Only the 3D city
  still loads later.
- **After task 9, the lumber mill.** The road to the mine ran through the mill. It moved one
  cell east, to `[-13, -2]`, and stands beside the road with its door toward it. The layout
  used to allow a building on a road cell, only for the mill. Now that throws at load.
- **After task 9, the walls.** The user asked for the west wall at the left limit of the map.
  It moved from `j = 7` to `j = 19`, where the west road used to end, so the town is almost
  twice as wide. The new land has grass and a few trees, for new buildings. Both side walls
  now cross the beach and end in a tower in the shallows. They used to stop 3 to 4 units
  short of the water. Stone reaches below ground where the beach falls away.
- **After task 9, the west quarter.** The user asked for houses on the new land, in a way that
  looks organic, with twisty roads. Ten winding lanes run between the north gate, the west
  road and the beach. 97 houses line them and the west road. They face the lane at uneven
  gaps and angles. They are off the grid and hold no cells, unlike the older houses. The
  lanes take most of that land, so room for new buildings is now in the north-east.
  Three walkers use each lane, so there are 51 in all.
- **Task 5, changed later.** Homes are no longer always red. Since 2026-12-25 they have five
  roof colors, six wall colors and seven models. See
  [bigger-port-and-varied-houses](../bigger-port-and-varied-houses/plan.md).
- **Task 1, changed later.** The game starts at zoom 1.1, not 0.5. The user asked for it on
  2026-12-27, because 0.5 was too close to the ground. At 1.1 the signs of all four game
  buildings inside the walls are in view in a 1920×1080 window. The wheel limits and the zoom
  beside a panel are the same as before.
