import { Trait } from "../progression/traits.ts";
import { QuestStatus, type Objective, type Quest, type QuestClaimant } from "./common.ts";
import { objectiveDifficulty, objectiveDuration } from "./objectives.ts";

/** What somebody looks for in a quest: the higher the number, the better. */
type Wish = (quest: Quest, claimant: QuestClaimant, board: readonly Quest[]) => number;

/** The traits that care which quest it is. The other seven are not here, so they have no say. */
const WISHES: Partial<Record<Trait, Wish>> = {
    [Trait.Proud]: (quest, claimant) => objectiveDifficulty(quest.objective, claimant),
    [Trait.Humble]: (quest, claimant) => -objectiveDifficulty(quest.objective, claimant),
    [Trait.Patient]: (quest, claimant) => objectiveDuration(quest, claimant),
    [Trait.Selfish]: (quest, claimant) => quest.reward / objectiveDuration(quest, claimant),
    [Trait.Traditional]: timesDone,
};

/**
 * This many newer quests weigh as much as one trait.
 *
 * Without it, a proud adventurer takes one Sulfur quest after another, and the easy quests
 * stay on the board forever.
 */
const NEWER_QUESTS_PER_TRAIT = 10;

/**
 * The open quest that suits someone best, or null when none is open.
 *
 * Every trait gives each open quest between 0 and 1. The kind of quest they like gets 1, as
 * much as one trait can give. A quest also gains a little with each quest posted after it.
 * The highest sum wins, and the oldest quest wins a tie. So someone whose traits have no say,
 * and who likes nothing in particular, takes the oldest one.
 */
export function chooseQuest(
    board: readonly Quest[],
    claimant: QuestClaimant,
    traits: readonly Trait[],
    likes: null | Objective['kind'] = null,
): Quest | null {
    const open = board.filter((quest) => quest.status === QuestStatus.Open);
    if (open.length === 0) return null;

    const scores = open.map((quest) => {
        const newer = board.length - 1 - board.indexOf(quest);
        return newer / NEWER_QUESTS_PER_TRAIT + (quest.objective.kind === likes ? 1 : 0);
    });

    for (const trait of traits) {
        const wish = WISHES[trait];
        if (!wish) continue;

        const values = open.map((quest) => wish(quest, claimant, board));
        const lowest = Math.min(...values);
        const range = Math.max(...values) - lowest;

        // With no difference between them, this trait has nothing to say.
        if (range > 0) values.forEach((value, i) => { scores[i] += (value - lowest) / range; });
    }

    // Two equal sums can differ in their last digit, so this still counts them as a tie.
    const best = Math.max(...scores) - 1e-9;
    return open[scores.findIndex((score) => score >= best)];
}

/**
 * How many quests for the same item this claimant has taken. A new kind of quest without an
 * item does not compile here, so whoever adds it has to say what "the same" means for it.
 */
function timesDone(quest: Quest, claimant: QuestClaimant, board: readonly Quest[]): number {
    return board.filter(
        (other) => other.claimant === claimant.id && other.objective.item === quest.objective.item,
    ).length;
}
