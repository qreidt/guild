<script setup lang="ts">
import { onUnmounted } from "vue";
import { useLoop } from "@tresjs/core";
import { CanvasTexture, RepeatWrapping } from "three";
import KitInstances from "./kit/KitInstances.vue";
import { FLOWER, FLOWERS, TUFT, TUFTS } from "./kit/ground-cover.ts";
import { paintClouds } from "./ground-paint.ts";
import { prefersStill } from "./motion.ts";

/** Grass tufts, white flowers, and the shadows of clouds that drift over the land. */

const FLAT: [number, number, number] = [-Math.PI / 2, 0, 0];
const CLOUD_SIZE = 420;
/** World units one repeat of the cloud pattern covers. */
const CLOUD_TILE = 65;

const clouds = new CanvasTexture(paintClouds());
clouds.wrapS = clouds.wrapT = RepeatWrapping;
clouds.repeat.setScalar(CLOUD_SIZE / CLOUD_TILE);

useLoop().onBeforeRender(({ elapsed }) => {
  if (!prefersStill()) clouds.offset.set(elapsed * 0.004, elapsed * 0.0025);
});

onUnmounted(() => clouds.dispose());
</script>

<template>
  <KitInstances :data="TUFT" :instances="TUFTS" :cast-shadow="false" />
  <KitInstances :data="FLOWER" :instances="FLOWERS" :cast-shadow="false" />
  <!-- Just above the ground and below everything that stands on it. -->
  <TresMesh :rotation="FLAT" :position="[0, 0.05, 0]">
    <TresPlaneGeometry :args="[CLOUD_SIZE, CLOUD_SIZE]" />
    <TresMeshBasicMaterial color="#06413f" :alpha-map="clouds" transparent :opacity="0.42" :depth-write="false" />
  </TresMesh>
</template>
