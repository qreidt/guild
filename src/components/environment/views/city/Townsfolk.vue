<script setup lang="ts">
import KitInstances from "./kit/KitInstances.vue";
import { FOLK_MODELS } from "./kit/folk.ts";
import { WALKERS, walkerAt } from "./walkers.ts";

/** People walking the roads. */
const groups = FOLK_MODELS.map((data, model) => {
  const walkers = WALKERS.filter((w) => w.model === model);
  return {
    data,
    instances: walkers.map((w) => walkerAt(w, 0)),
    move: (i: number, seconds: number) => walkerAt(walkers[i], seconds),
  };
});
</script>

<template>
  <KitInstances v-for="(g, i) in groups" :key="i" :data="g.data" :instances="g.instances" :move="g.move" />
</template>
