





export const SFX_TAKES = Object.freeze({
  armour_creak: 3, bell_cracked: 2, bell_ring: 2, candle_catch: 3, door_creak: 3, oil_squirt: 3,
  raft_water: 3, scissors_snip: 3, stone_iron: 2, stone_night: 2, stone_root: 2, stool_scrape: 3,
  water_ring: 3, torch_flare: 3, moss_swish: 3, leaves_rustle: 3, chimney_puff: 3, stone_hum: 2, page_flutter: 3,
  jackdaw_wings: 3, bat_wings: 3, moth_flutter: 3, gull_cry: 3, owl_hoot: 3, hind_breath: 3, firebird_wings: 3, swan_ripple: 3,
  spell_glim: 3, spell_grow: 3, spell_mend: 3,
});

export function sfxUrl(name, take, ext) {
  return `./assets/sfx/${name}/${name}_${String(take).padStart(2, '0')}.${ext}`;
}

let ext = null;
export function pickExt() {
  if (ext) return ext;
  try { ext = new Audio().canPlayType('audio/ogg; codecs="vorbis"') ? 'ogg' : 'm4a'; } catch { ext = 'm4a'; }
  return ext;
}




export const MUTE_KEY = 'mossbeard-muted';
let muted = false;
const listeners = new Set();

export function loadMuted(store) {
  try { muted = store?.getItem(MUTE_KEY) === '1'; } catch { muted = false; }
  return muted;
}
export function isMuted() { return muted; }
export function setMuted(v, store) {
  muted = !!v;
  try { store?.setItem(MUTE_KEY, muted ? '1' : '0'); } catch {  }
  for (const fn of listeners) { try { fn(muted); } catch {  } }
  return muted;
}
export function onMute(fn) { listeners.add(fn); return () => listeners.delete(fn); }



export const UI_SHOTS = Object.freeze(['back', 'found', 'nothing', 'open', 'page', 'pick', 'restore', 'spend', 'tap']);
export function uiUrl(shot, ext) { return `./assets/ui/${shot}/${shot}.${ext}`; }

export function playMenu(shot) {
  if (muted || !UI_SHOTS.includes(shot)) return null;
  try {
    const a = new Audio(uiUrl(shot, pickExt()));
    a.volume = 0.6;
    a.play().catch(() => {  });
    return a;
  } catch { return null; }
}


export function playSfx(name, rand = Math.random, volume = 0.8) {
  const n = SFX_TAKES[name];
  if (!n || muted) return null;
  try {
    const a = new Audio(sfxUrl(name, 1 + Math.floor(rand() * n), pickExt()));
    a.volume = volume;
    a.play().catch(() => {  });
    return a;
  } catch { return null; }
}
