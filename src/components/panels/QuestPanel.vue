<script setup lang="ts">
import { computed, ref } from "vue";
import { QuestStatus } from "../../modules/quests/common.ts";
import { GUILD_CUT_PERCENT } from "../../modules/quests/cut.ts";
import { useQuestBoard } from "../environment/useEnvironmentView.ts";
import EmptyNote from "./EmptyNote.vue";
import PanelSection from "./PanelSection.vue";
import QuestCard from "./QuestCard.vue";

/**
 * The quest board in the Adventurers' Guild. It has no button to claim a quest on
 * purpose: adventurers choose their own work.
 */
const quests = useQuestBoard();
const claimed = computed(() => quests.value.filter((q) => q.status === QuestStatus.Claimed));
const open = computed(() => quests.value.filter((q) => q.status === QuestStatus.Open));
/** Newest first. */
const fulfilled = computed(() => quests.value.filter((q) => q.status === QuestStatus.Fulfilled).reverse());

const unfolded = ref(false);
</script>

<template>
  <PanelSection title="Claimed">
    <template #note>The guild keeps {{ GUILD_CUT_PERCENT }}% of each reward</template>
    <EmptyNote v-if="claimed.length === 0">Nobody is on a quest right now</EmptyNote>
    <QuestCard v-for="quest in claimed" :key="quest.id" :quest="quest">claimed by {{ quest.claimantName }}</QuestCard>
  </PanelSection>

  <PanelSection title="Open">
    <template #note>Adventurers choose their own</template>
    <EmptyNote v-if="open.length === 0">Nobody is hiring</EmptyNote>
    <QuestCard v-for="quest in open" :key="quest.id" :quest="quest" />
  </PanelSection>

  <section v-if="fulfilled.length > 0" class="flex flex-col gap-2">
    <button
      type="button"
      class="min-h-11 rounded-xl bg-plaster-shade text-[15px] font-extrabold text-[#5f3421] hover:bg-plaster-deep"
      :aria-expanded="unfolded"
      @click="unfolded = !unfolded"
    >
      {{ unfolded ? "Hide" : "Show" }} {{ fulfilled.length }} fulfilled {{ fulfilled.length === 1 ? "quest" : "quests" }}
    </button>
    <template v-if="unfolded">
      <QuestCard v-for="quest in fulfilled" :key="quest.id" :quest="quest">fulfilled by {{ quest.claimantName }}</QuestCard>
    </template>
  </section>
</template>
