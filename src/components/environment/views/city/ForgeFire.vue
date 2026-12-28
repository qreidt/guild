<script setup lang="ts">
import { shallowRef } from "vue";
import { useLoop } from "@tresjs/core";
import { Color, type MeshStandardMaterial } from "three";
import { workFire, type Sky } from "./daylight.ts";
import { FORGE } from "./kit/landmarks.ts";
import { PALETTE } from "./palette.ts";

/** The fire in the Blacksmith's forge. Coal is left when the workshop closes. */
const props = defineProps<{ sky: Sky }>();

const material = shallowRef<MeshStandardMaterial | null>(null);
const coal = new Color(PALETTE.coal);
const embers = new Color(PALETTE.forge);

useLoop().onBeforeRender(() => {
  if (!material.value) return;
  const fire = workFire(props.sky.hour);
  material.value.color.lerpColors(coal, embers, fire);
  material.value.emissiveIntensity = 2.2 * fire;
});
</script>

<template>
  <TresMesh :position="FORGE">
    <TresBoxGeometry :args="[0.62, 0.2, 0.5]" />
    <TresMeshStandardMaterial ref="material" :emissive="PALETTE.forgeGlow" />
  </TresMesh>
</template>
