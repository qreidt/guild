<script setup lang="ts">
import { computed, useTemplateRef } from "vue";
import { TresCanvas } from "@tresjs/core";
import { PCFShadowMap } from "three";
import { BuildingID } from "../../../game/city/buildings/common/Building.ts";
import type { CityView } from "../../../modules/environment-view/types.ts";
import { PANEL_COLORS, type PanelID } from "../../panels/panels.ts";
import CityCameraRig from "./city/CityCameraRig.vue";
import CityLight from "./city/CityLight.vue";
import LandMesh from "./city/LandMesh.vue";
import WaterMesh from "./city/WaterMesh.vue";
import GroundCover from "./city/GroundCover.vue";
import HousesMesh from "./city/HousesMesh.vue";
import BoatMesh from "./city/BoatMesh.vue";
import ChimneySmoke from "./city/ChimneySmoke.vue";
import CursorRing from "./city/CursorRing.vue";
import LampPools from "./city/LampPools.vue";
import Townsfolk from "./city/Townsfolk.vue";
import NatureMesh from "./city/NatureMesh.vue";
import KitMesh from "./city/kit/KitMesh.vue";
import { CROPS_MESH } from "./city/kit/crops.ts";
import { HARBOR_MESH, LAMP } from "./city/kit/harbor.ts";
import { SMOKING_CHIMNEYS } from "./city/kit/houses.ts";
import { CHIMNEYS, FORGE, LANDMARKS, STRUCTURE_MODELS } from "./city/kit/landmarks.ts";
import type { Vec3 } from "./city/kit/kit.ts";
import type { MeshData } from "./city/kit/mesh-data.ts";
import { WALLS_MESH } from "./city/kit/walls.ts";
import { PALETTE } from "./city/palette.ts";
import { BERTHS } from "./city/harbor.ts";
import { createRig, screenAt } from "./city/camera-rig.ts";
import { plotUnder } from "./city/cursor.ts";
import { createSky, type Clock } from "./city/daylight.ts";
import { SHOTS } from "./city/shots.ts";
import { spreadSigns, type SignSpot } from "./city/signs.ts";
import { HERO_PLOTS, STRUCTURES, type HeroPlot } from "./city/town-layout.ts";

/**
 * The 3D city. It is always on screen, behind any open panel. It follows the look of
 * Epic's Cropout sample (`.specs/.cycles/cropout-city-look/`).
 *
 * `town-layout.ts` says where things stand, `coast.ts` where the land ends, and
 * the files in `kit/` build the shapes. The game decides one thing here: which of
 * its buildings exist, through the shared `CityView`. The rest is scenery, built
 * once and never on a tick. The guild's gold is in the app's top bar, not over the
 * canvas. The light follows the game's clock (`city/daylight.ts`).
 *
 * It reads only its props, with no engine access. `three` and `@tresjs/core` are
 * imported only in the `.vue` files here, and `CityStage.vue` loads this component
 * later, so they stay out of the first bundle.
 */
const props = defineProps<{
  view: CityView;
  /** The open panel. The camera shows what it is about. */
  open: PanelID | null;
  /** Read on every frame, for the light. */
  clock: Clock;
}>();

const emit = defineEmits<{
  /** The player picked a building in the city. */
  pick: [id: BuildingID];
  /** The first frame is on the canvas. */
  drawn: [];
}>();

// Plain objects on purpose: they change every frame, and nothing in the template reads them.
const rig = createRig();
const sky = createSky();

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
  const out: { id: BuildingID; name: string; plot: HeroPlot; model: MeshData; chimneys?: readonly Vec3[] }[] = [];
  for (const { id, name } of props.view.buildings) {
    const plot = HERO_PLOTS[id];
    const model = LANDMARKS[id];
    if (plot && model) out.push({ id, name, plot, model, chimneys: CHIMNEYS[id] });
  }
  return out;
});
const landmark_spots = computed(() => landmarks.value.map((b) => b.plot.position));

function onTap(nx: number, ny: number, aspect: number) {
  const plot = plotUnder(rig.view, aspect, nx, ny, landmark_spots.value);
  const building = landmarks.value.find((b) => b.plot.position === plot);
  if (building) emit("pick", building.id);
}

// ── Signs ──
// Real buttons over the canvas, so the keyboard reaches them. They go straight to
// their place each frame, before it is drawn, so they do not lag behind the city.
const signs = useTemplateRef<HTMLButtonElement[]>("signs");

/** Just above the highest point of each building. */
const SIGN_HEIGHTS = Object.fromEntries(
  Object.entries(LANDMARKS).map(([id, { position }]) => {
    let top = 0;
    for (let i = 1; i < position.length; i += 3) top = Math.max(top, position[i]);
    return [id, top + 0.4];
  }),
);

function placeSigns(width: number, height: number) {
  if (!signs.value) return;
  const seen: (SignSpot & { sign: HTMLButtonElement })[] = [];
  for (const sign of signs.value) {
    const building = landmarks.value.find((b) => b.id === sign.dataset.id);
    if (!building) continue;
    const { position: [x, z], scale } = building.plot;
    const at = screenAt(rig.view, width / height, x, SIGN_HEIGHTS[building.id] * scale, z);
    const visible = at !== null && Math.abs(at.nx) < 1 && Math.abs(at.ny) < 1;
    sign.style.visibility = visible ? "visible" : "hidden";
    if (!visible) continue;
    seen.push({
      sign,
      x: ((at.nx + 1) / 2) * width,
      y: ((1 - at.ny) / 2) * height,
      width: sign.offsetWidth,
      height: sign.offsetHeight,
    });
  }
  spreadSigns(seen);
  for (const { sign, x, y } of seen) sign.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
}
</script>

<template>
  <div class="relative size-full overflow-hidden">
    <!-- Not `@ready`: it fires before the first frame is drawn. -->
    <TresCanvas
      :clear-color="PALETTE.waterDeep"
      :shadow-map-type="PCFShadowMap"
      :tone-mapping-exposure="0.98"
      shadows
      @render.once="emit('drawn')"
    >
      <CityCameraRig :rig="rig" :shot="open && (SHOTS[open] ?? null)" @tap="onTap" @moved="placeSigns" />
      <CityLight :rig="rig" :clock="clock" :sky="sky" />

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
      <KitMesh :data="HARBOR_MESH" />
      <TresMesh :position="LAMP">
        <TresCylinderGeometry :args="[0.4, 0.4, 0.7, 10]" />
        <TresMeshStandardMaterial :color="PALETTE.forge" :emissive="PALETTE.light.day.sun" :emissive-intensity="1.6" />
      </TresMesh>
      <BoatMesh v-for="(berth, i) in BERTHS" :key="i" :berth="berth" :phase="i * 1.7" />

      <HousesMesh />
      <ChimneySmoke :tops="SMOKING_CHIMNEYS" />
      <LampPools />
      <Townsfolk />
      <CursorRing :rig="rig" :plots="landmark_spots" />
    </TresCanvas>
    <div class="focus-blur top-0" />
    <div class="focus-blur bottom-0 rotate-180" />

    <!-- They would cover the building beside an open panel, and the sidebar works then. -->
    <div v-if="open === null" role="group" aria-label="Signs in the city">
      <button
        v-for="b in landmarks"
        :key="b.id"
        ref="signs"
        type="button"
        class="sign invisible absolute top-0 left-0 min-h-11 rounded-2xl border-3 border-paper px-4 font-display text-[17px] font-bold whitespace-nowrap text-white shadow-[0_4px_0_rgb(8_44_49/.4)] hover:brightness-110"
        :style="{ backgroundColor: PANEL_COLORS[b.id].roof }"
        :data-id="b.id"
        @click="emit('pick', b.id)"
      >
        {{ b.name }}
      </button>
    </div>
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

@media (prefers-reduced-motion: no-preference) {
  .sign {
    animation: sign-in 0.35s ease-out;
  }
}
@keyframes sign-in {
  from {
    opacity: 0;
  }
}
</style>
