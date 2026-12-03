





export const LEVELS = Object.freeze([
  { px: 2, shadow: 1 },
  { px: 1.5, shadow: 1 },
  { px: 1.2, shadow: 0.5 },
  { px: 1, shadow: 0.5 },
  { px: 0.75, shadow: 0.5, over: 40 },   
].map(Object.freeze));

export const WARM_MS = 2500;      
export const WINDOW = 45;         
export const WINDOW_MS = 1200;    
export const SLOW_MS = 24;        
export const HITCH_MS = 400;      
const JS_SHARE = 0.7;             
const WORTH = 0.9;                


export function createGovernor({ deviceRatio = 1, apply = () => {} } = {}) {
  const levels = LEVELS.filter((l, i) => i === 0 || l.px < deviceRatio || l.shadow !== LEVELS[i - 1].shadow);
  let at = 0, lived = 0, gaps = [], js = [], slow = 0, span = 0, first = 0, locked = false;
  const median = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
  const go = (n) => { at = n; gaps = []; js = []; slow = 0; span = 0; apply(levels[at]); };
  return {
    get level() { return levels[at]; },
    get locked() { return locked; },
    
    frame(gap, script = 0) {
      lived += gap;
      if (locked || gap > HITCH_MS || lived < WARM_MS) return;
      gaps.push(gap); js.push(script);
      span += gap;
      if (gaps.length < WINDOW && (gaps.length < 8 || span < WINDOW_MS)) return;
      span = 0;
      const g = median(gaps), s = median(js);
      gaps = []; js = [];
      
      
      const next = levels[at + 1];
      if (at && (!next || (g > SLOW_MS && g <= (next.over ?? 0)))) {
        if (g > first * WORTH) go(0);
        locked = true;
        return;
      }
      if (!next) return;
      slow = g > (next.over ?? SLOW_MS) && s < g * JS_SHARE ? slow + 1 : 0;
      if (slow < 2) return;
      if (at === 0) first = g;
      go(at + 1);
    },
  };
}
