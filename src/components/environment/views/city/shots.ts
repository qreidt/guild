import { ROSTER, type PanelID } from "../../../panels/panels.ts";
import type { Shot } from "./camera-rig.ts";
import { HERO_PLOTS } from "./town-layout.ts";

const BUILDING_ZOOM = 0.45;

/** What the camera shows beside each panel. */
export const SHOTS: Partial<Record<PanelID, Shot>> = {
    ...Object.fromEntries(
        Object.entries(HERO_PLOTS).map(([id, { position: [x, z] }]) => [id, { x, z, zoom: BUILDING_ZOOM }]),
    ),
    // Adventurers belong to no building, so theirs shows the forest outside the north gate.
    [ROSTER]: { x: -36, z: 14, zoom: 0.55 },
};
