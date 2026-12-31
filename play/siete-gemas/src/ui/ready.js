

import { CARDS, NEXT } from '../rules/cards.js';
import { brand, border } from './brand.js';
import { PAINTED } from './card.js';

const KINDS = [...new Set(Object.values(CARDS).flatMap(c => [border(c.type, false), border(c.type, true)]))];

export const FIRST = [
  'assets/altar.webp', 'assets/ui/coin.svg', ...PAINTED.map(k => `assets/cards/${k}.webp`),
  ...['title', 'button', 'panel', 'shrine', 'back', 'chip', 'quick', ...KINDS.flatMap(k => [`frame-${k}`, `window-${k}`])].map(brand),
  ...Object.keys(CARDS).filter(k => !NEXT.includes(k)).flatMap(k => [`cost-${k}`, `might-${k}`]).map(brand),
];

export const LATER = ['assets/fx/bits.webp', 'assets/ui/seal.svg', ...['pack', 'window-pack', 'window-cost', 'window-might', 'relief-pack', 'relief-back', 'relief-cost', 'relief-might', ...KINDS.map(k => `relief-${k}`)].map(brand)];

const kept = []; 
const once = url => new Promise((done, lost) => { const i = new Image(); kept.push(i); i.onload = () => i.decode().then(done, done); i.onerror = lost; i.src = url; });

export async function patient(ask, tries = 4, pause = 400) { for (let k = 1; k <= tries; k++) try { return await ask(); } catch { if (k < tries) await new Promise(r => setTimeout(r, pause * k)); } }
export const picture = url => patient(() => once(url));


export const lit = (n, all) => n >= all ? 7 : Math.min(6, Math.floor(n / all * 7));


export async function ready(host, limit = 20000) {
  const e = document.createElement('div'); e.className = 'coming'; e.innerHTML = '<i></i>'.repeat(7); host.append(e);
  const jobs = [...FIRST.map(picture), ...['900 20px Cinzel', '500 12px Rubik'].map(f => document.fonts.load(f).catch(() => 0))]; let n = 0;
  for (const j of jobs) j.then(() => { n++; [...e.children].forEach((g, i) => g.classList.toggle('on', i < lit(n, jobs.length))); });
  await Promise.race([Promise.all(jobs), new Promise(r => setTimeout(r, limit))]);
  e.remove(); LATER.forEach(picture);
}
