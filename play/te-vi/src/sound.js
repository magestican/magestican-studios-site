








import { createSoundReturn } from '../../shared/audio/soundReturn.js';


export const LINES = {
  sit: 'sit', openFace: 'open-face', openTap: 'open-tap', tilt: 'again', learning: 'learning', noFace: 'no-face',
  signs: 'signs', caught: 'caught', mine: 'mine', turn: 'turn', his: 'his', lied: 'lied', won: 'won', lost: 'lost', wonGame: 'won-game', lostGame: 'lost-game',
};
const ONCE = new Set(['openFace', 'openTap', 'signs', 'turn']);

export const LATER = ['his', 'signs', 'lied', 'won', 'lost', 'wonGame', 'lostGame'];
const HOLDS = new Set(['sit', 'call', 'teVi']); 
export const TE_VI = ['te-vi', 'te-vi_2'];

export const CALLERS = ['marta', 'teresa', 'ruben'];
export const CALLS = ['truco', 'retruco', 'vale4', 'envido', 'real', 'falta', 'flor', 'contraflor', 'contraflor-resto', 'achico', 'quiero', 'noquiero', 'mazo'];

export const COMMON = ['truco', 'envido', 'quiero', 'noquiero'];

export const SPANS = {
  'ruben-achico': [0.58], 'ruben-contraflor': [0.43], 'ruben-contraflor-resto': [0.56], 'ruben-envido': [0.29, 0.97], 'ruben-mazo': [0.44], 'ruben-noquiero': [0.29],
  'ruben-retruco': [0.2], 'ruben-vale4': [0.11], 'teresa-real': [0.14, 1.45], 'teresa-retruco': [0.17], 'teresa-noquiero': [0.11], 'marta-quiero': [0, 0.63], 'marta-real': [0.28],
  lied: [0.43],
};
const LOUDER = { 'teresa-contraflor': 1.26 }; 
export const TAKES = { card: 6, passed: 3, seen: 2, press: 3, turn: 1 };
export const CARD_AT = [0.17, 0.27, 0.37, 0.47]; 
export const LIPS = 0.07; 
const STORE = 'te-vi.sound';

export function createTableSound(engine, { store = globalThis.localStorage, random = Math.random } = {}) {
  let on = true;
  try { on = store?.getItem(STORE) !== 'off'; } catch {  }
  let started = false;
  let talk = null; 
  let next = null; 
  const said = new Set();
  const last = {};

  const other = (name, n) => { 
    let i = Math.floor(random() * (n > 1 && last[name] !== undefined ? n - 1 : n));
    if (n > 1 && last[name] !== undefined && i >= last[name]) i += 1;
    last[name] = i;
    return i;
  };
  const effect = (folder, name, delay = 0) => {
    if (!started || !on) return;
    const i = other(name, TAKES[name]);
    engine.play(`${folder}/${name}${i ? `_${i + 1}` : ''}.wav`, { delay });
  };
  const hush = () => { next = null; talk?.stop(); talk = null; engine.duck(false); };
  
  const rest = () => { if (talk?.key === 'call' || talk?.key === 'teVi') next = null; else hush(); };
  const speak = (key, file, delay = 0) => {
    talk?.stop();
    const mine = { key, stop: () => {} };
    talk = mine;
    engine.duck(true);
    mine.stop = engine.play(`voice/${file}.m4a`, {
      voice: true,
      delay,
      from: SPANS[file]?.[0],
      to: SPANS[file]?.[1],
      gain: LOUDER[file],
      ended() {
        if (talk !== mine) return;
        talk = null;
        engine.duck(false);
        if (next) { const k = next; next = null; say(k); }
      },
    });
  };
  const say = (key) => {
    if (!started || !on || talk?.key === key) return;
    next = null; 
    if (!LINES[key]) return;
    if (said.has(key)) { rest(); return; }
    if (HOLDS.has(talk?.key)) { next = key; return; }
    if (ONCE.has(key)) said.add(key); 
    speak(key, LINES[key]);
  };

  return {
    get on() { return on; },
    get talking() { return talk?.key ?? null; },
    
    start() {
      if (started) return;
      started = true;
      if (on) engine.start();
    },
    say,
    hush,
    press() { effect('ui', 'press'); },
    deal() {
      for (const at of CARD_AT) effect('sfx', 'card', at);
    },
    card() { effect('sfx', 'card'); },
    
    passed() { rest(); effect('sfx', 'passed', 0.2); },
    
    teVi(lead = 0) {
      hush();
      if (started && on) speak('teVi', TE_VI[other('teVi', TE_VI.length)], lead + LIPS);
      effect('sfx', 'seen', lead + LIPS + 0.75);
    },
    
    call(who, what, lead = 0) {
      if (!CALLERS.includes(who) || !CALLS.includes(what)) return;
      next = null;
      if (started && on) speak('call', `${who}-${what}`, lead);
    },
    toggle() {
      on = !on;
      try { store?.setItem(STORE, on ? 'on' : 'off'); } catch {  }
      if (!on) { hush(); engine.silence(true); return on; }
      started = true;
      engine.start();
      engine.silence(false);
      effect('ui', 'turn');
      return on;
    },
    hidden(is) { if (started && on) engine.silence(is); },
  };
}



const VOICE = 0.85;
const ROOM = 0.32; 
const MUSIC = 0.2; 
const MUSIC_UNDER = 0.11; 
export const LAP = 0.25; 
export const ROOM_S = 45;
export const REST_S = 22; 

export function createEngine(base) {
  let ctx = null;
  let quiet = false;
  let ducked = false;
  let tune;
  let tuneGain;
  let resting = 0;
  const files = new Map();

  const load = (path) => {
    if (!files.has(path)) {
      files.set(path, fetch(new URL(path, base)).then((r) => {
        if (!r.ok) throw new Error(`${r.status} ${path}`);
        return r.arrayBuffer();
      }).then((b) => ctx.decodeAudioData(b)).catch((e) => { files.delete(path); console.warn('te-vi sound:', e.message); return null; }));
    }
    return files.get(path);
  };
  const level = () => {
    tuneGain.gain.cancelScheduledValues(ctx.currentTime);
    tuneGain.gain.setTargetAtTime(ducked ? MUSIC_UNDER : MUSIC, ctx.currentTime, 0.25);
  };
  const tuneOn = () => { if (!quiet && !resting) tune.play().catch(() => {}); };

  
  const back = createSoundReturn({
    contexts: () => (ctx && !quiet ? [ctx] : []),
    elements: () => (ctx && !quiet && !resting ? [tune] : []),
  });
  back.install();

  return {
    start() {
      if (ctx) { void ctx.resume(); return; }
      ctx = new (globalThis.AudioContext ?? globalThis.webkitAudioContext)();
      void ctx.resume();
      tune = new Audio(new URL('music/bajo-la-vista.m4a', base).href);
      tuneGain = ctx.createGain();
      tuneGain.gain.value = 0;
      ctx.createMediaElementSource(tune).connect(tuneGain).connect(ctx.destination);
      tune.addEventListener('ended', () => { resting = setTimeout(() => { resting = 0; tuneOn(); }, REST_S * 1000); });
      tuneOn(); 
      level();
      for (const v of [...Object.keys(LINES).filter((k) => !LATER.includes(k)).map((k) => LINES[k]), ...TE_VI, ...CALLERS.flatMap((w) => COMMON.map((c) => `${w}-${c}`))]) void load(`voice/${v}.m4a`);
      for (const [n, takes] of Object.entries(TAKES)) for (let i = 1; i <= takes; i += 1) void load(`${n === 'press' || n === 'turn' ? 'ui' : 'sfx'}/${n}${i > 1 ? `_${i}` : ''}.wav`);
      void load('ambience/room.m4a').then((b) => {
        for (const k of LATER) void load(`voice/${LINES[k]}.m4a`);
        for (const w of CALLERS) for (const c of CALLS) void load(`voice/${w}-${c}.m4a`); 
        if (!b) return;
        const s = ctx.createBufferSource();
        const g = ctx.createGain();
        s.buffer = b;
        s.loop = true;
        s.loopStart = LAP;
        s.loopEnd = LAP + ROOM_S;
        g.gain.setValueAtTime(0, ctx.currentTime);
        g.gain.linearRampToValueAtTime(ROOM, ctx.currentTime + 2);
        s.connect(g).connect(ctx.destination);
        s.start(0, LAP);
      });
    },
    
    play(path, { voice = false, delay = 0, from = 0, to, gain: loud = 1, ended } = {}) {
      const at = ctx.currentTime + delay;
      let source = null;
      let gain = null;
      let stopped = false;
      void load(path).then((b) => {
        if (stopped) return;
        if (!b || (!voice && ctx.currentTime > at + 0.12)) { ended?.(); return; }
        source = ctx.createBufferSource();
        gain = ctx.createGain();
        gain.gain.value = (voice ? VOICE : 1) * loud;
        source.buffer = b;
        source.onended = () => { if (!stopped) ended?.(); };
        source.connect(gain).connect(ctx.destination);
        const begin = Math.max(at, ctx.currentTime);
        source.start(begin, from);
        if (to) { gain.gain.setTargetAtTime(0, begin + to - from - 0.03, 0.01); source.stop(begin + to - from); }
      });
      return () => {
        if (stopped) return;
        stopped = true;
        if (!source) return;
        gain.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
        source.stop(ctx.currentTime + 0.2);
      };
    },
    duck(is) { ducked = is; if (ctx) level(); },
    silence(is) {
      quiet = is;
      if (!ctx) return;
      if (is) { tune.pause(); void ctx.suspend(); } else { void ctx.resume(); tuneOn(); back.back(); }
    },
    
    get state() { return ctx && { ctx: ctx.state, tune: !tune.paused, at: tune.currentTime, files: files.size }; },
  };
}
