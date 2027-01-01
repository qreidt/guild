# Interface and controls feature

## Status

Implemented. The player controls the clock and how much of each item the Market keeps. The rest
is read-only.
Rewritten on 2026-12-23, when the buildings moved into panels over the city
([plan](../../.cycles/open-buildings-in-the-city/plan.md)).

## Goal

Give the player a readable browser interface for the city simulation and for the game
clock.

## Loading screen

The first thing on the page is three adventurers around a campfire, in cream on charcoal, with
"Loading the city…" and three stones that light up in turn. It covers the whole page, and no click or key reaches what
is behind it. It fades out when the city's first frame is drawn, or when the city cannot load.
The game starts at that moment, without a click.
With reduced motion on in the system, the stones do not light up.

It is plain HTML in `index.html`, so it shows before the scripts and the fonts arrive
([plan](../../.cycles/loading-screen/plan.md)).

## Screen structure

`Layout.vue` is a column that fills the window:

- the top bar
- the sidebar beside the main area

## Top bar

- `City` closes the open panel. It is gold while no panel is open.
- on the right, the gold of the Adventurers' Guild, the same amount as in its panel
- the date and time in the game, such as "Day 1, Month 1, Year 1" and "06:00"
- a pause button. It shows a pause icon while the game runs and a play icon while it is paused.
  Its tooltip and its name for a screen reader are "Pause" or "Resume"
- `1x`, `4x`, `6x`, `8x` and `12x`, with the current speed in cream. For a screen reader they are a group,
  "Game speed", and the current one is pressed. A reload keeps the speed

## Sidebar

`Buildings` lists every building of the city with a picture. `People` has one row,
`Adventurers`. A row opens its panel and takes the color of that panel's roof.

Below them, `Start over` begins a new game. It asks first, in a dialog where `Keep playing` has the
focus. `Escape` closes the dialog and leaves an open panel open.

## Saving

The game saves itself every 10 seconds and when the page is hidden or closed. After a reload it goes
on from there, and runs even if it was paused. No time passes while the page is closed.

A message in the lower left of the city says when a saved game could not be read and a new one
started, or when the browser does not store the game.

## Main area

The 3D city fills the main area and is always there. `App.vue` keeps one value,
`open_panel`: a `BuildingID`, the roster, or nothing. While it is set, `OpenPanel.vue`
shows that panel over the right side of the city.

If the 3D city cannot load, the main area is black and says "The city could not load.", with a
`Try again` button that reloads the page. The panels still open.

### Panels

`HousePanel.vue` is the frame of every panel: a tiled roof with the name, the money and a
close button, over a plaster wall. The wall scrolls when the content does not fit.

| Panel | Content |
|---|---|
| Lumber Mill, Iron Mine, Blacksmith, Apothecary, Hunter's Lodge | A row per worker with portrait, action and progress, then the inventory. Items that ran out are in a short list below |
| Adventurers' Guild | Claimed quests, then open ones, and how much of each reward the guild keeps. A button unfolds the fulfilled ones, newest first |
| Market | Every item it has ever held, with its count, a "Keep" field and its price, then one line that says why goods disappear. A warning on top when the Market has less than 200 gold and nothing above the kept amounts |
| Adventurers | A row per adventurer with portrait, name, rank, class, location, action and progress. A click on a row unfolds the rest: money, traits, skills, attributes, quest and what they carry. A skill or an attribute shows once it has earned something |

In the Adventurers panel everyone starts folded, and at most one adventurer is open. A click on
another row folds the open one, and a click on the open one folds it again. The open one stays
open while the game runs, until the panel closes. Rows are buttons, so the keyboard reaches them.

All of them read one view-model from `src/modules/environment-view/`. The composables in
`useEnvironmentView.ts` make it reactive, once per tick. Only the "Keep" fields change the
game.

### The "Keep" fields

Each one takes a whole number from 0 up. Anything else goes back to the last amount.

- `Enter`, the up and down arrows, and leaving the field set the amount. Typing alone does not,
  because the Market may export between two digits.
- `Escape` takes back what is typed. Pressed again, it closes the panel.
- The wheel scrolls the panel and leaves the amount alone.
- Keys typed in a field do not move the camera.

### Opening and closing

- To open a panel, click its row in the sidebar, the building, or the sign above it. A drag
  that starts on a building only moves the map.
- The camera flies to the building and stops with it in the free part of the view.
- To close it, use the close button, `Escape`, or `City`. The camera flies back to where it
  was, unless the player moved it since.
- The signs are buttons, so the keyboard reaches them. They hide while a panel is open.

### City camera

The controls work while the pointer is over the 3D city:

| Input | Effect |
|---|---|
| Mouse wheel | Zoom |
| Left button drag, or one-finger drag | Move the map |
| Pointer within 50 px of an edge | Move that way |
| `W` `A` `S` `D`, or the arrow keys | Move the map |
| `Q` and `E` | Rotate |

The camera stops before the edge of the map. The edges do not scroll while a panel is open.
The wheel, a drag and the keys end a flight. A white ring follows the mouse and widens
around a game building.

With reduced motion on in the system, the camera jumps and does not fly. Smoke, walkers,
water, the ring's pulse and the panel's entrance stop too.

## For testing

`/guild/?traits=Proud,Patient` gives the first adventurer, Wren, these traits. With a typo they keep
their own traits, and the browser console says what was wrong.
The traits are saved with the game, so they stay until you start over.

## Visual style

- Tailwind utility classes define most styling. The colors and fonts are in `src/style.css`
- the loading screen repeats four of those colors in `index.html`: `shell`, `shell-ink`,
  `shell-ink-soft` and `gold`. Change them in both places
- the page frame is charcoal, and the panels are plaster and timber, like the city's houses
- the game's icon is the campfire, `src/assets/icons/PartyCampfire.svg`. The loading screen has a
  copy of it. The browser tab shows the fire alone, because the faces blur at that size
- `src/assets/icons/` holds 16 more one-color icons. Nothing uses them yet, except that the tab
  copies `CampfireSmall.svg`. They take the text color around them
- headings use Baloo 2 and text uses Nunito, both from npm packages
- pictures come from the city's own shapes, as image files in `src/assets/pictures/`

## Limitations

- there is no onboarding or explanation of what buildings do
- the player cannot recruit, equip or direct adventurers
- the player cannot build, upgrade or reassign workers
- there is no phone layout. The page works down to a window 1024 px wide

## Related

- [environment-interfaces/2d-vs-3d-decision.md](../environment-interfaces/2d-vs-3d-decision.md): the first comparison of 2D and 3D, and what replaced it
- [city-market/README.md](../city-market/README.md): the Market panel
- [console-harness/README.md](../console-harness/README.md): the terminal alternative to this interface
