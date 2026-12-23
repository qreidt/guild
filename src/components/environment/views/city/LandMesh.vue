<script setup lang="ts">
import { onUnmounted } from "vue";
import { CanvasTexture, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace } from "three";
import KitMesh from "./kit/KitMesh.vue";
import { LAND_BACK_X, landSheet, shoreBand } from "./coast.ts";
import { PAINTED, paintPlainGrass, paintTown } from "./ground-paint.ts";
import { PALETTE } from "./town-layout.ts";

/**
 * The land: plain grass to the horizon, the painted ground of the town on top,
 * and the beach that runs down to the seabed.
 */

/** World units one repeat of the plain grass covers. */
const GRASS_TILE = 46;

function texture(canvas: HTMLCanvasElement): CanvasTexture {
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  map.flipY = false;
  return map;
}

const grass_map = texture(paintPlainGrass());
grass_map.wrapS = grass_map.wrapT = RepeatWrapping;
const town_map = texture(paintTown());

const grass_material = new MeshStandardMaterial({ map: grass_map, roughness: 0.95 });
const town_material = new MeshStandardMaterial({ map: town_map, roughness: 0.95, transparent: true, depthWrite: false });

// The town sheet sits a hair above the plain one, so the two do not flicker.
const land = landSheet(-0.015, LAND_BACK_X, (x, z) => [x / GRASS_TILE, z / GRASS_TILE]);
const town = landSheet(
  0,
  PAINTED.x,
  (x, z) => [(x - PAINTED.x) / PAINTED.size, (z - PAINTED.z) / PAINTED.size],
  PAINTED.z,
  PAINTED.z + PAINTED.size,
);

const BEACH = [
  { out: -0.02, y: 0, color: PALETTE.grassLight },
  { out: 0.16, y: -0.05, color: PALETTE.grass },
  { out: 0.24, y: -0.24, color: PALETTE.bank },
  { out: 2.1, y: -0.52, color: PALETTE.sand },
  { out: 5.5, y: -1.6, color: PALETTE.shallows },
  { out: 11, y: -3, color: PALETTE.waterDeep },
];
const shore = [
  shoreBand(BEACH[0], BEACH[1]),
  shoreBand({ ...BEACH[1], color: PALETTE.bank }, BEACH[2]),
  shoreBand({ ...BEACH[2], color: PALETTE.sand }, BEACH[3]),
  shoreBand(BEACH[3], BEACH[4]),
  shoreBand(BEACH[4], BEACH[5]),
];

onUnmounted(() => {
  grass_map.dispose();
  town_map.dispose();
  grass_material.dispose();
  town_material.dispose();
});
</script>

<template>
  <KitMesh :data="land" :material="grass_material" :cast-shadow="false" />
  <KitMesh :data="town" :material="town_material" :cast-shadow="false" />
  <KitMesh v-for="(band, i) in shore" :key="i" :data="band" :cast-shadow="false" />
</template>
