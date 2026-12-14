import { createSeedState } from '../data/seedData.js';

const STORAGE_KEY = 'skillswap_app_state_v1';

/**
 * Loads persisted SkillSwap state from localStorage, or falls back to fresh demo seed data.
 */
export function loadAppState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = createSeedState();
      saveAppState(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      !Array.isArray(parsed.members) ||
      !Array.isArray(parsed.offers) ||
      !Array.isArray(parsed.sessions) ||
      !Array.isArray(parsed.ledger)
    ) {
      const fresh = createSeedState();
      saveAppState(fresh);
      return fresh;
    }
    return parsed;
  } catch {
    return createSeedState();
  }
}

/**
 * Saves the current SkillSwap state to localStorage.
 */
export function saveAppState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private browsing errors gracefully
  }
}

/**
 * Restores the original fictional sample data and persists it immediately.
 */
export function resetAppState() {
  const fresh = createSeedState();
  saveAppState(fresh);
  return fresh;
}
