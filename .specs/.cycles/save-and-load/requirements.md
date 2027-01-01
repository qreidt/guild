# Requirements: save and load the game

Implements [`request.md`](./request.md).

## R1. A reload continues the game

1. After a reload the game goes on from the last save: date, speed, city, buildings, inventories,
   gold, actions in progress, quests, reserves, adventurers and their luck.
2. Saving, loading and running on gives the same state as running without a break, at the same
   seed and with the same code.
3. Half-done work keeps its progress and the goods it already took. A reward that is set aside
   stays set aside.

## R2. The game saves by itself

1. It saves every 10 seconds of real time, and when the page is hidden or closed.
2. If the browser refuses to store the save, the game runs on and says that it is not being saved.

## R3. A bad save never breaks the game

1. Without a save, a new game starts, and nothing is said about it.
2. A save that is not JSON, has another version, or fails a check starts a whole new game. None of
   the old one is left in it.
3. The player is told. The unreadable save moves to a second key, so that it is not lost.

## R4. The player can start over

1. A button in the sidebar asks for a confirmation first. "Keep playing" has the focus.
2. After "Start over" the save is gone and a new game starts.
