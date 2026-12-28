import { test } from "node:test";
import assert from "node:assert/strict";
import { HOUSE_MODELS, HOUSES } from "./kit/houses.ts";
import { LANDMARKS } from "./kit/landmarks.ts";
import { POOLS } from "./lamps.ts";
import { HERO_PLOTS } from "./town-layout.ts";

test("about seven homes in ten have light, and they do not light up at once", () => {
    const lit = HOUSES.filter((h) => h.lamp <= 1);
    const share = lit.length / HOUSES.length;
    assert.ok(share > 0.62 && share < 0.82, `${share} of the homes have light`);
    assert.ok(new Set(lit.map((h) => h.lamp)).size > lit.length / 2);
    assert.equal(POOLS.length, lit.length + Object.keys(HERO_PLOTS).length + 1);
});

test("every home has panes that glow, and so has almost every game building", () => {
    for (const { frame, plaster, roof } of HOUSE_MODELS) {
        assert.equal(frame.glow?.length, frame.position.length / 3);
        assert.ok(frame.glow?.includes(1) && frame.glow.includes(0));
        assert.equal(plaster.glow, undefined);
        assert.equal(roof.glow, undefined);
    }
    const dark = Object.entries(LANDMARKS).filter(([, mesh]) => !mesh.glow).map(([id]) => id);
    assert.ok(dark.length <= 3, `no light in ${dark}`);
});
