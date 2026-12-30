








import { audio } from './unlock.js';
import { CALL_LINES, DOYLE_LINES } from '../../../../web-engine/horror/barks.js';
import { makeCallLine } from './callLine.js';
import { DISPATCH, makeDispatch } from './dispatch.js';
import { makeXanderVoice } from './xanderVoice.js';













export const gunSfx = { shots: 0, dry: 0, fromSheet: 0 };





































export const voxSheet = (() => {
  let manifest = null;
  let buffer = null;
  let loading = null;
  let failed = null;
  let played = 0;
  let lastId = null;
  let his = null;       
  let theirs = null;    
  const doyle = new Map();   
  let doyleAsked = false;
  let doyleFailed = null;
  const xander = makeXanderVoice();
  const calls = makeCallLine({ animals: (...a) => sfxSheet.play(...a) });
  const dispatch = makeDispatch();   

  

  function loadDoyle() {
    const ctx = doyleAsked ? null : audio.ensure();
    if (!ctx) return;
    doyleAsked = true;
    for (const { id } of DOYLE_LINES) {
      fetch(new URL(`../../assets/sfx/doyle/${id}.m4a`, import.meta.url))
        .then((r) => { if (!r.ok) throw new Error(`${id}.m4a ${r.status}`); return r.arrayBuffer(); })
        .then((a) => ctx.decodeAudioData(a)).then((buf) => { doyle.set(id, buf); })
        .catch((e) => { doyleFailed = String(e?.message || e); });
    }
  }

  async function loadSheet() {
    const ctx = audio.ensure();
    if (!ctx) return false;
    if (buffer) return true;
    if (failed) return false;
    if (!loading) {
      loading = (async () => {
        const r = await fetch(new URL('../../assets/sfx/vox.json', import.meta.url));
        if (!r.ok) throw new Error(`vox manifest ${r.status}`);
        manifest = await r.json();
        const a = await fetch(new URL('../../assets/sfx/vox.webm', import.meta.url));
        if (!a.ok) throw new Error(`vox.webm ${a.status}`);
        buffer = await ctx.decodeAudioData(await a.arrayBuffer());
        return true;
      })().catch((e) => { failed = String(e && e.message ? e.message : e); loading = null; return false; });
    }
    return loading;
  }

  
  async function load() {
    const [up] = await Promise.all([loadSheet(), xander.loadFilm()]);
    return up;
  }

  

  function speak(id, gain = 0.85, seconds = Infinity) {
    const ctx = audio.ensure();
    if (!ctx || !audio.running) return 0;
    if (id === DISPATCH.id || CALL_LINES.some((l) => l.id === id)) {   
      const on = id === DISPATCH.id ? dispatch.speak(gain) : calls.speak(id, gain);
      if (!on) return 0;
      theirs = on.gain; played += 1; lastId = id;
      return on.seconds;
    }
    const own = doyle.get(id) || xander.get(id);
    const clip = own ? { offset: 0, duration: own.duration } : buffer && manifest?.clips[id];
    if (!clip) return 0;
    const src = ctx.createBufferSource();
    src.buffer = own || buffer;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(g);
    g.connect(audio.sfxBus);
    const heard = Math.min(seconds, clip.duration);
    if (heard < clip.duration) g.gain.setTargetAtTime(0, ctx.currentTime + heard - 0.03, 0.01);   
    src.start(ctx.currentTime + 0.01, clip.offset, heard);
    if (/^(x_|d-)/.test(id)) his = g.gain; else theirs = g.gain;
    played += 1;
    lastId = id;
    return heard;
  }

  
  function hush() {
    his?.setTargetAtTime(0, audio.ensure().currentTime, 0.02);   
    his = null;
  }

  
  function silence() {
    theirs?.setTargetAtTime(0, audio.ensure().currentTime, 0.05);
    theirs = null;
  }

  return {
    load,
    loadDoyle,
    
    loadCalls: (deck) => Promise.all([calls.load(deck), xander.loadDeck(deck)]),
    loadDispatch: () => dispatch.load(),
    get dispatch() { return { ready: dispatch.ready, failure: dispatch.failure }; },
    get calls() { return { ready: calls.ready, failure: calls.failure, played: calls.played }; },
    speak,
    hush,
    get xander() { return { ready: xander.ready, failure: xander.failure }; },
    get doyle() { return { ready: doyle.size, failure: doyleFailed }; },
    silence,
    get ready() { return !!buffer; },
    get failure() { return failed; },
    get played() { return played; },
    get lastId() { return lastId; },
  };
})();

export const sfxSheet = (() => {
  const MANIFEST = '../../assets/sfx/sfx.json';
  let manifest = null;
  let buffer = null;
  let loading = null;
  let failed = null;
  
  
  
  const last = new Map();
  let played = 0;
  
  
  
  const byEffect = Object.create(null);

  async function load() {
    const ctx = audio.ensure();
    if (!ctx) return false;
    if (buffer) return true;
    if (failed) return false;
    if (!loading) {
      loading = (async () => {
        const r = await fetch(new URL(MANIFEST, import.meta.url));
        if (!r.ok) throw new Error(`sfx manifest ${r.status}`);
        manifest = await r.json();
        const a = await fetch(new URL('../../assets/sfx/sfx.webm', import.meta.url));
        if (!a.ok) throw new Error(`sfx.webm ${a.status}`);
        buffer = await ctx.decodeAudioData(await a.arrayBuffer());
        return true;
      })().catch((e) => { failed = String(e && e.message ? e.message : e); loading = null; return false; });
    }
    return loading;
  }

  

















  function play(effect, {
    gain = 1, rate = 1, dest = null, when = 0, loop = false,
  } = {}) {
    const ctx = audio.ensure();
    if (!ctx || !audio.running || !buffer || !manifest) return false;
    const names = manifest.effects[effect];
    if (!names || !names.length) return false;
    let name;
    if (names.length === 1) {
      [name] = names;
    } else {
      const prev = last.get(effect);
      const pool = names.filter((n) => n !== prev);
      name = pool[Math.floor(Math.random() * pool.length)];
    }
    last.set(effect, name);
    const clip = manifest.clips[name];
    if (!clip) return false;
    if (loop && !clip.wrap) return false;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = rate;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(g);
    g.connect(dest || audio.sfxBus);
    const t = ctx.currentTime + Math.max(0, when) + 0.002;
    if (loop) {
      src.loop = true;
      src.loopStart = clip.offset;
      src.loopEnd = clip.offset + clip.duration - clip.wrap;
      
      
      g.gain.value = 0.0001;
      g.gain.setTargetAtTime(gain, t, 0.4);
      src.start(t, clip.offset);
      played += 1;
      byEffect[effect] = (byEffect[effect] || 0) + 1;
      return {
        gain: g,
        stop(fadeSec = 0.6) {
          g.gain.setTargetAtTime(0.0001, ctx.currentTime, Math.max(0.02, fadeSec / 3));
          
          
          
          setTimeout(() => { try { src.stop(); } catch {  } }, fadeSec * 1000 + 400);
        },
      };
    }
    
    
    src.start(t, clip.offset, clip.duration / rate);
    played += 1;
    byEffect[effect] = (byEffect[effect] || 0) + 1;
    return true;
  }

  return {
    load,
    play,
    get ready() { return !!buffer; },
    get failure() { return failed; },
    get played() { return played; },
    get byEffect() { return { ...byEffect }; },
    
    
    get effectNames() { return manifest ? Object.keys(manifest.effects) : null; },
  };
})();
