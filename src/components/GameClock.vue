<script setup lang="ts">
import { computed } from "vue";
import { dateAt, formatTime } from "../modules/calendar/calendar.ts";

/** The date and time in the game. It keeps room for a two-digit day and month, so its neighbors stay put. */
const { tick } = defineProps<{ tick: number }>();

const date = computed(() => dateAt(tick));
</script>

<template>
  <span class="inline-flex min-h-10 items-center gap-3 rounded-full bg-shell-deep px-4 whitespace-nowrap tabular-nums">
    <span class="min-w-46 text-right text-shell-ink-soft">
      Day {{ date.day }}, Month {{ date.month }}, Year {{ date.year }}
    </span>
    <span class="text-lg font-extrabold">{{ formatTime(date) }}</span>
  </span>
</template>
