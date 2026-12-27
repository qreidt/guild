# Tasks: show the date and time in place of the tick counter

> Design in [`plan.md`](./plan.md). Markers: `[ ]` to do, `[-]` in progress, `[x]` done.

- [x] **1. The calendar.** A pure function turns a tick into a date and time.
  - Done when: tests cover the start, midnight, and the end of a month and of a year.
- [x] **2. The top bar.** Date, time, pause button and speeds on the right. No footer and no Next
  tick button.
  - Done when: it fits in a window 1024 px wide, and the pause icon has a name for screen readers.
- [x] **3. Docs.** `CLAUDE.md`, ADR 0001, the specs that describe the clock and the footer, and
  the cycle index.
  - Done when: `npm test` and `npm run build` pass.
