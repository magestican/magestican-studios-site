






import { audio } from './unlock.js';

export const DISPATCH = Object.freeze({
  id: 'agency3',
  band: [250, 4200],   
  drive: 3.8,          
  level: 0.85,         
});

const curve = (() => {
  const c = new Float32Array(1025);
  for (let i = 0; i < c.length; i += 1) c[i] = Math.tanh(((i / 512) - 1) * DISPATCH.drive) / Math.tanh(DISPATCH.drive);
  return c;
})();

export function makeDispatch({ out = audio, get = (url) => fetch(url) } = {}) {
  let voice = null; let loading = null; let failed = null;

  
  function load() {
    const ctx = out.ensure();
    if (!ctx) return Promise.resolve(false);
    if (!loading) {
      failed = null;
      loading = get(new URL(`../../assets/sfx/dispatch/${DISPATCH.id}.m4a`, import.meta.url))
        .then((r) => { if (!r.ok) throw new Error(`${DISPATCH.id}.m4a ${r.status}`); return r.arrayBuffer(); })
        .then((b) => ctx.decodeAudioData(b)).then((b) => { voice = b; return true; })
        .catch((e) => { failed = String(e?.message || e); loading = null; return false; });
    }
    return loading;
  }

  
  function speak(gain) {
    const ctx = out.ensure();
    if (!voice || !ctx || !out.running) return null;
    const [low, high] = DISPATCH.band.map((f) => Math.exp((-2 * Math.PI * f) / ctx.sampleRate));
    const bottom = ctx.createIIRFilter([low, -low], [1, -low]); const top = ctx.createIIRFilter([1 - high], [1, -high]);
    const horn = ctx.createWaveShaper(); horn.curve = curve;
    const level = ctx.createGain(); level.gain.value = gain * DISPATCH.level;
    const src = ctx.createBufferSource(); src.buffer = voice;
    src.connect(bottom); bottom.connect(top); top.connect(horn); horn.connect(level); level.connect(out.sfxBus);
    src.start(ctx.currentTime + 0.01);
    return { seconds: voice.duration, gain: level.gain };
  }

  return { load, speak, get ready() { return !!voice; }, get failure() { return failed; } };
}
