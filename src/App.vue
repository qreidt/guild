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

    <CityGlobalView3D :view="city_view" :open="open_panel" />
    <div v-if="open_panel !== null" class="pointer-events-none absolute inset-y-4 right-5 flex max-w-full items-start *:pointer-events-auto">
      <OpenPanel :id="open_panel" @close="open_panel = null" />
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
import {defineAsyncComponent, reactive, ref} from "vue";
import GameControllerSingleton, {GameController} from "./game/controllers/GameController.ts";
import LeftMenu from "./components/left-menu/LeftMenu.vue";
import {useCityView} from "./components/environment/useEnvironmentView.ts";
import OpenPanel from "./components/panels/OpenPanel.vue";
import type {PanelID} from "./components/panels/panels.ts";
import {VILLAGER} from "./components/pictures.ts";

// Loads later, so `three` stays out of the first bundle.
const CityGlobalView3D = defineAsyncComponent(() => import("./components/environment/views/CityGlobalView3D.vue"));

const c = reactive(GameControllerSingleton) as GameController;
const city = c.city;
const city_view = useCityView();

/** The panel over the city. Null shows the city alone. */
const open_panel = ref<PanelID|null>(null);
</script>
