import { PALETTE } from "../palette.ts";
import { FOLK_MODEL_COUNT } from "../walkers.ts";
import { BuildingKit } from "./building-kit.ts";
import type { MeshData } from "./mesh-data.ts";
import { crate } from "./props.ts";

/** Small round-headed people. Some wear a straw hat, and most carry a crate. */

const { shirts, skin, hair, straw, boots } = PALETTE.folk;

function person(i: number): MeshData {
    const k = new BuildingKit(80 + i);
    for (const s of [-1, 1]) k.box(0.13, 0.16, 0.17, s * 0.09, 0, 0.01, boots, { bevel: 0.03 });
    k.box(0.38, 0.36, 0.3, 0, 0.12, 0, shirts[i], { bevel: 0.09, taper: 0.8 });
    k.box(0.4, 0.07, 0.32, 0, 0.22, 0, PALETTE.timberDark, { bevel: 0.02 });
    for (const s of [-1, 1]) k.box(0.1, 0.1, 0.28, s * 0.21, 0.32, 0.1, skin[i], { bevel: 0.03 });
    k.blob(0.19, 0, 0.6, 0, skin[i], { smooth: true, lumps: 0.02, ao: 0.15 });
    if (i % 2) {
        k.cylinder(0.3, 0.27, 0.05, 0, 0.68, 0, straw, { sides: 9 });
        k.cylinder(0.17, 0.12, 0.14, 0, 0.72, 0, straw, { sides: 9 });
    } else {
        k.blob(0.2, 0, 0.67, -0.03, hair[i / 2], { sy: 0.75, lumps: 0.12 });
    }
    if (i !== 1) crate(k, 0, 0.3, 0.3, 0.26);
    return k.build();
}

export const FOLK_MODELS: readonly MeshData[] = Array.from({ length: FOLK_MODEL_COUNT }, (_, i) => person(i));
