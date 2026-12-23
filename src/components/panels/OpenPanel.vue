<script setup lang="ts">
import { computed, useTemplateRef } from "vue";
import { BuildingID } from "../../game/city/buildings/common/Building.ts";
import { useEnvironmentView } from "../environment/useEnvironmentView.ts";
import HousePanel from "./HousePanel.vue";
import MarketPanel from "./MarketPanel.vue";
import { ROSTER, type PanelID } from "./panels.ts";
import QuestPanel from "./QuestPanel.vue";
import RosterPanel from "./RosterPanel.vue";
import WorkshopPanel from "./WorkshopPanel.vue";

/** The panel that is open over the city. */
const props = defineProps<{ id: PanelID }>();

const emit = defineEmits<{ close: [] }>();

const house = useTemplateRef("house");
defineExpose({ focus: () => house.value?.focus() });

const view = useEnvironmentView(computed(() => (props.id === ROSTER ? null : props.id)));
</script>

<template>
  <HousePanel v-if="id === ROSTER" ref="house" :id="id" :key="id" name="Adventurers" @close="emit('close')">
    <RosterPanel />
  </HousePanel>
  <HousePanel
    v-else-if="view"
    ref="house"
    :id="id"
    :key="view.id"
    :name="view.name"
    :funds="view.funds"
    @close="emit('close')"
  >
    <QuestPanel v-if="id === BuildingID.AdventurersGuild" />
    <MarketPanel v-else-if="id === BuildingID.Market" :view="view" />
    <WorkshopPanel v-else :view="view" />
  </HousePanel>
</template>
