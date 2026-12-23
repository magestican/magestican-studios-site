








import { audio } from './unlock.js';
import { restMix } from '../../../../web-engine/horror/restArea.js';



































export const tape = (() => {
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  const MANIFEST = '../../assets/music/music.json';
  const SIDES = 2;           
  let manifest = null;
  let loading = null;
  const buffers = new Map();
  let source = null;
  let side = -1;             
  let paused = -1;           
  let gain = null;
  
  
  let restSource = null; let restGain = null; let restFilter = null;
  let mixed = 0;             
  let hushed = 1;            

  async function load() {
    const ctx = audio.ensure();
    if (!ctx) return false;
    if (!manifest) {
      const r = await fetch(new URL(MANIFEST, import.meta.url));
      if (!r.ok) throw new Error(`music manifest ${r.status}`);
      manifest = await r.json();
    }
    
    
    
    
    
    await Promise.all(manifest.tracks.filter((t, i) => i < SIDES || t.role === 'safe').map(async (t) => {
      if (buffers.has(t.id)) return;
      const res = await fetch(new URL(`../../assets/music/${t.file}`, import.meta.url));
      if (!res.ok) throw new Error(`${t.file} ${res.status}`);
      buffers.set(t.id, await ctx.decodeAudioData(await res.arrayBuffer()));
    }));
    return true;
  }

  function stop() {
    if (source) { try { source.stop(); } catch {  } source.disconnect(); }
    source = null;
  }

  function restOff(ctx) {
    if (!restSource) return;
    const was = restSource; restSource = null;
    restGain.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
    try { was.stop(ctx.currentTime + 1.5); } catch {  }
  }

  function restOn(ctx) {
    const track = manifest?.tracks?.find((t) => t.role === 'safe');
    const buf = track && buffers.get(track.id);
    if (!buf) return false;
    if (!restGain) {
      restFilter = ctx.createBiquadFilter(); restFilter.type = 'lowpass';
      restGain = ctx.createGain(); restGain.gain.value = 0;
      restFilter.connect(restGain); restGain.connect(audio.musicBus);
    }
    restSource = ctx.createBufferSource();
    restSource.buffer = buf; restSource.loop = true;
    
    const len = track.loopSamples / manifest.sampleRate;
    restSource.loopEnd = len;
    restSource.connect(restFilter);
    
    restSource.start(0, ctx.currentTime % len);
    return true;
  }

  function play(i) {
    const ctx = audio.ensure();
    const track = manifest?.tracks?.[i];
    const buf = track && buffers.get(track.id);
    if (!ctx || !buf) return false;
    stop();
    if (!gain) { gain = ctx.createGain(); gain.gain.value = 0.85 * restMix(mixed).tape * hushed; gain.connect(audio.musicBus); }
    source = ctx.createBufferSource();
    source.buffer = buf;
    source.loop = true;
    source.loopStart = 0;
    
    
    
    
    source.loopEnd = (manifest.loopSamples ?? buf.length) / (manifest.sampleRate ?? ctx.sampleRate);
    source.connect(gain);
    source.start();
    return true;
  }

  return {
    
    rest(heard) {
      const want = source ? heard : 0;
      const running = want > 0 === !!restSource;
      if (running && want !== 0 && want !== 1 && Math.abs(want - mixed) < 0.01) return;
      if (running && want === mixed) return;
      const ctx = audio.ensure();
      if (!ctx) return;
      mixed = want;
      const m = restMix(want);
      if (gain) gain.gain.setTargetAtTime(0.85 * m.tape * hushed, ctx.currentTime, 0.3);
      if (want === 0) { restOff(ctx); return; }
      if (!restSource && !restOn(ctx)) return;
      
      restGain.gain.setTargetAtTime(0.6 * m.rest, ctx.currentTime, 0.3);
      restFilter.frequency.setTargetAtTime(m.cutoff, ctx.currentTime, 0.2);
    },
    
    hush(k) {
      if (k === hushed || (k !== 0 && k !== 1 && Math.abs(k - hushed) < 0.01)) return;
      hushed = k;
      if (gain) gain.gain.setTargetAtTime(0.85 * restMix(mixed).tape * k, audio.ctx.currentTime, 0.1);
    },
    
    get mix() { return { tape: gain ? gain.gain.value : null, rest: restSource ? restGain.gain.value : 0 }; },
    
    toggle() {
      const ctx = audio.ensure();
      if (!ctx) return false;
      if (ctx.resume) ctx.resume();
      if (side >= 0 && side < 1) { side = 1; play(side); return true; }
      if (side === 1) { side = -1; stop(); return false; }
      side = 0;
      if (!loading) {
        loading = load().catch((e) => {
          
          
          
          console.warn('cassette:', e.message);
          side = -1;
          return false;
        });
      }
      loading.then((ok) => { if (ok !== false && side === 0) play(0); });
      return true;
    },
    
    
    
    
    
    
    pause() {
      if (!source || side < 0) return false;
      paused = side;
      stop();
      return true;
    },
    resume() {
      if (paused < 0) return false;
      const was = paused; paused = -1;
      if (!buffers.size) return false;
      side = was;
      return play(was);
    },
    playSide(i) {
      const ctx = audio.ensure();
      if (!ctx) return false;
      if (ctx.resume) ctx.resume();
      side = i;
      if (!loading) {
        loading = load().catch((e) => { console.warn('cassette:', e.message); side = -1; return false; });
      }
      loading.then((ok) => { if (ok !== false && side === i) play(i); });
      return true;
    },
    off() { side = -1; paused = -1; stop(); },
    
    get audible() { return !!source && audio.running; },
    get sideName() { return side === 1 ? 'SIDE B' : (side === 0 ? 'SIDE A' : 'OFF'); },
    get title() { return manifest?.tracks?.[side]?.title ?? ''; },
  };
})();
