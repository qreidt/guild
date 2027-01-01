<script setup lang="ts">
import { useTemplateRef } from "vue";
import Button from "./Button.vue";

/** A button that asks before it throws the game away. */
const emit = defineEmits<{ confirm: [] }>();

const dialog = useTemplateRef("dialog");
</script>

<template>
  <div>
    <button
      type="button"
      class="min-h-11 w-full rounded-2xl px-2 text-left font-bold text-shell-ink-soft hover:bg-shell-light hover:text-shell-ink"
      @click="dialog?.showModal()"
    >
      Start over
    </button>

    <!-- Escape closes the dialog by itself. It stops here, or it would close the open panel too. -->
    <dialog
      ref="dialog"
      aria-labelledby="start-over-title"
      aria-describedby="start-over-text"
      class="m-auto w-110 max-w-[calc(100vw-2rem)] rounded-2xl border-6 border-timber bg-plaster p-5 font-semibold text-ink backdrop:bg-black/50"
      @keydown.escape.stop
    >
      <h2 id="start-over-title" class="font-display text-2xl font-extrabold">Start over?</h2>
      <p id="start-over-text" class="mt-1">
        A new game begins on day 1. Your city, its gold and everything your adventurers have learned are gone for good.
      </p>
      <div class="mt-5 flex flex-wrap justify-end gap-3">
        <Button @click="emit('confirm')">Start over</Button>
        <Button gold autofocus @click="dialog?.close()">Keep playing</Button>
      </div>
    </dialog>
  </div>
</template>
