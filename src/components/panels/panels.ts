import { BuildingID } from "../../game/city/buildings/common/Building.ts";

/** The adventurers' panel. Adventurers belong to no building, so it has its own id. */
export const ROSTER = "roster";

/** What can be open over the city. */
export type PanelID = BuildingID | typeof ROSTER;

export interface PanelColors {
    /** The roof, darker than in `city/palette.ts` so white text is readable on it. */
    roof: string;
    /** Every second scallop along the eave. The same as the roof when missing. */
    trim?: string;
    /** Progress bars. */
    bar: string;
}

export const PANEL_COLORS: Readonly<Record<PanelID, PanelColors>> = {
    [BuildingID.LumberMill]: { roof: "#a8632a", bar: "#c9803f" },
    [BuildingID.IronMine]: { roof: "#6f728d", bar: "#8a8dab" },
    [BuildingID.BlackSmith]: { roof: "#4f526b", bar: "#5d6079" },
    [BuildingID.Apothecary]: { roof: "#7a59a3", bar: "#8c6bb4" },
    [BuildingID.HuntersLodge]: { roof: "#7a2f4a", bar: "#a04a6a" },
    [BuildingID.Tannery]: { roof: "#4a2f2a", bar: "#8a5230" },
    [BuildingID.Fletcher]: { roof: "#2b6e5c", bar: "#3f8f79" },
    [BuildingID.AdventurersGuild]: { roof: "#3a719e", bar: "#4b86b4" },
    [BuildingID.Market]: { roof: "#b8433f", trim: "#fff3da", bar: "#d9534f" },
    [ROSTER]: { roof: "#a94f57", bar: "#3a8f72" },
};

/** The size of a panel in pixels, and its distance from the right side of the city. */
export const PANEL_WIDTH = 464;
export const PANEL_MARGIN = 20;
