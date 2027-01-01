# Only a finished action teaches, and the game stores experience

An adventurer gains experience in one place: at the end of `handleTick`, in the tick
their action finishes. The action says in its `teaches` field what one tick of it is
worth, and the adventurer gets that for every tick they worked. Handing in a quest
gives nothing on top, and nothing else gives experience.

The game stores that experience and never a level. `Adventurer.experience` holds one
number per skill and attribute. `levelFor` in `modules/progression/experience.ts`
turns it into a level whenever something asks.

**Why finished actions.** The obvious alternative is a fixed amount per quest. It
would teach the same for four Sulfur as for 21 Kelp, although the Kelp takes almost
twice as long to find. Time worked treats them alike, and there is one place to look
when a number seems wrong.

**Why the ticks worked, and not `total_ticks`.** A forage shift ends early when the
quest has enough, so `total_ticks` would count time nobody worked. The early end also
sets `ticks_remaining` to 0, so the difference between the two says nothing. The
action counts its own `ticks_worked`.

**Why no stored level.** A stored level is a second number that can disagree with the
first. One constant, `LEVEL_COST`, sets the pace for everything. After a change to it,
every level is right at once and nobody loses what they have learned. A save file will
need the experience and nothing more.

## Consequences

A new action teaches nothing until it sets `teaches`, and nothing reports that. The
adventurer works and no bar moves.

Sleep teaches nothing. A shift no longer waits out the night: whoever is in one finishes it
and walks home (ADR 0012).

Work that is dropped halfway teaches nothing. Today that only happens after an error.

Traits never change what an action teaches. They change which work somebody picks, and
only through that what they learn.

The next action is picked in the tick in which the current one finishes (ADR 0007). The
teaching stays in front of that pick, because the pick reads the levels. It runs once per
finished action, because that action leaves its place in the same tick.
