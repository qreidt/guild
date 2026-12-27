# Tasks: start by itself, with 1x, 6x and 12x

> Design in [`plan.md`](./plan.md). Markers: `[ ]` to do, `[-]` in progress, `[x]` done.

- [x] **1. The clock.** `GameController.ts` has a speed, and never more than one timer.
  - Done when: it runs at 1, 6 and 12 ticks a second, and 300 fast changes of speed leave one
    timer.
- [x] **2. The page.** The game starts with the page, and the footer has the three buttons.
  - Done when: the tick moves without a click, also with the city file blocked. Pause, Resume and
    Next tick work at every speed, and a screen reader hears which speed is on.
- [x] **3. The progress bars.** They never take longer than a tick.
  - Done when: they keep up at 12x, and the city stays at 60 frames a second with a panel open.
- [x] **4. Docs.** `CLAUDE.md`, the specs that describe the clock and the footer, and the cycle
  index.
  - Done when: `npm test` and `npm run build` pass.
