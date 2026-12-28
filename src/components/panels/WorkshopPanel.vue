<script setup lang="ts">
import { computed } from "vue";
import type { EnvironmentView } from "../../modules/environment-view/types.ts";
import { itemPicture, portrait } from "../pictures.ts";
import EmptyNote from "./EmptyNote.vue";
import ItemTiles from "./ItemTiles.vue";
import PanelSection from "./PanelSection.vue";
import ProgressBar from "./ProgressBar.vue";

/** A building where people work: what each worker does, and what is on the shelves. */
const props = defineProps<{ view: EnvironmentView }>();

const stocked = computed(() => props.view.inventory.filter((row) => row.count > 0));
const out = computed(() => props.view.inventory.filter((row) => row.count === 0));
</script>

<template>
  <PanelSection title="Workers">
    <EmptyNote v-if="view.workers.length === 0">Nobody works here yet</EmptyNote>
    <div v-for="worker in view.workers" :key="worker.label" class="flex items-center gap-3">
      <div class="flex size-14.5 shrink-0 items-end justify-center rounded-xl bg-[#e6d2a8]">
        <img :src="portrait(worker.label)" alt="" class="size-13" />
      </div>
      <!--
        At a hand-off the finished action shows once at 100%, with the next one under it
        (CONTEXT.md, Hand-off). That line hangs below the bar, so the row keeps its size.
        At night the same line names the work that waits half done.
      -->
      <div class="relative flex min-w-0 flex-1 flex-col gap-1.5">
        <div class="flex items-baseline justify-between gap-2.5">
          <span class="font-display text-[17px]/5.5 font-bold">{{ worker.label }}</span>
          <span class="truncate text-[15px] font-bold" :class="worker.status === 'idle' || worker.status === 'resting' ? 'text-ink-soft' : 'text-[#5f3421]'">
            {{ worker.status === "resting" ? "Home for the night" : (worker.task ?? "Idle") }}
          </span>
        </div>
        <ProgressBar v-if="worker.status !== 'resting' || worker.task" :label="worker.label" :progress="worker.progress" />
        <span v-if="worker.next" class="absolute top-full left-0 text-[13px]/4 text-ink-soft">Next: {{ worker.next }}</span>
        <span v-else-if="worker.status === 'resting' && worker.task" class="absolute top-full left-0 text-[13px]/4 text-ink-soft">Half done: {{ worker.task }}</span>
      </div>
    </div>
  </PanelSection>

  <PanelSection title="Inventory">
    <EmptyNote v-if="stocked.length === 0">The shelves are empty</EmptyNote>
    <ItemTiles v-else :rows="stocked" />
    <div v-if="out.length > 0" class="flex flex-col gap-1.5 pt-0.5">
      <h3 class="text-sm font-extrabold text-ink-soft">Run out</h3>
      <ul class="flex flex-wrap gap-1.5">
        <li
          v-for="row in out"
          :key="row.itemId"
          class="flex h-7 items-center gap-1 rounded-full border-[1.5px] border-dashed border-[#c4aa78] pr-2.5 pl-1.5 text-[13px] font-bold text-ink-soft"
        >
          <img :src="itemPicture(row.itemId)" alt="" class="size-5 opacity-65 grayscale-90" />
          {{ row.name }}
        </li>
      </ul>
    </div>
  </PanelSection>
</template>
