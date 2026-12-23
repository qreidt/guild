<script setup lang="ts">
import { computed } from "vue";
import { TresCanvas } from "@tresjs/core";
import { PCFShadowMap } from "three";
import { BuildingID } from "../../../game/city/buildings/common/Building.ts";
import type { CityView } from "../../../modules/environment-view/types.ts";
import type { PanelID } from "../../panels/panels.ts";
import CityCameraRig from "./city/CityCameraRig.vue";
import CityLight from "./city/CityLight.vue";
import LandMesh from "./city/LandMesh.vue";
import WaterMesh from "./city/WaterMesh.vue";
import GroundCover from "./city/GroundCover.vue";
import HousesMesh from "./city/HousesMesh.vue";
import BoatMesh from "./city/BoatMesh.vue";
import ChimneySmoke from "./city/ChimneySmoke.vue";
import CursorRing from "./city/CursorRing.vue";
import Townsfolk from "./city/Townsfolk.vue";
import NatureMesh from "./city/NatureMesh.vue";
import KitMesh from "./city/kit/KitMesh.vue";
import { CROPS_MESH } from "./city/kit/crops.ts";
import { SMOKING_CHIMNEYS } from "./city/kit/houses.ts";
import { CHIMNEYS, FORGE, LANDMARKS, STRUCTURE_MODELS } from "./city/kit/landmarks.ts";
import type { Vec3 } from "./city/kit/kit.ts";
import type { MeshData } from "./city/kit/mesh-data.ts";
import { WALLS_MESH } from "./city/kit/walls.ts";
import { PALETTE } from "./city/palette.ts";
import { createRig } from "./city/camera-rig.ts";
import { SHOTS } from "./city/shots.ts";
import { HERO_PLOTS, STRUCTURES, type HeroPlot } from "./city/town-layout.ts";

/**
 * The 3D city. It is always on screen, behind any open panel. It follows the look of
 * Epic's Cropout sample (`.specs/.cycles/cropout-city-look/`).
 *
 * `town-layout.ts` says where things stand, `coast.ts` where the land ends, and
 * the files in `kit/` build the shapes. The game decides one thing here: which of
 * its buildings exist, through the shared `CityView`. The rest is scenery, built
 * once and never on a tick. City money and citizens are in the app's top bar, not
 * over the canvas.
 *
 * It reads only its props, with no engine access. `three` and `@tresjs/core` are
 * imported only in the `.vue` files here, and `App.vue` loads this component later,
 * so they stay out of the first bundle.
 */
const props = defineProps<{
  view: CityView;
  /** The open panel. The camera shows what it is about. */
  open: PanelID | null;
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
  const out: { id: BuildingID; plot: HeroPlot; model: MeshData; chimneys?: readonly Vec3[] }[] = [];
  for (const { id } of props.view.buildings) {
    const plot = HERO_PLOTS[id];
    const model = LANDMARKS[id];
    if (plot && model) out.push({ id, plot, model, chimneys: CHIMNEYS[id] });
  }
  return out;
});
const landmark_spots = computed(() => landmarks.value.map((b) => b.plot.position));
</script>

<template>
  <div class="relative size-full overflow-hidden">
    <TresCanvas
      :clear-color="PALETTE.waterDeep"
      :shadow-map-type="PCFShadowMap"
      :tone-mapping-exposure="0.98"
      shadows
    >
      <CityCameraRig :rig="rig" :shot="open && (SHOTS[open] ?? null)" />
      <CityLight :rig="rig" />

      <WaterMesh />
      <LandMesh />
      <GroundCover />

      <!-- cell grid overlay (debug; toggle SHOW_GRID) -->
      <TresGridHelper v-if="SHOW_GRID" :args="GRID_ARGS" :position="GRID_POS" />

      <NatureMesh />
      <KitMesh :data="WALLS_MESH" />
      <KitMesh :data="CROPS_MESH" />

      <!-- the game's buildings -->
      <TresGroup
        v-for="b in landmarks"
        :key="b.id"
        :position="[b.plot.position[0], 0, b.plot.position[1]]"
        :rotation="[0, b.plot.rotationY, 0]"
        :scale="b.plot.scale"
      >
        <KitMesh :data="b.model" />
        <ChimneySmoke v-if="b.chimneys" :tops="b.chimneys" />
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
      <ChimneySmoke :tops="SMOKING_CHIMNEYS" />
      <Townsfolk />
      <CursorRing :rig="rig" :plots="landmark_spots" />
    </TresCanvas>
    <div class="focus-blur top-0" />
    <div class="focus-blur bottom-0 rotate-180" />
  </div>
</template>

<style scoped>
/* A soft blur at the top and bottom, like a photo of a miniature. It fades toward the middle. */
.focus-blur {
  position: absolute;
  left: 0;
  right: 0;
  height: 24%;
  pointer-events: none;
  backdrop-filter: blur(3px);
  mask-image: linear-gradient(#000, transparent);
}
</style>
