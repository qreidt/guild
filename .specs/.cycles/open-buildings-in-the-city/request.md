# Request: open the buildings in the city

|               |                                                                                                                                        |
|---------------|----------------------------------------------------------------------------------------------------------------------------------------|
| **Source**    | Chat requests, 2026-12-23. No Linear issue exists yet. When one does, rename this folder to `cqr-<n>-open-buildings-in-the-city`.       |
| **Branch**    | `feat/open-buildings-in-the-city`, cut from `main` at `05822d5`.                                                                       |
| **Type**      | Feature. Interface and camera. No change to the simulation.                                                                            |
| **Reference** | The mock-ups in [`mock-ups/`](./mock-ups/), and the look set by [cropout-city-look](../cropout-city-look/plan.md).                      |

> This file records the brief **as received**. Decisions and deviations go in
> [`plan.md`](./plan.md), not here.

## The brief, in the user's words

First request:

> After the merge from PR #10, the buildings screens look like out of place. Generate an
> artifact with some proposed changes for me

The answer was an artifact with two proposals for the building screens:

- **A. Open in the city.** The camera flies to the building, and its details open in a
  panel shaped like a house. The city stays in view.
- **B. Full page.** The same page as today, with a picture of the building on top and its
  roof color in the title.

Second request:

> build option A.
> Start by checking out into a new branch from main.
> Write the cycle with a request, plan and tasks and commit.
> Then start implementing one task at a time. Remember to commit after finishing each task

## Where the building screens stand today

Read from the running game on 2026-12-23, at `05822d5`.

![The Blacksmith today](./mock-ups/today.jpg)

- The city is warm and chunky. The building screens are dark slate dashboards from before
  the new look.
- Opening a building removes the city from the page. Closing it builds the city again, at
  the start position of the camera.
- Each screen has an accent color that does not match its roof. The Apothecary is the only
  exception.
- The sidebar shows `LumberMill` and `BlackSmith`. Workers show `MakeIronShield`.
- Money is `$ 500` in the top bar and `100 g` on a building.
- A click on a building in the city does nothing.

## Order and gates

1. The cycle documents come first, in one commit.
2. Tasks run one at a time, each ending in one commit.
