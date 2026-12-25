<script setup lang="ts">
import { PANEL_COLORS, type PanelID } from "../panels/panels.ts";

defineProps<{ id: PanelID; picture: string; active: boolean }>();
</script>

<template>
  <button
    type="button"
    class="flex min-h-13 w-full items-center gap-2.5 rounded-2xl py-0.5 pr-3 pl-2 text-left leading-5 font-bold hover:bg-shell-light"
    :class="{ 'text-white': active }"
    :style="active ? { backgroundColor: PANEL_COLORS[id].roof } : undefined"
    :data-panel="id"
    :aria-current="active ? 'page' : undefined"
  >
    <img :src="picture" alt="" class="size-11.5 shrink-0" />
    <span><slot /></span>
  </button>
</template>
