<script setup lang="ts">
import { computed } from "vue";
import type { EnvironmentView } from "../../modules/environment-view/types.ts";
import { MarketInsufficientStockError } from "../../modules/market/common.ts";
import marketService from "../../modules/market/market.service.ts";
import GoldAmount from "../GoldAmount.vue";
import { useTrades } from "../environment/useEnvironmentView.ts";
import { buildingPicture, COIN, itemPicture } from "../pictures.ts";
import EmptyNote from "./EmptyNote.vue";
import PanelSection from "./PanelSection.vue";

/**
 * The only panel with a control: the player can export the stock, except for what the
 * Market keeps for the city. The Market also does it by itself when its gold runs low.
 */
const props = defineProps<{ view: EnvironmentView }>();

/** Items that sold out stay in the inventory with a count of zero. */
const stock = computed(() => props.view.inventory.filter((row) => row.count > 0));
const trades = useTrades();
/** Zero when all that is left is what the Market keeps for buyers in the city. */
const exportQuote = computed(() => marketService.getExportQuote());

function exportAll(): void {
  try {
    marketService.exportAll();
  } catch (err) {
    if (err instanceof MarketInsufficientStockError) {
      console.warn(`[MarketPanel] export failed: ${err.message}`);
      return;
    }
    throw err;
  }
}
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
  </PanelSection>

  <button
    type="button"
    class="flex min-h-12.5 shrink-0 items-center justify-between gap-3 rounded-xl bg-gold px-4.5 font-display text-lg font-bold shadow-[0_4px_0_var(--color-gold-edge)] hover:brightness-105 active:translate-y-0.5 disabled:cursor-not-allowed disabled:bg-plaster-deep disabled:text-ink-soft disabled:shadow-none disabled:brightness-100"
    :disabled="exportQuote === 0"
    @click="exportAll"
  >
    Export stock
    <GoldAmount v-if="exportQuote > 0" :amount="exportQuote" gain />
  </button>

  <PanelSection title="Recent trades">
    <EmptyNote v-if="trades.length === 0">No trades yet</EmptyNote>
    <ul v-else class="-mt-1">
      <li
        v-for="(trade, i) in trades"
        :key="i"
        class="grid min-h-6.5 grid-cols-[26px_minmax(0,1fr)_auto_58px] items-center gap-2 text-sm"
      >
        <img :src="trade.building ? buildingPicture(trade.building) : COIN" alt="" class="size-6" />
        <span class="font-bold">{{ trade.text }}</span>
        <span class="text-ink-soft tabular-nums">tick {{ trade.tick }}</span>
        <GoldAmount :amount="trade.total" :size="16" class="justify-end" />
      </li>
    </ul>
  </PanelSection>
</template>
