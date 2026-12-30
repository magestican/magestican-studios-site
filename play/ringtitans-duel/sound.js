




export const LIMITS = {
  step: [3, .12], gun: [5, .03], chest: [4, .03], racks: [4, .05], hit: [4, .05], spark: [3, .07], blast: [4, .09], fan: [2, .1], swing: [2, .1],
  land: [2, .1], 'boost-start': [2, .15], tower: [2, .2], curtain: [1, .9], 'blast-great': [1, .5],
};
const LIMIT = [2, .1];


export const TUNES = { bout: { db: -10, at: 9.5, from: 11.19, to: 66.047 }, title: { db: -7, at: 0, from: 0, to: 0 } };
const DUCK = new Set(['shot', 'clash', 'break', 'blast-great', 'tower', 'burst']); 


export function heard(e, hard = 10) {
  const one = (name, db = 0, after = 0) => [{ name, db, after }];
  switch (e.k) {
    case 'act': return e.act === 'cut' || e.act === 'charge' ? one('swing') : e.act === 'dash' ? one('fan') : e.act === 'rush' ? one('rush') : e.act === 'shot' && e.cue > 0 ? one('charge') : [];
    case 'shot': return e.act === 'dash' ? [] : one(e.act); 
    case 'spark': return e.act === 'shot' ? one('blast', -3) : e.act === 'racks' ? one('blast', -6) : one('spark');
    case 'hit': return e.how === 'cut' || e.how === 'charge' || e.how === 'rush' ? one('cut') : e.how === 'racks' ? [...one('hit'), ...one('blast', -6)] : e.n >= 500 ? [...one('hit'), ...one('blast', -3)] : one('hit');
    case 'break': case 'clash': case 'burst': case 'vent': case 'curtain': return one(e.k);
    case 'cleanVent': return one('vent-clean');
    case 'fall': return one('tower');
    case 'land': return e.v > hard ? one('land') : one('step', 3);
    case 'down': return one('blast');
    case 'crash': return [...one('crash'), ...one('blast', -2, .42), ...one('blast-great', 0, .85)]; 
    default: return [];
  }
}


export const placed = (d, side) => ({ gain: Math.min(1, 55 / Math.max(1, d)), top: Math.max(1800, 16000 * Math.min(1, 50 / Math.max(1, d)) ** 1.6), pan: Math.max(-.8, Math.min(.8, side * .8)) });


export const take = (n, last, r) => (n < 2 ? 0 : last < 0 ? Math.floor(r * n) : (last + 1 + Math.floor(r * (n - 1))) % n);

const KEY = 'ringtitans.mute';
export function makeSound({ base = new URL('./assets/', import.meta.url), Context = globalThis.AudioContext || globalThis.webkitAudioContext, get = u => fetch(u), store = globalThis.localStorage, random = Math.random } = {}) {
  let ctx = null, out, fx, bus, tune = null, wantTune = '', held = false, awake = false, muted = false, list = null, late = null; const bank = {}, last = {}, live = {}, began = {}, loops = {};
  try { muted = store.getItem(KEY) === '1'; } catch {  }
  const db = v => 10 ** (v / 20), now = () => ctx.currentTime, glide = (p, v, s = .06) => p.setTargetAtTime(v, now(), s);

  
  const bytes = async f => { try { const r = await get(new URL(f, base)); return r.ok ? await r.arrayBuffer() : null; } catch { return null; } };
  const bring = async () => { try { const r = await get(new URL('sounds.json', base)); return r.ok ? Object.entries(await r.json()).map(([name, files]) => [name, files.map(bytes)]) : []; } catch { return []; } };
  const ready = () => (list ||= bring());
  async function load() {
    await Promise.all((await ready()).map(async ([name, files]) => {
      const got = (await Promise.all(files.map(async p => { const b = await p; try { return b && await ctx.decodeAudioData(b); } catch { return null; } }))).filter(Boolean); if (!got.length) return;
      bank[name] = got; if (name === 'bed') loop('bed', 1); if (name === wantTune) music(name);
      if (late && late[0] === name && now() < late[2]) play(name, late[1]); 
    }));
  }
  function chain(buffer, { gain = 1, pan = 0, top = 20000, rate = 1, looped = false, to = fx }) {
    const s = ctx.createBufferSource(), g = ctx.createGain(), l = ctx.createBiquadFilter(); s.buffer = buffer; s.loop = looped; s.playbackRate.value = rate; g.gain.value = gain; l.type = 'lowpass'; l.frequency.value = top;
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; s.connect(l); l.connect(g); if (p) { p.pan.value = pan; g.connect(p); p.connect(to); } else g.connect(to);
    return { s, g, l, p };
  }
  
  function play(name, { gain = 0, after = 0, at = null, menu = false } = {}) {
    if (!ctx || (held && !menu) || muted) return null;
    if (!bank[name]) { if (menu) late = [name, { gain, menu }, now() + 1]; return null; }
    const [most, gap] = LIMITS[name] || LIMIT, t = now() + after, on = (live[name] ||= new Set());
    if (on.size >= most || t - (began[name] ?? -9) < gap) return null;
    began[name] = t; last[name] = take(bank[name].length, last[name] ?? -1, random());
    const w = at ? placed(at.d, at.side) : { gain: 1, top: 20000, pan: 0 }, alike = bank[name].length > 1 ? 1 : 0;
    const v = chain(bank[name][last[name]], { gain: w.gain * db(gain + alike * (random() * 4 - 2)), pan: w.pan, top: w.top, rate: 1 + alike * (random() * .12 - .06) });
    on.add(v); v.s.onended = () => on.delete(v); v.s.start(t);
    if (DUCK.has(name) && tune) { bus.gain.setTargetAtTime(db(-5), t, .03); bus.gain.setTargetAtTime(1, t + .5, .5); }
    return v;
  }
  function loop(name, gain, at = null, id = name, rate = 1) { 
    if (!ctx || !bank[name]) return; let v = loops[id];
    if (!v) { if (!(gain > 0)) return; v = loops[id] = chain(bank[name][0], { gain: 0, looped: true }); v.s.start(); }
    const w = at ? placed(at.d, at.side) : { gain: 1, top: 20000, pan: 0 }; glide(v.g.gain, gain * w.gain); glide(v.l.frequency, w.top); if (v.p) glide(v.p.pan, w.pan); glide(v.s.playbackRate, rate, .12);
  }
  function music(name) {
    wantTune = name; if (!ctx || (tune && tune.name === name)) return; if (tune) { const old = tune; tune = null; glide(old.g.gain, 0, .25); old.s.stop(now() + 1.5); }
    if (bank[name]) { const t = TUNES[name], v = chain(bank[name][0], { gain: 0, looped: true, to: bus }); v.s.loopStart = t.from; v.s.loopEnd = t.to; v.s.start(0, t.at); glide(v.g.gain, db(t.db), .3); tune = { name, ...v }; }
  }
  const level = () => { if (ctx) glide(out.gain, muted ? 0 : 1, .02); };
  const rest = () => { if (!ctx) return; if (awake) ctx.resume?.(); else ctx.suspend?.(); }; 
  return {
    bank, live, loops, play, loop, music, ready,
    stop(v, s = .06) { if (v && ctx) { glide(v.g.gain, 0, s); v.s.stop(now() + s * 6); } },
    get on() { return !!ctx; },
    get ctx() { return ctx; },
    get muted() { return muted; },
    
    wake() { awake = true; if (!ctx && Context) { try { ctx = new Context(); } catch { return; } out = ctx.createGain(); fx = ctx.createGain(); bus = ctx.createGain(); fx.connect(out); bus.connect(out); out.connect(ctx.destination); out.gain.value = muted ? 0 : 1; load(); } rest(); },
    sleep() { awake = false; rest(); },
    tell(events, where, hard) { for (const e of events) for (const c of heard(e, hard)) play(c.name, { gain: c.db, after: c.after, at: where(e) }); },
    
    hold(v) { held = v; if (!ctx) return; if (v) { for (const on of Object.values(live)) { for (const x of on) x.s.stop(); on.clear(); } for (const [id, l] of Object.entries(loops)) if (id !== 'bed') glide(l.g.gain, 0, .03); } glide(bus.gain, v ? db(-10) : 1, .1); },
    mute(v = !muted) { muted = v; try { store.setItem(KEY, v ? '1' : '0'); } catch {  } level(); return muted; },
  };
}
