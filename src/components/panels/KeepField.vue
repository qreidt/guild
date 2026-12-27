<script setup lang="ts">
import { ref } from "vue";

/**
 * A field for a whole number from 0 up. Anything else goes back to the last amount.
 *
 * The amount changes when the player presses Enter, steps with an arrow key or leaves the
 * field, and not with every digit. The Market may export at any tick, and on the way from
 * 100 to 200 the field is empty for a moment.
 */
defineProps<{ label: string }>();
const amount = defineModel<number>({ required: true });

/** What is typed so far. The panel draws itself again every tick, and that must not undo it. */
const typed = ref<string | null>(null);

function onInput(event: Event) {
  typed.value = (event.target as HTMLInputElement).value;
}

function onChange(event: Event) {
  const entered = (event.target as HTMLInputElement).valueAsNumber;
  if (Number.isSafeInteger(entered) && entered >= 0) amount.value = entered;
  typed.value = null;
}

/** Escape takes back what is typed. With nothing typed, it closes the panel as usual. */
function onEscape(event: KeyboardEvent) {
  if (typed.value === null) return;
  event.stopPropagation();
  typed.value = null;
}

/** The wheel scrolls the panel. Over a focused number field it would also change the number. */
function onWheel(event: Event) {
  (event.target as HTMLInputElement).blur();
}
</script>

<template>
  <input
    type="number"
    min="0"
    step="1"
    inputmode="numeric"
    :aria-label="label"
    :value="typed ?? amount"
    class="h-7.5 w-full rounded-lg border-[1.5px] border-[#c4aa78] bg-paper px-2 text-right font-extrabold tabular-nums [appearance:textfield] hover:border-timber focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ink [&::-webkit-inner-spin-button]:appearance-none"
    @input="onInput"
    @change="onChange"
    @keydown.escape="onEscape"
    @wheel.passive="onWheel"
  />
</template>
