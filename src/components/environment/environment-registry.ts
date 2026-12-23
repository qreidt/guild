import type { Component } from "vue";
import { BuildingID } from "../../game/city/buildings/common/Building.ts";
import AdventurersGuildView2D from "./views/AdventurersGuildView2D.vue";

/** The last 2D view. It moves into the house panel next, and this file goes with it. */
export const environmentArtRegistry: Partial<Record<BuildingID, Component>> = {
    [BuildingID.AdventurersGuild]: AdventurersGuildView2D,
};
