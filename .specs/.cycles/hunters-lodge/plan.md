# Plan: the Hunter's Lodge, phase 1

> Implements [`request.md`](./request.md). Tasks are in [`tasks.md`](./tasks.md).
> **Status: built** on 2026-12-26, after the user approved it the same day. What differs from
> this plan is in [As-built deltas](#as-built-deltas).

The Hunter's Lodge posts quests for animals, cuts up what comes in and sells the meat. An Archer
joins Wren and does the hunting. In a throwaway copy of the game, a month then brings 113
fulfilled quests instead of 53.

The numbers here come from that copy, run for 4,464 ticks at the default seed. Two other seeds
gave 114 in the first month.

![The longhouse at the wood's edge](./visual-plan/stills/in-the-city.jpg)

## Phases

| Phase | What |
|-------|------|
| 1, this plan | The building, the hunt, rabbit, pheasant, fox and deer, and Ash the Archer |
| 2 | Combat, boar, the wolf pack and the bear. A hunt can be lost |
| Later | The lake and its ducks, mountain goat, white stag, traps, smoked meat, sausages and candles |

Every animal in phase 1 runs, so no hunt can be lost yet.

## Decisions

In a row that names nobody, the plan suggests the answer.

| #   | Question | Decision |
|-----|----------|----------|
| D1  | Which animals come first? | Rabbit, pheasant, fox and deer. The user also picked boar, wolf and duck. Boar and wolf move to phase 2, because without combat they would only run like a deer. The duck waits for the lake. |
| D2  | How does a try work? | Two actions. Tracking runs until the hunter has found the animal and got close, with a chance in every tick. Shooting always takes 1 tick, for every animal and at every level. **Decided by the user 2026-12-26.** |
| D3  | What happens on a miss? | The animal runs and the hunter tracks again, until it works. **Decided by the user 2026-12-26.** |
| D4  | What makes a hunter better? | Tracking raises the chance to find, Bow the chance to hit. Each animal has two numbers for each, one for a new hunter and one for level 50, and the levels between lie on a straight line. |
| D5  | What does a hunt teach? | Tracking gives Tracking 10, Perception 2, Stealth 2 and Wisdom 1 per tick. A shot gives Bow 30, Dexterity 6 and Wisdom 1. It gives that much because it is so short, and so Bow and Tracking grow about as fast. A miss teaches the same as a hit. |
| D6  | What does the lodge sell? | All meat, at once. **Decided by the user 2026-12-26.** It keeps a few pelts, feathers and antlers for the Tannery and the Fletcher and sells what is above that. |
| D7  | When does it post a quest? | When it holds none of an animal and has no quest out for it. So at most four of its quests are open. |
| D8  | Who hunts? | An Archer named Ash. **Both decided by the user 2026-12-26.** |
| D9  | Why does Ash hunt and not forage? | An Archer likes hunting. In the choice of a quest that counts as much as one trait. Without it, Ash spends most of the time on herbs and the lodge gets 105 hunts in three months instead of 168. |
| D10 | How much gold does it start with? | 200g. The least it ever had was 48g, or 32g at another seed. |
| D11 | What takes the lodge's gold? | Nothing yet, and that is wanted. Scarcity comes in a later cycle. Until then the plenty helps with testing. **Decided by the user 2026-12-26.** |

## The hunt

| Animal   | Quest | Pays | Finds it, per tick | Hits | Hours, new hunter | Hours, level 50 |
|----------|-------|------|--------------------|------|-------------------|-----------------|
| Rabbit   | 4     | 24g  | 45% to 70%         | 75% to 98% | 13 | 9  |
| Pheasant | 3     | 24g  | 38% to 65%         | 75% to 98% | 12 | 8  |
| Fox      | 1     | 24g  | 18% to 42%         | 50% to 80% | 11 | 7  |
| Deer     | 1     | 32g  | 18% to 45%         | 40% to 75% | 13 | 7  |

The first number is a new hunter and the second is level 50. Above level 50 the line goes on, up
to 98%. The hours include 4 hours of walking, there and back, and half an hour to deliver.

The amount and the pay come from the rule the Apothecary already uses, `gatherQuantityFor` in
`modules/quests/sizing.ts`. An animal's value is 6g, 8g, 24g and 32g.

One try at a deer is 5.6 ticks of tracking for a new hunter and 2.2 at level 50, on average. Then
comes the shot, 1 tick for both. Practice never makes a shot shorter. It makes it hit more often.
A new hunter needs 2.5 shots for a deer on average, and someone at level 50 needs 1.3.

Ash reaches Tracking 9 and Bow 10 after one month, and 17 in both after three. Level 50 is
about 26 months away, which is 11 hours of play.

## What the lodge does

The first line that applies wins.

1. **Sell** when there is meat, or more pelts, feathers or antlers than it keeps, and the other
   worker is not already selling. A sale takes 4 ticks.
2. **Cut up an animal**, 4 ticks each.
3. **Wait.**

| Animal   | Gives | Sells for |
|----------|-------|-----------|
| Rabbit   | 2 meat, 1 rabbit pelt        | 12g |
| Pheasant | 2 meat, 3 feathers           | 14g |
| Fox      | 1 fox pelt                   | 38g |
| Deer     | 8 meat, 1 deer pelt, 1 antler | 52g |

Meat is 4g, a rabbit pelt 4g, a feather 2g, a fox pelt 38g, a deer pelt 14g and an antler 6g. The
lodge keeps 4 rabbit pelts, 2 fox pelts, 4 deer pelts, 10 feathers and 4 antlers.

## Three months, today and with this plan

|                                   | Today | Lodge, Wren alone | Lodge and Ash    |
|-----------------------------------|-------|-------------------|------------------|
| Fulfilled quests, month 1         | 53    | 54                | 113              |
| Fulfilled quests, month 2         | 52    | 56                | 119              |
| Fulfilled quests, month 3         | 54    | 56                | 119              |
| Hunts among them, all months      | 0     | 44                | 168              |
| Lodge's gold after three months   | -     | 740g              | 3,044g           |
| Apothecary's gold, same day       | 4,607g | 3,858g           | 5,573g           |
| Open quests, on average           | 6.3   | 10.3              | 8.9              |
| Market's lowest gold              | 200g  | 200g              | 201g             |
| Lodge workers waiting             | -     | 92%               | 70%              |

So Ash is part of this phase and not an extra. With Wren alone, every hunt only takes the
place of a trip for herbs.

## Code

Paths are under `src/`.

| File | Change |
|------|--------|
| `modules/items/id.ts`, `registry.ts`, `values/goods.ts` | Four animals and six goods. |
| `components/environment/views/city/kit/items.ts` | Their shapes, from [`visual-plan/animals.ts`](./visual-plan/animals.ts). |
| `modules/world/hunting.ts`, new | The table of chances per place and animal, and the chance for a hunter's levels. Pure. |
| `modules/quests/common.ts` | The `hunt` objective, and the `track` and `shoot` steps. A claimant also says which animal they are close enough to shoot. |
| `modules/quests/objectives.ts` | One resolver for `hunt`. |
| `modules/quests/choice.ts` | What somebody's class likes counts as one trait. |
| `modules/progression/lessons.ts` | `TRACKING` and `SHOOTING`. |
| `game/adventurer/actions/TrackAction.ts`, new | Up to 6 ticks, like a forage shift. It ends in the tick the animal is found. |
| `game/adventurer/actions/ShootAction.ts`, new | 1 tick, one shot. Hit or miss, the hunter is no longer close to an animal. |
| `game/adventurer/Adventurer.ts` | The two steps become the two actions. |
| `modules/adventurers/adventurer.service.ts` | Ash joins the roster. |
| `game/city/buildings/HuntersLodge.ts`, new | The quests, the cutting and the sale. |
| `game/city/City.ts`, `buildings/common/Building.ts` | The new building and its id. |
| `components/environment/views/city/town-layout.ts` | The plot at `[-18, 5]` and a short path to the forest road. In the pictures it is 1.4 wide and runs from `[-52, 3.8]` over `[-51.2, 9]` to `[-52, 14]`. |
| `components/environment/views/city/kit/landmarks.ts` | The longhouse, from [`visual-plan/lodges.ts`](./visual-plan/lodges.ts). |
| `components/environment/views/city/palette.ts`, `kit/houses.test.ts` | The roof, `#7a2f4a`. It is 24 from the nearest home roof, and the test wants more than 15. |
| `components/panels/panels.ts` | The panel's roof, the same color. White text on it has a contrast of 9.0. |
| `components/environment/views/city/kit/portraits.ts`, `modules/environment-view/environment-view.ts` | "Hunter 1", "Hunter 2" and Ash. |
| `assets/pictures/` | Pictures of the lodge, the three people, the animals and the goods, from the icons page. |

A hunt gets its own record, ADR 0010. A gather objective never says how something was obtained,
and a hunt does. ADR 0003 stays as it is until phase 2.

The glossary gets **Hunt**, **Try**, **Prey** and **Hunter's Lodge**. Today `CONTEXT.md` lists
"lodge" as a word to avoid for the Adventurers' Guild, so the two entries point at each other.

## Phase 2, in short

Not part of these tasks. It gets its own plan, because combat needs health, weapons and healing.

- A boar attacks when a try fails. A wolf does the same with its pack, and so does a bear.
- Combat decides who wins. The chances on the brainstorm page were placeholders and are gone.
- A hunter who is driven off has lost the hunt. The quest goes from `Claimed` back to `Open` and
  its gold stays set aside. That is a new move on the board, so it amends ADR 0003.
- Healing potions get their first buyers, as ADR 0004 planned.
- "Protect the fields" quests become possible, and with them something for the Protective trait.

## Left out

- The lake, and any place other than the forest.
- Gathering quests for the lodge. The deer and pheasants already bring antlers and feathers.
- Herds that shrink, night hunting and lodge levels.
- Citizens who eat.

## Risks

- **The lodge's gold only grows**, by about 1,000g a month. This is known and wanted for now (D11).
- **Its two workers wait 70% of the time.** One would be enough for now. I kept two, as at the
  Apothecary, because smoking and sausages will need them.
- **Two workers share one shelf.** Without the one-seller rule, the second sale throws and stops
  the game.
- **Ash changes nobody else's luck.** Each adventurer has their own random stream, so Wren
  finds the same herbs at the same seed. Which quests are left for Wren does change.

## As-built deltas

- **D6, changed on 2027-01-02.** The Tannery and the Fletcher are built and buy on the Market, so the
  lodge now sells its pelts, feathers and antlers too and keeps none.

![The lodge in the finished game](./visual-plan/stills/built.jpg)

The finished game gives every number in the two tables above, for all three months.

- **Tasks 2 and 3** changed places. The adventurer has to handle every step a quest can ask for, or
  the code does not compile, so the two actions came before the objective.
- **Task 2.** `Action` got `finishNow()`. Foraging and tracking both end early, and both use it.
- **Task 4.** The longhouse has a file of its own, `kit/lodge.ts`, and the animals have
  `kit/animals.ts`. The plan had them in `landmarks.ts` and `items.ts`.
- **Task 6.** `?traits=` and the console's `traits` still change Wren only.
- **Task 7.** `_.md` stays as it is. It is the user's first list of ideas, and `roadmap.md` says what
  is built.

A hunt in the finished game. Ash shoots at a deer and misses, tracks it again and hits.

![A hunt, tick by tick](./visual-plan/stills/a-hunt.gif)
