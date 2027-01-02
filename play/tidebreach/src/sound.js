



import { createAudioUnlock } from '../../shared/audio/iosUnlock.js';
import { createSoundReturn } from '../../shared/audio/soundReturn.js';
import { mountSoundToggle } from '../../shared/ui/muteButton.js';
import { claimUiSounds } from '../../../web-engine/brand/uiSound.js';
import { createReply } from './reply.js';
import { placing } from './sim/setup.js';
import { SOUNDS, MENU, VOICE, ANSWER, FIRST, PIECES, FAR, STORM, ears, overGuns, always, stormOf, piece, goesRound } from './soundPlan.js';

const KEY = 'tidebreach.sound.v1';
const amp = (db) => 10 ** (db / 20);

export function createSound({ phone = false } = {}) {
  let off = { sound: false, music: false };
  try { off = { ...off, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {  }
  let ctx = null; let all; let guns; let yard; let score; let under; let tune; let el; let bed = null;
  const buffers = new Map(); const last = {}; const took = {}; let voices = 0; let abilities = 0; const room = phone ? 12 : 24;
  let now = null; let want = null; let fighting = false;
  const listen = ears(); let place = null; let tails = []; let storm = null; let blow = 0; 

  function start() {
    if (off.sound && off.music) return ctx;
    if (ctx) return ctx;
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    const press = ctx.createDynamicsCompressor(); press.threshold.value = -10; press.ratio.value = 6; press.connect(ctx.destination);
    all = ctx.createGain(); all.gain.value = off.sound ? 0 : 1; all.connect(press);
    yard = ctx.createGain(); yard.connect(all); guns = ctx.createGain(); guns.connect(yard); 
    score = ctx.createGain(); score.gain.value = off.music ? 0 : 1; under = ctx.createGain(); under.connect(press); score.connect(under);
    tune = ctx.createGain(); tune.gain.value = 0; tune.connect(score);
    el = new Audio(); el.preload = 'auto'; ctx.createMediaElementSource(el).connect(tune);
    let round = 0; 
    const look = (over) => { if (ctx.currentTime > round && el.src.endsWith(`/${now}.webm`) && goesRound(now, el.currentTime, over)) { round = ctx.currentTime + 3; turn(now, true); } };
    el.ontimeupdate = () => look(false); el.onended = () => look(true);
    if (!off.sound) fetchAll();
    turn(want);
    return ctx;
  }
  const load = (dir, name, n) => { for (let i = 1; i <= n; i += 1) { const id = `${name}_0${i}`; if (!buffers.has(id)) { buffers.set(id, null); fetch(`./assets/${dir}/${id}.m4a`).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)).then((b) => { buffers.set(id, b); if (name === 'far_battle') far(); }).catch(() => buffers.delete(id)); } } };
  function fetchAll() { for (const [k, [n]] of Object.entries(MENU)) load('ui', k, n); for (const [k, [n]] of Object.entries(SOUNDS)) if (!k.startsWith('place_')) load('sfx', k, n); load('sfx', 'far_battle', 1); }
  
  function fetchPlace(danger) {
    if (off.sound || place === danger) return; place = danger;
    for (const [k, [n]] of Object.entries(SOUNDS)) if (k === `place_${danger}` || k === `place_${danger}_warn`) load('sfx', k, n);
    if (danger === 'dust') load('sfx', 'place_dust', 1);
  }

  function play(name, [n, db], { add = 0, pan = 0, wait = 0, to = all, must = to === all } = {}) {
    if (!ctx || off.sound || ctx.state !== 'running' || (voices >= room && !must)) return; 
    const take = took[name] = ((took[name] || 0) + 1 + (n > 2 && Math.random() < 0.5 ? 1 : 0)) % n; 
    const b = buffers.get(`${name}_0${take + 1}`); if (!b) return;
    const s = ctx.createBufferSource(); const g = ctx.createGain(); g.gain.value = amp(db + add); s.buffer = b; s.connect(g);
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(to); } else g.connect(to);
    voices += 1; s.onended = () => { voices -= 1; }; s.start(ctx.currentTime + wait);
    if (name.startsWith('place_')) tails = [...tails.filter((x) => x.end > ctx.currentTime), { g, s, end: ctx.currentTime + b.duration }]; 
  }
  
  function field(name, o = {}) {
    if (!ctx) return; const t = ctx.currentTime + (o.wait || 0); if (!o.must && t - (last[name] ?? -9) < SOUNDS[name][2]) return; last[name] = t; if (name.startsWith('skill_')) abilities += 1;
    play(name, SOUNDS[name], { add: o.db || 0, pan: o.pan || 0, wait: o.wait || 0, to: overGuns(name) ? all : guns, must: o.must || always(name) });
    if (FIRST.has(name)) { guns.gain.setTargetAtTime(amp(-5), ctx.currentTime, 0.05); guns.gain.setTargetAtTime(1, ctx.currentTime + 1.1, 0.3); }
  }
  
  function far() {
    const b = buffers.get('far_battle_01');
    if (fighting && !bed && b && !off.sound) { const s = ctx.createBufferSource(); const g = ctx.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(amp(FAR), ctx.currentTime, 1.2); s.connect(g); g.connect(guns); s.start(); bed = { s, g }; }
    if (!fighting && bed) { bed.g.gain.setTargetAtTime(0, ctx.currentTime, 0.4); bed.s.stop(ctx.currentTime + 2); bed = null; }
    if (!fighting) { for (const { g, s } of tails) { g.gain.setTargetAtTime(0, ctx.currentTime, 0.2); s.stop(ctx.currentTime + 1.2); } tails = []; gust(0); }
  }
  
  function gust(share) {
    const b = buffers.get('place_dust_01');
    if (share > 0 && !storm && b && !off.sound) { const s = ctx.createBufferSource(); const g = ctx.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(guns); s.start(); storm = { s, g }; blow = 0; }
    if (!storm || share === blow) return;
    blow = share; storm.g.gain.setTargetAtTime(share * amp(STORM), ctx.currentTime, share ? 0.3 : 0.7);
    if (!share) { storm.s.stop(ctx.currentTime + 4); storm = null; }
  }

  
  const spoken = new Map(); let voice = null; let asked = 0;
  const fetchVoice = (id) => { if (!spoken.has(id)) spoken.set(id, fetch(`./assets/voice/${id}.m4a`).then((r) => { if (!r.ok) throw new Error(id); return r.arrayBuffer(); }).catch(() => { spoken.delete(id); return null; })); return spoken.get(id); };
  function stepBack(on) { yard.gain.setTargetAtTime(on ? amp(VOICE.guns) : 1, ctx.currentTime, on ? 0.08 : 0.35); under.gain.setTargetAtTime(on ? amp(VOICE.music) : 1, ctx.currentTime, on ? 0.12 : 0.5); }
  function utter(b, wait, from) {
    const s = ctx.createBufferSource(); const g = ctx.createGain(); g.gain.value = amp(VOICE.db); s.buffer = b; s.connect(g); g.connect(all);
    const v = { s, g, b, from, began: ctx.currentTime + wait }; reply.cut(); voice = v; stepBack(true);
    s.onended = () => { if (voice === v && !v.held) { voice = null; stepBack(false); } }; s.start(v.began, from);
  }
  
  const reply = createReply({ ctx: () => ctx, able: () => !off.sound && ctx?.state === 'running', taken: () => !!voice, bytes: (id) => fetchVoice(id), out: () => all,
    step(on) { if (on) yard.gain.setTargetAtTime(amp(ANSWER.guns), ctx.currentTime, 0.06); else if (!voice) stepBack(false); } });
  const officer = {
    
    async speak(id, wait, got) {
      const mine = asked += 1; if (off.sound || !ctx || ctx.state !== 'running') return;
      const hoped = ctx.currentTime + wait; const bytes = await fetchVoice(id); if (!bytes || mine !== asked) return;
      const b = await ctx.decodeAudioData(bytes.slice(0)).catch(() => null); if (!b || mine !== asked || off.sound || ctx.currentTime > hoped + 2) return;
      const left = Math.max(0.02, hoped - ctx.currentTime); got(b, left); utter(b, left, 0);
    },
    hush() { reply.cut(); asked += 1; if (!voice) return; const v = voice; voice = null; if (!v.held) { v.g.gain.setTargetAtTime(0, ctx.currentTime, 0.04); v.s.stop(ctx.currentTime + 0.25); stepBack(false); } },
    holdVoice() { reply.cut(); const v = voice; if (!v) asked += 1; if (!v || v.held) return; 
      v.held = true; v.from += Math.max(0, ctx.currentTime - v.began); v.wait = Math.max(0, v.began - ctx.currentTime); v.s.stop(); stepBack(false); },
    goVoice() { if (voice?.held && voice.from < voice.b.duration) utter(voice.b, voice.wait, voice.from); else if (voice?.held) voice = null; },
    
    async voicesAhead(ids) { if (off.sound) return; for (const id of ids) await fetchVoice(id); },
  };

  let swap = 0;
  
  function turn(name, again = false) {
    want = name; if (!ctx || off.music || (now === name && !again)) return;
    const was = now; now = name; clearTimeout(swap);
    tune.gain.cancelScheduledValues(ctx.currentTime); tune.gain.setTargetAtTime(0, ctx.currentTime, 0.18);
    swap = setTimeout(() => {
      el.pause(); if (!name) return;
      el.src = `./assets/music/${name}.webm`; el.play().catch(() => { if (now === name) now = null; }); 
      tune.gain.cancelScheduledValues(ctx.currentTime); tune.gain.setTargetAtTime(amp(PIECES[name].db), ctx.currentTime, 0.25);
    }, was ? 700 : 0);
  }
  const unlock = createAudioUnlock({ ensureContext: start, currentContext: () => ctx, isMuted: () => off.sound && off.music, sleepWhenHidden: true });
  unlock.install();
  createSoundReturn({ elements: () => (now && !off.music ? [el] : []) }).install();      
  for (const t of ['pointerup', 'keydown']) addEventListener(t, () => { if (ctx && want && !now) turn(want); }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) el?.pause(); });

  function set(which, muted) {
    off = { ...off, [which]: muted }; try { localStorage.setItem(KEY, JSON.stringify(off)); } catch {  }
    start(); if (!ctx) return;
    if (which === 'sound') { all.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.03); if (muted) { officer.hush(); bed?.s.stop(); bed = null; gust(0); listen.forget(); place = null; } else { fetchAll(); far(); } }
    else { score.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.05); if (muted) { clearTimeout(swap); el.pause(); now = null; } else turn(want); }
  }
  const menu = (name) => { if (MENU[name]) play(name, MENU[name]); };
  claimUiSounds(() => {}); 

  
  document.addEventListener('click', (e) => { const b = e.target.closest?.('button'); if (b && (b.id === 'leave' || !b.closest('#hud, #bays, #bench'))) menu(b.dataset.sound || 'press'); }, true);
  let at = null;
  document.addEventListener('focusin', (e) => { const b = e.target.closest?.('.deck button'); if (b && b !== at && b.matches(':focus-visible')) menu('walk'); at = b; });

  return {
    menu, field, answer: (id) => reply.say(id), ...officer,
    
    tick(events, world) { if (!ctx || off.sound) return; for (const s of listen.hear(events, world)) field(s.name, s); },
    battle(seconds, b) { fighting = true; if (ctx) { far(); fetchPlace(b.place?.danger || ''); gust(stormOf(b)); } const p = piece(seconds, placing(b)); if (p !== want) turn(p); },
    
    calm() { reply.cut(); fighting = false; if (ctx) far(); },
    rest(name) { fighting = false; listen.forget(); if (ctx) far(); if (name !== want) turn(name); },
    
    switches(host) {
      const word = (what) => (muted) => `${what}: ${muted ? 'off' : 'on'}`; const tell = (what) => (muted) => `${what} is ${muted ? 'off' : 'on'}. Press to turn it ${muted ? 'on' : 'off'}.`;
      for (const [which, what] of [['sound', 'Sound'], ['music', 'Music']]) mountSoundToggle({ host, className: 'act side plate', isMuted: () => off[which], setMuted: (m) => set(which, m), label: word(what), describe: tell(what), sound: () => {} });
    },
    report: () => ({ answer: reply.id, answers: reply.count, voice: voice ? { from: voice.from, held: !!voice.held } : null, spoken: spoken.size, state: ctx?.state || 'none', now, voices, abilities, loaded: [...buffers.values()].filter(Boolean).length, of: buffers.size, bed: !!bed, place, storm: storm ? blow : 0, dangers: Object.keys(last).filter((k) => k.startsWith('place_')), off, at: el?.currentTime || 0 }),
  };
}
