# Plan: charcoal and the campfire

![A new game in the new colors](./mock-ups/now.jpg)

![The loading screen](./mock-ups/loading.jpg)

## Colors

Only the page frame changes. Plaster, timber, gold, the roofs and the city stay.

| Token | Before | Now |
|---|---|---|
| `shell` | `#0b3b41` | `#302d2a` |
| `shell-deep` | `#072c31` | `#1f1c1a` |
| `shell-light` | `#1b626a` | `#5b5753` |
| `shell-ink` | `#f1fbf7` | `#fef9f1` |
| `shell-ink-soft` | `#a9d3cd` | `#d1c9bc` |

Text on the frame has a contrast of 6.8 or more. The open row of the sidebar has white text,
because cream reaches only 4.47 on the Lumber Mill's roof and 4.48 on the Iron Mine's. White
reaches 4.68 and 4.7.

The shadow of a panel was teal. It is now a warm dark brown.

## Icon

| Where | Picture |
|---|---|
| Loading screen | A copy of `src/assets/icons/PartyCampfire.svg` inside `index.html`, so it shows before anything else has loaded |
| Browser tab | `public/favicon.svg`, the fire alone. Three faces blur at 16 px |

`src/assets/icons/` holds 17 icons, all drawn for this game. Each has one color, `currentColor`,
and its own mask id, so several can be on one page.

## Not in this cycle

- The black behind the city while it loads.
- The outline that shows the keyboard focus. It is hard to see on a plaster wall.
