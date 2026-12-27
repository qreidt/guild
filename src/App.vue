<template>
  <Layout>
    <template #header>
      <button
          type="button"
          class="min-h-11 rounded-2xl px-3.5 font-display text-2xl font-extrabold"
          :class="open_panel === null ? 'bg-gold text-ink' : 'hover:bg-shell-light'"
          :aria-current="open_panel === null ? 'page' : undefined"
          title="Show the whole city"
          @click="close"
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

    <CityStage :view="city_view" :open="open_panel" @pick="pick" @settled="showPage" />
    <div
        v-if="open_panel !== null"
        ref="overlay"
        class="pointer-events-none absolute inset-y-4 right-5 flex max-w-full items-start *:pointer-events-auto"
        :style="{ '--tick': `${c.tick_ms}ms` }"
    >
      <OpenPanel ref="panel" :id="open_panel" @close="close" />
    </div>

    <template #footer>
      <span class="tabular-nums">Tick {{ c.tick }}</span>
      <div class="flex gap-3">
        <SpeedPicker :speed="c.speed" @pick="c.setSpeed($event)" />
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
import SpeedPicker from "./components/SpeedPicker.vue";
import {nextTick, onMounted, onUnmounted, reactive, ref, useTemplateRef} from "vue";
import GameControllerSingleton, {GameController} from "./game/controllers/GameController.ts";
import LeftMenu from "./components/left-menu/LeftMenu.vue";
import CityStage from "./components/environment/CityStage.vue";
import {useCityView} from "./components/environment/useEnvironmentView.ts";
import OpenPanel from "./components/panels/OpenPanel.vue";
import type {PanelID} from "./components/panels/panels.ts";
import {VILLAGER} from "./components/pictures.ts";

const c = reactive(GameControllerSingleton) as GameController;
const city = c.city;
const city_view = useCityView();

/**
 * Take away the loading screen of `index.html` and start the game. The screen is on the page
 * before any script runs, so Vue does not own it.
 */
function showPage() {
  c.resume();
  document.getElementById("app")?.removeAttribute("inert");
  const loading = document.getElementById("loading");
  loading?.animate({opacity: 0}, 400).finished.then(() => loading.remove());
}

/** The panel over the city. Null shows the city alone. */
const open_panel = ref<PanelID|null>(null);
const panel = useTemplateRef("panel");
const overlay = useTemplateRef("overlay");

/** Open a building from the city. The sign that was clicked goes away, so the keyboard moves on. */
async function pick(id: PanelID) {
  open_panel.value = id;
  await nextTick();
  panel.value?.focus();
}

async function close() {
  const id = open_panel.value;
  const had_focus = overlay.value?.contains(document.activeElement);
  open_panel.value = null;
  await nextTick();
  if (had_focus) document.querySelector<HTMLElement>(`[data-panel="${id}"]`)?.focus();
}

function onKeyDown(event: KeyboardEvent) {
  if (event.key === "Escape" && open_panel.value !== null) close();
}

onMounted(() => window.addEventListener("keydown", onKeyDown));
onUnmounted(() => window.removeEventListener("keydown", onKeyDown));
</script>
