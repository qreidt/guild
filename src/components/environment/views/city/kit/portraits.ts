import { PALETTE } from "../palette.ts";
import { BuildingKit } from "./building-kit.ts";
import type { MeshData } from "./mesh-data.ts";
import { arrow } from "./props.ts";

/**
 * Head and shoulders of the workers and adventurers, for the panels. Drawn into image
 * files the same way as `items.ts`. A worker's file is named after their label, so
 * "Smith 1" is `Smith-1`.
 */

const { skin: SKIN, hair: HAIR, straw: STRAW } = PALETTE.folk;
const EYES = PALETTE.soot;
const WREN_GREEN = "#3a8f72";
const RED_HAIR = "#8a4a2a";
const HUNTER_HOOD = "#5b2438";
const ASH_YELLOW = "#c9952f";
const ASH_HAIR = "#a9a39a";

type Hat = (k: BuildingKit) => void;

function strawHat(k: BuildingKit): void {
    k.cylinder(0.4, 0.36, 0.06, 0, 0.72, 0, STRAW, { sides: 12 });
    k.cylinder(0.23, 0.17, 0.17, 0, 0.77, 0, STRAW, { sides: 12 });
}

/** A miner's helmet with a lamp. */
function lampHelmet(k: BuildingKit): void {
    k.blob(0.275, 0, 0.68, -0.01, PALETTE.steel, { sy: 0.72, smooth: true, lumps: 0, ao: 0.2 });
    k.cylinder(0.31, 0.31, 0.05, 0, 0.66, 0, PALETTE.steelDark, { sides: 14 });
    k.blob(0.07, 0, 0.78, 0.24, PALETTE.items.coin.shine, { smooth: true, ao: 0 });
}

function headband(k: BuildingKit): void {
    k.cylinder(0.262, 0.262, 0.07, 0, 0.66, 0, PALETTE.doorRed, { sides: 14 });
}

/** A scout's cap with a red feather. */
function featherCap(k: BuildingKit): void {
    k.push(0, 0.8, -0.01, -0.08, 0, 0.1);
    k.cylinder(0.37, 0.33, 0.05, 0, 0, 0, "#2f7a60", { sides: 12 });
    k.cylinder(0.26, 0.05, 0.34, 0, 0.03, -0.02, WREN_GREEN, { sides: 10 });
    k.box(0.07, 0.34, 0.03, 0.22, 0.05, 0.08, PALETTE.awnings[0], { bevel: 0.01, taper: 0.4, rz: -0.5 });
    k.pop();
}

function pointedHat(k: BuildingKit): void {
    k.push(0, 0.8, -0.02, -0.1);
    k.cylinder(0.4, 0.36, 0.05, 0, 0, 0, PALETTE.roofHerbDark, { sides: 14 });
    k.cylinder(0.25, 0.02, 0.5, 0, 0.03, 0, PALETTE.roofHerb, { sides: 10 });
    k.cylinder(0.262, 0.25, 0.07, 0, 0.04, 0, PALETTE.brass, { sides: 10 });
    k.pop();
}

/** A hat of brown fur with its flaps down. */
function furHat(k: BuildingKit): void {
    const [fur, light] = PALETTE.animals.pelts.rabbit;
    k.cylinder(0.27, 0.25, 0.26, 0, 0.74, -0.02, fur, { sides: 12 });
    k.box(0.36, 0.15, 0.1, 0, 0.73, 0.21, light, { bevel: 0.04, rx: -0.12 });
    for (const s of [-1, 1]) k.box(0.09, 0.32, 0.22, s * 0.265, 0.5, -0.02, light, { bevel: 0.04 });
}

/** A hood that hangs open around the face. */
function hood(k: BuildingKit): void {
    k.blob(0.31, 0, 0.67, -0.07, HUNTER_HOOD, { sy: 1.05, sz: 0.88, smooth: true, steady: true, lumps: 0.02, ao: 0.25 });
    k.cylinder(0.33, 0.24, 0.13, 0, 0.36, -0.01, HUNTER_HOOD, { sides: 12 });
}

/** A quiver over the shoulder, and a band that keeps the hair out of the eyes. */
function quiver(k: BuildingKit): void {
    k.cylinder(0.258, 0.258, 0.055, 0, 0.69, 0, PALETTE.timberDark, { sides: 14 });
    k.push(-0.02, 0.12, -0.24, -0.06, 0, -0.5);
    k.cylinder(0.11, 0.12, 0.5, 0, 0, 0, PALETTE.doorRed, { sides: 10 });
    k.cylinder(0.13, 0.13, 0.06, 0, 0.45, 0, PALETTE.brass, { sides: 10 });
    for (const [x, z, up] of [[-0.05, 0.03, 0.2], [0.05, 0.04, 0.26], [0, -0.05, 0.3]]) {
        k.cylinder(0.014, 0.014, up, x, 0.5, z, PALETTE.wood.log[0], { sides: 5 });
        k.box(0.09, 0.15, 0.02, x, 0.42 + up, z, PALETTE.snow, { bevel: 0.006, taper: 0.55 });
    }
    k.pop();
    // Its strap.
    k.push(0.02, 0.29, 0.155, -0.14, 0, -0.65);
    k.box(0.06, 0.3, 0.045, 0, -0.15, 0, PALETTE.timberDark, { bevel: 0.012 });
    k.pop();
}

/** A leather cap, and an apron with its strap around the neck. */
function tannerApron(k: BuildingKit): void {
    const [light, dark] = PALETTE.items.leather;
    k.blob(0.272, 0, 0.7, -0.02, dark, { sy: 0.72, smooth: true, lumps: 0.02, ao: 0.2 });
    k.cylinder(0.28, 0.28, 0.06, 0, 0.68, -0.01, light, { sides: 14 });
    k.box(0.3, 0.3, 0.05, 0, 0, 0.18, light, { bevel: 0.02, taper: 0.85 });
    for (const s of [-1, 1]) k.box(0.05, 0.16, 0.05, s * 0.11, 0.27, 0.145, dark, { bevel: 0.01, rz: s * 0.25, rx: -0.3 });
}

/** A flat green cap with an arrow behind the ear. */
function fletcherCap(k: BuildingKit): void {
    k.push(0, 0.8, 0, -0.1, 0, 0.08);
    k.cylinder(0.3, 0.33, 0.1, 0, 0, 0, PALETTE.roofFletcher, { sides: 14 });
    k.cylinder(0.33, 0.2, 0.08, 0, 0.1, 0, PALETTE.roofFletcher, { sides: 14 });
    k.pop();
    k.push(0.285, 0.69, 0.3, -1.35);
    arrow(k, 0.95, PALETTE.awnings[0], 0.62);
    k.pop();
}

function portrait(shirt: string, skin: string, hair: string, hat?: Hat): MeshData {
    const k = new BuildingKit(9);
    k.box(0.5, 0.42, 0.36, 0, 0, 0, shirt, { bevel: 0.1, taper: 0.8 });
    k.box(0.5, 0.07, 0.37, 0, 0.17, 0, PALETTE.timberDark, { bevel: 0.025 });
    for (const s of [-1, 1]) k.box(0.12, 0.12, 0.12, s * 0.25, 0.12, 0.08, skin, { bevel: 0.03 });
    k.blob(0.25, 0, 0.62, 0, skin, { smooth: true, lumps: 0.02, ao: 0.15 });
    for (const s of [-1, 1]) k.blob(0.028, s * 0.09, 0.625, 0.235, EYES, { smooth: true, ao: 0 });
    k.blob(0.265, 0, 0.69, -0.045, hair, { sy: 0.8, lumps: 0.11 });
    hat?.(k);
    return k.build();
}

export const PORTRAITS: Readonly<Record<string, MeshData>> = {
    "Smith-1": portrait(PALETTE.roofSmith, SKIN[0], HAIR[1], headband),
    "Smith-2": portrait(PALETTE.roofSmith, SKIN[1], HAIR[0]),
    "Lumberjack-1": portrait(PALETTE.roofMill, SKIN[3], HAIR[0], strawHat),
    "Miner-1": portrait(PALETTE.stoneBlue, SKIN[2], HAIR[1], lampHelmet),
    "Herbalist-1": portrait(PALETTE.roofHerb, SKIN[1], RED_HAIR, pointedHat),
    "Herbalist-2": portrait(PALETTE.roofHerb, SKIN[2], HAIR[1]),
    "Hunter-1": portrait(PALETTE.roofLodge, SKIN[0], HAIR[0], furHat),
    "Hunter-2": portrait(PALETTE.roofLodge, SKIN[3], RED_HAIR, hood),
    "Tanner-1": portrait(PALETTE.plasterDark, SKIN[2], HAIR[0], tannerApron),
    "Fletcher-1": portrait(PALETTE.leaves[3], SKIN[1], HAIR[1], fletcherCap),
    Wren: portrait(WREN_GREEN, SKIN[3], HAIR[0], featherCap),
    Ash: portrait(ASH_YELLOW, SKIN[0], ASH_HAIR, quiver),
    /** Anyone without a portrait of their own. */
    Villager: portrait(PALETTE.folk.shirts[1], SKIN[1], HAIR[0], strawHat),
};
