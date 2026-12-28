# Plan: day and night

> Implements [`request.md`](./request.md). Tasks are in [`tasks.md`](./tasks.md).
> **Status: implemented** on 2026-12-27, except for the pick of the speeds. What came out differently
> is in [As built](#as-built).

At 18:00 the buildings close. From 17:30 the adventurers come home, and some are late. From 19:30
to 05:30 the city is dark, with light in the windows. The player gets 4x and 8x as well.

The numbers and pictures here come from two throwaway copies of the game, one with the rules and
one with the light.

![The city through the day](./visual-plan/stills/the-day.jpg)

## Decisions

In a row that names nobody, the plan suggests the answer.

| #   | Question | Decision |
|-----|----------|----------|
| D1  | When is it night? | 19:30 to 05:30, 20 of 48 ticks. **Decided by the user 2026-12-27.** |
| D2  | Who stops? | Everyone, and workers before adventurers. **Decided by the user 2026-12-27.** |
| D3  | When do buildings work? | 06:00 to 18:00. The user asked for "earlier" and gave no hour. The game starts at 06:00, so it starts with everyone at work. Closing at 17:00 costs another 5 to 8% of the sales of the mill, the mine and the Blacksmith. |
| D4  | What happens to a worker's half-done work? | It stays as it is and goes on in the morning. |
| D5  | When do adventurers turn back? | From 17:30, 2 hours before dark, which is the length of the walk. They finish the shift they are in and then walk. If they are close to an animal, they take the shot first. |
| D6  | Can they be late? | Yes, anyone. **Decided by the user 2026-12-27.** A shift takes at most 3 hours, so nobody comes home after 22:00. |
| D7  | When is it too late to set out? | When they would reach the forest at 17:30 or later. The last one leaves at 15:00. |
| D8  | What do they do between coming home and dark? | They deliver and look at the board as they do today, also after 18:00. A quest claimed late waits for the morning. |
| D9  | Does the dark change a shift that runs into it? | It halves the chance to find an herb or an animal. Only the last half hour of a shift can be dark, so this is small. The rule that let Herbalism 3 forage all night goes away. |
| D10 | What about the balance? | Accept it. **Decided by the user 2026-12-27.** See [What it costs](#what-it-costs). |
| D11 | How does night look? | Dark, lit by lamps. **Decided by the user 2026-12-27.** The other two are in [three-nights.jpg](./visual-plan/stills/three-nights.jpg). |
| D12 | Which speeds? | 1x, 4x, 6x, 8x and 12x. The user tries them and may then drop 6x and 12x. **Decided by the user 2026-12-27.** |
| D13 | How does the light avoid flicker? | It moves a little in every frame and never jumps from tick to tick. One day is one slow swing, at every speed. |
| D14 | And for someone who asks for less motion? | The city stays in daylight. The clock and the panels still show the night. |

## A day

| Time | Light | Workers | Adventurers |
|------|-------|---------|-------------|
| 05:30 | The sun comes up | Asleep | Wake up |
| 06:00 | Low sun | Start work | At work |
| 15:00 | Full day | At work | Last one sets out for the forest |
| 17:30 | The sun gets low | At work | Nobody starts another shift |
| 18:00 | Golden | Go home | On the way home |
| 19:30 | Dusk, the windows are lit | Asleep | Those in town go to sleep |
| 20:30 | Dark | Asleep | The late ones are still walking |
| 22:00 | Dark | Asleep | Everyone sleeps |

## Rules

**Buildings.** A closed building does nothing: no work, no new action and no new quests. The Market
is not a workplace and exports as today.

**Adventurers.** When someone is free, the first line that applies wins.

1. In town and it is night: sleep until 05:30.
2. Away and it is 17:30 or later: walk home, unless they are close enough to shoot.
3. In town and they would reach the forest at 17:30 or later: wait.
4. Otherwise: the next step of their quest, as today.

Sleep is an action. So the panel needs nothing new for adventurers: it says "Sleep", and the bar
shows how much of the night is over. Sleep teaches nothing.

## What it costs

90 days, the average of three seeds (1, 7 and 42). Nothing threw and no sale failed.

|                               | Today   | With night | Change |
|-------------------------------|---------|------------|--------|
| Fulfilled quests, month 1     | 109     | 54         | -50%   |
| Fulfilled quests, 90 days     | 346     | 168        | -51%   |
| Sales of the Lumber Mill      | 3,600g  | 1,760g     | -51%   |
| Sales of the Iron Mine        | 3,840g  | 1,920g     | -50%   |
| Sales of the Blacksmith       | 5,015g  | 2,260g     | -55%   |
| Sales of the Apothecary       | 7,480g  | 3,748g     | -50%   |
| Sales of the Hunter's Lodge   | 8,385g  | 3,897g     | -54%   |

- An adventurer comes home after dark about 4 nights in 10, never later than 22:00. They sleep 9.4
  hours on average.
- Being late pays. If everyone had to be home by dark, there would be 153 fulfilled quests.
- The turning hour sets this. At 16:30 there are 147 quests, and at 18:30 there are 177 and some come
  home at 23:30.

## The look

`visual-plan/prototype.diff` holds the code that drew the pictures. It is a sketch: it breaks the rule
that only `.vue` files import `three`. Take the numbers from it, and build the parts as below.

- **Light.** One table of moments in the day, each with the direction, color and strength of the sun,
  the sky fill, and how lit the lamps are. Between two moments everything blends. From 20:12 the sun is
  the moon. The direction changes while its strength is 0, so shadows never jump.
- **Windows.** The panes glow orange. Seven homes in ten have light, and they do not all light up at the
  same moment. This is a change to the one material all buildings use, so it adds no draw calls.
- **Lamps.** A pool of warm light on the ground at each lit home and at each game building. All of them
  are one draw call. They are painted light and not real lights, because each real light would make
  every surface in the city slower to draw.
- **People.** At night one walker in six is out. The others are gone from the roads.
- **Closed workshops.** Their chimneys stop smoking and the forge goes dark at 18:00. Homes go on smoking.
- **The lighthouse** shines brighter, and the foam on the beach gets darker.

![The Blacksmith at night](./visual-plan/stills/blacksmith-at-night.jpg)

In this picture the forge still burns and a finished job still shows 100%. In the game a worker of a
closed building says "Home for the night", and the bar shows only when something is half done.

## Flicker

| Speed | One day | One night |
|-------|---------|-----------|
| 1x    | 48 s    | 20 s      |
| 4x    | 12 s    | 5 s       |
| 6x    | 8 s     | 3.3 s     |
| 8x    | 6 s     | 2.5 s     |
| 12x   | 4 s     | 1.7 s     |

The plan's private page plays the day at each speed, so the user can judge this before anything is built:
<https://claude.ai/artifact/4WxpdUgC9re6ADUjLbV8tk>. If the
swing is too much even at 8x, the fallback is a lighter night at high speeds. It is not part of the tasks.

Five speeds fit in the top bar at 1024 px with the longest date, with little room left.

![Five speeds at 1024 px](./visual-plan/stills/five-speeds-at-1024.jpg)

## Code

Paths are under `src/`. The city is `components/environment/views/city/`.

| File | Change |
|------|--------|
| `modules/calendar/day.ts`, new | The hours as constants, and `isNight`, `isOpen`, `isTimeToGoHome` and `ticksUntilMorning` for a tick. Pure, with tests. |
| `game/controllers/GameController.ts` | `isNight()` asks `day.ts`. `SPEEDS` has five entries. |
| `game/city/buildings/common/Building.ts` | A closed building returns at the top of `handleTick`. |
| `game/city/buildings/common/Action.ts`, `IronMine.ts`, `LumberMill.ts` | `shouldTick()` goes away. Nothing uses it once the building decides. |
| `game/adventurer/actions/SleepAction.ts`, new | Until 05:30, and teaches nothing. |
| `game/adventurer/actions/ForageAction.ts`, `TrackAction.ts`, `modules/world/hunting.ts` | No waiting for the morning. Half the chance in the dark, for both. |
| `game/adventurer/Adventurer.ts` | The four rules above, in `chooseNextAction()`. |
| `modules/environment-view/` | A `resting` status for the workers of a closed building. |
| `components/panels/WorkshopPanel.vue` | "Home for the night". |
| `city/daylight.ts`, new | The table of the light, and the hour the city shows: it follows the clock from frame to frame, holds while the game is paused, and never runs past the next tick. Pure, with tests. |
| `city/CityLight.vue` | Reads the table each frame. |
| `city/kit/kit.ts`, `building-kit.ts`, `mesh-data.ts` | Panes are marked as glowing when `window()` builds them. |
| `city/kit/KitMesh.vue`, `KitInstances.vue` | The shared material that lights the panes. |
| `city/lamps.ts` and `LampPools.vue`, new | Where the pools of light are, and the mesh. |
| `city/Townsfolk.vue`, `ChimneySmoke.vue`, `WaterMesh.vue`, `CityGlobalView3D.vue` | People, smoke, foam, forge and lighthouse. The view gets the clock as a prop. |

A record, ADR 0012, says why the building and the adventurer decide about the night and no longer each
action. ADR 0001 and ADR 0008 get a note, because both describe the old rule. The glossary gets **Night**,
**Sleep**, **Closed** and **Late**.

## Left out

- Camping. The user chose that everyone walks home.
- Traits that change when someone sleeps or turns back.
- A clock that runs faster at night, and a button to skip to the morning.
- A lighter night at high speeds, unless the user finds the flicker too much.
- Night quests, danger in the dark, seasons and weather.
- A sun or moon beside the clock. There is no room for it at 1024 px with five speeds.

## Risks

- **The dark hides the buildings.** Roof colors are how the player tells them apart. The signs over the
  buildings stay bright, and so does the sidebar.
- **The light on slow computers.** The glow runs on every building, so task 5 measures the frames at day and
  at night.
- **Sales that take more than a day.** A sale of 14 ticks may now start in the afternoon and end the next
  morning. The goods stay on the shelf until it ends, as today. The rule of one seller at a time still holds.
- **The pictures of the buildings.** They come from the same shapes, so the glow must be off there.

## As built

The rules, the hours and the look are as planned. 90 days at seeds 1, 7 and 42 give 168, 167 and 170
fulfilled quests, and nobody comes home after 22:00.

- **The tick is passed down to the buildings.** The plan had them ask the `GameController`. That import
  loads the modules in the wrong order (ADR 0012).
- **Work that waits has a name.** A worker with half-done work reads "Home for the night", with the bar
  and "Half done: Take down tree" under it.
- **Each home carries its own `lamp`.** The sketch worked out twice which homes have light, once in the
  shader and once in the code, and the two could disagree. Now windows and pool read the same number.
- **Lanterns shine too.** The ones on the quay, the piers and the ships were the only dark lamps in the
  city.
- **The lighthouse lights the water around it.** From above, its roof hides the lamp itself.
- **The sun and the moon follow one arc.** The first version placed the light by hand at a few hours, so
  its path bent and it stood still in the afternoon and at night. Now the sun crosses the sky from
  04:48 to 20:12, and the moon from 20:12 to 04:48 on the same line. Each keeps one speed.
  **Changed by the user 2026-12-27.**
- **The arc runs from east to west,** along the walls of the town, and leans 39° to the north. The user
  found the first arc tilted. The second one was centered on the screen, but at noon the sun stood
  right across from the camera and the sea turned white. This one is halfway between them. **Changed by
  the user 2026-12-27.** So the light by day differs a little from the pictures above.
- **The sea is matte.** On any path the sun is across from the camera at some hour, and shiny water
  turns white then.
- **The moon and the night sky are a little stronger,** which keeps the night as bright as planned.
- **People go in one by one** between 18:00 and 21:15, and come out between 05:00 and 07:45. At night 9
  of 54 are out.
- **The top bar has room.** The guild's gold replaced two numbers there (#24), so five speeds fit at
  1024 px.

| Check | Result |
|-------|--------|
| Longest step of the sky in one frame at 12x | 0.31 ticks, about 9 minutes |
| Pause, resume and a change of speed | The sky never jumps and never runs back |
| Frames a second, day and night, full speed | 410 and 411 |
| Frames a second, day and night, CPU 4 times slower | 70 and 71 |
| The 63 pictures from `icons.html`, before and after | All identical |
