
import { TAKES } from './sounds.js';
import { SONGS } from './songs.js';
import { speaks, aria } from './cues.js';
import { jukebox } from './music.js';
import { SPOKEN } from './voices.js';
import { mouth, lead } from './mouth.js';
import { UI } from './text.js';

const KEY = 'siete-gemas-sound', LEVEL = .9, GIVE_WAY = .35, BEHIND = .4; 

export const pick = (n, last, dice = Math.random) => n < 2 ? 0 : last === undefined ? Math.floor(dice() * n) : (last + 1 + Math.floor(dice() * (n - 1))) % n;

export function seamless(data, edge, fade) {
  const a = data.subarray(edge, data.length - edge), n = a.length - fade, out = a.slice(0, n);
  for (let i = 0; i < fade; i++) { const t = (i + .5) / fade * Math.PI / 2; out[i] = a[i] * Math.sin(t) + a[n + i] * Math.cos(t); }
  return out;
}

let ctx = null, out = null, on = true, room = false, speaking = null, ext = null, box = null, song = null;
const quiet = () => !on || document.hidden;
const last = {}, bank = {};
try { on = localStorage.getItem(KEY) !== 'off'; } catch {  }

const kind = () => new Audio().canPlayType('audio/ogg; codecs="opus"') ? 'ogg' : 'm4a';

function take(name, k) {
  const id = `${name}-${k + 1}`;
  return bank[id] ??= fetch(`assets/audio/${id}.${ext ??= kind()}`).then(r => { if (!r.ok) throw new Error(`${r.status} ${id}`); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)).catch(() => { delete bank[id]; return null; });
}

async function gather() {
  const todo = Object.entries(TAKES).flatMap(([name, n]) => [...Array(n).keys()].map(k => [name, k]));
  const hand = async () => { for (let j; (j = todo.shift());) await take(...j); };
  await Promise.all([hand(), hand(), hand()]); all = true;
}

function wake() {
  if (!ctx) {
    const C = globalThis.AudioContext || globalThis.webkitAudioContext; if (!C) return;
    ctx = new C(); const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -5; limit.knee.value = 3; limit.ratio.value = 14; limit.attack.value = .002; limit.release.value = .12;
    out = ctx.createGain(); out.gain.value = on ? LEVEL : 0; out.connect(limit).connect(ctx.destination); if (on) fill();
    box = jukebox({ ctx, out, songs: SONGS, deck: () => new Audio(), url: (n, at) => `assets/music/${n}.${ext ??= kind()}#t=${at}` }); box.rest(quiet()); if (song) box.play(...song);
  }
  if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {});
  box.touch();
}

export function sing(where, boss) { song = aria(where, boss); box?.play(...song); }

export const singing = () => box?.now() ?? null;
let filled = false, all = false;
function fill() { if (filled) return; filled = true; stay(); gather(); } 
async function stay() { 
  if (room || !TAKES.room) return; room = true;
  const b = await take('room', 0); if (!b) { room = false; return; }
  const edge = Math.round(b.sampleRate * .06), fade = Math.round(b.sampleRate * .5), sides = [...Array(b.numberOfChannels).keys()].map(c => seamless(b.getChannelData(c), edge, fade));
  const loop = ctx.createBuffer(sides.length, sides[0].length, b.sampleRate); sides.forEach((d, c) => loop.copyToChannel(d, c));
  const s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime; s.buffer = loop; s.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 3); s.connect(g).connect(out); s.start();
}
export function start() {
  for (const e of ['pointerdown', 'pointerup', 'click', 'keydown']) addEventListener(e, wake, true);
  document.addEventListener('visibilitychange', () => { if (!ctx) return; box.rest(quiet()); (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {}); });
}

const tapes = new Map(), KEPT = 16;
function tape(id) {
  if (!tapes.has(id)) { tapes.set(id, fetch(`assets/voice/${id}.m4a`).then(r => { if (!r.ok) throw new Error(`${r.status} ${id}`); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)).catch(() => { tapes.delete(id); return null; })); if (tapes.size > KEPT) tapes.delete(tapes.keys().next().value); }
  return tapes.get(id);
}
export function fetchLines(ids) { if (ctx && on) for (const id of ids.slice(0, KEPT)) if (SPOKEN[id]) tape(id); }
const low = () => box.under(!!speaking || person);
let person = false, ear = null, wave = null; 
const people = mouth({
  load: tape, lag: () => Math.min(.3, ctx.outputLatency || 0) * 1000, 
  play: (b, id, done) => { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; g.gain.value = SPOKEN[id]; s.connect(g).connect(out); if (!ear) { ear = ctx.createAnalyser(); ear.fftSize = 512; wave = new Float32Array(512); } g.connect(ear); s.onended = done; s.start(0, lead(b.getChannelData(0), b.sampleRate)); told.push(id); return () => give({ s, g }); },
  under: yes => { person = yes; low(); },
});

export function speak(id, show = () => {}) { if (ctx && on && SPOKEN[id]) return people.speak(id, show); show(); return Promise.resolve(false); }

export function voiced(line, id) { line.style.cssText += ';visibility:hidden;animation:none'; speak(id, () => { line.style.visibility = line.style.animation = ''; }); return line; }

export function loud() { if (!person || !ear) return 0; ear.getFloatTimeDomainData(wave); let e = 0; for (const v of wave) e += v * v; return Math.min(1, Math.sqrt(e / wave.length) * 5); }

export const still = () => people.still();
const give = v => { const t = ctx.currentTime; v.g.gain.setTargetAtTime(0, t, GIVE_WAY / 3); v.s.stop(t + GIVE_WAY * 2); };

export function say(names, { after = 0, soft = 1 } = {}) {
  if (!ctx || !on) return;
  for (const name of [names].flat()) {
    const n = TAKES[name]; if (!n) continue;
    const k = last[name] = pick(n, last[name]), due = ctx.currentTime + after;
    take(name, k).then(b => {
      if (!b || !on || ctx.currentTime > due + .4) return; 
      const s = ctx.createBufferSource(), g = ctx.createGain(), me = { s, g }; s.buffer = b; g.gain.value = speaks(name) && person ? soft * BEHIND : soft; s.connect(g).connect(out);
      if (speaks(name)) { if (speaking) give(speaking); speaking = me; low(); s.onended = () => { if (speaking === me) { speaking = null; low(); } }; }
      s.start(Math.max(ctx.currentTime, due)); told.push(name); if (told.length > 400) told.shift();
    });
  }
}

export const ready = () => all;

export const told = [];

export function hush() { people.still(); if (speaking) { give(speaking); speaking = null; low(); } }
export const heard = () => on;

export function speaker(b) {
  const draw = () => { b.innerHTML = `<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="#f6ecd2" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9.5v5h3.5L12 19V5L6.5 9.5z" fill="#f6ecd2"/>${on ? '<path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.3 6a8.4 8.4 0 0 1 0 12"/>' : '<path d="M16 9.5l5 5M21 9.5l-5 5"/>'}</svg>`; b.setAttribute('aria-label', UI.sound); b.setAttribute('aria-pressed', on); };
  b.onclick = () => { flip(); draw(); }; draw(); return b;
}

export function flip() {
  on = !on; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch {  }
  wake(); box?.rest(quiet()); if (out) { if (on) fill(); out.gain.setTargetAtTime(on ? LEVEL : 0, ctx.currentTime, .03); } return on;
}
