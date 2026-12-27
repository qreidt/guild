<script setup lang="ts">
/** Pauses and resumes the game. The icon shows what a click does. */
defineProps<{ running: boolean }>();
</script>

<template>
  <button
    type="button"
    class="grid size-11 shrink-0 place-items-center rounded-2xl bg-gold text-ink shadow-[0_3px_0_var(--color-gold-edge)] hover:brightness-110 active:translate-y-0.5"
    :aria-label="running ? 'Pause' : 'Resume'"
    :title="running ? 'Pause' : 'Resume'"
  >
    <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
      <path v-if="running" d="M7 4h2a1.5 1.5 0 0 1 1.5 1.5v13A1.5 1.5 0 0 1 9 20H7a1.5 1.5 0 0 1-1.5-1.5v-13A1.5 1.5 0 0 1 7 4Zm8 0h2a1.5 1.5 0 0 1 1.5 1.5v13A1.5 1.5 0 0 1 17 20h-2a1.5 1.5 0 0 1-1.5-1.5v-13A1.5 1.5 0 0 1 15 4Z" />
      <path v-else d="M7 5.3v13.4a1.5 1.5 0 0 0 2.3 1.3l10.4-6.7a1.5 1.5 0 0 0 0-2.6L9.3 4A1.5 1.5 0 0 0 7 5.3Z" />
    </svg>
  </button>
</template>
