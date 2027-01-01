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
      <div class="flex flex-1 justify-end text-lg">
        <GoldAmount :amount="guild_gold" :size="26" class="min-h-10 rounded-full bg-shell-deep pr-4 pl-2" title="The guild's gold" />
      </div>
      <div class="flex shrink-0 items-center gap-3">
        <GameClock :tick="c.tick" />
        <PauseButton :running="c.running" @click="c.running ? c.pause() : c.resume()" />
        <SpeedPicker :speed="c.speed" @pick="c.setSpeed($event)" />
      </div>
    </template>

    <template #left-menu>
      <LeftMenu :buildings="city.buildings" :open="open_panel" @open="open_panel = $event" />
      <StartOver class="mt-3" @confirm="startOver" />
    </template>

    <CityStage :view="city_view" :open="open_panel" :clock="c" @pick="pick" @settled="showPage" />
    <div
        v-if="open_panel !== null"
        ref="overlay"
        class="pointer-events-none absolute inset-y-4 right-5 flex max-w-full items-start *:pointer-events-auto"
        :style="{ '--tick': `${c.tick_ms}ms` }"
    >
      <OpenPanel ref="panel" :id="open_panel" @close="close" />
    </div>
    <SaveNotice />
  </Layout>
</template>

<script setup lang="ts">
import Layout from "./Layout.vue";
import GameClock from "./components/GameClock.vue";
import GoldAmount from "./components/GoldAmount.vue";
import SaveNotice from "./components/SaveNotice.vue";
import StartOver from "./components/StartOver.vue";
import PauseButton from "./components/PauseButton.vue";
import SpeedPicker from "./components/SpeedPicker.vue";
import {nextTick, onMounted, onUnmounted, reactive, ref, useTemplateRef} from "vue";
import GameControllerSingleton, {GameController} from "./game/controllers/GameController.ts";
import LeftMenu from "./components/left-menu/LeftMenu.vue";
import CityStage from "./components/environment/CityStage.vue";
import {useCityView, useGuildGold} from "./components/environment/useEnvironmentView.ts";
import {startOver} from "./autosave.ts";
import OpenPanel from "./components/panels/OpenPanel.vue";
import type {PanelID} from "./components/panels/panels.ts";

const c = reactive(GameControllerSingleton) as GameController;
const city = c.city;
const city_view = useCityView();
const guild_gold = useGuildGold();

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
