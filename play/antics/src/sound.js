





import { createSoundReturn } from '../../shared/audio/soundReturn.js';
import { createGameSfx } from '../../shared/audio/gameSfx.js';
import { createVoice } from './voice.js';
import { dark } from './sim/hours.js';
import { VOICE_SECONDS } from './voiceLength.js';
import { readyEarly } from '../../../web-engine/brand/uiSound.js';


export const SFX_TAKES = Object.freeze({
  snip: 4, leafdown: 3, crumb: 3, greet: 3, knock: 3, drip: 3, scout: 1, delivered: 2, hatch: 1, room: 1, module: 1, mist: 1, brush: 1,
  love: 2, found: 1, shoo: 3, buzz: 4,
  wings: 4, whirr: 3, founded: 1,
});
export const UI_TAKES = Object.freeze({ tap: 2, start: 1, back: 1, toggle: 1, ride: 1 });

export const BEDS = Object.freeze({ room: 60, night: 60, nest: 45, rain: 60 });


export const BED_LAP = 0.25;


export const AIR = 0.3;



export const MUSIC = Object.freeze({ home: { quiet: 75 }, parade: { quiet: 25, from: 8 } });


export const CUE_GAP_MS = Object.freeze({ snip: 900, crumb: 1300, greet: 2200, delivered: 9000, knock: 180, hatch: 1500, leafdown: 120, drip: 1000, buzz: 5500, wings: 800, whirr: 400 });
const FAR_GAP = 5; 
const CUE = { crumb: 'crumb', told: 'greet', love: 'love', leaf: 'leafdown', delivered: 'delivered', hatch: 'hatch', room: 'room', module: 'module', mist: 'mist', water: 'mist', sip: 'drip', tidy: 'brush', opens: 'wings', lifts: 'whirr' };
const SMALL = new Set(['snip', 'crumb', 'greet', 'drip']), SEEN = new Set([...SMALL, 'scout', 'delivered', 'love', 'wings', 'whirr']);
const CLOSE = 30; 
const DRIPS = [2100, 3300, 5200];

export const CALL_MS = 1700;

const clamp = (v) => Math.max(0, Math.min(1, v));


export function bedLevels({ ants, span, deep, hour, wet = 0 }) {
  const day = 1 - dark(hour), near = clamp((60 - span) / 48), dry = 1 - 0.8 * clamp(wet);
  return {
    room: dry * Math.sin((day * Math.PI) / 2), night: day === 1 ? 0 : dry * Math.cos((day * Math.PI) / 2), rain: clamp(wet),
    nest: Math.sqrt(clamp(ants / 150)) * (0.3 + 0.7 * near) * (deep ? 1 : 0.45),
  };
}


export function createBeds({ context, load }) {
  const gains = {};
  let ctx = null, awake = false, all = null, low = false;
  async function start(name) {
    const gain = gains[name] = ctx.createGain();
    gain.gain.value = 0; gain.connect(all);
    try {
      const src = ctx.createBufferSource();
      src.buffer = await ctx.decodeAudioData(await load(name));
      Object.assign(src, { loop: true, loopStart: BED_LAP, loopEnd: BED_LAP + BEDS[name] });
      src.connect(gain); src.start(0, BED_LAP);
    } catch { setTimeout(() => { delete gains[name]; }, 10000); } 
  }
  return {
    wake() { awake = true; if (!ctx && (ctx = context())) { all = ctx.createGain(); all.gain.value = AIR; all.connect(ctx.destination); } ctx?.resume()?.catch?.(() => {}); },
    rest() { awake = false; ctx?.suspend()?.catch?.(() => {}); },
    
    duck(is) { if (all && is !== low) all.gain.setTargetAtTime(is ? AIR / 2 : AIR, ctx.currentTime, 0.15); low = is; },
    set(levels) {
      if (!awake || !ctx) return;
      for (const [name, v] of Object.entries(levels)) {
        if (!gains[name] && v > 0) start(name);
        gains[name]?.gain.setTargetAtTime(v, ctx.currentTime, 0.8);
      }
    },
  };
}




export function createMusic({ element, url, now = () => performance.now(), later = (f, ms) => setTimeout(f, ms) }) {
  let goal = 1, moving = false, el = null, awake = false, playing = false, ended = 0;
  const over = () => { playing = false; ended = now(); };
  const go = () => { el.play()?.catch?.(() => {}); }; 
  const step = () => { 
    const d = goal - el.volume;
    moving = Math.abs(d) > 0.01;
    el.volume = moving ? el.volume + Math.sign(d) * Math.min(Math.abs(d), 0.06) : goal;
    if (moving) later(step, 30);
  };
  const begin = (name) => { playing = true; el.src = url(name); go(); };
  return {
    wake() {
      awake = true;
      if (!el) { el = element(); el.onended = el.onerror = over; begin('home'); } else if (playing && el.paused) go();
    },
    rest() { awake = false; el?.pause(); },
    
    duck(is) { goal = is ? 0.45 : 1; if (el && !moving) step(); },
    set(carrying) {
      if (!awake || playing) return;
      const name = carrying >= MUSIC.parade.from ? 'parade' : 'home';
      if (now() - ended > MUSIC[name].quiet * 1000) begin(name);
    },
  };
}


export function createSound({ sfx, ui, beds, music, voice, read, write, now = () => performance.now(), later = (f, ms) => setTimeout(f, ms) }) {
  const last = {}, fresh = new Set();
  let touched = false, away = false, muted = read();
  const on = () => touched && !away && !muted;
  const settle = () => { if (touched) for (const p of [beds, music, voice]) if (on()) p.wake(); else p.rest(); };
  function play(cue, far = false) {
    const t = now();
    if (!on() || t - (last[cue] ?? -1e9) < (CUE_GAP_MS[cue] ?? 0) * (far ? FAR_GAP : 1)) return;
    last[cue] = t; sfx.play(cue);
  }
  return {
    play,
    
    say: (id) => { voice.say(id); },
    speech: () => voice.state(),
    press: (name) => { if (on()) ui.play(name); },
    
    event(e, at = {}) {
      let cue = CUE[e.type];
      if (e.type === 'leaf') fresh.add(e.id);
      if (e.type === 'rainover') for (const ms of DRIPS) later(() => play('drip'), ms); 
      if (e.type === 'cut') cue = fresh.delete(at.leaf) ? 'scout' : 'snip'; 
      if (!cue || (SEEN.has(cue) && !at.seen)) return;
      play(cue, SMALL.has(cue) && at.span > CLOSE);
      if (cue === 'mist') for (const ms of DRIPS) later(() => play('drip'), ms);
    },
    air: (state) => { if (on()) { beds.set(bedLevels(state)); music.set(state.carrying); } },
    

    touched() { const first = !touched; touched = true; if (on()) settle(); return first && on(); },
    hidden(is) { away = is; settle(); },
    isMuted: () => muted,
    setMuted(is) { muted = !!is; write(muted); settle(); },
  };
}


export function pageSound({ read, write, first = 'leaf', founded = false }) {
  const kit = (dir, takes) => createGameSfx(new URL(`../assets/${dir}/`, import.meta.url), Object.keys(takes), takes);
  const ext = (() => { try { return new Audio().canPlayType('audio/ogg; codecs="opus"') ? 'ogg' : 'm4a'; } catch { return 'm4a'; } })();
  const ui = kit('ui', UI_TAKES), sfx = kit('sfx', SFX_TAKES);
  if (!read()) { readyEarly(ui.urls.start[0]); if (founded) readyEarly(sfx.urls.founded[0]); } 
  let clock; 
  const context = () => { if (clock === undefined) { const C = globalThis.AudioContext ?? globalThis.webkitAudioContext; clock = C ? new C() : null; } return clock; };
  const load = (dir) => async (n) => { const r = await fetch(new URL(`../assets/${dir}/${n}.${ext}`, import.meta.url)); if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); };
  const beds = createBeds({ context, load: load('ambience') });
  const music = createMusic({ element: () => new Audio(), url: (m) => new URL(`../assets/music/${m}.${ext}`, import.meta.url).href });
  const all = createSound({
    sfx, ui,
    beds, music, voice: createVoice({ context, load: load('voice'), has: (id) => id in VOICE_SECONDS, first, duck: (is) => { beds.duck(is); music.duck(is); } }),
    read, write,
  });
  createSoundReturn({ contexts: () => (clock && !all.isMuted() ? [clock] : []) }).install(); 
  return all;
}
