<script setup lang="ts">
import GoldAmount from "../GoldAmount.vue";
import { useAdventurerRoster } from "../environment/useEnvironmentView.ts";
import { portrait } from "../pictures.ts";
import EmptyNote from "./EmptyNote.vue";
import ItemTiles from "./ItemTiles.vue";
import ProgressBar from "./ProgressBar.vue";
import QuestCard from "./QuestCard.vue";
import StatMeter from "./StatMeter.vue";

/** Every adventurer and what they do right now. Read-only: they choose their own work. */
const adventurers = useAdventurerRoster();
</script>

<template>
  <EmptyNote v-if="adventurers.length === 0">Nobody has come to town yet</EmptyNote>
  <section
    v-for="adventurer in adventurers"
    :key="adventurer.id"
    class="flex flex-col gap-3.5 not-first:border-t-[1.5px] not-first:border-[#e4cf9f] not-first:pt-3.5"
  >
    <div class="flex items-center gap-4">
      <div class="flex size-26 shrink-0 items-end justify-center rounded-[20px] bg-[#e6d2a8]">
        <img :src="portrait(adventurer.name)" alt="" class="size-24" />
      </div>
      <div class="min-w-0 flex-1">
        <h2 class="font-display text-[28px]/8 font-extrabold">{{ adventurer.name }}</h2>
        <p class="text-[15px] text-ink-soft">
          {{ adventurer.rank }} {{ adventurer.class }}, in the {{ adventurer.location.toLowerCase() }}
        </p>
        <GoldAmount :amount="adventurer.funds" :size="22" class="pt-1" />
      </div>
    </div>

    <ul v-if="adventurer.traits.length > 0" aria-label="Traits" class="flex flex-wrap gap-1.5">
      <li
        v-for="trait in adventurer.traits"
        :key="trait"
        class="rounded-full border-[1.5px] border-plaster-deep bg-paper px-3 py-0.5 text-[13px]/5 font-bold"
      >{{ trait }}</li>
    </ul>

    <!-- At a hand-off, the next action shows beside the finished one, as in `WorkshopPanel`. -->
    <div class="flex flex-col gap-1">
      <div class="flex items-baseline justify-between gap-2.5 text-[15px]">
        <span class="font-extrabold">{{ adventurer.task ?? "Idle" }}</span>
        <span v-if="adventurer.next" class="text-sm text-ink-soft">Next: {{ adventurer.next }}</span>
      </div>
      <ProgressBar :label="adventurer.name" :progress="adventurer.progress" />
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
  </section>
</template>
