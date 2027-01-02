


import { TICKS, FIELD_W, FIELD_H, SKILLS } from './sim/data.js';

const s = (n) => n * TICKS;
const RANK = { closing: 9, danger: 6, animal: 5.5, dark: 5, last: 4, down: 3, fire: 2, ember: 1.5, taken: 1, ready: 0 };
const KEEPS = s(6);         
const GAP = s(5);           

const AGAIN = { danger: s(90), lamp: s(25), ready: s(40), fire: s(20), place: s(60) };
const LAMP = ['dark', 'ember', 'taken'];
const FIGHT_R = 70000;      
const FIGHT_OVER = s(12);   
const CALM = s(40);         


export function where(x, y) {
  const dx = (x * 2) / FIELD_W - 1; const dy = (y * 2) / FIELD_H - 1;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 0.36) return 'Middle';
  if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 'West' : 'East';
  return dy < 0 ? 'North' : 'South';
}
const named = (chassis) => chassis[0].toUpperCase() + chassis.slice(1);

export function createCalls({ say, strange = () => false, mark = () => {}, seen = () => false }) {
  let waiting = []; let fights = []; let away = new Set(); let free = 0; let heard = {}; let shotAt = -CALM;
  const put = (kind, part, at, tick) => waiting.push({ kind, part, at, until: tick + KEEPS });
  const tooSoon = (c, tick) => {
    const since = (what) => tick - (heard[what] ?? -1e9);
    if (c.kind === 'fire') return since('fire') < AGAIN.fire || since(c.part) < AGAIN.place;
    if (c.kind === 'danger') return since('danger') < AGAIN.danger; 
    if (c.kind === 'ready') return since('ready') < AGAIN.ready;
    return (c.kind === 'ember' || c.kind === 'taken') && since('lamp') < AGAIN.lamp;
  };
  function shot(u, tick) {
    let f = fights.find((g) => Math.hypot(g.x - u.x, g.y - u.y) < FIGHT_R);
    if (!f) { f = { told: tick - shotAt < CALM && seen(u.x, u.y) }; fights.push(f); }
    f.x = u.x; f.y = u.y; f.last = tick; shotAt = tick;
  }
  return {
    clear() { waiting = []; fights = []; away = new Set(); free = 0; heard = {}; shotAt = -CALM; },
    tick(events, battle, me) {
      const { tick } = battle; const mine = (id) => { const u = battle.units[id - 1]; return u?.cmd === me ? u : null; };
      fights = fights.filter((f) => tick - f.last < FIGHT_OVER);
      for (const e of events) {
        if (e.kind === 'shot') { const u = mine(e.to); if (u) shot(u, tick); }
        else if (e.kind === 'down' && mine(e.id)) { away.add(e.id); put('down', `down${named(e.chassis)}`, e, tick); }
        else if (e.kind === 'aboard' && mine(e.id)) away.add(e.id);
        else if (e.kind === 'land' && away.delete(e.id)) put('ready', `ready${named(mine(e.id).chassis)}`, e, tick);
        else if (e.kind === 'closed' && !battle.mission) put('closing', 'closing', null, tick);
        else if (e.kind === 'danger') put('danger', `danger${named(e.what)}`, e.what === 'dust' ? null : e, tick); 
        else if (e.kind === 'last') put('last', 'last', null, tick);
        else if (e.kind === 'beacon' && e.side < 0) { if (battle.beacons[e.id].taker === 1) put('dark', 'dark', e, tick); }
        else if (((e.kind === 'beacon' && e.side === 0) || (e.kind === 'grip' && e.side === 0)) && strange()) { if (!waiting.some((c) => c.kind === 'animal')) put('animal', 'animal', e, tick); } 
        else if (e.kind === 'beacon') put(e.side ? 'ember' : 'taken', e.side ? 'ember' : 'taken', e, tick);
      }
      waiting = waiting.filter((c) => c.until > tick && !tooSoon(c, tick));
      const all = [...waiting, ...fights.filter((f) => !f.told).map((f) => ({ kind: 'fire', part: `fire${where(f.x, f.y)}`, at: f, fight: f })).filter((c) => !tooSoon(c, tick))];
      if (!all.length) return;
      const c = all.reduce((a, b) => (RANK[b.kind] > RANK[a.kind] ? b : a));
      const grave = c.kind === 'closing';
      if ((tick < free && !grave) || !say(c.part, grave)) return;
      free = tick + GAP; waiting = waiting.filter((w) => w !== c);
      if (c.fight) c.fight.told = true;
      
      if (c.kind === 'down') for (const f of fights) if (Math.hypot(f.x - c.at.x, f.y - c.at.y) < FIGHT_R) f.told = true;
      heard[LAMP.includes(c.kind) ? 'lamp' : c.kind] = tick; heard[c.part] = tick;
      if (c.at) mark(c.at.x, c.at.y);
    },
  };
}

export const PARTS = ['animal', 'taken', 'ember', 'dark', 'closing', 'last', ...['Shells', 'Vents', 'Dust', 'Surge', 'Lightning'].map((w) => `danger${w}`),...['North', 'South', 'East', 'West', 'Middle'].map((w) => `fire${w}`),
  ...Object.keys(SKILLS).flatMap((c) => [`down${named(c)}`, `ready${named(c)}`])];
