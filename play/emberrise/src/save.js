




import { CLIMBS } from './sim.js';

export const SAVE_KEY = 'emberrise.v1';
export const DIFFICULTIES = ['gentle', 'normal', 'hard'];

export function freshSave() {
  return {
    
    difficulty: 'gentle',
    climbs: CLIMBS.map(() => ({ done: false, stars: 0, bestTime: null, bestHeight: 0 })),
    seen: CLIMBS.map(() => false), 
    reduceMotion: false, 
    music: true, 
    night: { best: 0 }, 
  };
}


export function markSeen(save, index) {
  if (save.seen && index >= 0 && index < save.seen.length) save.seen[index] = true;
  return save;
}

function clean(raw) {
  const s = freshSave();
  if (!raw || typeof raw !== 'object') return s;
  if (DIFFICULTIES.includes(raw.difficulty)) s.difficulty = raw.difficulty;
  if (raw.reduceMotion === true) s.reduceMotion = true;
  if (raw.music === false) s.music = false;
  const nb = raw.night && raw.night.best;
  if (Number.isFinite(nb) && nb > 0) s.night.best = Math.round(nb);
  
  
  const seen = Array.isArray(raw.seen) ? raw.seen : [];
  const done = Array.isArray(raw.climbs) ? raw.climbs : [];
  s.seen = s.seen.map((_, i) => seen[i] === true || done[i]?.done === true);
  if (Array.isArray(raw.climbs)) {
    raw.climbs.slice(0, CLIMBS.length).forEach((c, i) => {
      if (!c || typeof c !== 'object') return;
      const d = s.climbs[i];
      d.done = c.done === true;
      d.stars = Number.isInteger(c.stars) ? Math.max(0, Math.min(3, c.stars)) : 0;
      d.bestTime = Number.isFinite(c.bestTime) && c.bestTime > 0 ? c.bestTime : null;
      d.bestHeight = Number.isFinite(c.bestHeight) && c.bestHeight > 0 ? c.bestHeight : 0;
    });
  }
  return s;
}

export function loadSave(storage) {
  try {
    const text = storage && storage.getItem(SAVE_KEY);
    return clean(text ? JSON.parse(text) : null);
  } catch {
    return freshSave();
  }
}

export function writeSave(storage, save) {
  try {
    storage && storage.setItem(SAVE_KEY, JSON.stringify(save));
    return true;
  } catch {
    return false; 
  }
}


export function isUnlocked(save, index) {
  return index === 0 || (index > 0 && index < CLIMBS.length && save.climbs[index - 1].done);
}


export function recordRun(save, index, { done, stars = 0, time = null, height = 0 }) {
  const c = save.climbs[index];
  if (!c) return save;
  if (done) {
    c.done = true;
    c.stars = Math.max(c.stars, stars);
    if (Number.isFinite(time) && (c.bestTime == null || time < c.bestTime)) c.bestTime = time;
  }
  if (Number.isFinite(height)) c.bestHeight = Math.max(c.bestHeight, Math.round(height));
  return save;
}



export function continueClimb(save) {
  for (let i = 0; i < CLIMBS.length; i++) if (!save.climbs[i].done) return i;
  return CLIMBS.length - 1;
}

export function isFirstVisit(save) {
  return save.climbs.every((c) => !c.done && c.bestHeight === 0);
}


export function isNightOpen(save) {
  return save.climbs[CLIMBS.length - 1].done;
}

export function recordNight(save, height) {
  if (Number.isFinite(height)) save.night.best = Math.max(save.night.best, Math.round(height));
  return save;
}
