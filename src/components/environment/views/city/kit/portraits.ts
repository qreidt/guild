import { PALETTE } from "../palette.ts";
import { BuildingKit } from "./building-kit.ts";
import type { MeshData } from "./mesh-data.ts";

/**
 * Head and shoulders of the workers and adventurers, for the panels. Drawn into image
 * files the same way as `items.ts`. A worker's file is named after their label, so
 * "Smith 1" is `Smith-1`.
 */

const { skin: SKIN, hair: HAIR, straw: STRAW } = PALETTE.folk;
const EYES = PALETTE.soot;
const WREN_GREEN = "#3a8f72";
const RED_HAIR = "#8a4a2a";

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
    Wren: portrait(WREN_GREEN, SKIN[3], HAIR[0], featherCap),
    /** Anyone without a portrait of their own, and the citizens in the top bar. */
    Villager: portrait(PALETTE.folk.shirts[1], SKIN[1], HAIR[0], strawHat),
};
