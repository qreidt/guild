<script setup lang="ts">
import { computed } from "vue";
import { TresCanvas } from "@tresjs/core";
import { PCFShadowMap } from "three";
import { BuildingID } from "../../../game/city/buildings/common/Building.ts";
import type { CityView } from "../../../modules/environment-view/types.ts";
import TreeMesh from "./city/TreeMesh.vue";
import MountainMesh from "./city/MountainMesh.vue";
import CityCameraRig from "./city/CityCameraRig.vue";
import CityLight from "./city/CityLight.vue";
import LandMesh from "./city/LandMesh.vue";
import WaterMesh from "./city/WaterMesh.vue";
import GroundCover from "./city/GroundCover.vue";
import HousesMesh from "./city/HousesMesh.vue";
import BoatMesh from "./city/BoatMesh.vue";
import KitMesh from "./city/kit/KitMesh.vue";
import { FORGE, LANDMARKS, STRUCTURE_MODELS } from "./city/kit/landmarks.ts";
import type { MeshData } from "./city/kit/mesh-data.ts";
import { PALETTE } from "./city/palette.ts";
import { createRig } from "./city/camera-rig.ts";
import {
  HERO_PLOTS,
  MOUNTAINS,
  STRUCTURES,
  TREES,
  WALL_BOXES,
  type HeroPlot,
} from "./city/town-layout.ts";

/**
 * The 3D city, shown when no building or list is open. It follows the look of
 * Epic's Cropout sample (`.specs/.cycles/cropout-city-look/`).
 *
 * The town is authored, static geometry (see `town-layout.ts`) built once from
 * `three` primitives — a movable camera, grass terrain, walls + towers, water,
 * fields, decorative houses and a forest. The real buildings render as larger,
 * flagged "hero" structures driven by the shared `CityView` (which buildings
 * exist); the town is otherwise static and never rebuilds on a tick. City money
 * and citizens are shown in the app's top bar, not over the canvas.
 *
 * Reads exclusively from the `CityView` prop — no engine access (R4.2).
 * `three` / `@tresjs/core` are imported only here; the container lazy-loads this
 * component so they stay out of the 2D / initial bundle.
 */
const props = defineProps<{
  view: CityView;
}>();

// Plain object on purpose: it changes every frame, and nothing in the template reads it.
const rig = createRig();

// ── Debug toggle ──────────────────────────────────────────────────────────
// Flip to `true` to overlay the cell grid (lines fall on cell boundaries, one
// square per grid cell) — handy for visualising placement. Purely cosmetic.
const SHOW_GRID = false;

// 32 cells × CELL(3) = 96 units; offset by half a cell so lines sit on the
// cell boundaries rather than through cell centres.
const GRID_ARGS: [number, number, string, string] = [96, 32, "#1e293b", "#334155"];
const GRID_POS: [number, number, number] = [1.5, 0.02, 1.5];

// The game's buildings at their fixed plots. The mesh data never changes, so a
// tick patches the existing nodes and rebuilds nothing.
const landmarks = computed(() => {
  const out: { id: BuildingID; plot: HeroPlot; model: MeshData }[] = [];
  for (const { id } of props.view.buildings) {
    const plot = HERO_PLOTS[id];
    const model = LANDMARKS[id];
    if (plot && model) out.push({ id, plot, model });
  }
  return out;
});
</script>

<template>
  <div class="relative w-full h-[72vh] min-h-[380px] rounded-lg overflow-hidden border border-gray-700">
    <TresCanvas
      :clear-color="PALETTE.waterDeep"
      :shadow-map-type="PCFShadowMap"
      :tone-mapping-exposure="0.98"
      shadows
    >
      <CityCameraRig :rig="rig" />
      <CityLight :rig="rig" />

      <WaterMesh />
      <LandMesh />
      <GroundCover />

      <!-- cell grid overlay (debug; toggle SHOW_GRID) -->
      <TresGridHelper v-if="SHOW_GRID" :args="GRID_ARGS" :position="GRID_POS" />

      <!-- background mountains (north-west) -->
      <MountainMesh
        v-for="m in MOUNTAINS"
        :key="m.id"
        :position="[m.position[0], 0, m.position[1]]"
        :radius="m.radius"
        :height="m.height"
      />

      <!-- perimeter walls + corner towers -->
      <TresMesh
        v-for="w in WALL_BOXES"
        :key="w.id"
        :position="w.position"
        :rotation="[0, w.rotationY ?? 0, 0]"
        cast-shadow
        receive-shadow
      >
        <TresBoxGeometry :args="w.size" />
        <TresMeshStandardMaterial :color="w.color" />
      </TresMesh>

      <!-- the game's buildings -->
      <TresGroup
        v-for="b in landmarks"
        :key="b.id"
        :position="[b.plot.position[0], 0, b.plot.position[1]]"
        :scale="b.plot.scale"
      >
        <KitMesh :data="b.model" />
        <TresMesh v-if="b.id === BuildingID.BlackSmith" :position="FORGE">
          <TresBoxGeometry :args="[0.62, 0.2, 0.5]" />
          <TresMeshStandardMaterial :color="PALETTE.forge" :emissive="PALETTE.forgeGlow" :emissive-intensity="2.2" />
        </TresMesh>
      </TresGroup>

      <!-- decorative port and storage -->
      <TresGroup
        v-for="s in STRUCTURES"
        :key="s.id"
        :position="[s.position[0], 0, s.position[1]]"
        :rotation="[0, s.rotationY, 0]"
        :scale="s.scale"
      >
        <KitMesh :data="STRUCTURE_MODELS[s.model]" />
      </TresGroup>
      <BoatMesh />

      <HousesMesh />

      <!-- trees -->
      <TreeMesh
        v-for="t in TREES"
        :key="t.id"
        :position="[t.position[0], 0, t.position[1]]"
        :scale="t.scale"
        :foliage-color="PALETTE.foliage[0]"
      />
    </TresCanvas>
  </div>
</template>
