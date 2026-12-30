











export const RUMBLE = Object.freeze({
  jump: 0.1,                                        
  blow: Object.freeze({ ms: 180, strong: 1, weak: 0.5 }),    
  shot: Object.freeze({ ms: 60, strong: 0.12, weak: 0.55 }),
  hurt: Object.freeze({ ms: 240, strong: 0.9, weak: 0.6 }),
  hold: Object.freeze({ ms: 220, strong: 0.3, weak: 0.2, every: 0.2 }),
});

const SILENT = Object.freeze({ shake: 0, shots: 0, hurt: false, holdT: 0 });
export const freshRumble = () => ({ ...SILENT });





export function pulse(was, dt, { shake = 0, shots = 0, held = false, hurt = false } = {}) {
  const now = { shake, shots, hurt, holdT: held ? Math.max(0, was.holdT - dt) : 0 };
  let ask = null;
  if (hurt && !was.hurt) ask = { kind: 'hurt', ...RUMBLE.hurt };
  else if (shake - was.shake >= RUMBLE.jump) {
    const k = Math.min(1, shake);
    ask = { kind: 'blow', ms: RUMBLE.blow.ms, strong: RUMBLE.blow.strong * k, weak: RUMBLE.blow.weak * k };
    
    if (shots > was.shots && k < 0.3) ask = { kind: 'shot', ...RUMBLE.shot };
  } else if (shots > was.shots) ask = { kind: 'shot', ...RUMBLE.shot };
  else if (held && now.holdT <= 0) { ask = { kind: 'hold', ms: RUMBLE.hold.ms, strong: RUMBLE.hold.strong, weak: RUMBLE.hold.weak }; }
  if (held && ask) now.holdT = Math.max(RUMBLE.hold.every, ask.ms / 1000 - 0.02);
  return { was: now, ask };
}


export function createRumble(nav = globalThis.navigator) {
  let was = freshRumble();
  const play = (ask) => {
    const pad = nav?.getGamepads ? [...nav.getGamepads()].find((g) => g && g.connected) : null;
    const motor = pad?.vibrationActuator;
    if (!motor?.playEffect) return;
    
    try { motor.playEffect('dual-rumble', { duration: ask.ms, strongMagnitude: ask.strong, weakMagnitude: ask.weak })?.catch?.(() => {}); } catch {  }
  };
  return {
    step(dt, { device = 'key', on = true, ...seen } = {}) {
      const r = pulse(was, dt, seen);
      was = r.was;
      if (!on || !r.ask) return null;
      if (device === 'pad') play(r.ask);
      else if (device === 'touch' && nav?.vibrate && (r.ask.kind === 'hurt' || (r.ask.kind === 'blow' && r.ask.strong >= 0.45))) nav.vibrate(Math.round(r.ask.ms * 0.4));
      else return null;
      return r.ask.kind;
    },
  };
}
