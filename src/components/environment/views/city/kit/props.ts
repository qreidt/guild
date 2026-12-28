import { PALETTE } from "../palette.ts";
import type { BuildingKit } from "./building-kit.ts";
import type { Vec3 } from "./kit.ts";

/** Small things that stand around the buildings. Each draws into the caller's kit. */

const WOOD = PALETTE.wood;

export function crate(k: BuildingKit, x: number, y: number, z: number, size: number, ry = 0): void {
    k.push(x, y, z, 0, ry);
    k.box(size, size, size, 0, 0, 0, WOOD.board, { bevel: size * 0.08 });
    for (const at of [0, size * 0.86]) k.box(size * 1.04, size * 0.16, size * 1.04, 0, at, 0, WOOD.trim, { bevel: 0.02 });
    k.pop();
}

export function barrel(k: BuildingKit, x: number, y: number, z: number, s = 1): void {
    const half = 0.28 * s;
    k.cylinder(0.2 * s, 0.25 * s, half, x, y, z, WOOD.barrel, { sides: 9 });
    k.cylinder(0.25 * s, 0.2 * s, half, x, y + half, z, WOOD.barrel, { sides: 9, cap: WOOD.board });
    k.cylinder(0.262 * s, 0.262 * s, 0.07 * s, x, y + 0.245 * s, z, PALETTE.stoneDark, { sides: 9 });
}

/** A pyramid of logs, `rows` high. */
export function logs(k: BuildingKit, x: number, z: number, rows: number, length: number, ry = 0): void {
    k.push(x, 0, z, 0, ry);
    for (let r = 0; r < rows; r++) {
        for (let i = 0; i < rows - r; i++) {
            const across = (i - (rows - r - 1) / 2) * 0.38;
            k.cylinder(0.19, 0.18, length, across, 0.19 + r * 0.33, -length / 2, WOOD.bark, { sides: 9, rx: Math.PI / 2, cap: WOOD.cut });
        }
    }
    k.pop();
}

export function flag(k: BuildingKit, x: number, y: number, z: number, hex: string, height = 1.3): void {
    k.cylinder(0.045, 0.035, height, x, y, z, PALETTE.timberDark, { sides: 6 });
    k.box(0.62, 0.36, 0.06, x + 0.34, y + height - 0.42, z, hex, { bevel: 0.02, skew: 0.03 });
}

/** Stone steps that climb toward -z. */
export function steps(k: BuildingKit, x: number, z: number, count: number, width: number): void {
    k.push(x, 0, z);
    for (let i = 0; i < count; i++) {
        k.box(width, 0.2 * (count - i), 0.34, 0, 0, i * 0.3, i % 2 ? PALETTE.stone : PALETTE.stoneLight, { bevel: 0.045, skew: 0.02 });
    }
    k.pop();
}

export function posts(k: BuildingKit, size: number, height: number, x: number, reach: number, z: number): void {
    for (const s of [-1, 1]) k.box(size, height, size, x + s * reach, 0, z, PALETTE.timber, { bevel: 0.04, skew: 0.02 });
}

export function sack(k: BuildingKit, x: number, y: number, z: number, s = 1): void {
    const tone = PALETTE.items.sack[k.rnd() < 0.5 ? 0 : 1];
    k.blob(0.26 * s, x, y + 0.2 * s, z, tone, { sy: 0.85, lumps: 0.08, smooth: true });
    k.cylinder(0.07 * s, 0.11 * s, 0.14 * s, x, y + 0.38 * s, z, tone, { sides: 7 });
}

/** A pair of antlers that grow up from its position, about 1.4 wide. */
export function antlers(k: BuildingKit, x: number, y: number, z: number, s = 1): void {
    k.push(x, y, z, 0, 0, 0, s);
    for (const m of [-1, 1]) {
        const beam: Vec3[] = [[0.05 * m, 0, 0], [0.3 * m, 0.16, 0.06], [0.48 * m, 0.42, 0.1], [0.46 * m, 0.74, 0.06]];
        for (let i = 0; i < 3; i++) k.stick(beam[i], beam[i + 1], 0.05 - i * 0.011, 0.04 - i * 0.011, PALETTE.bone, 6);
        k.stick(beam[1], [0.26 * m, 0.46, 0.14], 0.035, 0.012, PALETTE.bone, 6);
        k.stick(beam[2], [0.28 * m, 0.7, 0.14], 0.03, 0.01, PALETTE.bone, 6);
        k.stick(beam[2], [0.68 * m, 0.62, 0.12], 0.03, 0.01, PALETTE.bone, 6);
    }
    k.pop();
}

/** A stretched hide that faces +z, about 1 wide, with its middle on the current position. */
export function hide(k: BuildingKit, hex: string, s = 1): void {
    k.push(0, 0, 0, 0, 0, 0, s);
    k.box(0.52, 0.8, 0.05, 0, 0, 0, hex, { bevel: 0.02, centered: true, taper: 0.86, ao: 0.08 });
    for (const m of [-1, 1]) {
        k.box(0.36, 0.17, 0.045, m * 0.33, 0.3, 0, hex, { bevel: 0.02, rz: m * 0.5, centered: true, ao: 0.05 });
        k.box(0.4, 0.17, 0.045, m * 0.35, -0.31, 0, hex, { bevel: 0.02, rz: m * -0.5, centered: true, ao: 0.05 });
    }
    k.box(0.2, 0.24, 0.045, 0, 0.47, 0, hex, { bevel: 0.03, centered: true, ao: 0.05 });
    k.pop();
}

/** Rope in a flat ring. */
export function coil(k: BuildingKit, x: number, y: number, z: number): void {
    for (let i = 0; i < 3; i++) k.cylinder(0.32 - i * 0.03, 0.32 - i * 0.03, 0.09, x, y + i * 0.08, z, i % 2 ? PALETTE.wood.rope : PALETTE.items.sack[1], { sides: 11 });
    k.cylinder(0.13, 0.13, 0.02, x, y + 0.25, z, PALETTE.timberDark, { sides: 9 });
}

/** An iron post that ships tie up to. */
export function bollard(k: BuildingKit, x: number, y: number, z: number): void {
    k.cylinder(0.17, 0.13, 0.34, x, y, z, PALETTE.iron, { sides: 9 });
    k.cylinder(0.2, 0.17, 0.12, x, y + 0.32, z, PALETTE.iron, { sides: 9 });
}

export function lantern(k: BuildingKit, x: number, y: number, z: number, s = 1): void {
    k.push(x, y, z, 0, 0, 0, s);
    k.box(0.26, 0.16, 0.26, 0, 0, 0, PALETTE.stoneDark, { bevel: 0.04 });
    k.box(0.12, 1.5, 0.12, 0, 0.1, 0, PALETTE.timberDark, { bevel: 0.03 });
    k.box(0.26, 0.3, 0.26, 0, 1.6, 0, PALETTE.brass, { bevel: 0.04, ao: 0, glow: true });
    k.box(0.36, 0.1, 0.36, 0, 1.9, 0, PALETTE.iron, { bevel: 0.03, taper: 0.6 });
    k.pop();
}
