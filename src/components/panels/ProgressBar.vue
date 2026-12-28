<script setup lang="ts">
import { computed } from "vue";

/**
 * Its color is the `--bar` of the panel it is in. It grows for 300 ms, but never for longer
 * than a tick, which is `--tick` from `App.vue`. Otherwise it would fall behind at high speeds.
 */
const props = defineProps<{
  /** Whose progress it is. */
  label: string;
  /** From 0 to 1. */
  progress: number;
  /** Only the bar, without the percentage beside it. */
  bare?: boolean;
}>();

const percent = computed(() => Math.round(props.progress * 100));
</script>

<template>
  <div class="flex items-center gap-2.5">
    <div
      role="progressbar"
      :aria-label="label"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-valuenow="percent"
      class="h-3.5 flex-1 overflow-hidden rounded-full bg-plaster-deep shadow-[inset_0_2px_0_rgb(66_36_26/.14)]"
    >
      <div
        class="h-full rounded-full bg-(--bar) shadow-[inset_0_4px_0_rgb(255_255_255/.25)] transition-[width] duration-[min(300ms,var(--tick,300ms))] motion-reduce:transition-none"
        :style="{ width: `${percent}%` }"
      />
    </div>
    <span v-if="!bare" class="w-10.5 text-right text-sm font-bold text-ink-soft tabular-nums">{{ percent }}%</span>
  </div>
</template>
