<script setup lang="ts">
/** `gold` marks the main action. */
defineProps<{ gold?: boolean }>();
</script>

<template>
  <button
    type="button"
    class="min-h-11 min-w-26 rounded-2xl px-4.5 font-display text-[17px] font-bold hover:brightness-110 active:translate-y-0.5"
    :class="gold ? 'bg-gold text-ink shadow-[0_3px_0_var(--color-gold-edge)]' : 'bg-shell-light text-shell-ink shadow-[0_3px_0_var(--color-shell-deep)]'"
  >
    <slot />
  </button>
</template>
