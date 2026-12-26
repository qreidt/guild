<script setup lang="ts">
import { shallowRef } from "vue";
import { useLoop } from "@tresjs/core";
import type { Group } from "three";
import KitMesh from "./kit/KitMesh.vue";
import type { Berth } from "./harbor.ts";
import { SHIPS } from "./kit/harbor.ts";
import { BOAT } from "./kit/landmarks.ts";
import { prefersStill } from "./motion.ts";

/** A boat at its berth. It bobs and rolls a little, each in its own time. */
const props = defineProps<{ berth: Berth; phase: number }>();

const WATERLINE = -0.42;
const model = { ...SHIPS, boat: BOAT }[props.berth.model];
const boat = shallowRef<Group | null>(null);

useLoop().onBeforeRender(({ elapsed }) => {
  if (!boat.value || prefersStill()) return;
  const { sway } = props.berth;
  boat.value.position.y = WATERLINE + Math.sin(elapsed * 1.3 + props.phase) * 0.05 * sway;
  boat.value.rotation.x = Math.sin(elapsed * 0.9 + props.phase) * 0.04 * sway;
});
</script>

<template>
  <TresGroup ref="boat" :position="[berth.x, WATERLINE, berth.z]" :rotation="[0, berth.turn, 0]">
    <KitMesh :data="model" />
  </TresGroup>
</template>
