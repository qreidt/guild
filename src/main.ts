import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import adventurerService from './modules/adventurers/adventurer.service.ts'
import { parseTraits } from './modules/progression/traits.ts'

createApp(App).mount('#app')

// To try a mix by hand, open /guild/?traits=Proud,Patient. It comes after the mount, so a
// typo in the address leaves the game running and shows up in the browser console.
const typed_traits = new URLSearchParams(window.location.search).get('traits')
if (typed_traits !== null) adventurerService.getAll()[0].traits = parseTraits(typed_traits)
