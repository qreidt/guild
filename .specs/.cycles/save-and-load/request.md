# Request: save and load the game

Received on 2027-01-01 from the project's setup card, which Caio started. A Claude session wrote
the card's text, and Caio did not edit it. There is no Linear issue yet. When there is one, rename
this folder to `cqr-<n>-save-and-load`.

## The brief

> In qreidt/guild, add saving and loading through browser local storage, as .specs/roadmap.md
> section 5 describes. Today a reload resets everything. Read .specs/architecture.md, CONTEXT.md
> and docs/adr first, and write a short cycle folder under .specs/.cycles/ following its README.
> Cover the clock, city, buildings, inventories, gold, workers and actions in progress, quests and
> their set-aside rewards, Market settings, adventurers with skills and traits, and each random
> stream. Use a versioned format; a missing, corrupt or incompatible save must start a new game
> safely. Save automatically and offer a way to start over, with a confirmation. Test that saving,
> loading and running on gives the same state as running without a break at the same seed. Mind
> the engine's import cycle and check the production build in a browser. Done when npm test and
> npm run build pass and a pull request against main is open for review.

## Where it stands today

Read from the code on 2027-01-01, at `192309f`.

- All state lives in module singletons and is gone after a reload.
- Parts of it are module-level counters and a closure inside the random generator, which nothing
  outside can read.
- An action in progress is an object of a class that only its building's file can see.
