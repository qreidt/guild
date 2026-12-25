# Plan: a loading screen until the city is drawn

> Implements [`request.md`](./request.md). Tasks are in [`tasks.md`](./tasks.md).
> **Status: implemented** on 2026-12-25, on branch `t3/fix-initial-loading-screen`. The user
> approved the plan and decided D1 and D2 the same day. What came on top is in
> [As-built deltas](#as-built-deltas).

![The loading screen](./mock-ups/loading.jpg)

The pictures and numbers here come from a throwaway prototype of this plan, built from
`c06be37`.

## Why the page is green

- `Layout.vue:12` paints the main area with `bg-grass`. The last city cycle picked that green
  for a city that cannot load.
- The city is a file of its own, 258 kB compressed, and it loads after the page. The browser
  then has to run it, build the scene and draw it.
- The canvas is see-through until its first frame, so the green stays until the very end.

| Visit | Today: white until | Today: green until | Plan: loading screen from | Plan: city from |
|---|---|---|---|---|
| Full speed, first visit | 0.2 s | 1.8 s | 0.1 s | 1.8 s |
| Fast 4G, computer 4 times slower | 0.8 s | 5.1 s | 0.5 s | 5.1 s |
| Slow 4G | 1.9 s | 6.7 s | 1.3 s | 6.6 s |

Measured on the production build in headless Chrome, 1440 × 900, GeForce RTX 4060. One to
three runs per row, without one where the local server sent the city file 2 s late. On a
repeat visit at full speed the green lasts until 0.9 s.

## Decisions

| #  | Question | Proposal | Alternative |
|----|----------|----------|-------------|
| D1 | What does the loading screen cover? | The whole page. **Decided by the user 2026-12-25.** At full speed the browser is busy for 91 to 97% of the green time, so a click on the sidebar waits anyway. It also hides the pictures and fonts that pop in. | Only the main area. The bars show earlier, and on slow 4G the sidebar would work while the city downloads. The white page before the bars stays. |
| D2 | Which color? | Color choices wait for a redesign. **Decided by the user 2026-12-25.** Until then the screen has the dark teal of the bars, so they do not change color when it fades, and the main area behind the city is black. | Black for both. One value in `index.html`. |
| D3 | When does the screen leave? | When the city's first frame is drawn, or when the city fails to load. | None. The two obvious signals come too early, see below. |
| D4 | What if the city cannot load? | The main area says "The city could not load." with a "Try again" button that reloads the page. The panels keep working. | Plain black, with no message. |

> **As built, later:** the redesign of D2 came on the same day. The screen is charcoal and shows a
> campfire, see [charcoal-and-campfire](../charcoal-and-campfire/plan.md). The main area is still
> black.

![The city could not load](./mock-ups/could-not-load.jpg)

## What changes

| File | Change |
|---|---|
| `index.html` | The loading screen, as plain HTML with its own CSS, after `#app`. `#app` starts `inert`, so the keyboard cannot reach the page behind it. |
| `src/App.vue` | Shows `CityStage` in place of the city. When the stage says `settled`, it fades the loading screen out over 0.4 s, removes it, and takes `inert` off `#app`. |
| `src/components/environment/CityStage.vue` | New, about 50 lines. Loads the city file, which `App.vue` does today. Says `settled` when the city is drawn or has failed, and shows the message of D4. |
| `src/components/environment/views/CityGlobalView3D.vue` | A new event, `drawn`, from the first `@render` of `TresCanvas`. |
| `src/Layout.vue`, `src/style.css` | `bg-grass` becomes `bg-black`. `--color-grass` goes, because nothing else uses it. |

`three` stays in the city file and out of the first bundle.

## What the prototype taught

- **Vue's `loadingComponent` leaves too early.** It goes when the city file has run. That is
  1.2 s before the city shows at full speed, and 1.7 s on the slow computer.
- **`@ready` of `TresCanvas` is too early as well**, by 0.7 s at full speed. It fires before
  the first frame is drawn. `@render` fires after it.
- **Only `opacity` may change on the loading screen.** The browser can keep that going while
  the page is busy. Three stones light up in turn, about three changes a second. A bar that
  moved at 60 frames a second made the city 0.15 s later on the slow computer.
- **`CityStage` must stop the error it catches**, by returning `false`, and log it itself.
  Otherwise Vue throws it again on the dev server and the message never shows.
- **The CSS of the loading screen stays inside `index.html`.** On the dev server the
  stylesheet arrives with the scripts, so the screen would show without any style at first.

The prototype passed `vue-tsc`, all 105 tests and the build. With the city file blocked, and
with WebGL off, the message showed on the dev server and in the build, and a panel still
opened. The `Tab` key reached no hidden button, and nothing blinked under reduced motion.

## Out of scope

The wait itself. The city takes as long as it does today. Making it shorter means changing how
the city file loads and builds its shapes, which is a cycle of its own.

## As-built deltas

The decisions are built as written. The finished build, next to the one from before this
cycle and measured the same way:

| Visit | First thing on the page | City drawn |
|---|---|---|
| Full speed, first visit | 0.3 s before, 0.1 s now | 1.8 s, no change |
| Fast 4G, computer 4 times slower | 0.8 s before, 0.5 s now | 5.2 s, no change |
| Slow 4G | 1.9 s before, 1.3 s now | 6.6 s, no change |

- **The fade starts unevenly.** It stands almost still for its first 0.1 s, because the
  graphics card is still busy with the city's first frame. Then it runs smoothly. To hide
  that, the loading screen would have to stay longer.
- **An error after the first frame goes on as before.** `CityStage` only catches errors until
  the city is drawn, so a bug during play does not replace the city with the message.
- **If the game's own script cannot load, the loading screen stays.** The page used to stay
  blank then. To tell the player, `index.html` would need a script of its own.
- **In a background tab the loading screen waits**, because the browser draws no frames there.
  At full speed it leaves about 2 s after the player switches to the tab.
- **All checks ran in Chrome only.**
