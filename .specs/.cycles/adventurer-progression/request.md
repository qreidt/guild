# Request: adventurer progression

|               |                                                                                                                                                 |
|---------------|-------------------------------------------------------------------------------------------------------------------------------------------------|
| **Source**    | Chat requests, 2026-12-24. No Linear issue exists yet. When one does, rename this folder to `cqr-<n>-adventurer-progression`.                    |
| **Branch**    | `feat/adventurer-progression`, cut from `main` at `3408344`.                                                                                    |
| **Type**      | Feature. The simulation, the Adventurers panel and the console.                                                                                 |
| **Reference** | Three documents made with the user: a decision list from 2026-12-23, and a world guide and a plan from 2026-12-24. The plan is in [`plan.md`](./plan.md). |

> This file records the brief **as received**. Decisions and deviations go in
> [`plan.md`](./plan.md), not here.

## The brief, in the user's words

First request, about the world guide:

> Based pm the artifact we made today, I want you to create a plan of how we can implement
> experience towards proficiencies and traits in the game. Generate a new artifact with the
> plan for me to review

The answer was a document with six steps. The user reviewed it and changed three things:

- The pace of Herbalism: level 14 in a month, instead of the suggested 17.
- What Herbalism makes an adventurer choose: nothing yet, instead of foraging at night.
- A comment on the sixth step, where adventurers buy and read books:

> Let´s leva reading out for now

That leaves five steps. Second request:

> checkout into a new branch. write the cycle details (plan, tasks) and commit. After that
> begin implementing one task at a time. After finishing each task, remember to commit

## Where adventurers stand today

Read from the code and the console on 2026-12-24, at `3408344`.

- An adventurer has 25 stat fields, and none of them ever changes. The game reads two,
  Herbalism and Perception, both in `ForageAction.ts`.
- The Adventurers panel shows no stats.
- Wren always claims the oldest open quest.
- On the ninth day the Market runs out of gold. The Apothecary cannot sell what it makes, so
  it stops posting quests. Wren fulfils the last one after 15 days and waits for the rest of
  the month. That makes 23 quests in 31 days.

## Order and gates

1. The cycle documents come first, in one commit.
2. Tasks run one at a time, each ending in one commit.
