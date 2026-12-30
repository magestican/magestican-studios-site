



















export const WINK_SHARE = 0.45; 
export const BLINK_SHARE = 0.34; 
export const SHUT_RISE = 0.14; 
export const HOLD_MS = 300; 
export const SHUT_MS = 700; 
export const SHORT_MS = 140; 
export const GAP_MS = 90; 
export const REST_MS = 900; 
export const REST_MIN = 6; 


export const SCORES = Object.freeze(['eyeBlinkLeft', 'eyeBlinkRight', 'mouthLeft', 'mouthRight', 'mouthPucker', 'mouthRollLower', 'jawOpen',
  'browInnerUp', 'browOuterUpLeft', 'browOuterUpRight', 'browDownLeft', 'browDownRight', 'noseSneerLeft', 'noseSneerRight']);

const median = (list) => {
  const s = [...list].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};


function lids(l, r) {
  const shut = Math.max(l, r);
  if (shut < SHUT_RISE) return null;
  if (r - l >= WINK_SHARE * shut) return 'right';
  if (l - r >= WINK_SHARE * shut) return 'left';
  return Math.abs(r - l) <= BLINK_SHARE * shut ? 'shut' : 'half';
}


export function shapeOf(scores, rest) {
  const up = (name) => (scores[name] ?? 0) - (rest[name] ?? 0);
  const side = up('mouthRight') - up('mouthLeft');
  if (side > 0.22) return 'mouth-right';
  if (side < -0.22) return 'mouth-left';
  if (up('mouthPucker') > 0.45) return 'kiss';
  if (up('mouthRollLower') > 0.3) return 'bite';
  if (up('jawOpen') > 0.28) return 'open';
  const l = up('eyeBlinkLeft');
  const r = up('eyeBlinkRight');
  const frown = Math.min(up('browDownLeft'), up('browDownRight')); 
  const lid = Math.max(l, r);
  if (frown > 0.04 && lid >= SHUT_RISE && lid < 0.2) return 'half'; 
  if ((frown > 0.12 || Math.min(up('noseSneerLeft'), up('noseSneerRight')) > 0.15) && lid < 0.3) return 'nose';
  const eyes = lids(l, r);
  if (eyes) return eyes;
  const lifted = Math.max(up('browInnerUp'), Math.min(up('browOuterUpLeft'), up('browOuterUpRight')));
  if (lifted > 0.3 || Math.max(up('browDownLeft'), up('browDownRight')) < -0.28) return 'brows';
  return null;
}






export function createFaceReader() {
  let rest = null;
  let seen = [];
  let now = null; 

  
  const close = (n) => (!n.said && ['right', 'left', 'half'].includes(n.shape) && n.last - n.from >= SHORT_MS ? { sign: 'unsure', from: n.from, to: n.last } : null);

  return {
    get rest() { return rest; },
    
    forget() { rest = null; seen = []; now = null; },
    feed(ms, scores) {
      if (!Number.isFinite(scores?.eyeBlinkLeft) || !Number.isFinite(scores.eyeBlinkRight)) return null;
      if (!rest) {
        seen.push({ ms, scores });
        if (ms - seen[0].ms < REST_MS || seen.length < REST_MIN) return null;
        
        rest = Object.fromEntries(SCORES.map((n) => [n, median(seen.map((s) => s.scores[n] ?? 0))]));
        seen = [];
        return null;
      }
      const shape = shapeOf(scores, rest);
      if (!now) {
        if (shape) now = { shape, from: ms, since: ms, last: ms, said: false, other: null };
        return null;
      }
      if (shape !== now.shape) {
        if (now.other?.shape !== shape) now.other = { shape, from: ms };
        if (!shape) {
          if (ms - now.last <= GAP_MS) return null;
          const out = close(now);
          now = null;
          return out;
        }
        
        
        if (now.said) { now.last = ms; return null; }
        if (now.shape !== 'half' && ms - now.last <= GAP_MS) return null;
        now = { ...now, shape, since: now.other.from };
      }
      now.last = ms;
      now.other = null;
      if (now.said || now.shape === 'half' || ms - now.since < (now.shape === 'shut' ? SHUT_MS : HOLD_MS)) return null;
      now.said = true;
      return { sign: now.shape, from: now.from, to: ms };
    },
  };
}
