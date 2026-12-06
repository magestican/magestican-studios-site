





import { STEP } from './constants.js';

const SIGNAL_RANGE = 8; 
const REARM_RANGE = 11; 
const VISUAL_PULSE = 1.6; 


export function stepSecretSignals(s) {
  const p = s.player;
  for (const e of s.entities) {
    if (!e.alive || !e.signals) continue;
    
    
    const [ox, oy] = e.signalFrom ?? [e.x, e.y];
    const d = Math.hypot(ox - p.x, oy - p.y);
    const range = e.signalRange ?? SIGNAL_RANGE; 
    if (e.sigArmed === false && d > range + REARM_RANGE - SIGNAL_RANGE) e.sigArmed = true;
    if (d <= range && e.sigArmed !== false) {
      e.sigArmed = false;
      e.sigPulse = 0;
      s.events.push({
        type: 'signal',
        id: e.id,
        signals: e.signals,
        x: ox,
        y: oy,
        ...(e.hidden !== undefined ? { hidden: e.hidden } : {}),
      });
    } else if (d <= range) {
      e.sigPulse = (e.sigPulse ?? 0) + STEP;
      if (e.sigPulse >= VISUAL_PULSE) {
        e.sigPulse = 0;
        const visual = e.signals.filter((x) => x.startsWith('visual:'));
        if (visual.length) s.events.push({ type: 'signal', id: e.id, signals: visual, x: ox, y: oy, repeat: true });
      }
    }
  }
}
