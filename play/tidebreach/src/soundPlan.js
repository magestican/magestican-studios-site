



import { FIELDS } from './sim/fields.js';
import { sec } from './sim/data.js';



export const SOUNDS = {
  carbine: [5, -5, 0.16], repeater: [4, -8, 0.42], cannon: [4, 0, 0.12], lance: [4, -5, 0.12], mortar: [4, -1, 0.12], claws: [4, -5, 0.2],
  plate: [6, -6, 0.3], burst: [4, -5, 0.14], quake: [4, 3, 0.3], wreck: [4, 0, 0.25], drop: [3, -5, 0.4], aboard: [2, -4, 0.5],
  tower_won: [1, 1, 1], tower_lost: [1, 1, 1], hurt: [2, 1, 4], closing: [1, 2, 5],
  order_move: [4, -4, 0.08], order_attack: [4, -4, 0.08], order_hold: [4, -3, 0.08], order_back: [4, -4, 0.08],
  skill_trooper: [2, -1, 0.3], skill_prowler: [2, -3, 0.3], skill_bastion: [2, -3, 0.3], skill_longbow: [2, -3, 0.3], skill_kestrel: [2, -2, 0.3], skill_mauler: [2, -1, 0.3],
  
  place_shells_warn: [2, 2, 1], place_shells: [3, 3, 1], place_vents_warn: [3, -1, 1], place_vents: [4, 1, 1],
  place_lightning_warn: [4, -3, 1], place_lightning: [5, 1, 1], place_surge_warn: [2, 1, 1], place_surge: [2, -2, 1],
  
  beast_wake: [2, 0, 1], beast_grip: [3, 2, 0.5], beast_throw: [4, 0, 0.4], beast_down: [2, -1, 1], beast_step: [5, -6, 0.5],
};
export const MENU = { walk: [4, -8], press: [4, -5], back: [2, -4], refuse: [2, -3], slide: [2, -8], fit: [2, -4], deploy: [1, -3] };

export const VOICE = { db: -3, guns: -7, music: -5 };

export const ANSWER = { db: -9, guns: -3, late: 0.7 };

export const FAR = -2;

export const STORM = -1;

export function stormOf(b) {
  if (b.place?.danger !== 'dust' || b.tick >= b.danger.until) return 0;
  return Math.max(0, Math.min(1, 1 - (b.danger.from - b.tick) / b.place.warn));
}

export const FIRST = new Set(['tower_won', 'tower_lost', 'hurt', 'closing']);

export const overGuns = (name) => FIRST.has(name) || /^(order|skill)_/.test(name);

export const always = (name) => overGuns(name) || name.startsWith('place_');
const LANDS = { carbine: 'plate', repeater: 'plate', claws: 'plate', cannon: 'burst', lance: 'burst', mortar: 'quake' };
const FLIGHT = { cannon: 0.12, lance: 0.4, mortar: 1.5 };
const STEPS = 90; 
const EAR = 130; 
const AFTER_BELLS = sec(0.5); 
const WHISTLE = sec(2.3); 


export function heard(events, { unit, me, eye }) {
  const out = []; const mine = {}; const others = []; const place = {};
  const pan = (x) => Math.max(-0.8, Math.min(0.8, (x / 1000 - eye.x) / 90));
  const far = (x, y) => Math.hypot(x / 1000 - eye.x, y / 1000 - eye.z);
  const beast = (name, e, add = 0) => { if (far(e.x, e.y) < EAR) out.push({ name, db: add - Math.min(12, far(e.x, e.y) / 14), pan: pan(e.x), wait: 0 }); };
  for (const e of events) {
    if (e.kind === 'shot') {
      if (unit(e.id).cmd === me) (mine[e.weapon] ||= []).push(e); else if (far(e.x, e.y) < EAR) others.push(e);
    } else if (e.kind === 'down') {
      const own = unit(e.id).cmd === me; if (own || far(e.x, e.y) < EAR) out.push({ name: 'wreck', db: own ? 3 : -5, pan: pan(e.x), wait: 0 });
    } else if (e.kind === 'land' || e.kind === 'aboard') {
      if (unit(e.id).cmd === me) out.push({ name: e.kind === 'land' ? 'drop' : 'aboard', db: 0, pan: pan(e.x), wait: 0 });
    } else if (e.kind === 'beacon') { 
      if (e.side < 0) { beast('beast_down', e); continue; }
      out.push({ name: e.side === 0 ? 'tower_won' : 'tower_lost', db: 0, pan: 0, wait: 0 });
      out.push({ name: 'beast_wake', later: AFTER_BELLS, event: { kind: 'wakes', x: e.x, y: e.y } });
    } else if (e.kind === 'wakes') beast('beast_wake', e);
    else if (e.kind === 'grip' || e.kind === 'throw') {
      
      const name = `beast_${e.kind}`;
      if (unit(e.to).cmd === me) out.push({ name, db: -Math.min(4, far(e.x, e.y) / 40), pan: pan(e.x), wait: 0, must: true }); else beast(name, e, -5);
    }
    else if (e.kind === 'danger' || e.kind === 'strike') { 
      const name = `place_${e.what}${e.kind === 'danger' ? '_warn' : ''}`;
      if (SOUNDS[name] && !(place[name] && far(place[name].x, place[name].y) <= far(e.x, e.y))) place[name] = e;
    }
    else if (e.kind === 'closed') out.push({ name: 'closing', db: 0, pan: 0, wait: 0 });
  }
  for (const [name, e] of Object.entries(place)) {
    if (e.what === 'surge') { out.push({ name, db: 0, pan: e.x > 0 ? 0.7 : -0.7, wait: 0 }); continue; } 
    const off = far(e.x, e.y);
    if (name === 'place_shells_warn' && !e.falling) { out.push({ name, later: FIELDS.find((f) => f.danger === 'shells').warn - WHISTLE, event: { ...e, falling: true } }); continue; }
    if (e.kind === 'danger' && off > EAR) continue; 
    out.push({ name, db: -Math.min(12, off / 20), pan: pan(e.x), wait: 0 });
  }
  const gun = (e, db) => {
    out.push({ name: e.weapon, db, pan: pan(e.x), wait: 0 });
    out.push({ name: LANDS[e.weapon], db: db - Math.min(12, far(e.tx, e.ty) / 14), pan: pan(e.tx), wait: FLIGHT[e.weapon] || 0.05 });
  };
  for (const list of Object.values(mine)) gun(list[0], list.length > 1 ? 2 : 0); 
  others.sort((a, b) => far(a.x, a.y) - far(b.x, b.y)).slice(0, 2).forEach((e) => gun(e, -9));
  return out;
}



export function ears() {
  let due = [];
  return {
    hear(events, world) {
      for (const d of due) d.later -= 1;
      const out = heard([...events, ...due.filter((d) => d.later <= 0).map((d) => d.event)], world);
      due = [...due.filter((d) => d.later > 0), ...out.filter((s) => s.later)];
      return out.filter((s) => !s.later);
    },
    forget() { due = []; },
  };
}


export function footfall({ id, x, z }, beacons, eye) {
  const off = (k) => Math.hypot(k.x / 1000 - eye.x, k.y / 1000 - eye.z); const mine = beacons.find((k) => k.id === id);
  if (off(mine) > STEPS || beacons.some((k) => k.seen !== false && off(k) < off(mine))) return null;
  return { name: 'beast_step', db: -off(mine) / 12, pan: Math.max(-0.8, Math.min(0.8, (x - eye.x) / 90)), wait: 0 };
}


export const abilities = (users) => [...new Set(users.map((u) => u.chassis))].map((kind, i) => ({ name: `skill_${kind}`, wait: i * 0.09 }));



export const piece = (seconds, waits = false) => (waits ? 'map' : seconds < 195 ? 'advance' : seconds < 390 ? 'grind' : 'last-landing');


export const PIECES = {
  map: { db: -5, again: 105.5 }, advance: { db: -14, again: 'end' }, grind: { db: -12, again: 'end' }, 'last-landing': { db: -12 }, won: { db: -3 }, lost: { db: -2 },
};

export const goesRound = (name, at, over = false) => { const { again } = PIECES[name] || {}; return again === 'end' ? over : again > 0 && (over || at > again); };
