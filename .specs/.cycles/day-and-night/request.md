# Request: day and night

|            |                                                                        |
|------------|------------------------------------------------------------------------|
| **Source** | The user, in chat, on 2026-12-27. No Linear issue yet                  |
| **Branch** | `t3/day-night-cycle`, cut from `main` at `a0e6be7`                     |
| **Type**   | Feature. The simulation, the look of the city and the speeds           |

> This file records the brief **as received**. Decisions and deviations go in
> [`plan.md`](./plan.md), not here.

## The brief, in the user's words

> I need to implement the day and night cycle. Both visually and as a way that stops the
> adventurers and workers. Start by writing a plan and tasks.md. After you are done querying me,
> generate an artifact

## What the user decided

All on 2026-12-27. Words in quotes are theirs.

| Subject | Decision |
|---------|----------|
| Who stops | "Everyone. Workers stop earlier as adventurers still have to get back (or not)" |
| Night in the forest | "Walk home before dark" |
| Home by dark | "Anyone can be late". They finish the shift they are in and then walk, so some arrive after dark and sleep later. Nobody camps |
| Night | "19:30 to 05:30" |
| Speed at night | It stays as the player set it |
| Look | B of the three pictures: dark, lit by lamps |
| Balance | Accept that the city does about half as much. Tune later, by playing |
| Speeds | "I'm more worried with the light flicker. add speed options for 4x and 8x. Maybe I will remove 6x and 12x but I will validate it first" |

## Where it stood

Read from the code on 2026-12-27, at `a0e6be7`.

- `GameController.isNight()` returned `false`, always. Its real body was a comment: 20:00 to 05:00.
- The five actions of the Lumber Mill and the Iron Mine, and tracking, asked it before every tick.
  Foraging did too, but someone with Herbalism 3 could go on in the dark at half the chance.
- The Blacksmith, the Apothecary and the Hunter's Lodge never asked. Neither did travelling,
  shooting or delivering.
- The city had one light, the same at every hour.
