// The engine comes first, as in `format.ts`.
import { parseSave } from './format.ts';
import { captureWorld, resetWorld, restoreWorld } from './world.ts';

export const SAVE_KEY = 'guild:save';
/** Where the last save goes that could not be read, so that a new game does not replace it. */
export const UNREADABLE_KEY = 'guild:save:unreadable';

/** The part of `localStorage` that saving needs. */
export type SaveStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/**
 * Continues the saved game. Without a save, or with one that cannot be read, the game is a new
 * one. It never throws.
 */
export function loadGame(storage: SaveStorage): 'new' | 'continued' | 'unreadable' {
    let json: string | null = null;

    try {
        json = storage.getItem(SAVE_KEY);
        if (json === null) return 'new';

        restoreWorld(parseSave(json));
        return 'continued';
    } catch (error) {
        console.warn('[Save] The save could not be read, so a new game starts.', error);
        resetWorld();
        if (json !== null) setAside(storage, json);
        return 'unreadable';
    }
}

function setAside(storage: SaveStorage, json: string): void {
    try {
        // Removed first, because the two together may be more than the browser stores.
        storage.removeItem(SAVE_KEY);
        storage.setItem(UNREADABLE_KEY, json);
    } catch (error) {
        console.warn('[Save] The unreadable save could not be kept.', error);
    }
}

/** Saves the game between two ticks. False when the browser does not store it. */
export function saveGame(storage: SaveStorage): boolean {
    try {
        storage.setItem(SAVE_KEY, JSON.stringify(captureWorld()));
        return true;
    } catch (error) {
        console.warn('[Save] The game could not be saved.', error);
        return false;
    }
}
