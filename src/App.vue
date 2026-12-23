<template>
  <Layout>
    <template #header>
      <button
          type="button"
          class="min-h-11 rounded-2xl px-3.5 font-display text-2xl font-extrabold"
          :class="open_panel === null ? 'bg-gold text-ink' : 'hover:bg-shell-light'"
          :aria-current="open_panel === null ? 'page' : undefined"
          title="Show the whole city"
          @click="open_panel = null"
      >City</button>
      <div class="flex flex-1 justify-center gap-3 text-lg">
        <GoldAmount :amount="city.money" :size="26" class="min-h-10 rounded-full bg-shell-deep pr-4 pl-2" />
        <span class="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-shell-deep pr-4 pl-2 font-extrabold">
          <img :src="VILLAGER" alt="" width="30" height="30" />
          {{ city.citizens_count }} citizens
        </span>
      </div>
    </template>

    <template #left-menu>
      <LeftMenu :buildings="city.buildings" :open="open_panel" @open="open_panel = $event" />
    </template>

    <div v-if="isWorkshop(open_panel)" class="absolute inset-0 flex items-start justify-end px-5 py-4">
      <OpenPanel :id="open_panel" @close="open_panel = null" />
    </div>
    <div v-else class="h-full overflow-y-auto bg-gray-900">
      <AdventurerRoster v-if="open_panel === ROSTER" />
      <MarketPanel
          v-else-if="activeBuilding instanceof Market"
          :market="activeBuilding"
      />
      <EnvironmentView v-else :building-id="open_panel" />
    </div>

    <template #footer>
      <span class="tabular-nums">Tick {{ c.tick }}</span>
      <div class="flex gap-3">
        <Button gold @click="c.running ? c.pause() : c.resume()">
          {{ c.running ? 'Pause' : 'Resume' }}
        </Button>
        <Button @click="c.nextTick(true)">Next tick</Button>
      </div>
    </template>
  </Layout>
</template>

<script setup lang="ts">
import Layout from "./Layout.vue";
import Button from "./components/Button.vue";
import GoldAmount from "./components/GoldAmount.vue";
import {computed, reactive, ref} from "vue";
import GameControllerSingleton, {GameController} from "./game/controllers/GameController.ts";
import LeftMenu from "./components/left-menu/LeftMenu.vue";
import {BuildingID, type BaseBuilding} from "./game/city/buildings/common/Building.ts";
import {Market} from "./game/city/buildings/Market.ts";
import MarketPanel from "./components/buildings/MarketPanel.vue";
import EnvironmentView from "./components/environment/EnvironmentView.vue";
import AdventurerRoster from "./components/adventurers/AdventurerRoster.vue";
import {ROSTER, type PanelID} from "./components/panels/panels.ts";
import OpenPanel from "./components/panels/OpenPanel.vue";
import {VILLAGER} from "./components/pictures.ts";

const c = reactive(GameControllerSingleton) as GameController;
const city = c.city;

/** Null shows the city alone. */
const open_panel = ref<PanelID|null>(null);

// The other three screens move into the house panel next.
function isWorkshop(id: PanelID|null): id is BuildingID {
  return id !== null && id !== ROSTER && id !== BuildingID.Market && id !== BuildingID.AdventurersGuild;
}

const activeBuilding = computed<BaseBuilding|null>(() => {
  if (open_panel.value === null || open_panel.value === ROSTER) {
    return null;
  }

  return city.buildings.get(open_panel.value) ?? null;
});
</script>
