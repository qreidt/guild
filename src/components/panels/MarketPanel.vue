<script setup lang="ts">
import type { EnvironmentView } from "../../modules/environment-view/types.ts";
import marketService from "../../modules/market/market.service.ts";
import GoldAmount from "../GoldAmount.vue";
import { itemPicture } from "../pictures.ts";
import EmptyNote from "./EmptyNote.vue";
import KeepField from "./KeepField.vue";
import PanelSection from "./PanelSection.vue";

/**
 * What the Market holds, and how much of each item its exports leave there. It is the only
 * panel with a control.
 *
 * Items that sold out stay in the inventory with a count of zero, and in the list too, so
 * the player can still change what the Market keeps of them.
 */
defineProps<{ view: EnvironmentView }>();
</script>

<template>
  <p v-if="marketService.cannotRaiseGold()" role="alert" class="rounded-xl border-2 border-[#b8433f] bg-paper px-3.5 py-2.5 text-[15px]">
    <strong class="font-extrabold">The Market is low on gold and has nothing to ship.</strong>
    Soon it may be unable to pay sellers. Keep less to fix it.
  </p>

  <PanelSection title="Stock">
    <EmptyNote v-if="view.inventory.length === 0">The stalls are empty. New goods arrive when a building sells.</EmptyNote>
    <table v-else class="-mt-1 w-full table-fixed text-[15px]">
      <thead class="text-sm text-ink-soft">
        <tr class="*:pb-1 *:font-normal">
          <td class="w-10.5" />
          <th scope="col" class="text-left"><span class="sr-only">Item</span></th>
          <th scope="col" class="w-13 text-right">In stock</th>
          <th scope="col" class="w-19 pl-3 text-right">Keep</th>
          <th scope="col" class="w-20 text-right">Price each</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="row in view.inventory"
          :key="row.itemId"
          class="h-9 border-b-[1.5px] border-[#e4cf9f]"
          :class="{ 'text-ink-soft': row.count === 0 }"
        >
          <td><img :src="itemPicture(row.itemId)" alt="" class="size-7.5" /></td>
          <th scope="row" class="text-left font-bold">{{ row.name }}</th>
          <td class="text-right font-extrabold tabular-nums">×{{ row.count }}</td>
          <td class="pl-3">
            <KeepField
              :label="`Keep ${row.name}`"
              :model-value="marketService.getReserve(row.itemId)"
              @update:model-value="marketService.setReserve(row.itemId, $event)"
            />
          </td>
          <td class="text-right"><GoldAmount :amount="marketService.getPrice(row.itemId)" :size="18" class="align-middle" /></td>
        </tr>
      </tbody>
    </table>
    <p class="text-sm text-ink-soft">When gold runs low, the Market ships its stock abroad, down to the amounts you keep.</p>
  </PanelSection>
</template>
