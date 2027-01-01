<script setup lang="ts">
import { computed, ref } from "vue";
import { save_problem } from "../autosave.ts";
import Button from "./Button.vue";

/** Tells the player that something is wrong with their save, until they close it. */
const TEXTS = {
  unreadable: "Your saved game could not be read, so this is a new one.",
  "not-saving": "Your browser does not store the game, so it will be gone when you close the page.",
};

/** A problem that the player has seen. It may come back with every save. */
const seen = ref<typeof save_problem.value>(null);
const text = computed(() => save_problem.value && save_problem.value !== seen.value ? TEXTS[save_problem.value] : null);
</script>

<template>
  <div
    v-if="text"
    role="status"
    class="absolute bottom-4 left-4 z-10 flex max-w-[min(30rem,calc(100%-2rem))] items-center gap-4 rounded-2xl bg-shell p-3.5 text-shell-ink"
  >
    <p>{{ text }}</p>
    <Button class="shrink-0" @click="seen = save_problem">Close</Button>
  </div>
</template>
