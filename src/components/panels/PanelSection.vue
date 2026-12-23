<script setup lang="ts">
/** A titled part of a panel. The `note` slot sits on the right of the title. */
defineProps<{ title: string }>();
</script>

<template>
  <section class="flex flex-col gap-2">
    <div class="flex items-baseline justify-between gap-3">
      <h2 class="font-display text-xl/6.5 font-bold">{{ title }}</h2>
      <span class="text-sm text-ink-soft"><slot name="note" /></span>
    </div>
    <slot />
  </section>
</template>
