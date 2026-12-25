/**
 * What the Adventurers' Guild keeps of a quest's reward.
 *
 * Pure policy over numbers, like `sizing.ts`. The quest board takes the cut when it
 * settles a quest, and the board's panel says how big it is.
 */

/**
 * The guild's part of every reward, in percent.
 *
 * A starting value, meant to be changed by playing with it. Whole numbers only, because
 * the panel shows it as it is.
 */
export const GUILD_CUT_PERCENT = 10;

/**
 * How much gold the guild keeps of a reward. Whoever fulfilled the quest gets the rest.
 *
 * Every purse in the game holds whole gold. So this rounds up, and a fraction always goes to
 * the guild.
 */
export function guildCut(reward: number): number {
    return Math.ceil((reward * GUILD_CUT_PERCENT) / 100);
}
