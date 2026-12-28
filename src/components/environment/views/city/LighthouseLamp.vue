<script setup lang="ts">
import { shallowRef } from "vue";
import { useLoop } from "@tresjs/core";
import type { MeshStandardMaterial } from "three";
import type { Sky } from "./daylight.ts";
import { LAMP } from "./kit/harbor.ts";
import { PALETTE } from "./palette.ts";

/** The light in the lighthouse. It burns by day too, and brighter at night. */
const props = defineProps<{ sky: Sky }>();

const material = shallowRef<MeshStandardMaterial | null>(null);

useLoop().onBeforeRender(() => {
  if (material.value) material.value.emissiveIntensity = 1.6 + 2.4 * props.sky.light.lamps;
});
</script>

<template>
  <TresMesh :position="LAMP">
    <TresCylinderGeometry :args="[0.4, 0.4, 0.7, 10]" />
    <TresMeshStandardMaterial ref="material" :color="PALETTE.forge" :emissive="PALETTE.light.day.sun" />
  </TresMesh>
</template>
