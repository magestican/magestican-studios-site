
import { CARDS } from '../rules/cards.js';
import { NAME, RULE } from './text.js';
import { brand, border } from './brand.js';
import * as Finish from './finish.js';

export const CW = 200, CH = 290;
export const COLOR = { wolf: '#f4d52c', stag: '#5fce4a', jelly: '#ff4fa8', knight: '#a35cff', moth: '#ff7a2b', queen: '#1fc4bd', bell: '#d9a441', weaver: '#cfe6ff', giant: '#efe7da', bolt: '#ffd23a', root: '#a87840', eclipse: '#ff4a62', pawn: '#ffe2b0', ferry: '#8aa4c8', sphinx: '#3f74ff', basilisk: '#18b877', thread: '#c8102e', rose: '#f2a58e', bud: '#ff9ccb' };
export const PAINTED = Object.keys(COLOR); 


export const low = card => +((Finish.LOWER[card] || 0) / 1.04 * CH).toFixed(1);

const NEAR = { giant: ['170%', '40%'], wolf: ['145%', '52%'] };
export const art = card => `<div class="art" style="background-image:url(assets/cards/${card}.webp);--low:${low(card)}px${NEAR[card] ? `;--near:${NEAR[card][0]};--side:${NEAR[card][1]}` : ''}"></div>`;


export function face(card, gold) {
  const d = CARDS[card], [rule, extra] = RULE[card];
  return `<div class="face"><div class="in">${art(card)}${gold ? '<div class="sheen"></div>' : ''}</div><i class="frame"></i>
    <div class="words"><h3${NAME[card].length > 15 ? ' class="long"' : ''}>${NAME[card]}</h3><div><p>${rule}</p>${gold && extra ? `<p class="more">${extra}</p>` : ''}</div></div>
    ${d.break ? `<div class="break">${'<b></b>'.repeat(d.break)}</div>` : ''}
    <div class="cost"><img alt="" src="${brand(`cost-${card}`)}"><svg viewBox="0 0 60 60"><text x="30" y="40">${d.cost}</text></svg></div>
    ${d.might === undefined ? '' : `<div class="might"><img alt="" src="${brand(`might-${card}`)}"><svg viewBox="0 0 60 63"><text x="30" y="41">${d.might}</text></svg></div>`}
    ${d.type === 'quick' ? `<img class="swift" alt="" src="${brand('quick')}">` : ''}</div><div class="back"></div>`;
}
export function make(card, gold = false) {
  const e = document.createElement('div');
  e.className = `card ${gold ? 'gold' : ''} ${CARDS[card].type}`; e.style.setProperty('--k', COLOR[card]); e.innerHTML = face(card, gold);
  e.dataset.card = card; e.dataset.gold = gold ? 1 : '';
  for (const [k, n] of [['hole', `window-${border(CARDS[card].type, gold)}`], ['frame', `frame-${border(CARDS[card].type, gold)}`], ['chip', 'chip']]) e.style.setProperty(`--${k}`, `url(${new URL(brand(n), document.baseURI)})`);
  return e;
}

export function place(e, x, y, w, rot = 0, z = 1) {
  e.pos = { x, y, w, h: w * CH / CW, z }; const s = +e.style.zoom || 1;
  e.style.transform = `translate(${(x / s - CW / 2).toFixed(1)}px,${(y / s - CH / 2).toFixed(1)}px) rotate(${rot}deg) scale(${(w / CW / s).toFixed(3)})`;
  e.style.zIndex = z;
  e.classList.toggle('small', w < 130); e.classList.toggle('tiny', w < 80);
  const card = e.dataset.card, big = w >= 130; e.classList.toggle('big', big);
  if (big) Finish.wear(e, Finish.coats(card, CARDS[card].type, !!e.dataset.gold, `assets/cards/${card}.webp`)); else Finish.drop(e);
}

export function sharp(e, on = true) { const { x, y, w, z } = e.pos; e.style.transition = 'none'; e.style.zoom = on ? w / CW : ''; place(e, x, y, w, 0, z); void e.offsetWidth; e.style.transition = ''; }
export const box = e => e.pos;
