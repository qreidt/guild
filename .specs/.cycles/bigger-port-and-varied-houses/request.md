# Request: a bigger port and houses that differ

|            |                                                                                                                                        |
|------------|----------------------------------------------------------------------------------------------------------------------------------------|
| **Source** | Chat request, 2026-12-25. No Linear issue exists yet. When one does, rename this folder to `cqr-<n>-bigger-port-and-varied-houses`.     |
| **Branch** | `feat/bigger-port-and-varied-houses`, cut from `main` at `bbe43b9`.                                                                    |
| **Type**   | Look only. No change to the simulation.                                                                                                |

> This file records the brief **as received**. Decisions and deviations go in
> [`plan.md`](./plan.md), not here.

## The brief, in the user's words

> Now that we have some free space, I want you to add a bigger port here
>
> Also, I need you to random up a bit the looks in the houses in the city. Right now they all
> look the same. Introduce a few different roof/wall colors, some different house meshes.
> Start by checking out into a new branch, then commiting the current change in the location of
> the adventurers guild. Then write the cycle with the plan and tasks markdown files. After that
> is done, use them to generate for me an artifact with the plan containing the changes and how
> the result will visually look.

"Here" is a red outline on a screenshot of the city. It covers the open lawn south of the
Market, the beach below it and a strip of sea. In world units that is about `x` 9 to 23.5 and
`z` 0 to 20.

![The place, as it is today](./visual-plan/stills/today.jpg)

## The free space

The Adventurers' Guild stood at `[3, 4]`, on that lawn. The user moved it to `[-6, -2]`, inside
the north gate. That move is the first commit on this branch, `c2d457d`.
