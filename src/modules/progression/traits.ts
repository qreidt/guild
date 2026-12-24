import type { RandomStream } from "../random/random.ts";

/** What someone is like, for life. The values are the words on screen. */
export enum Trait {
    Curious = 'Curious',
    Traditional = 'Traditional',
    Restless = 'Restless',
    Patient = 'Patient',
    Proud = 'Proud',
    Humble = 'Humble',
    Disciplined = 'Disciplined',
    Undisciplined = 'Undisciplined',
    Protective = 'Protective',
    Selfish = 'Selfish',
    Loner = 'Loner',
    Extrovert = 'Extrovert',
}

/** Six pairs of opposites. Nobody has both sides of one. */
const PAIRS: readonly (readonly [Trait, Trait])[] = [
    [Trait.Curious, Trait.Traditional],
    [Trait.Restless, Trait.Patient],
    [Trait.Proud, Trait.Humble],
    [Trait.Disciplined, Trait.Undisciplined],
    [Trait.Protective, Trait.Selfish],
    [Trait.Loner, Trait.Extrovert],
];

/** These come up a third as often as the others. */
const RARE: readonly Trait[] = [
    Trait.Traditional,
    Trait.Humble,
    Trait.Undisciplined,
    Trait.Selfish,
    Trait.Extrovert,
];

/** The traits of someone new: two or three of them. */
export function rollTraits(random: RandomStream): Trait[] {
    const count = random.chance(0.5) ? 3 : 2;
    const traits: Trait[] = [];
    let pairs = PAIRS;

    while (traits.length < count) {
        // The bag holds a common trait three times and a rare one once.
        const bag = pairs.flat().flatMap((trait) => Array<Trait>(RARE.includes(trait) ? 1 : 3).fill(trait));
        const drawn = bag[Math.floor(random.next() * bag.length)];

        traits.push(drawn);
        pairs = pairs.filter((pair) => !pair.includes(drawn));
    }

    return traits;
}

/**
 * Reads traits that someone typed, such as "Proud, patient". Throws on a word that is not a
 * trait, and on both sides of a pair.
 */
export function parseTraits(typed: string): Trait[] {
    const known = Object.values(Trait);

    const traits = typed.split(/[\s,]+/).filter(Boolean).map((word) => {
        const trait = known.find((name) => name.toLowerCase() === word.toLowerCase());
        if (!trait) throw new Error(`'${word}' is not a trait. Pick from ${known.join(', ')}.`);
        return trait;
    });

    const opposites = PAIRS.find((pair) => pair.every((trait) => traits.includes(trait)));
    if (opposites) throw new Error(`Nobody is both ${opposites.join(' and ')}.`);

    return [...new Set(traits)];
}
