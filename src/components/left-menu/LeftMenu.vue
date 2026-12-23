<script setup lang="ts">
import type { BaseBuilding, BuildingID } from "../../game/city/buildings/common/Building.ts";
import { ROSTER, type PanelID } from "../panels/panels.ts";
import { buildingPicture, portrait } from "../pictures.ts";
import MenuRow from "./MenuRow.vue";

defineProps<{
  buildings: Map<BuildingID, BaseBuilding>;
  /** The open panel. */
  open: PanelID | null;
}>();

const emit = defineEmits<{ open: [id: PanelID] }>();
</script>

<template>
  <div class="flex flex-col gap-1">
    <h2 class="px-2 font-display text-[17px] font-bold text-shell-ink-soft">Buildings</h2>
    <MenuRow
      v-for="[id, building] in buildings"
      :id="id"
      :key="id"
      :picture="buildingPicture(id)"
      :active="open === id"
      @click="emit('open', id)"
    >
      {{ building.static.name }}
    </MenuRow>

    <!-- People, not property. Its own section because an adventurer belongs to no
         building — listing them under Buildings would say the opposite. -->
    <h2 class="mt-3 px-2 font-display text-[17px] font-bold text-shell-ink-soft">People</h2>
    <MenuRow :id="ROSTER" :picture="portrait('Wren')" :active="open === ROSTER" @click="emit('open', ROSTER)">
      Adventurers
    </MenuRow>
  </div>
</template>
