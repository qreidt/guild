<script setup lang="ts">
import { computed } from "vue";
import type { EnvironmentView } from "../../modules/environment-view/types.ts";
import marketService from "../../modules/market/market.service.ts";
import GoldAmount from "../GoldAmount.vue";
import { itemPicture } from "../pictures.ts";
import EmptyNote from "./EmptyNote.vue";
import PanelSection from "./PanelSection.vue";

/** What the Market holds. The Market exports by itself, so the panel only says why goods disappear. */
const props = defineProps<{ view: EnvironmentView }>();

/** Items that sold out stay in the inventory with a count of zero. */
const stock = computed(() => props.view.inventory.filter((row) => row.count > 0));
</script>

<template>
  <PanelSection title="Stock">
    <template v-if="stock.length > 0" #note>Price each</template>
    <EmptyNote v-if="stock.length === 0">The stalls are empty. New goods arrive when a building sells.</EmptyNote>
    <ul v-else class="-mt-1">
      <li
        v-for="row in stock"
        :key="row.itemId"
        class="grid min-h-8.5 grid-cols-[34px_minmax(0,1fr)_52px_58px] items-center gap-2 border-b-[1.5px] border-[#e4cf9f] text-[15px]"
      >
        <img :src="itemPicture(row.itemId)" alt="" class="size-7.5" />
        <span class="font-bold">{{ row.name }}</span>
        <span class="text-right font-extrabold tabular-nums">×{{ row.count }}</span>
        <GoldAmount :amount="marketService.getPrice(row.itemId)" :size="18" class="justify-end" />
      </li>
    </ul>
    <p class="text-sm text-ink-soft">The Market ships its stock abroad when gold runs low.</p>
  </PanelSection>
</template>
