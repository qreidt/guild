<script setup lang="ts">
import KitInstances from "./kit/KitInstances.vue";
import { HOUSE_MODELS, HOUSES } from "./kit/houses.ts";
import type { Instance } from "./kit/mesh-data.ts";

/** Every home in the town: three draw calls per model, for frames, plaster and roofs. */
const homes = HOUSE_MODELS.map((model, i) => {
  const copies = HOUSES.filter((h) => h.model === i);
  const tinted = (color: (h: (typeof copies)[number]) => string): Instance[] => copies.map((h) => ({ ...h, color: color(h) }));
  return { model, frames: copies as Instance[], walls: tinted((h) => h.wall), roofs: tinted((h) => h.roof) };
});
</script>

<template>
  <template v-for="(home, i) in homes" :key="i">
    <KitInstances :data="home.model.frame" :instances="home.frames" />
    <KitInstances :data="home.model.plaster" :instances="home.walls" />
    <KitInstances :data="home.model.roof" :instances="home.roofs" />
  </template>
</template>
