



import { ALLY_SQUADS, COMMANDERS_PER_SIDE, SQUAD_SIZE } from './data.js';


export const LEANS = { trooper: [6, 6, 5, 5, 5], prowler: [5, 5, 5, 5, 4], bastion: [4, 4, 4, 3, 3], longbow: [4, 4, 3, 3, 3], kestrel: [5, 5, 4, 4, 4], mauler: [5, 5, 4, 4, 4] };

export const cleanForce = (lean) => (typeof lean === 'string' && Object.hasOwn(LEANS, lean) ? lean : '');

const usual = (n) => ALLY_SQUADS[(n + ALLY_SQUADS.length - 1) % ALLY_SQUADS.length];

export function forceOf(lean) {
  const many = LEANS[cleanForce(lean)];
  return Array.from({ length: COMMANDERS_PER_SIDE }, (_, n) => (many ? [...Array(many[n]).fill(lean), ...usual(n).filter((c) => c !== lean)] : usual(n)).slice(0, SQUAD_SIZE));
}

export function mostOf(lean, kinds = 3) {
  const n = {};
  for (const c of forceOf(lean).flat()) n[c] = (n[c] || 0) + 1;
  return Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, kinds).map(([chassis, count]) => ({ chassis, count }));
}
