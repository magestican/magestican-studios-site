






export const SOUNDS = {
  carbine: [4, -11, 0.16], repeater: [4, -10, 0.42], cannon: [3, -4, 0.12], lance: [3, -7, 0.12], mortar: [3, -5, 0.12], claws: [4, -8, 0.2],
  plate: [4, -10, 0.3], burst: [3, -9, 0.14], quake: [3, -5, 0.3], wreck: [4, -4, 0.25], drop: [2, -7, 0.4], aboard: [1, -3, 0.5],
  tower_won: [1, 0, 1], tower_lost: [1, 1, 1], hurt: [1, 0, 4], closing: [1, 0, 5],
  order_move: [2, -3, 0.08], order_attack: [2, -3, 0.08], order_hold: [2, -3, 0.08], order_back: [2, -3, 0.08],
};
export const MENU = { walk: [3, -8], press: [2, -5], back: [1, -4], refuse: [1, -3], slide: [1, -8], fit: [1, -4], deploy: [1, -3] };

export const FAR = 0;

export const FIRST = new Set(['tower_won', 'tower_lost', 'hurt', 'closing']);
const LANDS = { carbine: 'plate', repeater: 'plate', claws: 'plate', cannon: 'burst', lance: 'burst', mortar: 'quake' };
const FLIGHT = { cannon: 0.12, lance: 0.4, mortar: 1.5 };
const EAR = 130; 


export function heard(events, { unit, me, eye }) {
  const out = []; const mine = {}; const others = [];
  const pan = (x) => Math.max(-0.8, Math.min(0.8, (x / 1000 - eye.x) / 90));
  const far = (x, y) => Math.hypot(x / 1000 - eye.x, y / 1000 - eye.z);
  for (const e of events) {
    if (e.kind === 'shot') {
      if (unit(e.id).cmd === me) (mine[e.weapon] ||= []).push(e); else if (far(e.x, e.y) < EAR) others.push(e);
    } else if (e.kind === 'down') {
      const own = unit(e.id).cmd === me; if (own || far(e.x, e.y) < EAR) out.push({ name: 'wreck', db: own ? 3 : -5, pan: pan(e.x), wait: 0 });
    } else if (e.kind === 'land' || e.kind === 'aboard') {
      if (unit(e.id).cmd === me) out.push({ name: e.kind === 'land' ? 'drop' : 'aboard', db: 0, pan: pan(e.x), wait: 0 });
    } else if (e.kind === 'beacon') { 
      if (e.side >= 0) out.push({ name: e.side === 0 ? 'tower_won' : 'tower_lost', db: 0, pan: 0, wait: 0 });
    }
    else if (e.kind === 'closed') out.push({ name: 'closing', db: 0, pan: 0, wait: 0 });
  }
  const gun = (e, db) => {
    out.push({ name: e.weapon, db, pan: pan(e.x), wait: 0 });
    out.push({ name: LANDS[e.weapon], db: db - Math.min(12, far(e.tx, e.ty) / 14), pan: pan(e.tx), wait: FLIGHT[e.weapon] || 0.05 });
  };
  for (const list of Object.values(mine)) gun(list[0], list.length > 1 ? 2 : 0); 
  others.sort((a, b) => far(a.x, a.y) - far(b.x, b.y)).slice(0, 2).forEach((e) => gun(e, -9));
  return out;
}


export const piece = (seconds) => (seconds < 195 ? 'advance' : seconds < 390 ? 'grind' : 'last-landing');


export const PIECES = {
  map: { db: -5, again: 105.5 }, advance: { db: -10, again: 'end' }, grind: { db: -10, again: 'end' }, 'last-landing': { db: -8 }, won: { db: -3 }, lost: { db: -2 },
};

export const goesRound = (name, at, over = false) => { const { again } = PIECES[name] || {}; return again === 'end' ? over : again > 0 && (over || at > again); };
