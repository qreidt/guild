<script setup lang="ts">
import { COIN } from "./pictures.ts";

/** Money, always shown the same way: a coin and a number. */
const { size = 20 } = defineProps<{
  amount: number;
  /** Shows a plus, for money you would get. */
  gain?: boolean;
  /** Width of the coin in pixels. */
  size?: number;
}>();
</script>

<template>
  <span class="inline-flex items-center gap-1.5 font-extrabold whitespace-nowrap tabular-nums">
    <img :src="COIN" alt="" :width="size" :height="size" />
    {{ gain ? "+" : "" }}{{ amount }}
    <span class="sr-only">gold</span>
  </span>
</template>
