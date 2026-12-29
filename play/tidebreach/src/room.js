





import { CHASSIS, WEAPONS, FITTED, SQUAD_SIZE, COMMANDERS_PER_SIDE, START_SQUAD } from './sim/data.js';
import { MOUNTS, PLATE_HP, PLATE_STEP } from './campaign.js';

export const ROOM = 'sf'; 
export const MAX_FRIENDS = COMMANDERS_PER_SIDE;
const TOP_CARRY = 6 * 19; 


export function cleanSquad(raw) {
  const list = Array.isArray(raw) ? raw : [];
  return START_SQUAD.slice(0, SQUAD_SIZE).map((usual, i) => {
    const m = list[i];
    const chassis = Object.hasOwn(CHASSIS, m?.chassis) ? m.chassis : usual;
    const weapon = MOUNTS[chassis].includes(m?.weapon) ? m.weapon : FITTED[chassis];
    const most = Math.max(0, Math.trunc((CHASSIS[chassis].carry + TOP_CARRY - WEAPONS[weapon].weight) / PLATE_STEP));
    const plates = Number.isInteger(m?.plate) ? Math.max(0, Math.min(most, Math.trunc(m.plate / PLATE_HP))) : 0;
    return { chassis, weapon, plate: plates * PLATE_HP };
  });
}

export const openRoom = (hostId, squad) => ({ code: hostId, hostId, fighting: false, battle: 0, members: [{ id: hostId, squad: cleanSquad(squad) }] });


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


export function deployment(room, { seed, province }) {
  room.battle += 1;
  room.fighting = true;
  return { battle: room.battle, seed: seed | 0, province: province | 0, seats: room.members.map((m) => ({ id: m.id, squad: m.squad })) };
}


export function readRoom(raw) {
  if (!raw || typeof raw.hostId !== 'string' || !Array.isArray(raw.members)) return null;
  const members = raw.members.filter((m) => typeof m?.id === 'string').slice(0, MAX_FRIENDS).map((m) => ({ id: m.id, squad: cleanSquad(m.squad) }));
  return { code: String(raw.code), hostId: raw.hostId, fighting: !!raw.fighting, battle: raw.battle | 0, members };
}


export function readDeployment(raw) {
  if (!raw || !Array.isArray(raw.seats) || !raw.seats.length || raw.seats.length > MAX_FRIENDS || !Number.isInteger(raw.seed) || !(raw.battle > 0)) return null;
  return { battle: raw.battle | 0, seed: raw.seed | 0, province: raw.province | 0, seats: raw.seats.map((s) => ({ id: String(s?.id), squad: cleanSquad(s?.squad) })) };
}
