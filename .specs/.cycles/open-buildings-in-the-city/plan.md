# Plan: open the buildings in the city

> Implements [`request.md`](./request.md). Tasks are in [`tasks.md`](./tasks.md).
> **Status: approved.** The user chose option A from the mock-ups on 2026-12-23.

![The Blacksmith, open in the city](./mock-ups/blacksmith.jpg)

The pictures here are mock-ups. Their city is a photo of the real game. Their numbers come
from a new game at tick 130.

## Decisions

| #  | Question | Decision |
|----|----------|----------|
| D1 | Which proposal? | A, open in the city. **Decided by the user 2026-12-23.** |
| D2 | Where do money and citizens go? | They stay in the top bar. **Decided by the user 2026-12-22**, as D4 of the last cycle. |
| D3 | What does the camera do when a panel closes? | It flies back to where it was before. If the player moved it in the meantime, it stays where they left it. |
| D4 | Does the pointer still scroll the map at the canvas edge while a panel is open? | No. The panel and the sidebar sit on those edges, so the building would drift away. Drag, wheel and keys still work. |
| D5 | What does the Adventurers screen show behind its panel? | The forest outside the north gate. Adventurers belong to no building. |
| D6 | How do the item and portrait pictures get into a panel? | As small image files, drawn once with the city's shape kit. Panels load with the app and `three` does not, so they cannot draw shapes themselves. |
| D7 | Where do the fonts come from? | From packages, served with the app. Nothing loads from another site. |
| D8 | What happens to the 2D interiors? | They go. The city behind the panel replaces their banner drawings. |
| D9 | Is there a phone layout? | Not in this cycle. The page has never had one. Panels must stay usable down to a 1024 px wide window. |

## Layout

- The page is a column: top bar, then sidebar and city side by side, then the footer. All
  three bars are deep teal. **As built, later:** charcoal since 2026-12-25, see
  [charcoal-and-campfire](../charcoal-and-campfire/plan.md).
- The city fills the whole main area and is always there. It is no longer one of the
  screens that replace each other.
- A panel floats over the right side of the city, 464 px wide. It is as tall as its content
  and scrolls inside when it runs out of room.
- If the 3D city cannot load, the panel still opens, over plain grass green.

One value in `App.vue` says which panel is open: a `BuildingID`, the roster, or none. It
replaces `active_building_id` plus `show_roster`.

## The house panel

`HousePanel.vue` is the frame every panel uses. From top to bottom:

- A roof of tiles in the color of the building's roof, with its name, its money and a close
  button. The lower edge is scalloped. The Market's edge alternates red and cream, like its
  stalls.
- A plaster wall with a timber border, which holds the content.

Roof colors are a darker version of the ones in `city/palette.ts`, so white text stays
readable on them. A test holds them to a contrast of 4.5 to 1.

| Panel | Content |
|---|---|
| Lumber Mill, Iron Mine, Blacksmith, Apothecary | A row per worker with portrait, action and progress. Then the inventory as a grid of pictures with counts. Items that have run out go into one short list below. |
| Adventurers' Guild | Claimed quests, then open ones. Fulfilled quests are folded behind a button. |
| Market | Stock with prices, the export button, then recent trades. |
| Adventurers | A card per adventurer: portrait, purse, action, quest and what they carry. |

![The Adventurers' Guild](./mock-ups/adventurers-guild.jpg)

Panels stay read-only, except for the Market's export button.

## Words and pictures

- Building names are for players: "Lumber Mill" and "Blacksmith".
- Action names become sentences: `MakeIronShield` reads "Make iron shield". The view-model
  does this in one place, `resolveTaskLabel`.
- One coin picture stands for money everywhere. The `$` and `g` go.
- `city/kit/items.ts` and `city/kit/portraits.ts` hold the shapes, as code. A page for
  developers, `icons.html`, draws them with the city's light and saves the image files. It
  is not part of the build.
- Pictures exist for every item a building can hold today. Any other item shows a sack. A
  test fails when a shape has no image file, or a file has no shape.

## Camera

- `camera-rig.ts` gets a flight: a timed move from one pose to another that eases in and
  out, and rises a little on long trips. Any wheel, drag or key ends it.
- The building sits in the middle of the free part of the canvas, left of the panel. If
  that part is narrow, the camera stands farther back until the building fits.
- With reduced motion, the camera jumps and does not fly.
- The math stays in plain `.ts` files under test, as before.

## Opening a building from the city

![The city with its signs](./mock-ups/city.jpg)

- A click on a building opens it. A drag that starts on a building only moves the map.
- Each game building has a sign with its name above the roof. A sign is a button, so it
  also works with the keyboard. Signs hide while a panel is open.
- `Escape`, the close button and "City" in the top bar all close the panel.

## Risks

- **The 3D city now draws all the time.** Before, an open building stopped it. Task 8
  measures the frame time with a panel open.
- **Signs must follow the camera without lag.** The camera tells them after each move, in
  the same frame.

## As-built deltas

- **The Market's panel has no export button and no recent trades** since 2026-12-27
  ([CQR-288](https://linear.app/cqr/issue/CQR-288)). The Market exports by itself when it has
  less than 200 gold, so the panel only says why goods disappear.
- **The Market's panel has a "Keep" field for each item** since 2026-12-27
  ([CQR-290](https://linear.app/cqr/issue/CQR-290)). It is the only panel with a control.
- **Signs that would cover each other move apart.** The Market and the Adventurers' Guild
  stand so close that their signs overlapped in a far view. The nearest sign stays and the
  ones behind it go up. `city/signs.ts` does this.
- **A press must move 6 pixels before it drags the map.** Before, any press did. The city
  can now tell a click from a drag, and a click does not end a flight.
- **The edges stay off after a flight** until the mouse has been away from them once. The
  close button is near the right edge, and closing a panel started a scroll.
- **All buildings use one camera distance**, zoom 0.45. The mock-ups had a different one for
  each, from 0.42 to 0.48. One value is simpler, and all six still fit the view.
- **The keyboard focus moves** into a panel that was opened from the city, and back to the
  sidebar row when a panel closes.
- **Smaller differences from the mock-ups:** Wren is "in the forest", not "at the Forest".
  Fulfilled quests show the newest first and name who did them. The export button has a coin.
- **Measured on the production build**, 1440 × 900, GeForce RTX 4060: a frame takes 1.4 ms
  with the Apothecary's panel open and 1.4 ms without it, at the same view. The very first
  flight had one frame of about 100 ms. No slower computer was tested.
- **The first bundle grew** from 149 kB to 203 kB (48 kB to 91 kB compressed), because the
  build puts the smallest pictures into it. `three` is still not in it.
