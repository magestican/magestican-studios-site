






import { mergeMoves } from './coop.js';






export function openBook(room, key) {
  if (room.key === key) return false;
  room.logs ??= {};
  if (room.key) room.logs[room.key] = { moves: room.moves, seeded: room.seededKey === room.key };
  const kept = room.logs[key];
  
  room.moves = kept?.moves ?? (room.key ? [] : mergeMoves(room.moves, [], key));
  room.seededKey = kept?.seeded ? key : null;
  room.key = key;
  return true;
}


export function closeBook(room) {
  Object.assign(room, { key: null, moves: [], seededKey: null, logs: {} });
}


export function bookRecord(room) {
  return { key: room.key, moves: room.moves, seeded: room.seededKey === room.key, logs: room.logs ?? {} };
}

export function restoreBook(room, rec) {
  const key = typeof rec?.key === 'string' ? rec.key : null;
  const list = (l) => (Array.isArray(l) ? l : []);
  closeBook(room);
  if (!key) return;
  for (const [k, l] of Object.entries(rec.logs ?? {})) room.logs[k] = { moves: mergeMoves(list(l?.moves), [], k), seeded: !!l?.seeded };
  room.key = key;
  room.moves = mergeMoves(list(rec.moves), [], key);
  room.seededKey = rec.seeded ? key : null;
}
