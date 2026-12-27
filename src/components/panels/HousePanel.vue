<script setup lang="ts">
import { computed, useTemplateRef } from "vue";
import GoldAmount from "../GoldAmount.vue";
import { PANEL_COLORS, PANEL_WIDTH, type PanelID } from "./panels.ts";

/**
 * The frame of every panel: a tiled roof with the name, the money and a close button,
 * over a plaster wall with a timber border. It is as tall as its content, and the wall
 * scrolls when it runs out of room.
 */
const props = defineProps<{
  id: PanelID;
  name: string;
  /** Left out when the panel is not about one purse. */
  funds?: number;
}>();

const emit = defineEmits<{ close: [] }>();

const panel = useTemplateRef("panel");
/** Move the keyboard into the panel. */
defineExpose({ focus: () => panel.value?.focus() });

const TILES =
  "repeating-linear-gradient(90deg, rgb(255 255 255 / .13) 0 4px, transparent 4px 24px, rgb(20 8 6 / .16) 24px 30px)";

/** Half circles along the lower edge of the roof, 30 px apart, in turns of two colors. */
function scallops(first: string, second: string): string {
  const scallop = (color: string, x: number) =>
    `radial-gradient(circle at 15px 0, ${color} 14px, transparent 14.6px) ${x}px 0 / 60px 16px repeat-x`;
  return `${scallop(first, 0)}, ${scallop(second, 30)}`;
}

const look = computed(() => {
  const { roof, trim = roof, bar } = PANEL_COLORS[props.id];
  return {
    panel: { width: `${PANEL_WIDTH}px`, "--bar": bar },
    roof: { background: `${TILES}, ${roof}` },
    eave: { background: scallops(roof, trim) },
  };
});
</script>

<template>
  <article
    ref="panel"
    tabindex="-1"
    :aria-label="name"
    class="flex max-h-full max-w-full flex-col outline-none motion-safe:animate-panel-in drop-shadow-[0_14px_18px_rgb(24_20_16/.42)]"
    :style="look.panel"
  >
    <header class="relative z-10 flex min-h-20 shrink-0 items-center gap-2.5 rounded-t-2xl pt-2.5 pr-3 pb-1.5 pl-3.5 text-white" :style="look.roof">
      <h1 class="min-w-0 flex-1 font-display text-[28px]/8 font-extrabold [text-shadow:0_2px_0_rgb(28_12_10/.35)]">
        {{ name }}
      </h1>
      <GoldAmount v-if="funds !== undefined" :amount="funds" :size="26" class="min-h-10 rounded-full bg-[#1c0c0a6b] pr-3.5 pl-2 text-lg" />
      <button
        type="button"
        class="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#1c0c0a6b] hover:bg-[#1c0c0aa6]"
        aria-label="Back to the city"
        @click="emit('close')"
      >
        <svg width="18" height="18" viewBox="0 0 18 18" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true">
          <path d="M3 3l12 12M15 3L3 15" />
        </svg>
      </button>
    </header>
    <div aria-hidden="true" class="relative z-10 -mt-px h-[15px] shrink-0" :style="look.eave" />
    <div class="mx-2 -mt-3.5 flex min-h-0 flex-col gap-3.5 overflow-y-auto rounded-b-2xl border-6 border-t-0 border-timber bg-plaster scroll-pt-7.5 scroll-pb-4 px-4.5 pt-7.5 pb-4 text-ink [scrollbar-color:var(--color-timber)_transparent]">
      <slot />
    </div>
  </article>
</template>
