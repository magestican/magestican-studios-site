

import { GOAL } from '../rules/cards.js';
import { CLEAN } from '../rules/purse.js';
import { make, place, sharp } from './card.js';
import { gemSvg } from './duel-screen.js';
import * as FX from './fx.js';
import { voice } from './cues.js';
import { GUEST, UI } from './text.js';


export function prize({ root, H, offer, el, slab, say, taken, then }) {
  const { guest, lit, cards } = offer, W = 188, up = Math.round((H - 640) * .42), y = up + 168 + W * .725, side = 84, under = y + W * .725 + 8, low = Math.round((under + H - 8) / 2);
  root.append(el('tag', GUEST[guest], `left:195px;top:${up + 100}px`));
  for (let i = 0; i < GOAL; i++) root.append(el('gem small', gemSvg(i < lit ? 'foe' : 'off'), `left:${195 + (i - 3) * 23}px;top:${up + 134}px`));
  const all = cards.map(({ card, gold }, i) => { const c = make(card, gold); c.tabIndex = 0; c.setAttribute('role', 'button'); c.onclick = () => { if (open && i !== mid) show(i); }; c.onkeydown = e => { if (e.key === 'Enter') c.onclick(); }; root.append(c); place(c, 195, y, side); return c; });
  const word = el('tag', '', `left:195px;top:${under}px`), why = el('lore', lit <= CLEAN ? UI.clean : UI.nearly, `top:${under + 24}px;font-size:14px`, 'p'); root.append(word, why);
  let mid = 0, open = true;
  const name = i => [cards[i].first && UI.fresh, cards[i].gold && UI.golden].filter(Boolean).join(' · ');
  function show(i, quiet = false) { 
    sharp(all[mid], false); mid = i; let at = 50;
    all.forEach((c, k) => { if (k === i) return; place(c, at, y, side); at = 340; }); place(all[i], 195, y, W, 0, 5); word.textContent = name(i);
    if (!quiet) { say('look'); say(voice(cards[i].card, cards[i].gold), { after: .12 }); FX.play(cards[i].card, all[i].pos, { gold: cards[i].gold }); }
    setTimeout(() => { if (open && mid === i && all[i].isConnected) sharp(all[i]); }, 420);
  }
  const b = slab(UI.take, `left:65px;width:260px;height:70px;top:${low}px`, () => {
    if (!open) return; open = false; const got = taken(mid); b.remove(); why.remove(); sharp(all[mid], false);
    all.forEach((c, k) => { if (k !== mid) { c.style.opacity = 0; c.style.pointerEvents = 'none'; } });
    if (got.melted) { say('melt'); say('coins', { after: .5 }); word.textContent = `${UI.melted} +${got.melted}`; } else { say(got.first ? 'new' : 'look'); word.textContent = `${UI.yours}`; }
    say(voice(got.card, got.gold), { after: .3 }); FX.play(got.card, all[mid].pos, { gold: got.gold, n: 2 }); then(low);
  }, 'big go'); b.dataset.said = 1;
  show(0, true);
}
