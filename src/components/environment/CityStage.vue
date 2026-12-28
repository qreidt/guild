<script setup lang="ts">
import { defineAsyncComponent, onErrorCaptured, ref } from "vue";
import type { BuildingID } from "../../game/city/buildings/common/Building.ts";
import type { CityView } from "../../modules/environment-view/types.ts";
import Button from "../Button.vue";
import type { PanelID } from "../panels/panels.ts";
import type { Clock } from "./views/city/daylight.ts";

/**
 * The place of the 3D city on the page. If the city cannot load, a message stands here
 * instead, and the rest of the page keeps working.
 */
defineProps<{
  view: CityView;
  /** The open panel. */
  open: PanelID | null;
  /** The game's clock. The light in the city follows it. */
  clock: Clock;
}>();

const emit = defineEmits<{
  /** The player picked a building in the city. */
  pick: [id: BuildingID];
  /** The city is on screen, or it never will be. */
  settled: [];
}>();

// Loads later, so `three` stays out of the first bundle.
const CityGlobalView3D = defineAsyncComponent(() => import("./views/CityGlobalView3D.vue"));

const has_failed = ref(false);
let is_drawn = false;

function onDrawn() {
  is_drawn = true;
  emit("settled");
}

// The file did not load, or the browser has no WebGL. The error stops here, because on the
// dev server Vue would throw it again and the message would not show.
onErrorCaptured((error) => {
  if (is_drawn) return;
  console.error(error);
  has_failed.value = true;
  emit("settled");
  return false;
});

const reload = () => window.location.reload();
</script>

<template>
  <div v-if="has_failed" role="alert" class="grid size-full place-content-center justify-items-center gap-4">
    <p>The city could not load.</p>
    <Button gold @click="reload">Try again</Button>
  </div>
  <CityGlobalView3D v-else :view="view" :open="open" :clock="clock" @pick="emit('pick', $event)" @drawn="onDrawn" />
</template>
