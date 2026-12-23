# Plan: give the 3D city the Cropout look

> Implements [`request.md`](./request.md). Tasks are in [`tasks.md`](./tasks.md).
> **Status: waiting for approval.** No game code has changed.

The pictures here are renders of a throwaway prototype in [`visual-plan/`](./visual-plan/).
It loads the real layout, exported from `town-layout.ts`, so houses, walls, roads and
fields stand where the game puts them. The prototype is a reference for shape and color.
The game does not import it.

![The whole island at the farthest zoom](./visual-plan/stills/whole-town.jpg)

## Decisions to confirm

Each has a default. The plan below assumes the defaults.

| # | Question | Default | Alternative |
|---|----------|---------|-------------|
| D1 | What is at the edge of the map? | An island. Sea on every side, and the three mountains become low crags beside the mine. The new camera looks down, so it never sees a horizon. | Keep land to the north and stop the camera before the edge. |
| D2 | Do the town walls stay? Cropout has none. | They stay, rebuilt in chunky stone. | Remove them. |
| D3 | Who walks the streets? | Decorative townsfolk of our own design. They do not mirror worker or adventurer data. | No people in this cycle. |
| D4 | Does the interface change? | No. Money and citizens stay in the top bar. | Move them onto the canvas, Cropout style, as a tenth task. |
| D5 | Does moving the pointer to the canvas edge scroll the map, as in Cropout? | Yes, within 50 px of the edge, and it stops when the pointer leaves the canvas. | Drag and keys only. |

One rule is not a question. **Every shape and texture is ours.** We match the style and
copy no Epic mesh, texture or code. Epic's license for using Cropout assets outside Unreal
is unconfirmed. The Fab page says "Standard License", but a search summary of the same
listing said Unreal only. In the UE 5 port the original assets can be used under Epic's
terms.

## Task 1: the camera

`lerp(near, far, a)`, where `a` is the zoom curve. One world unit equals 200 Unreal units.
At that scale a one-cell house is as wide as a Cropout house, and Cropout's map limit of
9,000 units is 45 of ours, about the radius of our island.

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
mine. Ours carries on to zoom 1.6, about 133 units across, which fits the whole island in a
16:9 window. Past zoom 1 only the distance and pan speed keep growing on the same curve. The
tilt and lens hold their far values, so the look does not change. The map limit tightens as
you pull back, so the island stays in view. The shadow area grows with the distance.

The math goes in `city/camera-rig.ts`, with no `three` import, and `npm test` covers it.
`CityCameraRig.vue` applies it to the camera.

## Task 2: light and color

- Set up the sun from the light's own ref callback, not `onMounted()`, so shadows turn on.
- Move the sun to the left of the view and lower it, so shadows fall across the ground.
- Fill with a sky light: pale blue from above, teal from below. Shadows go teal, not black.
- The shadow area follows the camera target and zoom, so shadows stay sharp close up.
- New `PALETTE`. Turn off the debug grid.

![Task 2, after](./visual-plan/stills/task-2-after.jpg)

## Task 3: island, sea and ground

- `city/coast.ts` holds the coastline as control points, with an `insideCoast(x, z)` test.
  At module load the layout checks that every occupant stands inside the coast, the same
  way `buildOccupancy()` rejects a bad placement today.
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
conifers and one round tree in teal, green and yellow-green. Bushes, rocks, and the crags
from D1.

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
| Objects drawn | 750 separate meshes | about 42 draw calls |
| Triangles | not measured | about 460,000 |

The new town has more triangles and far fewer objects. Task 9 measures frame time in the
real game and adjusts shadow size and tuft count if needed.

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

None yet. Deviations found while building go here.
