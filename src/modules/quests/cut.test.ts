import { test } from "node:test";
import assert from "node:assert/strict";
import { GUILD_CUT_PERCENT, guildCut } from "./cut.ts";

test("the guild's part of a reward is rounded up to whole gold", () => {
    // The percentage is not here as a number, so it can change without touching this test.
    for (let reward = 1; reward <= 200; reward++) {
        const cut = guildCut(reward);
        const part = (reward * GUILD_CUT_PERCENT) / 100;

        assert.ok(Number.isInteger(cut), `${cut}g of a ${reward}g reward`);
        assert.ok(cut >= part && cut < part + 1, `${cut}g of a ${reward}g reward, for a part of ${part}g`);
    }
});
