<script setup lang="ts">
import KitInstances from "./kit/KitInstances.vue";
import { HOUSE_MODELS, HOUSES } from "./kit/houses.ts";
import type { Instance } from "./kit/mesh-data.ts";

/** Every home in the town: two draw calls per model, one for walls and one for roofs. */
const homes = HOUSE_MODELS.map((model, i) => {
  const roofs: Instance[] = HOUSES.filter((h) => h.model === i);
  return { model, roofs, walls: roofs.map((h) => ({ ...h, color: undefined })) };
});
</script>

<template>
  <template v-for="(home, i) in homes" :key="i">
    <KitInstances :data="home.model.walls" :instances="home.walls" />
    <KitInstances :data="home.model.roof" :instances="home.roofs" />
  </template>
</template>
