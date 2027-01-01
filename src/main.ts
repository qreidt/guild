import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import { continueGame, startAutosave } from './autosave.ts'
import adventurerService from './modules/adventurers/adventurer.service.ts'
import { parseTraits } from './modules/progression/traits.ts'

// Before the mount, because the page draws the city it finds.
continueGame()
createApp(App).mount('#app')
startAutosave()

// To try a mix by hand, open /guild/?traits=Proud,Patient. It comes after the mount, so a
// typo in the address leaves the game running and shows up in the browser console.
const typed_traits = new URLSearchParams(window.location.search).get('traits')
if (typed_traits !== null) adventurerService.getAll()[0].traits = parseTraits(typed_traits)
