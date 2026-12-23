import { insideCoast } from "../coast.ts";
import { PALETTE } from "../palette.ts";
import { WALLS } from "../town-layout.ts";
import { BuildingKit } from "./building-kit.ts";
import type { MeshData } from "./mesh-data.ts";
import { flag } from "./props.ts";

/** The town wall as one mesh: stone blocks with battlements, and towers with flags. */

const CELL_LENGTH = 3;
/** How far the stone goes below ground where the beach falls away. */
const FOOTING = 1.6;

function battlement(k: BuildingKit, x: number, y: number, z: number, w: number, d: number): void {
    k.box(w, 0.42, d, x, y, z, PALETTE.stoneLight, { bevel: 0.06, skew: 0.02 });
}

function tower(k: BuildingKit, x: number, z: number): void {
    k.push(x, 0, z);
    k.box(2.5, 0.5, 2.5, 0, 0, 0, PALETTE.stoneDark, { bevel: 0.12, skew: 0.04 });
    k.box(2.15, 3.3, 2.15, 0, 0.35, 0, PALETTE.stone, { bevel: 0.12, taper: 0.9, skew: 0.03 });
    // A few stones that stand out from the faces.
    for (let i = 0; i < 9; i++) {
        const side = Math.floor(k.rnd() * 4);
        const across = (k.rnd() - 0.5) * 1.4;
        const y = 0.8 + k.rnd() * 2.2;
        const tone = k.rnd() < 0.5 ? PALETTE.stoneLight : PALETTE.stoneBlue;
        k.push(0, y, 0, 0, (side * Math.PI) / 2);
        k.box(0.5, 0.26, 0.1, across, 0, 1 - (y / 3.6) * 0.09, tone, { bevel: 0.04 });
        k.pop();
    }
    k.box(2.55, 0.3, 2.55, 0, 3.55, 0, PALETTE.stoneDark, { bevel: 0.08, skew: 0.03 });
    for (const a of [-1, 0, 1]) {
        for (const b of [-1, 0, 1]) if (a || b) battlement(k, a * 1.02, 3.82, b * 1.02, 0.48, 0.48);
    }
    flag(k, 0, 3.8, 0, PALETTE.roofGuild, 1.5);
    k.pop();
}

function wall(k: BuildingKit, x: number, z: number, axis: "x" | "z"): void {
    k.push(x, 0, z, 0, axis === "x" ? 0 : Math.PI / 2);
    for (let row = 0; row < 4; row++) {
        for (const at of [-1, 0, 1]) {
            // The middle block shifts each row, so the joints do not line up.
            const shift = at === 0 ? (row % 2 ? 0.16 : -0.16) : 0;
            const tone = k.rnd();
            const color = tone < 0.3 ? PALETTE.stoneBlue : tone < 0.5 ? PALETTE.stoneLight : PALETTE.stone;
            k.box(0.99, 0.5, 0.82 - row * 0.05, at + shift, row * 0.48, 0, color, { bevel: 0.055, skew: 0.025, ao: 0.12 });
        }
    }
    k.box(CELL_LENGTH + 0.02, 0.16, 0.96, 0, 1.92, 0, PALETTE.stoneDark);
    for (const at of [-1, 0, 1]) battlement(k, at, 2.05, 0, 0.56, 0.6);
    k.pop();
}

export const WALLS_MESH: MeshData = (() => {
    const k = new BuildingKit(50);
    for (const { kind, x, z, axis } of WALLS) {
        if (kind === "tower") tower(k, x, z);
        else wall(k, x, z, axis);
    }
    for (const { kind, x, z, axis } of WALLS) {
        if (insideCoast(x, z, CELL_LENGTH / 2)) continue;
        const [w, d] = kind === "tower" ? [2.45, 2.45] : axis === "x" ? [CELL_LENGTH, 0.9] : [0.9, CELL_LENGTH];
        k.box(w, FOOTING + 0.05, d, x, -FOOTING, z, PALETTE.stoneDark, { bevel: 0.05 });
    }
    return k.build();
})();
