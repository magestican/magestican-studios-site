





import { createGameSfx } from '../../shared/audio/gameSfx.js';
import { createSoundReturn } from '../../shared/audio/soundReturn.js';
import { readyEarly } from '../../../web-engine/brand/uiSound.js';
import { AIR } from './pictures.js';


export const SFX_TAKES = Object.freeze({ rip: 4, name: 4, stroke: 2, found: 1, miss: 2, staple: 3, notice: 1, look: 1, tick: 3, timeup: 1, final: 1 });
export const UI_TAKES = Object.freeze({ press: 3, flip: 2, stamp: 1, back: 1, toggleOn: 1, toggleOff: 1 });

export const BEDS = Object.freeze({ street: 45, evening: 45, corridor: 45, wood: 45, river: 45, yard: 45 });


export const BED_LAP = 0.25;

export const BOARD = Object.freeze({ title: 'street', door: 'evening', room: 'evening', final: 'evening' });

export const TUNE_AFTER = Object.freeze({ title: 0, door: 0, room: 0, final: 5000 });
export const TUNE_REST = 20000; 
export const PIN_MS = 140; 

const GAP_MS = { rip: 90, name: 120, staple: 120 };


export function createBeds({ context, load, later = (f, ms) => setTimeout(f, ms) }) {
  let ctx = null;
  let wanted = null;
  let on = null; 
  let awake = false; 
  const drop = (bed) => {
    bed.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
    later(() => { try { bed.src?.stop(); } catch {  } bed.gain.disconnect(); }, 2500);
  };
  async function change() {
    if (!ctx || !awake || on?.name === wanted) return;
    if (on) drop(on);
    on = null;
    if (!wanted) return;
    const bed = on = { name: wanted, gain: ctx.createGain(), src: null };
    bed.gain.gain.value = 0;
    bed.gain.connect(ctx.destination);
    try {
      const buffer = await ctx.decodeAudioData(await load(bed.name));
      if (on !== bed) return;
      bed.src = ctx.createBufferSource();
      Object.assign(bed.src, { buffer, loop: true, loopStart: BED_LAP, loopEnd: BED_LAP + BEDS[bed.name] });
      bed.src.connect(bed.gain);
      bed.src.start(0, BED_LAP);
      bed.gain.gain.setTargetAtTime(1, ctx.currentTime, 0.8);
    } catch { if (on === bed) on = null; } 
  }
  return {
    set(name) { wanted = name; change(); },
    wake() { awake = true; ctx ??= context(); ctx?.resume()?.catch?.(() => {}); change(); },
    rest() { awake = false; ctx?.suspend()?.catch?.(() => {}); },
    playing: () => (on?.src ? on.name : null),
  };
}



export function createTune({ element, url, later = (f, ms) => setTimeout(f, ms) }) {
  let el = null;
  let wanted = false;
  let awake = false;
  let turn = 0; 
  let waiting = false;
  const go = () => { el.play()?.catch?.(() => {}); }; 
  function begin(ms) {
    const mine = ++turn;
    waiting = ms > 0;
    const start = () => {
      if (mine !== turn) return;
      waiting = false;
      el.volume = 1;
      el.currentTime = 0;
      if (awake) go();
    };
    if (ms > 0) later(start, ms); else start();
  }
  function fade() {
    const mine = ++turn;
    waiting = false;
    let left = 12; 
    const step = () => {
      if (mine !== turn) return;
      left -= 1;
      if (left <= 0) { el.pause(); return; }
      el.volume = left / 12;
      later(step, 40);
    };
    step();
  }
  return {
    set(on, after = 0) {
      if (on === wanted) return;
      wanted = on;
      if (!el) return;
      if (on) begin(after); else fade();
    },
    wake() {
      awake = true;
      if (!el) {
        el = element();
        el.onended = () => { if (wanted) begin(TUNE_REST); };
        el.src = url;
        if (wanted) begin(0);
      } else if (wanted && !waiting && el.paused) go();
    },
    rest() { awake = false; el?.pause(); },
    playing: () => !!el && !el.paused,
    
    due: () => (el && awake && wanted && !waiting ? [el] : []),
  };
}


export function createSound({ sfx, ui, beds, tune, read, write, now = () => performance.now(), later = (f, ms) => setTimeout(f, ms) }) {
  const last = {};
  let scene = '';
  let touched = false;
  let away = false;
  let off = read() === false;
  const on = () => touched && !away && !off;
  const settle = () => { for (const p of [beds, tune]) if (on()) p.wake(); else if (touched) p.rest(); };
  function play(name) {
    const t = now();
    if (!on() || t - (last[name] ?? -1e9) < (GAP_MS[name] ?? 0)) return;
    last[name] = t;
    sfx.play(name);
  }
  return {
    
    scene(name, ground = null) {
      const key = `${name} ${ground}`;
      if (key === scene) return;
      scene = key;
      beds.set(BOARD[name] ?? AIR[ground] ?? null);
      tune.set(name in TUNE_AFTER, TUNE_AFTER[name]);
    },
    
    cue(name, ms = 0) {
      if (!ms) { play(name); return; }
      const mine = scene;
      later(() => { if (scene === mine) play(name); }, ms);
    },
    press(name = 'press') { if (on()) ui.play(name); },
    
    touched() { touched = true; if (on()) settle(); },
    hidden(is) { away = is; settle(); },
    isOn: () => !off,
    turn(is) {
      if (!is && on()) ui.play('toggleOff');
      off = !is;
      write(is);
      settle();
      if (on()) ui.play('toggleOn');
    },
  };
}


export function pageSound({ read, write }) {
  const kit = (dir, takes) => createGameSfx(new URL(`../assets/${dir}/`, import.meta.url), Object.keys(takes), takes);
  const ext = (() => { try { return new Audio().canPlayType('audio/ogg; codecs="opus"') ? 'ogg' : 'm4a'; } catch { return 'm4a'; } })();
  const ui = kit('ui', UI_TAKES);
  if (read() !== false) for (const u of ui.urls.press) readyEarly(u); 
  const at = (path) => new URL(`../assets/${path}.${ext}`, import.meta.url).href;
  let clock = null;
  const beds = createBeds({
    context: () => { const C = globalThis.AudioContext ?? globalThis.webkitAudioContext; clock = C ? new C() : null; return clock; },
    load: async (n) => { const r = await fetch(at(`ambience/${n}`)); if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); },
  });
  const tune = createTune({ element: () => new Audio(), url: at('music/title') });
  const sound = createSound({ sfx: kit('sfx', SFX_TAKES), ui, beds, tune, read, write });
  
  createSoundReturn({ contexts: () => (clock && sound.isOn() ? [clock] : []), elements: () => (sound.isOn() ? tune.due() : []) }).install();
  return Object.assign(sound, { heard: () => ({ bed: beds.playing(), tune: tune.playing() }) });
}
