# The building and the adventurer decide about the night, not each action

Everyone stops at night. A building looks at the hour once per tick, at the top of
`handleTick`, and does nothing while it is closed. An adventurer looks at the hour when they
pick their next action. An action never asks what time it is before it goes on. The hours are
in `modules/calendar/day.ts`.

**Why not each action.** Until now an action could answer `shouldTick()`, and five actions of
the Lumber Mill and the Iron Mine used it to wait for the morning. Every new action would have
to remember the rule. One that forgot would work all night, and nothing would report it. A
building has one door, so the rule fits there.

**Why adventurers are only asked when they are free.** They finish the shift they are in, so
someone can be late. The player asked for that. A check on every tick would call them home in
the middle of a shift, and what they had found by then would need a rule of its own.

**Why the tick is passed down to the buildings.** `Building.ts` cannot import the
`GameController`. The controller builds the city and the city its buildings, so the class would
not exist yet when a building extends it. `GameController` gives the tick to `City`, and `City`
to each building.

## Consequences

Work that is half done at 18:00 keeps its progress and goes on at 06:00. A sale can start in the
afternoon and end the next morning.

A closed building posts no quests, so none appear at night. The Market is no workplace. It
exports at any hour.

Everyone works half the day, so the economy makes about half of what it made before. The
numbers are in `.specs/.cycles/day-and-night/plan.md`.

Sleep is an action like any other, and teaches nothing (ADR 0008).

The dark still changes one thing inside an action: it halves the chance to find an herb or an
animal. That is a chance and not a stop. It only touches the end of a late shift.

Work that belongs to the night, such as an herb that only blooms then, needs a new rule here:
someone who stays up.
