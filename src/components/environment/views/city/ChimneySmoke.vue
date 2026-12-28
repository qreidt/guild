<script setup lang="ts">
import KitInstances from "./kit/KitInstances.vue";
import { workFire, type Sky } from "./daylight.ts";
import type { Vec3 } from "./kit/kit.ts";
import { PUFF, puffAt, PUFFS_PER_CHIMNEY } from "./kit/smoke.ts";

/** Smoke over the given chimney tops. With a `sky` it stops while the workshops are closed. */
const props = defineProps<{ tops: readonly Vec3[]; sky?: Sky }>();

const move = (i: number, seconds: number) => puffAt(props.tops, i, seconds, props.sky && workFire(props.sky.hour));
const puffs = Array.from({ length: props.tops.length * PUFFS_PER_CHIMNEY }, (_, i) => move(i, 0));
</script>

<template>
  <KitInstances :data="PUFF" :instances="puffs" :move="move" :cast-shadow="false" :receive-shadow="false" />
</template>
