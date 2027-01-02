# Guild

The game is about **adventurers interacting with the city** — that is the subject,
and the reason the project is named Guild. The city simulation (buildings, workers,
goods, market) exists to give adventurers something to interact with.

One context — everything in `src/` shares this language.

## Language

### Work

**Quest**:
A unit of work a building posts publicly for an adventurer to claim and fulfil in
exchange for a reward. Authored by one party, carried out by another.
_Avoid_: Task, Mission, Request, Contract, Commission, Job

**Objective**:
The condition that decides whether a quest is fulfilled — what must be true of the
world for it to count as done.
_Avoid_: Goal, requirement, win condition

**Post**:
To put a quest on the board. Only a building posts.
_Avoid_: Create, publish, issue, list

**Claim**:
To take sole ownership of an open quest. Only an adventurer claims, and a quest
admits one claimant.
_Avoid_: Accept, take, assign, pick up

**Fulfil**:
To satisfy a claimed quest's objective and settle it — the terminal event in a
quest's life.
_Avoid_: Complete, finish, close, resolve

**Reward**:
What the poster gives up for a quest to be fulfilled. Committed when the quest is
posted, not when it is fulfilled — so a posted quest is always a funded one.
_Avoid_: Payment, fee, bounty, payout

**Cut**:
The part of a reward that the Adventurers' Guild keeps when a quest is fulfilled. The
adventurer gets the rest.
_Avoid_: Fee, tax, commission, share

**Gather**:
An objective satisfied by holding a quantity of an item. Says what must be true at
the end, never how it was achieved.
_Avoid_: Fetch, retrieve, supply

**Forage**:
The act of searching a location, with an uncertain outcome — one way of satisfying
a gather objective. How hard something is to forage is a property of looking
*here* for *this*, not of the item itself.
_Avoid_: Harvest, pick, farm, grind

**Shift**:
One forage action: a span of searching with a fixed maximum length. It ends when the
time is up, or earlier when the gather objective it serves is satisfied.
_Avoid_: Session, attempt, run, cycle

**Hunt**:
An objective satisfied by holding a number of one kind of animal. Unlike a gather, it says
how: the hunter tracks the animal and shoots it.
_Avoid_: Chase, kill quest, bounty

**Try**:
Tracking an animal until the hunter is close, and then one shot. A miss leads to another
try, and a hunt goes on until one works.
_Avoid_: Attempt, encounter, round

**Prey**:
An animal that a hunt asks for. A hunter brings it back whole.
_Avoid_: Game, target, monster, beast

**Deliver**:
To hand a satisfied objective's goods to the poster. Inseparable from fulfilling:
the goods and the reward change hands in the same event, so neither happens
without the other.
_Avoid_: Hand in, turn in, submit, drop off

**Travel**:
To move from one location to another, taking time. A cost read from a table, never
measured off the 3D map.
_Avoid_: Walk, move, go, journey

**Action**:
A unit of work a worker or an adventurer performs over a number of ticks. Never
posted, never claimed. The action of a worker stays inside its building.
_Avoid_: Task, job

**Finished**:
The state of an action whose work is over. A finished action is shown once more, at
full progress, beside the next action. Actions finish; quests are fulfilled.
_Avoid_: Completed, done

**Next action**:
The action a worker or an adventurer takes up the moment the previous one finishes.
It has received no work yet. Visible only beside a finished action.
_Avoid_: Queued, pending, upcoming

**Hand-off**:
The moment a finished action gives way to the next action. For one tick, a worker or
an adventurer shows both.
_Avoid_: Transition, switch, swap

### Time

**Night**:
The dark hours, from 19:30 to 05:30. Adventurers who are in town sleep then.
_Avoid_: Evening, dark, off-hours

**Closed**:
A building outside its working hours, from 18:00 to 06:00. It does nothing, and its workers are
home for the night. The Market never closes.
_Avoid_: Night (a building closes before dark), shut, paused, idle

**Sleep**:
What an adventurer does in town until the night ends. It teaches nothing. A worker does not
sleep: their building is closed.
_Avoid_: Rest, camp, wait

**Late**:
Someone who comes home after dark, because they finished their shift first.
_Avoid_: Delayed, lost, overdue

### Production

**Baseline**:
How many of a product a building keeps for itself. It never sells them.
_Avoid_: Target, minimum, desired amount, quota

**Surplus**:
What a building has of its products above their baselines. All of it may be sold.
_Avoid_: Excess, overstock, leftovers

**Reserve**:
How much of an item an export leaves in the Market. The player sets it. Buyers in the city can
still take from it. The Market's panel calls it "Keep".
_Avoid_: Baseline (a building never sells its baseline), minimum, kept amount

**Round**:
One of each product, made above the baselines. The next round starts when every product
has its one.
_Avoid_: Batch, cycle, set

### People

**Worker**:
Anonymous labour belonging to a building. Has no identity, no skills, and no
existence outside the building that owns it; performs actions.
_Avoid_: Employee, staff, citizen

**Adventurer**:
A named, persistent individual with rank, class, skills, attributes, traits, money,
and an inventory. Belongs to no building; chooses their own work.
_Avoid_: Hero, mercenary, unit

### Progression

**Experience**:
What a finished action teaches an adventurer, by the ticks it took. It belongs to one
skill or one attribute, and it never goes down.
_Avoid_: XP, points

**Level**:
How far a skill or an attribute has come, from 0 to 100. Worked out from its
experience. An adventurer as a whole has a rank, and no level.
_Avoid_: Grade, tier, rank

**Skill**:
Something an adventurer gets better at by practice, such as Herbalism. The code calls
it a proficiency.
_Avoid_: Ability, talent, craft

**Attribute**:
What someone's body or mind is capable of, such as Perception or Wisdom. It grows with
their work, like a skill.
_Avoid_: Stat, characteristic

**Trait**:
A side of someone's character, such as Proud or Patient. Everyone has two or three, for
life. A trait changes what they choose to do, never how much they learn from it.
_Avoid_: Perk, quirk, personality

### Places

**Building**:
A structure in the city that owns an inventory and money, and may own workers.
_Avoid_: Facility, site, plot

**Adventurers' Guild**:
The building where quests are posted and adventurers are registered. Owns neither
the quests nor the adventurers — it is where they meet. It earns a cut of every reward.
_Avoid_: Guild (ambiguous with the game itself), guild hall, lodge (that is the Hunter's Lodge)

**Hunter's Lodge**:
The building that posts hunts, cuts up the prey and sells what it gives. Its workers are called
hunters and never hunt. Adventurers do. "Lodge" alone means this building, never the
Adventurers' Guild.
_Avoid_: Butcher, hunting guild, camp

**Workshop**:
A building that buys materials on the Market, makes its products in rounds and sells the
surplus. The Tannery and the Fletcher are workshops.
_Avoid_: Factory, crafter, shop (nobody buys from it directly)

**Tannery**:
The workshop that tans pelts into leather and makes armor from it. Its worker is a tanner.
_Avoid_: Leatherworker, furrier

**Fletcher**:
The workshop that makes arrows and bows. Its one worker is called a fletcher too. "The
Fletcher" always means the building.
_Avoid_: Bowyer, archery shop

**Location**:
A named place someone can be, and travel between. Says nothing about danger or
what lives there. The town is a location.
_Avoid_: Place, area, region, map

**Zone**:
_Reserved, not yet modelled._ A dangerous area with inhabitants and encounters.
Every zone is a location; not every location is a zone — the town never will be.
