

import { serialize, deserialize } from './state.js';
import { ROOMS } from './world.js';

export const SAVE_KEY = 'mossbeard-save-v1';

export function loadSave(storage) {
  try {
    const s = deserialize(storage?.getItem(SAVE_KEY) ?? '');
    return s && ROOMS.includes(s.room) ? s : null;
  } catch { return null; }
}

export function writeSave(storage, s) {
  try { storage?.setItem(SAVE_KEY, serialize(s)); return true; } catch { return false; }
}

export function clearSave(storage) {
  try { storage?.removeItem(SAVE_KEY); } catch {  }
}
