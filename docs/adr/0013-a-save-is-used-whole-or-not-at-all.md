# A save is used whole or not at all

The game is saved as one JSON text with a version. When the page opens, every field is checked
before the engine sees any of it, and then the parts are checked against each other. If one check
fails, the engine is emptied and a new game starts. The text that failed moves to a second key, and
the player is told. Nothing is repaired.

**Why not repair.** A save with one bad part could load without it. But the parts lean on each
other: a worker's action points at goods that already left the shelf, and a quest holds gold that
already left its poster. Leaving one out loses goods or gold, or makes `start()` or a sale throw,
and that stops the clock for good. A new game is a clear loss, and the old text is still there.

**Why plain data and not the objects.** An action is an object of a class that only its building's
file knows. The save names the kind of action, and the building makes one in `actions`. An
adventurer does the same in `actionNamed()`. So the classes can change without a new format, and
nothing outside has to know them.

**Why no conversion between versions.** There is one version so far. `SAVE_VERSION` in
`src/game/save/format.ts` goes up when an old save would load and mean something else. When that
happens to a game that somebody wants to keep, that is the time to write the first conversion.

## Consequences

Whoever adds state to the engine must add it to the save. The test in
`src/game/save/save.test.ts` notices when the state changes what happens next. It does not notice
state that is only shown.

Whoever adds a kind of action must add it to `actions` or `actionNamed()`. Without that, every save
made during such an action is unreadable.

A new optional field loads from old saves and needs no new version. A new building does not: the
saves from before it do not have it, and start a new game.

The save holds where each stream of luck is, and not only the seed (ADR 0005). So a game goes on
exactly as it would have without the break, as long as the code is the same.

Nothing in the engine may import `world.ts`, which knows every part of it. That would close one
more import circle.
