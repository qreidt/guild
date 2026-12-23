<script setup lang="ts">
import type { QuestSummary } from "../../modules/environment-view/types.ts";
import GoldAmount from "../GoldAmount.vue";
import { itemPicture } from "../pictures.ts";

/** One quest: what it asks for, what it pays, and a line under it in the slot. */
defineProps<{ quest: QuestSummary }>();
</script>

<template>
  <div class="flex items-center gap-2.5 rounded-md bg-paper py-1.5 pr-3 pl-2 shadow-[0_2px_0_#d6bf8d]">
    <img :src="itemPicture(quest.item)" alt="" class="size-9.5 shrink-0" />
    <div class="min-w-0 flex-1">
      <p class="text-[15px]/5 font-extrabold">{{ quest.objective }}</p>
      <p class="text-[13px]/[17px] text-ink-soft">{{ quest.location }}, <slot>for the {{ quest.posterName }}</slot></p>
    </div>
    <GoldAmount :amount="quest.reward" />
  </div>
</template>
