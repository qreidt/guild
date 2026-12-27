<script setup lang="ts">
import { SPEEDS, type Speed } from "../game/controllers/GameController.ts";

/** How fast the game runs, in the top bar. The current speed is marked. */
defineProps<{ speed: Speed }>();

const emit = defineEmits<{ pick: [speed: Speed] }>();
</script>

<template>
  <div role="group" aria-label="Game speed" class="flex rounded-2xl bg-shell-deep p-1">
    <button
      v-for="option in SPEEDS"
      :key="option"
      type="button"
      class="min-h-8 min-w-11 rounded-xl px-2.5 font-display text-[15px] font-bold"
      :class="option === speed ? 'bg-shell-ink text-ink' : 'text-shell-ink-soft hover:bg-shell-light hover:text-shell-ink'"
      :aria-pressed="option === speed"
      @click="emit('pick', option)"
    >{{ option }}x</button>
  </div>
</template>
