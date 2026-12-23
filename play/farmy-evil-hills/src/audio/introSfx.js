




















import { audio } from './unlock.js';


export const INTRO_SOUNDS = Object.freeze({
  farmBed: { files: ['farmBed_01.m4a'], loop: true },
  hens: { files: ['hens_01.m4a'] },
  hensAgain: { files: ['hensAgain_01.m4a'] },
  feed: { files: ['feed_01.m4a', 'feed_02.m4a'] },
  phone: { files: ['phone_01.m4a'] },
  lineOpen: { files: ['lineOpen_01.m4a'] },
  lineDrop: { files: ['lineDrop_01.m4a'] },
  liftoff: { files: ['liftoff_01.m4a'] },
  cabin: { files: ['cabin_01.m4a'] },
  hail: { files: ['hail_01.m4a'] },
  deadAir: { files: ['deadAir_01.m4a', 'deadAir_02.m4a'] },
  fall: { files: ['fall_01.m4a'] },
  impact: { files: ['impact_01.m4a'] },
  wreck: { files: ['wreck_01.m4a'] },
});

const FILES = Object.values(INTRO_SOUNDS).flatMap((s) => s.files);

export function makeIntroSfx({ out = audio, get = (url) => fetch(url) } = {}) {
  let bus = null;
  let cuts = 0;
  let bytes = null;                 
  let decoding = null;
  let failed = null;
  const buffers = new Map();
  const played = Object.create(null);
  let waiting = [];                 

  
  function load() {
    if (!bytes) {
      failed = null;
      bytes = Promise.all(FILES.map(async (file) => {
        const r = await get(new URL(`../../assets/sfx/dj/${file}`, import.meta.url));
        if (!r.ok) throw new Error(`${file} ${r.status}`);
        return [file, await r.arrayBuffer()];
      })).catch((e) => { failed = String(e && e.message ? e.message : e); bytes = null; return []; });
    }
    return bytes;
  }

  
  function begin() {
    waiting = [];
    for (const k of Object.keys(played)) delete played[k];
    const ctx = out.ensure();
    if (!ctx || decoding) return;
    decoding = load().then((all) => Promise.all(all.map(async ([file, b]) => {
      buffers.set(file, await ctx.decodeAudioData(b));
      join();
    }))).then(() => { if (buffers.size < FILES.length) decoding = null; else bytes = null; })
      .catch((e) => { failed = String(e && e.message ? e.message : e); decoding = null; bytes = null; });
  }

  
  function dest() {
    const ctx = out.ensure();
    if (!ctx) return null;
    if (!bus) {
      bus = ctx.createGain();
      bus.gain.value = 1;
      bus.connect(out.sfxBus);
    }
    return bus;
  }

  function start({ id, file, gain, at }) {
    const ctx = out.ctx;
    const buffer = buffers.get(file);
    const { loop } = INTRO_SOUNDS[id];
    const late = Math.max(0, ctx.currentTime - at);
    if (!loop && late >= buffer.duration) return;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = !!loop;
    const g = ctx.createGain();
    
    g.gain.setValueAtTime(late > 0.05 ? 0 : gain, ctx.currentTime);
    if (late > 0.05) g.gain.linearRampToValueAtTime(gain, ctx.currentTime + 0.08);
    src.connect(g);
    g.connect(dest());
    src.start(ctx.currentTime, loop ? late % buffer.duration : late);
    played[id] = (played[id] || 0) + 1;
  }

  function join() {
    const due = waiting.filter((w) => buffers.has(w.file));
    waiting = waiting.filter((w) => !buffers.has(w.file));
    due.forEach(start);
  }

  
  function play(id, { gain = 1 } = {}) {
    const sound = INTRO_SOUNDS[id];
    const ctx = out.ensure();
    if (!sound || !ctx || !out.running) return false;
    
    const n = (played[id] || 0) + waiting.filter((w) => w.id === id).length;
    const cue = { id, file: sound.files[n % sound.files.length], gain, at: ctx.currentTime };
    if (buffers.has(cue.file)) start(cue); else waiting.push(cue);
    return true;
  }

  
  function cut(seconds = 0.03) {
    waiting = [];
    if (!bus) return;
    const t = out.ctx.currentTime;
    bus.gain.cancelScheduledValues(t);
    bus.gain.setValueAtTime(1, t);
    bus.gain.linearRampToValueAtTime(0, t + seconds);
    const old = bus;
    bus = null;
    cuts += 1;
    
    setTimeout(() => { try { old.disconnect(); } catch {  } }, seconds * 1000 + 100);
  }

  return {
    load, begin, play, dest, cut,
    get cuts() { return cuts; },
    get ready() { return buffers.size === FILES.length; },
    get played() { return { ...played }; },
    get failure() { return failed; },
  };
}

export const introSfx = makeIntroSfx();
