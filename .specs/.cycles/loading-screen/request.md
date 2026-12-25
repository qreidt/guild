# Request: a loading screen until the city is drawn

|            |                                                                                                                      |
|------------|----------------------------------------------------------------------------------------------------------------------|
| **Source** | Chat request, 2026-12-25. No Linear issue exists yet. When one does, rename this folder to `cqr-<n>-loading-screen`. |
| **Branch** | `t3/fix-initial-loading-screen`, cut from `main` at `c06be37`.                                                       |
| **Type**   | Fix. The first seconds of the page only. No change to the simulation or to the look of the city.                     |

> This file records the brief **as received**. Decisions and deviations go in
> [`plan.md`](./plan.md), not here.

## The brief, in the user's words

First request:

> On first load, the game is showing a green screen before loading the map.
> I need you to plan for me a way for us to solve this issue.
> Minimum resolution would be to make the entire main container black before the map is
> available.
> Ideal resolution would be to introduce a loading state before anything is ready

The answer was the plan in this folder. Second request, with a comment on each open choice:

> commit the cycle. then start implementing one task at a time. remember to commit after
> finishing each task

- On covering the whole page or only the map area: "Agreed. Cover the whole page".
- On teal or black: "Let's leave the color choices for a redesing".

## What the page shows today

Recorded from the production build on 2026-12-25, at `c06be37`.

![The page while the city loads](./mock-ups/today.jpg)

1. A white page, until the first script and the stylesheet arrive.
2. The bars around a green main area. The pictures and fonts pop in one after another.
3. The city, all at once.

When the city cannot load, step 2 never ends. The panels still open, but nothing says what
went wrong.
