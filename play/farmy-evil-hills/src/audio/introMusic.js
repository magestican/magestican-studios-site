













import { audio } from './unlock.js';

export const INTRO_MUSIC = Object.freeze({
  file: 'introCue.m4a',
  
  gain: 2.0,         
  duck: 0.65,        
  duckIn: 0.12, duckOut: 0.45,   
  drift: 0.3,        
  every: 1.5,        
  resync: 0.08,      
});

export function makeIntroMusic({ out = audio, get = (url) => fetch(url) } = {}) {
  
  let file = INTRO_MUSIC.file;
  const bytes = new Map();   
  const buffers = new Map();
  const decoding = new Map();
  let failed = null;
  let voice = null;          
  let duckUntil = -1;        
  let ducked = false;
  let over = false;          
  let starts = 0;

  
  function load(name = INTRO_MUSIC.file) {
    if (!bytes.has(name)) {
      failed = null;
      bytes.set(name, get(new URL(`../../assets/music/${name}`, import.meta.url)).then((r) => {
        if (!r.ok) throw new Error(`${name} ${r.status}`);
        return r.arrayBuffer();
      }).catch((e) => { failed = String(e && e.message ? e.message : e); bytes.delete(name); return null; }));
    }
    return bytes.get(name);
  }

  function decode(ctx) {
    const name = file;
    if (!decoding.has(name)) {
      decoding.set(name, load(name).then((b) => (b ? ctx.decodeAudioData(b) : null))
        .then((d) => { if (d) buffers.set(name, d); else decoding.delete(name); })
        .catch((e) => { failed = String(e && e.message ? e.message : e); }));
    }
    return decoding.get(name);
  }

  function drop(seconds) {
    if (!voice) return;
    const { src, g } = voice;
    const t = out.ctx.currentTime;
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(g.gain.value, t);
    g.gain.linearRampToValueAtTime(0, t + seconds);
    try { src.stop(t + seconds + 0.02); } catch {  }
    voice = null;
  }

  function startAt(ctx, t, fade) {
    const src = ctx.createBufferSource();
    src.buffer = buffers.get(file);
    const g = ctx.createGain();
    const now = ctx.currentTime;
    const level = INTRO_MUSIC.gain * (ducked ? INTRO_MUSIC.duck : 1);
    g.gain.setValueAtTime(fade ? 0 : level, now);
    if (fade) g.gain.linearRampToValueAtTime(level, now + fade);
    src.connect(g);
    g.connect(out.musicBus);
    src.start(now, t);
    voice = { src, g, zero: now - t, since: now };
    starts += 1;
  }

  
  function begin(name = INTRO_MUSIC.file) {
    drop(0.02);
    file = name;
    duckUntil = -1; ducked = false; over = false; starts = 0;
    const ctx = out.ensure();
    if (ctx) decode(ctx);
  }

  
  function follow(t) {
    const ctx = out.ctx;
    if (over || !ctx || !out.running) return;
    const buffer = buffers.get(file);
    if (!buffer) { decode(ctx); return; }
    if (t >= buffer.duration) return;
    const talk = t < duckUntil;
    if (voice && talk !== ducked) {
      voice.g.gain.setTargetAtTime(INTRO_MUSIC.gain * (talk ? INTRO_MUSIC.duck : 1), ctx.currentTime,
        talk ? INTRO_MUSIC.duckIn : INTRO_MUSIC.duckOut);
    }
    ducked = talk;
    if (!voice) startAt(ctx, t, t > 0.1 ? 0.4 : 0);
    else if (Math.abs(ctx.currentTime - voice.zero - t) > INTRO_MUSIC.drift && ctx.currentTime - voice.since > INTRO_MUSIC.every) {
      drop(INTRO_MUSIC.resync);
      startAt(ctx, t, INTRO_MUSIC.resync);
    }
  }

  
  function speech(t, dur) { duckUntil = Math.max(duckUntil, t + dur); }

  
  function fade(seconds) {
    if (over) return;
    over = true;
    drop(seconds);
  }

  return {
    load, begin, follow, speech, fade,
    
    finish() { over = true; voice = null; },
    get ready() { return buffers.has(file); },
    get file() { return file; },
    get playing() { return !!voice; },
    get at() { return voice ? out.ctx.currentTime - voice.zero : -1; },
    get starts() { return starts; },
    get failure() { return failed; },
  };
}

export const introMusic = makeIntroMusic();
