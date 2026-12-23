import type { Component } from "vue";
import { BuildingID } from "../../game/city/buildings/common/Building.ts";
import AdventurersGuildView2D from "./views/AdventurersGuildView2D.vue";
import ApothecaryView2D from "./views/ApothecaryView2D.vue";
import BlacksmithView2D from "./views/BlacksmithView2D.vue";
import IronMineView2D from "./views/IronMineView2D.vue";
import LumberMillView2D from "./views/LumberMillView2D.vue";

/**
 * Single source of truth for `BuildingID -> art component`.
 *
 * These views load with the app. They used to load on first click, and a click
 * that could not reach the server left the page empty. They are small 2D drawings,
 * so waiting saved almost nothing. Only the 3D city loads later, because of `three`.
 * Never import `three` in a view listed here.
 *
 * Adding a new environment art view is one component + one entry here — no
 * view-model change.
 *
 * All production environments share the `BuildingInterior2D` shell; only
 * the banner art and accent theme differ. The Market keeps its own `MarketPanel`
 * (with controls) and is deliberately absent here. Every other `BuildingID` must
 * have an entry: the `satisfies` clause fails the build otherwise. It replaced
 * the generic fallback view on 2026-09-12.
 *
 * The Adventurers' Guild is the one entry that does not use the shared shell —
 * it has no workers and no inventory, and its quest board replaces both. It is
 * still registered here because it is read-only, which is what this registry is
 * for.
 */
export const environmentArtRegistry: Partial<Record<BuildingID, Component>> = {
    [BuildingID.BlackSmith]: BlacksmithView2D,
    [BuildingID.LumberMill]: LumberMillView2D,
    [BuildingID.IronMine]: IronMineView2D,
    [BuildingID.Apothecary]: ApothecaryView2D,
    [BuildingID.AdventurersGuild]: AdventurersGuildView2D,
} satisfies Record<Exclude<BuildingID, BuildingID.Market>, Component>;
