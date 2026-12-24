<script setup lang="ts">
import type { StatView } from "../../modules/environment-view/types.ts";
import ProgressBar from "./ProgressBar.vue";

/** A skill or an attribute: its level, and a bar that fills up towards the next one. */
defineProps<{ stat: StatView }>();
</script>

<template>
  <div class="flex flex-col gap-1">
    <div class="flex items-baseline justify-between gap-2.5 text-[15px]">
      <span class="font-bold">{{ stat.name }}</span>
      <span class="font-extrabold tabular-nums">{{ stat.level }}</span>
    </div>
    <ProgressBar :label="`${stat.name}, towards the next level`" :progress="stat.progress" bare />
  </div>
</template>
