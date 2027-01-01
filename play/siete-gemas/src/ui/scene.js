

import { SCENES } from './story.js';
import { UI, WHO } from './text.js';
import { brand } from './brand.js';
import { speak, still, loud } from './sound.js';


export const SEAT = { alfonso: ['eclipse', 92, .43], beatriz: ['queen', 298, .43], tide: ['weaver', 195, .23], clock: ['bolt', 195, .23], hollow: ['knight', 195, .23], rider: ['moth', 195, .23],
  nuno: ['wolf', 195, .23], hermes: ['ferry', 195, .23], dice: ['rose', 195, .23], pupil: ['sphinx', 195, .23], rampsinitos: ['giant', 195, .23], fernando: ['jelly', 195, .23] };

export const FACES = new Set(['alfonso', 'beatriz', 'nuno', 'hermes', 'dice', 'pupil', 'rampsinitos', 'fernando']);

export const stance = (k, who, people, faces) => k === who ? 'speaks' : (who === null ? people.some(p => faces.has(p)) : faces.has(k) || faces.has(who) || SEAT[k][1] === SEAT[who][1]) ? 'away' : '';
const BREATH = 420, el = (cls, tag = 'div') => { const e = document.createElement(tag); e.className = cls; return e; }, wait = ms => new Promise(r => setTimeout(r, ms));


export async function scene(name, { top, H, slab, gone = () => false, only = null }) {
  const all = el('scene'), sub = el('spoken'), who = document.createElement('b'), text = document.createElement('p'), more = el('goon'); let left = false, on = () => {};
  sub.append(who, text, more); sub.style.top = H * .585 + 'px'; sub.setAttribute('aria-live', 'polite'); all.append(sub);
  const gems = {}; for (const [w] of SCENES[name]) if (!gems[w]) { const [gem, x, y] = SEAT[w], g = gems[w] = el('person'); g.style.cssText = `left:${x}px;top:${H * y}px;background-image:url(${brand(`cost-${gem}`)})`; all.append(g); }
  
  const faces = new Set(), names = Object.keys(gems); let now = null;
  const stand = () => { for (const [k, g] of Object.entries(gems)) { const s = stance(k, now, names, now ? faces : FACES); g.classList.toggle('speaks', s === 'speaks'); g.classList.toggle('away', s === 'away'); } }; stand();
  const painted = Promise.all(names.filter(k => FACES.has(k)).map(async k => { const i = new Image(), g = gems[k]; i.src = `assets/faces/${k}.webp`; try { await i.decode(); } catch { return; } g.classList.add('portrait'); g.style.cssText = `height:${H * .6}px;background-image:url(${i.src})`; faces.add(k); stand(); }));
  const leave = slab(UI.skip, `right:14px;bottom:${H * .035}px;width:112px;height:50px`, () => { left = true; on(); }, 'leave'); all.append(leave);
  all.tabIndex = -1; all.onclick = e => { if (!leave.contains(e.target)) on(); }; all.onkeydown = e => { if (e.target !== leave && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); on(); } if (e.key === 'Escape') { left = true; on(); } };
  top.append(all); all.focus({ preventScroll: true });
  let raf = 0, lit = null; const glow = () => { lit?.style.setProperty('--v', loud().toFixed(2)); if (all.isConnected) raf = requestAnimationFrame(glow); }; glow();
  await Promise.all([wait(450), Promise.race([painted, wait(1500)])]);
  for (const [i, [w, words]] of SCENES[name].entries()) {
    if (left || gone()) break; if (only !== null && i !== only) continue;
    now = w; stand(); for (const g of Object.values(gems)) g.style.setProperty('--v', 0); lit = gems[w];
    who.textContent = WHO[w]; text.textContent = words; sub.classList.remove('heard'); sub.getBoundingClientRect(); sub.classList.add('heard'); more.classList.remove('waits');
    const touch = new Promise(r => { on = r; }); 
    const whole = await Promise.race([speak(`${name}-${i + 1}`), touch.then(() => 'touch')]);
    if (whole === false && !left && !gone()) { more.classList.add('waits'); await touch; } else if (whole === true) await Promise.race([wait(BREATH), touch]);
    still();
  }
  cancelAnimationFrame(raf); if (!all.isConnected) return left; all.classList.add('ends'); await wait(320); all.remove(); return left;
}
