# Plan: a bigger port and houses that differ

> Implements [`request.md`](./request.md). Tasks are in [`tasks.md`](./tasks.md).
> **Status: implemented** on 2026-12-25. The user approved the plan and the three decisions below.
> What differs from it is in [As-built deltas](#as-built-deltas).

![The same place, as planned](./visual-plan/stills/planned.jpg)

The pictures come from a working prototype, a copy of the game with this plan built in. Its
code went into `src/` task by task. The patch it came from is in commit `8096804`.

## Decisions

The user confirmed all three on 2026-12-25.

| #  | Question | Decision | Turned down |
|----|----------|---------|-------------|
| D1 | What happens to the small port that is there today? | It stays, as a dock for small boats. It is outside the outline, and the request says "add". | Remove it. Its two plots become free. |
| D2 | Can the player open the new port? | No, scenery only for now. It has no sign and no panel, like the port today. | Make it a game building with workers and trade. That is engine work and needs its own cycle. |
| D3 | Do homes keep red roofs? | No. Red stays the most common, on about a third of the homes. The rest are brown, moss green, clay gray or straw. | Keep every roof red, and change only the walls and the models. |

D3 ends a rule of [cropout-city-look](../cropout-city-look/plan.md), "Houses are always red".
What the rule was for stays. A roof in blue, slate, violet, orange or yellow is still a game
building or the port. A test measures the distance between those colors and the homes' colors.

## The port

![The new port](./visual-plan/stills/port.jpg)

From land to sea:

| Part | Place | What it is |
|---|---|---|
| Warehouses | cells `[3, 4]`, 2×2 | Two halls side by side. Their gables face the sea, each with a hoist over its doors. |
| Harbor master | cell `[4, 1]` | A stone tower with a lookout room and a flag. |
| Boatyard | cells `[3, 6]`, 2×1 | A half-built boat on blocks, with planks and a sawhorse. |
| Quay | `x` 12.7 to 18.8, `z` 1.8 to 19.4 | Stone paving that covers the beach, with a crane, a fish stall, lanterns and cargo. |
| East pier | 6.4 units long | The big ship ties up here. |
| West pier | 7.7 units long, with a cross end | The coaster ties up here. |
| Breakwater | from the west end of the quay | Rough stones that curve out to a lighthouse. |
| Ships | five berths | A two-mast trader, a one-mast coaster and three rowing boats. |

- **Size.** The dock today is 6 units long and 2.5 wide. The quay alone is 17.6 by 6.1.
- **Outline.** The port fills it and goes past it on the sea side, by 3 units at the piers and 4
  at the lighthouse. The piers can only start where the quay ends, so shorter ones would not fit
  the ship.
- **Roofs.** They are straw yellow, the color the port and the storage house already have.
- **Way in.** A path runs from the end of the main road, along the quay, to the lane that ends
  on the west beach. Three more walkers use it.
- **Motion.** The ships bob, each in its own time. They stop when the user asks for less motion.
- **The Market** stays where it is and gets bare ground in front, open to the quay.

![The port from the sea](./visual-plan/stills/port-from-the-sea.jpg)

### How it is built

- `city/harbor.ts` says where the quay, piers, breakwater and berths are. Plain data.
- `city/kit/harbor.ts` builds their shapes, the three houses and the ships.
- The three houses are plots in `STRUCTURE_PLOTS`, so the grid checks them. The quay, piers and
  breakwater hold no cells, because they stand on beach and water, where nobody can build.
- `BoatMesh.vue` takes a berth. The boat at the old dock becomes one of them.
- The coast line does not change. The quay stands on top of the beach.

## The houses

![Seven models, in seven of the color pairs](./visual-plan/stills/house-models.jpg)

The town has 166 homes. Today they use 3 models, 4 shades of red and one wall color.

| | Today | Planned |
|---|---|---|
| Models | 3 | 7 |
| Roof colors | 4 reds | 12: 4 reds, 2 browns, 2 moss greens, 2 clay grays, 2 straws |
| Wall colors | cream | 6: cream, white, ochre, terracotta, sage, sky blue |
| Different looks in the town | 12 | 132 |

The four new models:

- **Townhouse.** Stone below, a wider timber floor above, and its gable to the street.
- **Gabled house.** A wing with its own roof comes forward beside the door.
- **Thatched cottage.** Low, under a thick straw roof. Only this one has straw colors.
- **Dormer house.** A steep roof with a window in it, and firewood under a lean-to.

![The west quarter today](./visual-plan/stills/houses-today.jpg)

![The west quarter as planned](./visual-plan/stills/houses-planned.jpg)

### How a home gets its look

- The town rolls each home's model, roof and wall from a fixed seed, so it looks the same in
  every game.
- For each home it rolls five looks and keeps the one that has least in common with the homes
  already standing within 3.4 units. A test checks that no two neighbors are the same.
- The looks have their own random stream. No home leaves its plot. The homes in the terraces
  shift by up to 0.2 units, because their old stream also rolled the look.
- A house splits into three meshes in place of two: frame, plaster and roof. The game tints the
  last two for each copy, so a new color costs nothing.

## The whole town

![The town](./visual-plan/stills/town.jpg)

## Cost

Measured in headless Chrome at 1400 × 900, shadows included.

| View | Draw calls today | Planned | Triangles today | Planned | Frame rate |
|---|---|---|---|---|---|
| Start | 70 | 112 | 2.01 M | 2.19 M | 60 fps in both |
| Farthest zoom | 99 | 148 | 2.31 M | 2.51 M | 60 fps in both |

The browser caps the rate at 60. No slower computer was tested.

These numbers are from the prototype. The finished game has the same cost, measured with its
sidebar and top bar around the city: 70 to 112 draw calls and 2.01 M to 2.19 M triangles at the
start, 98 to 147 and 2.31 M to 2.51 M at the farthest zoom, at 60 fps.

## Not in this cycle

- Trade by sea, goods in the port, or ships that arrive and leave.
- Homes that say something about who lives in them.
- More room for buildings. The port takes the last open ground by the shore. New buildings go to
  the north-east, where the Adventurers' Guild now has one plot.

## As-built deltas

![The port in the finished game](./visual-plan/stills/built.jpg)

- **Task 2.** The straw roof is now equally thick from ridge to eave. In the prototype it thinned
  out to a hook at the eave, and a small hole showed the ground through it.
- **Task 2.** Homes in the terraces shift by up to 0.22 units, not 0.2.
- **Task 3.** Three barrels stand further from the path. People brushed past them. A test now
  walks everyone past the cargo and the harbor's houses.
- **Task 3.** `harbor.test.ts` came in here, not in task 5, and grew with each task. There are 9
  new tests, not 6, and 116 in all.
