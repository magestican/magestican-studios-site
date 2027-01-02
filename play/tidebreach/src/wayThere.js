



export const GLIDE = 2.6; 
export const DIVE = 0.9;  
const LEAST = 1.2;        

const soft = (t) => t * t * (3 - 2 * t);


export const reason = (s) => (s.gate ? 'wayGate' : s.opens.length ? 'wayOpen' : 'wayShield');


export function createWay({ talk, arrive, still = false }) {
  let on = false; let t = 0; let near = 0; let dive = 0; let last = null;
  return {
    begin(lines) { on = true; t = 0; near = 0; dive = 0; last = lines.at(-1) || null; if (lines.length) talk.say(lines); },
    stop() { on = false; talk.clear(); },
    
    land() { const rest = on && dive === 0 ? talk.rest : []; if (on && dive === 0) { talk.clear(); dive = 1e-6; } return rest; },
    tick(dt) {
      if (!on) return;
      t += dt;
      
      if (t > LEAST && (!talk.busy || talk.on === last || dive)) near = Math.min(1, near + dt / GLIDE);
      if (!dive && !talk.busy && near >= 1) dive = 1e-6;
      if (dive) { dive = Math.min(1, dive + dt / DIVE); if (dive >= 1) { on = false; arrive(); } }
    },
    get on() { return on; },
    
    get eye() { return still ? 0 : soft(near) + dive * dive; },
    
    get haze() { return dive ? soft(Math.min(1, dive * 1.15)) : 0; },
  };
}
