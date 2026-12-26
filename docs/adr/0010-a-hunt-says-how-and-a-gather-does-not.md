# A hunt says how, and a gather does not

A hunt is an objective kind of its own, `hunt`, beside `gather`. Both are done when the
claimant holds enough of an item. A gather never says how they got it. A hunt does: they
followed the animal and shot it.

So a hunt has two steps that a gather lacks. `track` runs until the hunter is close to the
animal, and `shoot` is one shot. A miss leads back to `track`, and nobody gives up. The
chances for each animal are in `modules/world/hunting.ts`.

**Why not a gather with an animal as its item.** The forage step would have to look at the
item and start a hunt for some of them. The board would show a hunt and a trip for herbs as
the same work. And an Archer likes hunting, so a quest has to say that it is a hunt.

**Why two steps and not one.** They train different skills. Tracking someone knows from
following animals, and Bow from shooting. A shot also always takes 1 tick, for every animal
and at every level, so practice shows in how often it hits and never in how long it takes.

**Why no hunt can fail yet.** Rabbit, pheasant, fox and deer all run away, so the worst that
happens is another try. Quests still have three states, and ADR 0003 stands as it is. Boar,
wolf and bear fight back. They wait for combat. Then a hunter can lose, the quest goes back to
the board with its gold still set aside, and that change has to amend ADR 0003.

## Consequences

The adventurer holds the animal they are close to, in `tracked`. A shot clears it, hit or miss.
The planner reads it to choose between the two steps.

A shot is short, so it has to teach a lot in its 1 tick. Bow gets 30 where Tracking gets 10 per
tick, and the two grow about as fast.

A new animal that runs is one row in `HUNT_TABLE`, an item with a picture, and a line in the
lodge's `CUTS`.
