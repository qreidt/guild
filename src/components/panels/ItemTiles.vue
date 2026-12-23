<script setup lang="ts">
import type { InventoryRow } from "../../modules/environment-view/types.ts";
import { itemPicture } from "../pictures.ts";

/** Items with their counts, as a grid of pictures. */
defineProps<{ rows: InventoryRow[] }>();
</script>

<template>
  <ul class="grid grid-cols-4 gap-2">
    <li
      v-for="row in rows"
      :key="row.itemId"
      class="relative flex flex-col items-center gap-px rounded-xl bg-plaster-shade px-1 pt-1.5 pb-2 text-center"
      :title="`${row.name}, worth ${row.unitValue} gold each`"
    >
      <img :src="itemPicture(row.itemId)" alt="" class="size-12.5" />
      <span class="text-[13px]/[15px] font-bold">{{ row.name }}</span>
      <span class="absolute top-1 right-1 rounded-full bg-[#5f3421] px-1.5 text-[13px]/[18px] font-extrabold text-[#fff6dc] tabular-nums">
        {{ row.count }}
      </span>
    </li>
  </ul>
</template>
