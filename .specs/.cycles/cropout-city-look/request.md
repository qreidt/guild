# Request: give the 3D city the Cropout look

|              |                                                                                                                                   |
|--------------|-----------------------------------------------------------------------------------------------------------------------------------|
| **Source**   | Chat request, 2026-12-22. No Linear issue exists yet. When one does, rename this folder to `cqr-<n>-cropout-city-look`.              |
| **Branch**   | `feat/cropout-city-look`, cut from `main` at `8bc4f8b`.                                                                             |
| **Type**     | Feature. Visuals and camera only. No engine change.                                                                               |
| **Reference** | Epic's Cropout sample project for Unreal Engine 5: [project page](https://www.unrealengine.com/en-US/blog/cropout-casual-rts-game-sample-project), [Fab listing](https://www.fab.com/listings/bd733d81-7c29-44fe-b53f-65b14d06a9e2). |

> This file records the brief **as received**. Decisions and deviations go in
> [`plan.md`](./plan.md), not here.

## The brief, in the user's words

> I want the game to have the same visual as the example I gave you (It will be ported to
> UE 5 using the same example later anyway) so I need you to implement the same feel and
> visuals into the 3d city of the game. Start by using the same camera setup.
>
> So Here is what I want you to do:
>
> * checkout into a new branch
> * start a cycle with a request.md, plan.md and tasks.md
> * generate an artifact with the plan with visual examples.
> * After I approve the plan from the artifact, implement each task from the plan one at a
>   time and commiting after finishing

"The example" is Cropout. The session compared its look with the city view first.

## Where the city view stands today

Read from the running game on 2026-12-22, at `8bc4f8b`.

- The camera is fixed at `[30, 35, 27]` with a 52 degree field of view. The player cannot
  move it.
- No shadows are drawn. `CityGlobalView3D.vue` sets the sun's `castShadow` in
  `onMounted()`, but in the live scene the light still has `castShadow: false` and the
  default shadow camera. The sun also sits almost behind the camera, so with shadows forced
  on, most of them fall out of sight.
- The debug grid is on (`SHOW_GRID = true`).
- Buildings are boxes under four-sided cones. Fields, roads and sea are flat rectangles.
- The scene holds 750 separate meshes.

## What Cropout does

From the project's published screenshots, and from three public code ports of its player
Blueprint that agree on every camera number.

- A long-lens camera on a boom. It zooms, pans, drags, rotates and scrolls at the screen
  edge.
- Side light with long shadows, teal grass, turquoise water, an island with a sandy rim.
- Oversized, slightly crooked shapes: thick beams, fat roof tiles, bevelled stone.
- Dirt patches with ragged edges under every building and field. Grass tufts, white
  flowers, drifting cloud shadows.
- Crops that show their growth stage. Villagers who walk and carry crates.
- A white ring that follows the cursor and widens around what it targets.

## Order and gates

1. Task 1 is the camera.
2. Work starts only after the user approves the plan.
3. Tasks run one at a time, each ending in one commit.
