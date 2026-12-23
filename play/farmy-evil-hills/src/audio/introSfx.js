











import { audio } from './unlock.js';

export function makeIntroSfx({ out = audio } = {}) {
  let bus = null;
  let cuts = 0;

  
  function dest() {
    const ctx = out.ensure();
    if (!ctx) return null;
    if (!bus) {
      bus = ctx.createGain();
      bus.gain.value = 1;
      bus.connect(out.sfxBus);
    }
    return bus;
  }

  
  function cut(seconds = 0.03) {
    if (!bus) return;
    const t = out.ctx.currentTime;
    bus.gain.cancelScheduledValues(t);
    bus.gain.setValueAtTime(1, t);
    bus.gain.linearRampToValueAtTime(0, t + seconds);
    const old = bus;
    bus = null;
    cuts += 1;
    
    setTimeout(() => { try { old.disconnect(); } catch {  } }, seconds * 1000 + 100);
  }

  return { dest, cut, get cuts() { return cuts; } };
}

export const introSfx = makeIntroSfx();
