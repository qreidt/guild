<script setup lang="ts">
import { toRef } from "vue";
import type { BuildingID } from "../../game/city/buildings/common/Building.ts";
import { useEnvironmentView } from "../environment/useEnvironmentView.ts";
import HousePanel from "./HousePanel.vue";
import WorkshopPanel from "./WorkshopPanel.vue";

/** The panel that is open over the city. */
const props = defineProps<{ id: BuildingID }>();

const emit = defineEmits<{ close: [] }>();

const view = useEnvironmentView(toRef(props, "id"));
</script>

<template>
  <HousePanel v-if="view" :id="id" :key="id" :name="view.name" :funds="view.funds" @close="emit('close')">
    <WorkshopPanel :view="view" />
  </HousePanel>
</template>
