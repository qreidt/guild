import { test } from "node:test";
import assert from "node:assert/strict";
import { PALETTE } from "../palette.ts";
import { HOUSE_MODELS, HOUSES, NEAR } from "./houses.ts";
import { linearRgb } from "./mesh-data.ts";

/** CIE L*a*b*, where equal distances look about equally different. */
function lab(hex: string): [number, number, number] {
    const [r, g, b] = linearRgb(hex);
    const f = (t: number): number => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
    const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
    const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

test("no home has the roof color of a game building or of the port", () => {
    const { roofGuild, roofSmith, roofHerb, roofLodge, roofTannery, roofFletcher, roofMill, roofStore } = PALETTE;
    for (const roof of Object.values(PALETTE.homeRoofs).flat()) {
        for (const taken of [roofGuild, roofSmith, roofHerb, roofLodge, roofTannery, roofFletcher, roofMill, roofStore]) {
            const [a, b] = [lab(roof), lab(taken)];
            assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 15, `${roof} is too close to ${taken}`);
        }
    }
});

test("the town uses every model, roof and wall, and red roofs stay the most common", () => {
    assert.equal(new Set(HOUSES.map((h) => h.model)).size, HOUSE_MODELS.length);
    assert.equal(new Set(HOUSES.map((h) => h.wall)).size, PALETTE.homeWalls.length);
    const share = (colors: readonly string[]): number => HOUSES.filter((h) => colors.includes(h.roof)).length;
    const { red, ...others } = PALETTE.homeRoofs;
    for (const colors of Object.values(others)) assert.ok(share(colors) > 0 && share(colors) < share(red));
});

test("no house looks the same as one beside it", () => {
    for (const [i, a] of HOUSES.entries()) {
        const twin = HOUSES.slice(i + 1).find((b) => Math.hypot(a.x - b.x, a.z - b.z) < NEAR && a.model === b.model && a.roof === b.roof && a.wall === b.wall);
        assert.ok(!twin, `the houses at ${a.x.toFixed(1)}, ${a.z.toFixed(1)} and beside it are twins`);
    }
});
