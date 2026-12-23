<script setup lang="ts">
import { shallowRef } from "vue";
import { useLoop } from "@tresjs/core";
import type { Group } from "three";
import KitMesh from "./kit/KitMesh.vue";
import { BOAT } from "./kit/landmarks.ts";
import { prefersStill } from "./motion.ts";

/** The boat moored at the dock. It bobs and rolls a little. */
const WATERLINE = -0.42;
const boat = shallowRef<Group | null>(null);

useLoop().onBeforeRender(({ elapsed }) => {
  if (!boat.value || prefersStill()) return;
  boat.value.position.y = WATERLINE + Math.sin(elapsed * 1.3) * 0.05;
  boat.value.rotation.x = Math.sin(elapsed * 0.9) * 0.04;
});
</script>

<template>
  <TresGroup ref="boat" :position="[16.2, WATERLINE, -7.1]" :rotation="[0, -0.25, 0]">
    <KitMesh :data="BOAT" />
  </TresGroup>
</template>
