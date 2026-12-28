<script setup lang="ts">
import { onUnmounted } from "vue";
import { useLoop } from "@tresjs/core";
import { DoubleSide, Mesh, MeshBasicMaterial } from "three";
import { toGeometry } from "./kit/KitMesh.vue";
import { COAST, shoreBand } from "./coast.ts";
import type { Sky } from "./daylight.ts";
import { prefersStill } from "./motion.ts";
import { PALETTE } from "./palette.ts";

/** Turquoise water over a flat seabed, with two foam lines that wash along the beach. */
const props = defineProps<{ sky: Sky }>();

const FLAT: [number, number, number] = [-Math.PI / 2, 0, 0];
const WATER_Y = -0.5;
const FOAM_Y = -0.47;
/** Wide enough to pass the edge of the farthest view. */
const SEA_SIZE = 700;

const foam = [0.85, 0.35].map((opacity) => {
  const edge = { out: 2, y: FOAM_Y, color: PALETTE.foam };
  const material = new MeshBasicMaterial({ color: PALETTE.foam, transparent: true, opacity, side: DoubleSide });
  return new Mesh(toGeometry(shoreBand(edge, { ...edge, out: 2.2 })), material);
});

function wash(time: number) {
  foam.forEach((line, k) => {
    const position = line.geometry.getAttribute("position");
    COAST.forEach((p, i) => {
      const along = i * 0.0125;
      const out =
        1.95 +
        k * 0.75 +
        Math.sin(time * 0.8 + along * 9) * 0.16 +
        Math.sin(along * 41 + k) * 0.07 +
        Math.sin(time * 0.55 + k * 2) * 0.12;
      const width = 0.13 + 0.07 * Math.sin(along * 23 + time);
      position.setXYZ(i * 2, p.x + p.nx * out, FOAM_Y, p.z + p.nz * out);
      position.setXYZ(i * 2 + 1, p.x + p.nx * (out + width), FOAM_Y, p.z + p.nz * (out + width));
    });
    position.needsUpdate = true;
  });
}

wash(0);
useLoop().onBeforeRender(({ elapsed }) => {
  if (!prefersStill()) wash(elapsed);
  // No light falls on the foam, so it would stay white at night. It turns blue as it darkens.
  const bright = props.sky.light.foam;
  for (const line of foam) line.material.color.setRGB(bright ** 2, bright ** 2, bright);
});

onUnmounted(() => {
  for (const line of foam) {
    line.geometry.dispose();
    line.material.dispose();
  }
});
</script>

<template>
  <!-- Matte on purpose. A shiny sea turns white while the sun is across from the camera. -->
  <TresMesh :rotation="FLAT" :position="[0, -3.02, 0]" receive-shadow>
    <TresPlaneGeometry :args="[SEA_SIZE, SEA_SIZE]" />
    <TresMeshLambertMaterial :color="PALETTE.waterDeep" />
  </TresMesh>
  <TresMesh :rotation="FLAT" :position="[0, WATER_Y, 0]" receive-shadow>
    <TresPlaneGeometry :args="[SEA_SIZE, SEA_SIZE]" />
    <TresMeshLambertMaterial :color="PALETTE.water" transparent :opacity="0.62" />
  </TresMesh>
  <primitive v-for="(line, i) in foam" :key="i" :object="line" />
</template>
