

import { table, PAY } from '../rules/purse.js';
import { GUESTS } from '../rules/guests.js';
import { make, place, PAINTED } from './card.js';
import { SEAT } from './scene.js';
import { brand } from './brand.js';
import { BOSS, GUEST, UI } from './text.js';


export function seats({ root, H, purse, el, held, sit }) {
  const row = Math.min(232, (H - 74) / 3), W = Math.min(114, (row - 56) / 1.45), top = 72 + (H - 74 - 3 * row) / 2;
  for (const { stop, boss, guest, state, news } of table(purse)) {
    const x = 72 + stop % 3 * 123, y = top + Math.floor(stop / 3) * row + W * .725, far = state === 'far', c = make(guest ? GUESTS[guest].sign ?? GUESTS[guest].own.find(k => PAINTED.includes(k)) : 'queen');
    c.classList.add('seat'); c.dataset.state = state; c.dataset.stop = stop; if (far || boss) c.classList.add('flip'); root.append(c); place(c, x, y, W); c.querySelectorAll('.words, .cost, .might, .swift, .break').forEach(e => e.remove());
    if (far) continue;
    if (boss) root.append(el('keeper', '', `left:${x}px;top:${y}px;background-image:url(${brand(`cost-${SEAT[boss][0]}`)})`));
    const name = BOSS[boss] || GUEST[guest], line = state === 'waits' ? UI.waits : held(stop) ? UI.resume : boss ? `+${PAY.boss} <i class="coin"></i>` : UI.news(news);
    root.append(el('sitter', `<b>${name}</b><span${state === 'waits' || news ? ' class="on"' : ''}>${line}</span>`, `left:${x}px;top:${y + W * .725 + 5}px`));
    c.tabIndex = 0; c.setAttribute('role', 'button'); c.setAttribute('aria-label', name); c.onclick = () => sit(state === 'waits' ? null : stop); c.onkeydown = e => { if (e.key === 'Enter') c.onclick(); };
  }
}
