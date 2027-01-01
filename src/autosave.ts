import { ref } from 'vue';
// The engine first, as in `game/save/format.ts`.
import { loadGame, SAVE_KEY, saveGame, type SaveStorage } from './game/save/storage.ts';

/** Seconds of real time between two saves. */
const SAVE_EVERY = 10;

/** What the player should know about their save. Null when all is well. */
export const save_problem = ref<'unreadable' | 'not-saving' | null>(null);

let timer: ReturnType<typeof setInterval> | undefined;

/** Some browsers throw on the mere mention of `localStorage`, for example with cookies blocked. */
function storage(): SaveStorage | null {
    try {
        return window.localStorage;
    } catch {
        return null;
    }
}

/** Continue the saved game, or start a new one. Call it before anything reads the city. */
export function continueGame(): void {
    const store = storage();
    if (store && loadGame(store) === 'unreadable') save_problem.value = 'unreadable';
}

function save(): void {
    const store = storage();

    if (!store || !saveGame(store)) save_problem.value = 'not-saving';
    else if (save_problem.value === 'not-saving') save_problem.value = null;
}

function saveWhenHidden(): void {
    if (document.visibilityState === 'hidden') save();
}

/** Save from now on: every few seconds, and when the page is hidden or closed. */
export function startAutosave(): void {
    timer = setInterval(save, SAVE_EVERY * 1000);
    // A phone may end a hidden page without another word, and then `pagehide` never comes.
    document.addEventListener('visibilitychange', saveWhenHidden);
    window.addEventListener('pagehide', save);
}

/**
 * Throw the game away and begin a new one. The page loads again, so nothing of the old game
 * can stay behind.
 */
export function startOver(): void {
    // Leaving the page would save the old game once more.
    clearInterval(timer);
    document.removeEventListener('visibilitychange', saveWhenHidden);
    window.removeEventListener('pagehide', save);

    storage()?.removeItem(SAVE_KEY);
    window.location.reload();
}
