




export const LOOK_MS = 1500; export const BEAT_MS = 1200; export const GO_MS = 900;
const FROM = 3;

export function createStart(show) {
  let at = Infinity; let shown = null; 
  const end = LOOK_MS + FROM * BEAT_MS;
  const put = (v) => { if (v !== shown) { shown = v; show(v); } };
  return {
    
    begin(battle) { at = battle.tick === 0 ? 0 : Infinity; put(null); },
    clear() { at = Infinity; put(null); },
    
    tick(ms) {
      if (at === Infinity) return ms;
      const free = Math.min(ms, Math.max(0, at + ms - end));
      at += ms;
      if (at >= end + GO_MS) { at = Infinity; put(null); } else if (at >= end) put('go'); else if (at >= LOOK_MS) put(FROM - Math.floor((at - LOOK_MS) / BEAT_MS));
      return free;
    },
    get holds() { return at < end; },
  };
}
