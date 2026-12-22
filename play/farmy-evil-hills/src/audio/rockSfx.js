










import { audio } from './unlock.js';

export const ROCK_TAKES = Object.freeze({
  cableSnap: ['cableSnap_01.m4a', 'cableSnap_02.m4a'],
  rockDeck: ['rockDeck_01.m4a', 'rockDeck_02.m4a'],
  
  
  rockHorse: ['rockHorse_01.m4a', 'rockHorse_02.m4a'],
});


const BY_MOMENT = { cut: 'cableSnap', missed: 'rockDeck', crushed: 'rockHorse' };

export function makeRockSfx({ out = audio, get = (url) => fetch(url), random = Math.random } = {}) {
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
      loading = Promise.all(Object.values(ROCK_TAKES).flat().map(async (file) => {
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

  
  function play(moment, { gain = 0.95 } = {}) {
    const effect = BY_MOMENT[moment];
    const ctx = out.ensure();
    if (!effect || !ctx || !out.running) return false;
    const up = ROCK_TAKES[effect].filter((f) => buffers.has(f));
    if (!up.length) return false;
    const fresh = up.filter((f) => f !== last.get(effect));
    const pool = fresh.length ? fresh : up;
    const file = pool[Math.floor(random() * pool.length)];
    last.set(effect, file);
    const src = ctx.createBufferSource();
    src.buffer = buffers.get(file);
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(g);
    g.connect(out.sfxBus);
    src.start(ctx.currentTime + 0.002);
    byEffect[effect] = (byEffect[effect] || 0) + 1;
    return true;
  }

  return {
    load,
    play,
    get ready() { return buffers.size === Object.values(ROCK_TAKES).flat().length; },
    get failure() { return failed; },
    get byEffect() { return { ...byEffect }; },
  };
}

export const rockSfx = makeRockSfx();
