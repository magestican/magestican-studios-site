





import { CHASSIS, WEAPONS, FITTED, PARTS, FITS, PART_SLOTS, WAYS, SQUAD_SIZE, COMMANDERS_PER_SIDE, START_SQUAD } from './sim/data.js';
import { FIELDS, fieldOf } from './sim/fields.js';
import { cleanForce } from './sim/force.js';
import { MOUNTS, PLATE_HP, PLATE_STEP, PAINTS, FOE_MOST } from './campaign.js';

export const ROOM = 'sf'; 
export const MAX_FRIENDS = COMMANDERS_PER_SIDE;
const TOP_CARRY = 6 * 19; 


export function cleanSquad(raw) {
  const list = Array.isArray(raw) ? raw : [];
  return START_SQUAD.slice(0, SQUAD_SIZE).map((usual, i) => {
    const m = list[i];
    const chassis = Object.hasOwn(MOUNTS, m?.chassis) ? m.chassis : usual;
    const weapon = MOUNTS[chassis].includes(m?.weapon) ? m.weapon : FITTED[chassis];
    const parts = Array.isArray(m?.parts) ? FITS[chassis].filter((p) => m.parts.includes(p)).slice(0, PART_SLOTS) : [];
    const way = Number.isInteger(m?.way) && m.way > 0 && m.way <= WAYS[chassis].length ? m.way : 0;
    const paint = Number.isInteger(m?.paint) && m.paint > 0 && m.paint < PAINTS.length ? m.paint : 0;
    const most = Math.max(0, Math.trunc((CHASSIS[chassis].carry + TOP_CARRY - WEAPONS[weapon].weight - parts.reduce((s, p) => s + PARTS[p].weight, 0)) / PLATE_STEP));
    const plates = Number.isInteger(m?.plate) ? Math.max(0, Math.min(most, Math.trunc(m.plate / PLATE_HP))) : 0;
    return { chassis, weapon, plate: plates * PLATE_HP, way, parts, paint };
  });
}


const cleanField = (id) => (fieldOf(id) || FIELDS[0]).id;

export const chooseField = (room, id, force = '') => { room.field = cleanField(id); room.force = cleanForce(force); };
export const openRoom = (hostId, squad) => ({ code: hostId, hostId, fighting: false, battle: 0, field: FIELDS[0].id, force: '', members: [{ id: hostId, squad: cleanSquad(squad) }] });


export function admit(room, id, squad) {
  const old = room.members.find((m) => m.id === id);
  if (old) { if (squad) old.squad = cleanSquad(squad); return true; }
  if (room.members.length >= MAX_FRIENDS) return false;
  room.members.push({ id, squad: cleanSquad(squad) });
  return true;
}


export function dismiss(room, id) {
  room.members = room.members.filter((m) => m.id !== id);
  if (room.hostId === id) room.hostId = room.members[0]?.id ?? null;
}


const strength = (n) => (Number.isInteger(n) ? Math.max(50, Math.min(FOE_MOST, n)) : 100);

const cleanFrom = (f) => { const ok = (v) => v === -1 || v === 0 || v === 1; return f && ok(f.west) && ok(f.east) && Array.isArray(f.lands) && f.lands.length === 2 && f.lands.every(ok) ? { west: f.west, east: f.east, lands: [...f.lands] } : null; };

export function deployment(room, { seed, province, foe, from = null }) {
  room.battle += 1;
  room.fighting = true;
  return { battle: room.battle, seed: seed | 0, province: province | 0, foe: strength(foe), field: cleanField(room.field), force: cleanForce(room.force), from: cleanFrom(from), seats: room.members.map((m) => ({ id: m.id, squad: m.squad })) };
}


export function readRoom(raw) {
  if (!raw || typeof raw.hostId !== 'string' || !Array.isArray(raw.members)) return null;
  const members = raw.members.filter((m) => typeof m?.id === 'string').slice(0, MAX_FRIENDS).map((m) => ({ id: m.id, squad: cleanSquad(m.squad) }));
  return { code: String(raw.code), hostId: raw.hostId, fighting: !!raw.fighting, battle: raw.battle | 0, field: cleanField(raw.field), force: cleanForce(raw.force), members };
}


export function readDeployment(raw) {
  if (!raw || !Array.isArray(raw.seats) || !raw.seats.length || raw.seats.length > MAX_FRIENDS || !Number.isInteger(raw.seed) || !(raw.battle > 0)) return null;
  return { battle: raw.battle | 0, seed: raw.seed | 0, province: raw.province | 0, foe: strength(raw.foe), field: cleanField(raw.field), force: cleanForce(raw.force), from: cleanFrom(raw.from), seats: raw.seats.map((s) => ({ id: String(s?.id), squad: cleanSquad(s?.squad) })) };
}
