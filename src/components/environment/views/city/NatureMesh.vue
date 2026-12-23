<script setup lang="ts">
import KitInstances from "./kit/KitInstances.vue";
import KitMesh from "./kit/KitMesh.vue";
import { MOUNTAINS_MESH, PLANTINGS } from "./kit/nature.ts";

/** Trees, bushes, rocks and the mountains behind them. */
</script>

<template>
  <KitMesh :data="MOUNTAINS_MESH" />
  <KitInstances v-for="p in PLANTINGS" :key="p.id" :data="p.data" :instances="p.instances" />
</template>
