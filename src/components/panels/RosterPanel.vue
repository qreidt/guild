<script setup lang="ts">
import { nextTick, ref } from "vue";
import type { ClaimantID } from "../../modules/quests/common.ts";
import GoldAmount from "../GoldAmount.vue";
import { useAdventurerRoster } from "../environment/useEnvironmentView.ts";
import { portrait } from "../pictures.ts";
import EmptyNote from "./EmptyNote.vue";
import ItemTiles from "./ItemTiles.vue";
import ProgressBar from "./ProgressBar.vue";
import QuestCard from "./QuestCard.vue";
import StatMeter from "./StatMeter.vue";

/**
 * Every adventurer as a short row, and the full card of at most one of them. Read-only:
 * they choose their own work.
 */
const adventurers = useAdventurerRoster();

/** Whose card is open. Everyone starts folded. */
const unfolded = ref<ClaimantID | null>(null);

async function toggle(id: ClaimantID, event: MouseEvent) {
  const button = event.currentTarget as HTMLElement;
  unfolded.value = unfolded.value === id ? null : id;
  // In a scrolled panel, a card that folds above this row pulls the row out of sight. Show as
  // much of the card as fits, and always the row: a card taller than the panel does not scroll.
  await nextTick();
  button.closest("section")?.scrollIntoView({ block: "nearest" });
  button.closest("[data-row]")?.scrollIntoView({ block: "nearest" });
}
</script>

<template>
  <EmptyNote v-if="adventurers.length === 0">Nobody has come to town yet</EmptyNote>
  <section
    v-for="adventurer in adventurers"
    :key="adventurer.id"
    class="flex flex-col gap-3.5 not-first:border-t-[1.5px] not-first:border-[#e4cf9f] not-first:pt-3.5"
  >
    <!--
      The button is only the name, and its `after` covers the row. So the whole row takes the
      click, and a screen reader hears "Wren" and still finds the progress bar beside it.
    -->
    <div data-row class="relative -mx-2 flex items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-plaster-shade">
      <div class="flex size-16 shrink-0 items-end justify-center rounded-xl bg-[#e6d2a8]">
        <img :src="portrait(adventurer.name)" alt="" class="size-14.5" />
      </div>
      <div class="flex min-w-0 flex-1 flex-col gap-1">
        <div class="flex items-baseline justify-between gap-2.5">
          <h2 class="font-display text-xl/6 font-extrabold">
            <button
              type="button"
              class="outline-none after:absolute after:inset-0 after:z-1 after:rounded-xl focus-visible:after:outline-3 focus-visible:after:outline-timber"
              :aria-expanded="unfolded === adventurer.id"
              @click="toggle(adventurer.id, $event)"
            >{{ adventurer.name }}</button>
          </h2>
          <span class="truncate text-[15px] font-bold" :class="adventurer.status === 'idle' ? 'text-ink-soft' : 'text-[#5f3421]'">
            {{ adventurer.task ?? "Idle" }}
          </span>
        </div>
        <p class="truncate text-sm/4.5 text-ink-soft">
          {{ adventurer.rank }} {{ adventurer.class }}, in the {{ adventurer.location.toLowerCase() }}
        </p>
        <!-- At a hand-off, the next action hangs below the bar, as in `WorkshopPanel`. -->
        <div class="relative">
          <ProgressBar :label="adventurer.name" :progress="adventurer.progress" />
          <span v-if="adventurer.next" class="absolute top-full left-0 text-[13px]/4 text-ink-soft">Next: {{ adventurer.next }}</span>
        </div>
      </div>
      <svg
        width="14"
        height="14"
        viewBox="0 0 18 18"
        fill="none"
        stroke="currentColor"
        stroke-width="3"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
        class="shrink-0 text-ink-soft"
        :class="{ 'rotate-180': unfolded === adventurer.id }"
      >
        <path d="M3 6l6 6 6-6" />
      </svg>
    </div>

    <template v-if="unfolded === adventurer.id">
      <div class="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <GoldAmount :amount="adventurer.funds" :size="22" />
        <ul v-if="adventurer.traits.length > 0" aria-label="Traits" class="flex flex-wrap gap-1.5">
          <li
            v-for="trait in adventurer.traits"
            :key="trait"
            class="rounded-full border-[1.5px] border-plaster-deep bg-paper px-3 py-0.5 text-[13px]/5 font-bold"
          >{{ trait }}</li>
        </ul>
      </div>

      <div v-if="adventurer.skills.length > 0" class="flex flex-col gap-1.5">
        <h3 class="text-sm font-extrabold text-ink-soft">Skills</h3>
        <StatMeter v-for="skill in adventurer.skills" :key="skill.name" :stat="skill" />
      </div>

      <div v-if="adventurer.attributes.length > 0" class="flex flex-col gap-1.5">
        <h3 class="text-sm font-extrabold text-ink-soft">Attributes</h3>
        <div class="grid grid-cols-2 gap-x-5 gap-y-1.5">
          <StatMeter v-for="attribute in adventurer.attributes" :key="attribute.name" :stat="attribute" />
        </div>
      </div>

      <div class="flex flex-col gap-1.5">
        <h3 class="text-sm font-extrabold text-ink-soft">Quest</h3>
        <QuestCard v-if="adventurer.quest" :quest="adventurer.quest" />
        <EmptyNote v-else>Looking for work</EmptyNote>
      </div>

      <div class="flex flex-col gap-1.5">
        <h3 class="text-sm font-extrabold text-ink-soft">Carrying</h3>
        <ItemTiles v-if="adventurer.carrying.length > 0" :rows="adventurer.carrying" />
        <EmptyNote v-else>Nothing yet</EmptyNote>
      </div>
    </template>
  </section>
</template>
