


import { ANSWER } from './soundPlan.js';

export function createReply({ ctx, able, taken, bytes, out, step }) {
  let on = null; let asked = 0; let count = 0;
  return {
    get id() { return on?.id || null; },
    get count() { return count; },
    
    async say(id) {
      if (!able() || taken() || on) return;
      const c = ctx(); const mine = asked += 1; const at = c.currentTime; const file = await bytes(id); if (!file || mine !== asked) return;
      const buffer = await c.decodeAudioData(file.slice(0)).catch(() => null);
      if (!buffer || mine !== asked || !able() || taken() || c.currentTime > at + ANSWER.late) return;
      const s = c.createBufferSource(); const g = c.createGain(); g.gain.value = 10 ** (ANSWER.db / 20); s.buffer = buffer; s.connect(g); g.connect(out());
      const it = { id, s, g }; on = it; count += 1; step(true);
      s.onended = () => { if (on === it) { on = null; step(false); } }; s.start();
    },
    
    cut() {
      asked += 1; if (!on) return; const it = on; on = null;
      it.g.gain.setTargetAtTime(0, ctx().currentTime, 0.03); it.s.stop(ctx().currentTime + 0.2); step(false);
    },
  };
}
