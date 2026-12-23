import { test } from "node:test";
import assert from "node:assert/strict";
import { linearRgb } from "../environment/views/city/kit/mesh-data.ts";
import { PANEL_COLORS } from "./panels.ts";

test("white text is readable on every roof", () => {
    for (const [id, { roof }] of Object.entries(PANEL_COLORS)) {
        const [r, g, b] = linearRgb(roof);
        const contrast = 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
        assert.ok(contrast >= 4.5, `${id} has a contrast of ${contrast.toFixed(2)}`);
    }
});
