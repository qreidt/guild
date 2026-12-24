# Plan: adventurer progression

> Implements [`request.md`](./request.md). Tasks are in [`tasks.md`](./tasks.md).
> **Status: implemented** on 2026-12-24. The user reviewed this plan as a document the same
> day, changed two answers, left reading out and asked for the build. What came out
> differently is in [As-built deltas](#as-built-deltas).

Adventurers learn from their work. Skills, which the code calls proficiencies, and
attributes earn experience when an action finishes. Personality traits earn none. They pick
the quests, and that will decide what someone learns once there is more to do than foraging.

The numbers here come from a throwaway copy of the game, run for 31 days (1,488 ticks) at
the default seed.

## Decisions

In a row that names nobody, the plan suggested the answer and the user left it as it was in
the review of 2026-12-24.

| #  | Question | Decision |
|----|----------|----------|
| D1 | Where does experience come from? | From finishing an action, by the time it took. Handing in a quest gives none. There is no overall level and there are no points to spend. **Decided by the user 2026-12-23.** |
| D2 | What is the scale? | 0 to 100 for every skill and attribute. A new adventurer has 0 in all of them. |
| D3 | How fast does Herbalism grow? | Level 14 in a month. **Decided by the user 2026-12-24.** |
| D4 | What does Herbalism make them choose? | Nothing yet. **Decided by the user 2026-12-24.** The old night rule in `ForageAction.ts` stays as it is, and night is still off. |
| D5 | Do they read? | Not in this cycle. **Decided by the user 2026-12-24.** |
| D6 | Which attributes grow from today's work? | Perception, because it already helps to find herbs, and Wisdom, which any work teaches. Wisdom's number does nothing until there is danger or camping. |
| D7 | How many traits does someone have? | Two or three. The five opposites are rarer than the other seven. Nobody has both sides of a pair, **decided by the user 2026-12-23**. |
| D8 | Do traits change? | No. They stay the same for life. |
| D9 | What keeps the Market from running out of gold? | It exports by itself. **Decided by the user 2026-12-23.** It does so when it has less than 200g. |

## What one adventurer repeats

1. They look at the board. Their traits score every open quest, and the best score wins.
2. They travel, forage and deliver, as today.
3. Each action teaches when it finishes, by the ticks it took.
4. A higher Herbalism or Perception finds herbs more often, so the next quest is shorter.

## What each action teaches

| Experience per tick | Herbalism | Perception | Wisdom |
|---------------------|-----------|------------|--------|
| Forage              | 10        | 2          | 1      |
| Travel or deliver   | 0         | 0          | 1      |
| Wait                | 0         | 0          | 0      |

A full forage shift takes six ticks and gives 60 Herbalism. A shift that ends early gives
less. These are first guesses, to be tuned by playing.

## Levels

Level `n` takes 50 × n × n experience in total. Level 1 needs 50, level 10 needs 5,000 and
level 100 needs 500,000. That 50 is the one number that sets the pace.

The game stores the experience and works the level out from it. So a new pace moves every
level at once, and nobody loses what they have learned.

| After   | Herbalism |
|---------|-----------|
| 1 day   | 2         |
| 3 days  | 4         |
| 7 days  | 6         |
| 14 days | 9         |
| 31 days | 14        |

Level 100 comes after about 24 hours of play. After a month, Perception is 6 and Wisdom
is 5.

## Finding herbs

Each Herbalism level adds 0.35 points to the chance of finding an herb, and each Perception
level adds 0.1. Today they add 2 points and 1 point, which would reach the 95% limit at
Herbalism 18 for the easiest herb.

With the smaller bonuses, Herbalism 100 comes with about Perception 43. The two raise the
chance to find Sulfur, the hardest herb the Apothecary asks for, from 20% to 59%. A month
then brings 69 fulfilled quests instead of 47.

Skill is still added to the chance and never multiplied with it. A beginner is slow, not
unable.

## Traits

Six pairs of opposites. Nobody has both sides of one.

| Common                | Opposite                 |
|-----------------------|--------------------------|
| Curious               | Traditional, rare        |
| Restless              | Patient, common as well  |
| Proud                 | Humble, rare             |
| Disciplined           | Undisciplined, rare      |
| Protective            | Selfish, rare            |
| Loner                 | Extrovert, rare          |

A rare trait comes up a third as often as a common one. The roll uses its own random
numbers, so foraging luck stays the same. At the default seed, Wren is Loner, Traditional
and Restless.

A trait never changes how much an action teaches. It changes what someone does. Five of them
choose quests in this cycle:

| Trait       | What it looks for              | A month with it                       |
|-------------|--------------------------------|---------------------------------------|
| Proud       | The hardest herb to find       | 17 Sulfur quests instead of 6         |
| Humble      | The easiest herb to find       | 3 Sulfur quests instead of 6          |
| Patient     | The longest quest              | 17 Kelp quests instead of 6           |
| Selfish     | The best pay for the time      | 12 Pine Resin quests instead of 7     |
| Traditional | What they have done most often | 18 Carrageen Moss quests instead of 7 |

Each trait scores every open quest from 0 to 1. The scores add up, the highest wins, and the
oldest quest wins a tie. Every ten quests posted later add 1 more, so nothing waits forever.
Someone without any of the five claims the oldest quest, as today.

The waiting rule matters while Wren works alone. Without it, a Proud Wren takes 51 Sulfur
quests out of 53. With it, no single trait leaves a quest waiting more than ten days. The
most one-sided mix, Humble with Patient and Traditional, still leaves one for three weeks.

The other seven traits wait for something to act on. Disciplined and Undisciplined need the
training grounds and night. Protective needs quests that keep the city safe, and Loner and
Extrovert need groups. Curious needs books or new places, and Restless needs books or
training to skip.

## On screen

The Adventurers panel gets three new parts. The rest stays as it is.

- **Traits**, as small labels under the name.
- **Skills**, under the task bar. Each one shows its level and a bar that fills up towards
  the next level.
- **Attributes**, the same way, in two columns.

A skill or attribute shows up once it has earned something, so there are never 24 zeros.

In the console, `adventurers` prints the same levels and traits. For testing, `traits Proud`
in the console and `?traits=Proud` in the address set the traits by hand.

## Code

| Step    | File                                               | Change |
|---------|----------------------------------------------------|--------|
| 1       | `game/city/buildings/Market.ts`                    | `handleTick` calls `exportAll()` when the Market has less than 200g. |
| 2       | `modules/progression/`, new                        | `stats.ts` names the eight attributes and 16 skills. `experience.ts` turns experience into levels. `lessons.ts` holds every amount. |
| 2       | `game/city/buildings/common/Action.ts`             | It counts `ticks_worked`, because a shift that ends early sets `ticks_remaining` to 0. A new `teaches` field holds what the action gives per tick. |
| 2       | `game/adventurer/Adventurer.ts`                    | One map of experience replaces the 25 stat fields. `handleTick` adds to it when an action finishes, and nothing else does. |
| 2       | `game/adventurer/actions/ForageAction.ts`          | The bonuses get smaller. The find chance moves to `modules/world/`, where step 5 can read it. |
| 2 and 4 | `environment-view.ts`, `RosterPanel.vue`, `console.ts` | They show levels first, then traits. The console also gets a `traits` command. |
| 4       | `modules/progression/traits.ts`, new, and `main.ts` | The 12 traits, how often each comes up, and the roll. `main.ts` reads `?traits=` from the address. |
| 5       | `modules/quests/`, `Adventurer.ts`                 | Each kind of quest says how hard and how long it is. `claimNextQuest` claims the best score instead of the oldest quest. |

`modules/` still imports nothing from the engine at runtime, as in ADR 0006.

The eight attributes are Strength, Vitality, Agility, Dexterity, Stealth, Perception,
Intelligence and Wisdom. Luck goes. The 16 skills gain Dagger and lose No Armor, and
"Lightening" becomes Lightning.

New tests cover the level math, a short shift that teaches less, the trait pairs and the
quest each trait picks. One existing test in `ForageAction.test.ts` needs another seed,
because one of its finds depends on Perception starting at 1.

## Left out

- **Reading.** Until it comes back, nothing teaches Intelligence and Wren has nothing to
  spend gold on.
- **Green rank, rank tests and classes.** The tests need the training grounds. Until then
  Wren stays an Iron Scout on screen.
- **Stamina, night, monsters, magic and a sub-skill for each herb.** Each one is its own
  piece of work.
- **Saving.** Reloading the page sets everyone back to 0.

## Risks

- **The first month barely looks faster.** Wren goes from 48 to 50 quests, so the level moves
  long before the work does. Bigger find bonuses would show sooner, and would also reach the
  95% limit sooner.
- **Step 5 changes the default game.** Wren is Traditional, so they do 18 Carrageen Moss
  quests a month instead of 7, and 53 quests instead of 50.
- **ADR 0007 is written but not built.** It moves the moment when the next action gets
  picked. Whoever builds it has to keep the teaching at once per finished action.
- **The engine has an import cycle.** The build can load its files in another order than the
  dev server, and the page then stays blank. The production build gets its own check.

## As-built deltas

The levels and the monthly numbers per trait came out the same in the finished game, with one
exception.

- **Wren reaches Herbalism 14 on the 32nd day, not the 31st.** The levels above were measured
  without traits. Wren is Traditional, so from step 5 on they take more Carrageen Moss quests.
  Those are quick, so they fulfil 53 quests a month instead of 50, but spend more of it
  walking. After 31 days Herbalism is 13, Perception 6 and Wisdom 5.
- **The traits are rolled when something first reads the roster.** In the console, `seed` has
  to come before that. Later it changes the luck and not the traits.
- **`questService.getOpen()` is gone.** Only the old rule for claiming used it.
- **Two rules of CQR-61 changed**: which quest an adventurer claims, and the find bonuses.
  Its [requirements](../cqr-61-basic-adventurer/requirements.md) say so, under R5.3 and at the
  end of R7.
