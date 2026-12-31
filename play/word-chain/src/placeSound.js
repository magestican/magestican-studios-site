










import { createLobbyMusic } from '../../../web-engine/audio/lobbyMusic.js';
import { createAudioUnlock } from '../../shared/audio/iosUnlock.js';

export const KEY = 'magestican:v1:place-sound:word-chain';
export const ALONE = 1;
export const UNDER_MUSIC = 0.35;

export const wheelsAt = (place) => (place === 'seungbu' ? 'rock' : 'roll');

export const wheelLevel = (pace) => (pace > 0 ? Math.min(1, 0.5 * pace ** 0.3) : 0);

const TURN_S = 0.35;      
const LEAVE_S = 1.6;      
const START_EVENTS = ['click', 'touchend', 'keydown']; 





export function createPlaceSound({
  manifestUrl, musicOn = () => false, silenced = () => false,
  root = globalThis.document?.documentElement, events = globalThis, storage = null, createPlayer = createLobbyMusic,
  watch = (el, fn) => new globalThis.MutationObserver(fn).observe(el, { attributes: true, attributeFilter: ['data-place'] }),
  makeContext = () => { const C = globalThis.AudioContext || globalThis.webkitAudioContext; return C ? new C() : null; },
}) {
  const store = () => storage ?? globalThis.localStorage;
  let on = (() => { try { return store().getItem(KEY) !== 'off'; } catch { return true; } })();
  let ctx = null;
  let master = null;
  let wheels = null;       
  let rolling = false;     
  let pace = 0;
  const players = new Map();
  const wanted = new Set();

  const ensureContext = () => {
    if (ctx) return ctx;
    ctx = makeContext();
    if (!ctx) return null;
    master = ctx.createGain();
    master.gain.value = level();
    master.connect(ctx.destination);
    wheels = ctx.createGain();
    wheels.gain.value = 0;
    wheels.connect(master);
    return ctx;
  };
  const level = () => (musicOn() ? UNDER_MUSIC : ALONE);
  const heard = () => on && !silenced();
  
  const unlock = createAudioUnlock({ ensureContext: () => (heard() ? ensureContext() : null), currentContext: () => ctx, isMuted: () => !heard(), sleepWhenHidden: true });

  function turn(param, to) {
    const now = ctx.currentTime;
    param.cancelScheduledValues(now);
    param.setValueAtTime(param.value, now);
    param.linearRampToValueAtTime(to, now + TURN_S);
  }
  function play(id, destination) {
    if (!players.has(id)) players.set(id, createPlayer({ ctx, destination, manifestUrl, gain: 1, trackId: id }));
    wanted.add(id);
    
    Promise.resolve(players.get(id).play()).then(() => { if (!wanted.has(id)) players.get(id).stop({ fade: 0.05 }); }, () => {});
  }

  
  function fit() {
    if (!ctx) return;
    const place = root?.dataset.place;
    const now = heard() && place ? [place, ...(rolling ? [wheelsAt(place)] : [])] : [];
    for (const id of [...wanted]) if (!now.includes(id)) { wanted.delete(id); players.get(id).stop({ fade: LEAVE_S }); }
    for (const id of now) if (!wanted.has(id)) play(id, id === place ? master : wheels);
    turn(master.gain, level());
    turn(wheels.gain, rolling ? wheelLevel(pace) : 0);
  }

  function begin() {
    if (!heard()) return;
    for (const t of START_EVENTS) events.removeEventListener(t, begin, true);
    if (unlock.unlock()) fit();
  }

  return {
    
    install() {
      unlock.install();
      for (const t of START_EVENTS) events.addEventListener(t, begin, true);
      if (root) watch(root, fit);
    },
    isOn: () => on,
    
    setOn(value) {
      on = !!value;
      try { store().setItem(KEY, on ? 'on' : 'off'); } catch {  }
      if (on) begin();
      fit();
      return on;
    },
    
    fit,
    
    hear(rate) {
      rolling = rate !== null;
      pace = rate ?? 0;
      fit();
    },
    
    view: () => ({
      on, context: ctx?.state ?? null, wanted: [...wanted], level: master?.gain.value ?? null, wheels: wheels?.gain.value ?? null,
      beds: Object.fromEntries([...players].map(([id, p]) => [id, p.state?.() ?? null])),
    }),
  };
}
