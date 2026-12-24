# Randomness is seeded, with one stream per adventurer

Foraging rolls draw from a seeded `mulberry32` stream, not `Math.random()`. The
PRNG is lifted out of `town-layout.ts` — where it already places trees and houses
deterministically from fixed seeds — into a shared module, so the project has one
philosophy of randomness rather than two.

Each adventurer gets their own stream, seeded from their id, following the pattern
`cellSeed(i, j)` already uses. A single global stream would couple unrelated
systems: a future combat roll would perturb every subsequent foraging result.

## Consequences

Seeded streams are order-dependent — adding a random call anywhere shifts every
result after it. A seed reproduces a run only against identical code, so "same
seed" does not mean "same outcome across versions". This is normal for seeded
simulations and is the price of being able to reproduce a bug at all.

---

## Amended by the adventurer-progression cycle, 2026-12-24

An adventurer now has a second stream, `<id>:spawn`. It rolls their traits once, when
they arrive. The reason is the one above: drawn from the first stream, that roll would
have moved every foraging result after it.
