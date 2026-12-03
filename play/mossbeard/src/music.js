



import { isMuted, onMute } from './sfx.js';

export const CUES = Object.freeze(['theme', 'explore', 'hush', 'finale', 'burrow', 'hollow', 'hall']);


export const ROOM_CUE = Object.freeze({
  burrow: 'burrow', hollow: 'hollow', wood: 'explore', bridge: 'explore', mire: 'explore',
  hall: 'hall', edge: 'hush', spire: 'hush',
});

export const ONCE = Object.freeze(['finale']); 

export function cueFor(screen, room, flags = []) {
  if (screen === 'title') return 'theme';
  if (screen === 'end') return 'finale';
  const c = ROOM_CUE[room];
  if (c === 'hush' && flags.includes('bell-rung')) return 'theme';
  return c || null;
}

export function musicUrl(cue, ext) { return `./assets/music/${cue}.${ext}`; }

const VOLUME = 0.45; 
const FADE_MS = 1200;
let ext = null;
let current = null; 

function pickExt() {
  if (ext) return ext;
  try { ext = new Audio().canPlayType('audio/ogg; codecs="vorbis"') ? 'ogg' : 'm4a'; } catch { ext = 'm4a'; }
  return ext;
}

function fade(a, to, ms, done) {
  const from = a.volume;
  const t0 = performance.now();
  const step = () => {
    const k = Math.min(1, (performance.now() - t0) / ms);
    a.volume = from + (to - from) * k;
    if (k < 1) requestAnimationFrame(step); else done?.();
  };
  requestAnimationFrame(step);
}


export function playCue(cue) {
  if (current?.cue === cue && (!current.audio.paused || isMuted())) return current.audio;
  const old = current;
  current = null;
  if (old) fade(old.audio, 0, FADE_MS, () => { try { old.audio.pause(); } catch {  } });
  if (!cue || !CUES.includes(cue)) return null;
  try {
    const a = new Audio(musicUrl(cue, pickExt()));
    a.loop = !ONCE.includes(cue);
    a.volume = 0;
    current = { cue, audio: a };
    if (isMuted()) return a;
    a.play().then(() => fade(a, VOLUME, FADE_MS)).catch(() => {  });
    return a;
  } catch { return null; }
}

onMute((m) => {
  if (!current) return;
  const a = current.audio;
  try {
    if (m) a.pause();
    else { a.volume = VOLUME; a.play().catch(() => {  }); }
  } catch {  }
});
