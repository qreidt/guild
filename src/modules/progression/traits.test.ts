import { test } from "node:test";
import assert from "node:assert/strict";
import { RandomStream, setWorldSeed } from "../random/random.ts";
import { parseTraits, rollTraits, Trait } from "./traits.ts";

const OPPOSITES = [
    ['Curious', 'Traditional'],
    ['Restless', 'Patient'],
    ['Proud', 'Humble'],
    ['Disciplined', 'Undisciplined'],
    ['Protective', 'Selfish'],
    ['Loner', 'Extrovert'],
] as [Trait, Trait][];

/** Two thousand people. Everyone rolls on a stream of their own, as in the game. */
function crowd(): Trait[][] {
    setWorldSeed(1);
    return Array.from({ length: 2_000 }, (_, i) => rollTraits(new RandomStream(`someone:${i}`)));
}

test("everyone has two or three traits, and never both sides of a pair", () => {
    for (const traits of crowd()) {
        assert.ok(traits.length === 2 || traits.length === 3, traits.join());

        for (const [one, other] of OPPOSITES) {
            // A trait that came up twice would count here too.
            const both = traits.filter((trait) => trait === one || trait === other);
            assert.ok(both.length <= 1, traits.join());
        }
    }
});

test("five opposites are rare, and Patient is not one of them", () => {
    const all = crowd().flat();
    const count = (trait: Trait) => all.filter((other) => other === trait).length;

    for (const [common, opposite] of OPPOSITES) {
        const share = count(opposite) / (count(common) + count(opposite));
        const expected = opposite === Trait.Patient ? 1 / 2 : 1 / 4;
        assert.ok(Math.abs(share - expected) < 0.05, `${opposite} is ${share} of its pair`);
    }
});

test("typed traits can be in any case, with commas or spaces between them", () => {
    assert.deepEqual(parseTraits('proud, PATIENT Loner'), [Trait.Proud, Trait.Patient, Trait.Loner]);
    assert.deepEqual(parseTraits(''), []);
});

test("typed traits must exist and cannot be opposites", () => {
    assert.throws(() => parseTraits('Proud, Brave'), /'Brave' is not a trait/);
    assert.throws(() => parseTraits('Humble Proud'), /both Proud and Humble/);
});
