













import { createSoundReturn } from '../../shared/audio/soundReturn.js';

const EPS = 0.005;





export function createSound({ base = './assets', Ctx = globalThis.AudioContext ?? globalThis.webkitAudioContext, fetchFn = globalThis.fetch } = {}) {
  let ctx = null;
  const buffers = new Map(); 
  const loops = new Map(); 
  createSoundReturn({ contexts: () => (ctx ? [ctx] : []) }).install();

  function context() {
    if (ctx || !Ctx) return ctx;
    try { ctx = new Ctx(); } catch { ctx = null; }
    return ctx;
  }

  function load(path) {
    const c = context();
    if (!c || !fetchFn) return null;
    const have = buffers.get(path);
    if (have) return have;
    const p = fetchFn(`${base}/${path}.wav`)
      .then((r) => r.arrayBuffer())
      .then((ab) => new Promise((ok, no) => { const q = c.decodeAudioData(ab, ok, no); if (q?.then) q.then(ok, no); }))
      .then((buf) => { buffers.set(path, buf); return buf; })
      .catch(() => { buffers.delete(path); return null; });
    buffers.set(path, p);
    return p;
  }

  const ready = (path) => { const b = buffers.get(path); return b && typeof b.then !== 'function' ? b : null; };

  
  function play(path, volume = 0.7) {
    const c = context();
    if (!c || c.state === 'closed') return false;
    const buf = ready(path);
    if (!buf) { load(path); return false; }
    try {
      const src = c.createBufferSource();
      src.buffer = buf;
      const g = c.createGain();
      g.gain.value = volume;
      src.connect(g).connect(c.destination);
      src.start();
      return true;
    } catch { return false; }
  }

  
  function loop(name, volume, rate = 1) {
    const c = context();
    if (!c) return;
    const path = `sfx/${name}`;
    let L = loops.get(name);
    const v = Math.max(0, Math.min(1, volume));
    if (v <= 0) {
      if (L?.src) { try { L.src.stop(); } catch {  } L.src = null; }
      return;
    }
    const buf = ready(path);
    if (!buf) { load(path); return; }
    if (!L) { L = { src: null, gain: null, volume: -1, rate: -1 }; loops.set(name, L); }
    if (!L.src) {
      try {
        L.gain = c.createGain();
        L.gain.gain.value = v;
        L.src = c.createBufferSource();
        L.src.buffer = buf;
        L.src.loop = true;
        L.src.playbackRate.value = rate;
        L.src.connect(L.gain).connect(c.destination);
        L.src.start();
        L.volume = v; L.rate = rate;
      } catch { L.src = null; }
      return;
    }
    if (Math.abs(L.volume - v) > EPS) { L.gain.gain.value = v; L.volume = v; }
    if (Math.abs(L.rate - rate) > EPS) { L.src.playbackRate.value = rate; L.rate = rate; }
  }

  function stopLoops() {
    for (const L of loops.values()) {
      if (L.src) { try { L.src.stop(); } catch {  } L.src = null; }
    }
  }

  
  function unlock() {
    const c = context();
    if (!c) return;
    if (c.state !== 'running') { try { c.resume(); } catch {  } }
    try { 
      const s = c.createBufferSource();
      s.buffer = c.createBuffer(1, 1, 22050);
      s.connect(c.destination);
      s.start();
    } catch {  }
  }

  return { play, loop, stopLoops, unlock, load, get context() { return ctx; }, loops };
}
