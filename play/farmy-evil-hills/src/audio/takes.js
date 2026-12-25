








import { audio } from './unlock.js';


export function makeTakes(takes, { out = audio, get = (url) => fetch(url), random = Math.random } = {}) {
  const files = Object.values(takes).flat();
  const buffers = new Map();
  const last = new Map();
  const byEffect = Object.create(null);
  let loading = null;
  let failed = null;

  function load() {
    const ctx = out.ensure();
    if (!ctx) return Promise.resolve(false);
    if (!loading) {
      failed = null;
      loading = Promise.all(files.map(async (file) => {
        if (buffers.has(file)) return;
        const r = await get(new URL(`../../assets/sfx/dj/${file}`, import.meta.url));
        if (!r.ok) throw new Error(`${file} ${r.status}`);
        buffers.set(file, await ctx.decodeAudioData(await r.arrayBuffer()));
      })).then(() => true).catch((e) => {
        
        failed = String(e && e.message ? e.message : e);
        loading = null;
        return false;
      });
    }
    return loading;
  }

  





  function start(effect, { gain = 0.95, dest = null, loop = false, when = 0, fadeIn = 0, rate = 1, offset = 0, duration = 0, fadeOut = 0.03 } = {}) {
    const ctx = out.ensure();
    if (!takes[effect] || !ctx || !out.running) return null;
    const up = takes[effect].filter((f) => buffers.has(f));
    if (!up.length) return null;
    const fresh = up.filter((f) => f !== last.get(effect));
    const pool = fresh.length ? fresh : up;
    const file = pool[Math.floor(random() * pool.length)];
    last.set(effect, file);
    const src = ctx.createBufferSource();
    src.buffer = buffers.get(file);
    if (loop) src.loop = true;
    if (rate !== 1) src.playbackRate.value = rate;
    const g = ctx.createGain();
    g.gain.value = gain;
    if (fadeIn) {
      g.gain.setValueAtTime(0, ctx.currentTime + when);
      g.gain.linearRampToValueAtTime(gain, ctx.currentTime + when + fadeIn);
    }
    src.connect(g);
    g.connect(dest || out.sfxBus);
    const at = ctx.currentTime + 0.002 + when;
    if (duration) {
      g.gain.setValueAtTime(gain, at + duration - fadeOut);
      g.gain.linearRampToValueAtTime(0, at + duration);
      src.start(at, offset, duration * rate);
    } else src.start(at);
    byEffect[effect] = (byEffect[effect] || 0) + 1;
    return {
      stop(seconds = 0.05) {
        
        const t = ctx.currentTime;
        g.gain.cancelScheduledValues(t);
        g.gain.setTargetAtTime(0, t, seconds / 4);
        src.stop(t + seconds * 1.5);
      },
    };
  }

  
  const play = (effect, how) => !!start(effect, how);

  return {
    load,
    play,
    start,
    get ready() { return buffers.size === files.length; },
    get failure() { return failed; },
    get byEffect() { return { ...byEffect }; },
  };
}
