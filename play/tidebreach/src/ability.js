


import { able, meant, ready, suits } from './sim/battle.js';
import { TICKS } from './sim/data.js';


export const DOES = {
  trooper: 'Stands still, with cover on every side.', prowler: 'One enemy takes more damage from everyone.', bastion: 'Takes hits meant for friends close by.',
  longbow: 'Stands still, shoots further and faster.', kestrel: 'Carries a badly hit machine home at once.', mauler: 'Unseen from afar. Its first strike is far harder.',
};
export const pictureOf = (kind) => `./assets/ui/do-${kind}.webp`;

const FIRST = ['kestrel', 'bastion', 'prowler', 'longbow', 'trooper', 'mauler'];


export function doers(b, list, kind) {
  const good = list.some((u) => u.chassis !== kind) ? suits : able;
  return list.filter((u) => u.chassis === kind && good(b, u));
}

export function kindFor(b, list, was = null) {
  if (!list.length) return was;
  const here = FIRST.filter((k) => list.some((u) => u.chassis === k));
  if (here.includes(was) && doers(b, list, was).length) return was;
  const good = here.find((k) => doers(b, list, k).length); if (good) return good;
  if (here.includes(was)) return was;
  return here.find((k) => list.some((u) => u.chassis === k && ready(b, u))) || here[0];
}

export const waitFor = (b, list, kind) => Math.max(0, Math.ceil((Math.min(...list.filter((u) => u.chassis === kind).map((u) => u.ready)) - b.tick) / TICKS));

export const foresee = (b, list, kind) => doers(b, list, kind).map((u) => ({ id: u.id, to: meant(b, u)?.id || 0 }));

const TIP = 7000; const READ = 3500; 
export const tips = () => ({ told: new Set(), since: 0, until: 0, next: 0, kind: null });


export function tip(s, kind, { news, quiet, now }) {
  if (now < s.until && (!quiet || s.kind !== kind)) { if (now - s.since < READ) { s.told.delete(s.kind); s.next = now + 2000; } s.until = 0; }
  if (news && quiet && !s.told.has(kind) && now > s.next) { s.told.add(kind); s.kind = kind; s.since = now; s.until = now + TIP; s.next = now + 22000; }
  return now < s.until;
}
