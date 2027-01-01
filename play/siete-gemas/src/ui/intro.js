
import { UI, INTRO } from './text.js';
import { make, place } from './card.js';
import { patient, picture } from './ready.js';
import { say, speak, still, loud, fetchLines } from './sound.js';
import { gold } from './gold.js';

export const SCENES = INTRO.map(([k]) => `assets/intro/${k}.webp`);

const CLEAR = { king: [.5, .5, .2], river: [.42, .6, .26], book: [.5, .72, .28], sockets: [.5, .5, .32], table: [.5, .78, .36] };

export const LAID = [['stag', 88, -62, -5], ['wolf', 195, -70, 2], ['knight', 302, -62, 5], ['moth', 138, 68, -3], ['queen', 252, 68, 4]];

export const fetchIntro = () => SCENES.forEach(picture);


export function intro({ root, H, done }) {
  const box = document.createElement('div'); box.className = 'intro'; box.tabIndex = 0; root.append(box);
  let i = -1, shown = -1, over = false; const timers = []; fetchLines(INTRO.map((_, n) => `intro-${n + 1}`));
  const end = () => { if (over) return; over = true; still(); timers.forEach(clearTimeout); sand?.stop(); done(); };
  const leave = document.createElement('button'); leave.className = 'slab'; leave.textContent = UI.skip; leave.style.cssText = 'right:8px;top:10px;width:124px;height:50px;z-index:5'; leave.onclick = e => { e.stopPropagation(); end(); };
  const told = document.createElement('div'); told.className = 'tale'; told.setAttribute('aria-live', 'polite'); box.append(told, leave);
  const sand = gold(box, { H, foot: H - 178, still: document.body.classList.contains('calm'), voice: loud });
  function next() {
    if (over) return; if (shown < i) return lay(i); 
    if (++i >= INTRO.length) return end(); const me = i;
    speak(`intro-${i + 1}`, () => lay(me)).then(whole => { if (over || me !== i) return; if (whole) timers.push(setTimeout(() => { if (me === i) next(); }, 700)); else told.classList.add('rests'); }); 
  }
  
  function lay(n) {
    if (over || shown >= n) return; shown = n;
    const [k, who, line] = INTRO[i], old = box.querySelector('.vista:not(.out)'), s = document.createElement('div');
    s.className = `vista ${k}`; s.innerHTML = `<img alt="" src="${SCENES[i]}" draggable="false"><i class="glow"></i>`; box.prepend(s); sand?.face(null, CLEAR[k]);
    if (old) { old.classList.add('out'); box.append(old); timers.push(setTimeout(() => old.remove(), 900)); say('flip'); }
    if (k === 'table') { const top = 372 + (H - 664) * .88, cloth = document.createElement('div'); cloth.className = 'laid'; cloth.style.transformOrigin = `50% ${top}px`; s.append(cloth); LAID.forEach(([card, x, y, r], n) => timers.push(setTimeout(() => { const c = make(card); cloth.append(c); place(c, 195, H * 1.15, 84, 0, n + 1); void c.offsetWidth; place(c, x, top + y, 84, r, n + 1); say('card-land', { soft: .6 }); }, 700 + n * 260))); }
    told.classList.remove('rests'); told.innerHTML = `<b>${who}</b><p>${line}</p><span>${INTRO.map((_, n) => `<i class="${n <= i ? 'on' : ''} ${n === i ? 'now' : ''}"></i>`).join('')}</span>`;
  }
  box.onclick = next; box.onkeydown = e => { if (e.key === 'Escape') end(); else if ((e.key === 'Enter' || e.key === ' ') && e.target === box) next(); };
  patient(() => picture(SCENES[0])).then(() => { if (box.isConnected) { next(); box.focus({ preventScroll: true }); } });
  return { stop: () => { over = true; timers.forEach(clearTimeout); sand?.stop(); } };
}
