import { mulberry32, type RandomFn } from "../../../../modules/random/random.ts";
import { PALETTE } from "./palette.ts";
import { DIRT, FIELDS, ROADS, type GroundRect, type Road } from "./town-layout.ts";

/**
 * Paints the ground on canvases: grass tones, roads and dirt with ragged edges,
 * and cloud shadows. No `three` import. `LandMesh.vue` turns them into textures.
 */

/** The square of ground the town painting covers, in world units. It fades out at its edges. */
export const PAINTED = { x: -82, z: -65, size: 120, px: 4096 };
const FADE = 9;

type Paint = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

function newCanvas(px: number, fill: string): Paint {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = px;
    const g = canvas.getContext("2d");
    if (!g) throw new Error("[ground] this browser has no 2D canvas");
    g.fillStyle = fill;
    g.fillRect(0, 0, px, px);
    return g;
}

/** A soft round blot. */
function blot(g: Paint, x: number, y: number, radius: number, color: string): void {
    const fade = g.createRadialGradient(x, y, 0, x, y, radius);
    fade.addColorStop(0, color);
    fade.addColorStop(1, "transparent");
    g.fillStyle = fade;
    g.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
}

const grassTone = (i: number): string => (i % 2 ? PALETTE.grassLight : PALETTE.grassDark);

/** Repeating grass for everywhere the town painting does not reach. */
export function paintPlainGrass(): HTMLCanvasElement {
    const px = 512;
    const rnd = mulberry32(21);
    const g = newCanvas(px, PALETTE.grass);
    g.globalAlpha = 0.3;
    for (let i = 0; i < 16; i++) {
        const x = rnd() * px;
        const y = rnd() * px;
        const radius = 40 + rnd() * 80;
        // Draw across every border too, so the tile has no seam.
        for (const dx of [-px, 0, px]) for (const dy of [-px, 0, px]) blot(g, x + dx, y + dy, radius, grassTone(i));
    }
    return g.canvas;
}

/** White blots on black, used as the opacity of the cloud shadow layer. Repeats without a seam. */
export function paintClouds(): HTMLCanvasElement {
    const px = 512;
    const rnd = mulberry32(9);
    const g = newCanvas(px, "#000");
    for (let i = 0; i < 9; i++) {
        const x = 100 + rnd() * 312;
        const y = 100 + rnd() * 312;
        blot(g, x, y, 40 + rnd() * 60, "rgba(255, 255, 255, 0.8)");
    }
    return g.canvas;
}

/** The town's ground. Transparent at its edges, so it blends into the plain grass. */
export function paintTown(): HTMLCanvasElement {
    const { px, size } = PAINTED;
    const k = px / size;
    const X = (x: number): number => (x - PAINTED.x) * k;
    const Y = (z: number): number => (z - PAINTED.z) * k;
    const rnd = mulberry32(77);
    const g = newCanvas(px, PALETTE.grass);

    g.globalAlpha = 0.3;
    for (let i = 0; i < 130; i++) blot(g, rnd() * px, rnd() * px, (3 + rnd() * 8) * k, grassTone(i));
    g.globalAlpha = 1;

    const speck = (x: number, z: number, w: number, d: number): void => {
        g.beginPath();
        g.ellipse(X(x), Y(z), w * k, d * k, rnd() * 3, 0, TAU);
        g.fill();
    };

    // Dark rims first, then roads, then the dirt itself, so nothing cuts across a junction.
    for (const r of DIRT) {
        ragged(g, X, Y, rnd, r, 0.36, 0.14, PALETTE.dirtDark);
        g.fillStyle = PALETTE.dirt;
        for (let i = 0; i < (r.w + r.d) * 1.6; i++) {
            const a = rnd() * TAU;
            const out = 0.25 + rnd() * 0.5;
            speck(r.x + Math.cos(a) * (r.w / 2 + out), r.z + Math.sin(a) * (r.d / 2 + out), 0.05 + rnd() * 0.16, 0.05 + rnd() * 0.1);
        }
    }
    for (const road of ROADS) paintRoad(g, X, Y, road, 0.18, PALETTE.dirtDark);
    for (const road of ROADS) paintRoad(g, X, Y, road, 0, PALETTE.dirt);
    for (const r of DIRT) ragged(g, X, Y, rnd, r, 0.36, 0, PALETTE.dirt);
    for (const r of FIELDS) ragged(g, X, Y, rnd, r, 0.2, 0, PALETTE.soil);

    g.globalAlpha = 0.35;
    g.fillStyle = PALETTE.dirtDark;
    for (let i = 0; i < 900; i++) {
        const r = DIRT[Math.floor(rnd() * DIRT.length)];
        speck(r.x + (rnd() - 0.5) * r.w, r.z + (rnd() - 0.5) * r.d, 0.04 + rnd() * 0.09, 0.03 + rnd() * 0.06);
    }
    g.globalAlpha = 1;

    fadeEdges(g, px, FADE * k);
    return g.canvas;
}

type ToPx = (world: number) => number;

/** A rounded box whose edge wanders. */
function ragged(g: Paint, X: ToPx, Y: ToPx, rnd: RandomFn, r: GroundRect, rough: number, grow: number, color: string): void {
    const points = Math.round((r.w + r.d) * 5);
    const phase = rnd() * 99;
    g.beginPath();
    for (let i = 0; i < points; i++) {
        const a = (i / points) * TAU;
        const c = Math.cos(a);
        const s = Math.sin(a);
        const square = (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** -0.2;
        const wander = Math.sin(a * 7 + phase) * 0.5 + Math.sin(a * 17 + phase * 2) * 0.35 + (rnd() - 0.5) * 0.7;
        const edge = grow + rough * wander;
        g.lineTo(X(r.x + c * square * (r.w / 2 + edge)), Y(r.z + s * square * (r.d / 2 + edge)));
    }
    g.closePath();
    g.fillStyle = color;
    g.fill();
}

function paintRoad(g: Paint, X: ToPx, Y: ToPx, { from, to, width }: Road, grow: number, color: string): void {
    const [x0, z0] = from;
    const dx = to[0] - x0;
    const dz = to[1] - z0;
    const length = Math.hypot(dx, dz);
    const steps = Math.ceil(length / 0.35);
    // Seeded by position, so the rim and the road wander together.
    const rnd = mulberry32(Math.round(x0 * 7 + to[1] * 13 + 500));
    const left: [number, number][] = [];
    const right: [number, number][] = [];
    for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const half = (wave: number): number => width / 2 + grow + Math.sin(wave) * 0.14 + (rnd() - 0.5) * 0.34;
        const l = half(i * 0.5 + x0) / length;
        const r = half(i * 0.43 + to[1]) / length;
        left.push([x0 + dx * t - dz * l, z0 + dz * t + dx * l]);
        right.push([x0 + dx * t + dz * r, z0 + dz * t - dx * r]);
    }
    g.beginPath();
    for (const [x, z] of [...left, ...right.reverse()]) g.lineTo(X(x), Y(z));
    g.closePath();
    g.fillStyle = color;
    g.fill();
    // Round ends, so two stretches that meet at an angle leave no notch.
    for (const [x, z] of [from, to]) {
        g.beginPath();
        g.arc(X(x), Y(z), X(x + width / 2 + grow) - X(x), 0, TAU);
        g.fill();
    }
}

function fadeEdges(g: Paint, px: number, depth: number): void {
    g.globalCompositeOperation = "destination-out";
    for (const [x0, y0, x1, y1] of [[0, 0, depth, 0], [px, 0, px - depth, 0], [0, 0, 0, depth], [0, px, 0, px - depth]]) {
        const fade = g.createLinearGradient(x0, y0, x1, y1);
        fade.addColorStop(0, "#000");
        fade.addColorStop(1, "transparent");
        g.fillStyle = fade;
        g.fillRect(0, 0, px, px);
    }
    g.globalCompositeOperation = "source-over";
}
