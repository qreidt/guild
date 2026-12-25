# Request: the guild keeps a cut

Received in chat on 2026-12-25. There is no Linear issue yet. When there is one, rename this
folder to `cqr-<n>-guild-cut`.

## The brief, in the user's words

> We can fix the issue that, currently, the guild is taking no cut from the completed quests

This answered a list of what to work on next. One idea on it was that the player posts quests
for the guild, which would pay for them with a cut of 10%. The user picked the cut alone and
named no size.

## Where it stands today

Read from the code and played on 2026-12-25, at `994e384`.

- `fulfil` in `src/modules/quests/quest.service.ts` pays the adventurer the whole reward.
- The Adventurers' Guild starts with 100g and earns nothing. After three months it still has
  100g.
- The decision list from 2026-12-23 says that the guild earns its gold by taking a cut from
  every quest. It leaves the size open, to be found by experimenting.
