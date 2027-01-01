


import { SCENES } from './story.js';
import { UI, WHO } from './text.js';
import { brand } from './brand.js';
import { speak, still, loud, fetchLines } from './sound.js';
import { gold } from './gold.js';


export const SEAT = { alfonso: ['eclipse', 92, .43], beatriz: ['queen', 298, .43], tide: ['weaver', 195, .23], clock: ['bolt', 195, .23], hollow: ['knight', 195, .23], rider: ['moth', 195, .23],
  nuno: ['wolf', 195, .23], hermes: ['ferry', 195, .23], dice: ['rose', 195, .23], pupil: ['sphinx', 195, .23], rampsinitos: ['giant', 195, .23], fernando: ['jelly', 195, .23] };

export const FACES = new Set(['alfonso', 'beatriz', 'nuno', 'hermes', 'dice', 'pupil', 'rampsinitos', 'fernando', 'tide', 'clock', 'hollow', 'rider']);

export const LOOK = { alfonso: [.5, .25, .17], beatriz: [.5, .27, .17], clock: [.53, .35, .19], dice: [.48, .4, .19], fernando: [.43, .28, .16], hermes: [.52, .29, .14], hollow: [.47, .28, .15], nuno: [.46, .25, .15],
  pupil: [.5, .31, .17], rampsinitos: [.47, .24, .17], rider: [.43, .35, .18], tide: [.52, .33, .18] };

export const company = lines => [...new Set(lines.map(([who]) => who))];

export const rowAt = (H, lines) => Math.max(H * .5, Math.min(H * .66, H * .965 - 50 - 34 - 26 * Math.ceil(Math.max(...lines.map(([, words]) => words.length)) / 29) - UNDER));

export const stance = (k, who, people, faces) => k === who ? 'speaks' : (who === null ? people.some(p => faces.has(p)) : faces.has(k) || faces.has(who) || SEAT[k][1] === SEAT[who][1]) ? 'away' : '';
const BREATH = 420, ROUND = 46, UNDER = 94, el = (cls, tag = 'div') => { const e = document.createElement(tag); e.className = cls; return e; }, wait = ms => new Promise(r => setTimeout(r, ms));


function guest(w) {
  const g = el('party'), i = document.createElement('i'), name = document.createElement('span'), [x, y, r] = LOOK[w] ?? [.5, .5, .5], wide = ROUND * .4 / r; name.textContent = WHO[w]; g.append(i, name);
  i.style.background = FACES.has(w) ? `url(assets/faces/${w}.webp) ${ROUND / 2 - x * wide}px ${ROUND / 2 - y * wide * 9 / 7}px/${wide}px auto no-repeat` : `url(${brand(`cost-${SEAT[w][0]}`)}) 50%/contain no-repeat`;
  return g;
}


export async function scene(name, { top, H, slab, gone = () => false, only = null }) {
  const lines = SCENES[name].map(([w, words], i) => [w, words, `${name}-${i + 1}`]).filter((_, i) => only === null || i === only), names = company(lines); fetchLines(lines.map(l => l[2]));
  const all = el('scene'), sub = el('spoken'), who = document.createElement('b'), text = document.createElement('p'), more = el('goon'), row = el('attends'), low = rowAt(H, lines), foot = low + 44, hang = y => `calc(100% - ${H - y}px)`; let left = false, on = () => {};
  
  sub.append(who, text, more); sub.style.top = hang(low + UNDER); sub.setAttribute('aria-live', 'polite'); row.style.top = hang(low); all.append(row, sub);
  const gems = {}, seats = {}; for (const w of names) { const [gem, x, y] = SEAT[w], g = gems[w] = el('person'); g.style.cssText = `left:${x}px;top:${H * y}px;background-image:url(${brand(`cost-${gem}`)})`; all.prepend(g); row.append(seats[w] = guest(w)); }
  
  const faces = new Set(), pics = {}; let now = null, sand = null;
  const stand = () => {
    for (const [k, g] of Object.entries(gems)) { const s = stance(k, now, names, now ? faces : FACES); g.classList.toggle('speaks', s === 'speaks'); g.classList.toggle('away', s === 'away'); seats[k].classList.toggle('talks', k === now); }
    if (now) sand?.face(pics[now] ?? null, LOOK[now]);
  }; stand();
  const painted = Promise.all(names.filter(k => FACES.has(k)).map(async k => { const i = new Image(), g = gems[k]; i.src = `assets/faces/${k}.webp`; try { await i.decode(); } catch { return; } g.classList.add('portrait'); g.style.cssText = `height:${hang(foot)};background-image:url(${i.src})`; faces.add(k); pics[k] = i; stand(); }));
  const leave = slab(UI.skip, `right:14px;bottom:${H * .035}px;width:112px;height:50px`, () => { left = true; on(); }, 'leave'); all.append(leave);
  all.tabIndex = -1; all.onclick = e => { if (!leave.contains(e.target)) on(); }; all.onkeydown = e => { if (e.target !== leave && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); on(); } if (e.key === 'Escape') { left = true; on(); } };
  top.append(all); all.focus({ preventScroll: true });
  sand = gold(all, { H, foot, still: document.body.classList.contains('calm'), voice: loud, over: () => all.classList.remove('sanded') }); all.classList.toggle('sanded', !!sand);
  let raf = 0, lit = null; const glow = () => { lit?.style.setProperty('--v', loud().toFixed(2)); if (all.isConnected) raf = requestAnimationFrame(glow); else sand?.stop(); }; glow();
  await Promise.all([wait(450), Promise.race([painted, wait(1500)])]);
  for (const [w, words, id] of lines) {
    if (left || gone()) break;
    let up = false, touched; const touch = new Promise(r => { touched = r; });
    const show = () => { 
      if (up || left || gone()) return; up = true; now = w; stand(); for (const g of Object.values(gems)) g.style.setProperty('--v', 0); lit = gems[w];
      who.textContent = WHO[w]; text.textContent = words; sub.classList.remove('heard'); sub.getBoundingClientRect(); sub.classList.add('heard'); more.classList.remove('waits');
    };
    on = () => up || left ? touched() : show(); 
    const whole = await Promise.race([speak(id, show), touch.then(() => 'touch')]);
    if (whole === false && !left && !gone()) { more.classList.add('waits'); await touch; } else if (whole === true) await Promise.race([wait(BREATH), touch]);
    still();
  }
  cancelAnimationFrame(raf); if (!all.isConnected) { sand?.stop(); return left; } all.classList.add('ends'); await wait(320); sand?.stop(); all.remove(); return left;
}
