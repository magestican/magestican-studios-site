

















import { queueFrom, shareTextFor } from './toastModel.js';
import { toastWords } from './toastWords.js';
import { shareInvite, publicUrlFor, announceShare } from '../share/shareInvite.js';
import { TIER_COLOUR } from '../account/achievements.js';
import { COLOUR, FONT, MOTION, alpha } from '../brand/tokens.js';












let uiSoundMod = null;
function loadUiSound() {
  if (!uiSoundMod) {
    try { uiSoundMod = import('../brand/uiSound.js').catch(() => null); } catch { uiSoundMod = Promise.resolve(null); }
  }
  return uiSoundMod;
}
function playToastSound(name) {
  if (!name) return;
  try {
    loadUiSound().then((m) => { try { m?.playUi(name); } catch {  } }, () => {});
  } catch {  }
}

export const PROGRESS_EVENT = 'magestican:progress';

export const TOAST_MS = 2400;

export const SHARE_TOAST_MS = 4500;
const STYLE_ID = 'mg-progress-toast-style';
const FLAG = '__mgProgressToast';

const ART = { level: '★', trophy: '♔', badge: '◆', rating: '↗', xp: '✦' };

function injectStyle(doc) {
  if (doc.getElementById(STYLE_ID)) return;
  const st = doc.createElement('style');
  st.id = STYLE_ID;
  st.textContent = `
.mg-toast-host{position:fixed;left:50%;top:max(12px,env(safe-area-inset-top));transform:translateX(-50%);
  z-index:2147483000;pointer-events:none;display:flex;flex-direction:column;align-items:center;width:max-content;max-width:min(92vw,420px)}
.mg-toast{display:flex;align-items:center;gap:10px;padding:9px 16px 9px 10px;border-radius:999px;
  background:${alpha(COLOUR.ink, 0.92)};color:${COLOUR.card};font:600 14px/1.25 ${FONT.sans};
  box-shadow:0 6px 24px ${alpha(COLOUR.night, 0.35)};border:1px solid ${alpha(COLOUR.card, 0.14)};
  animation:mg-toast-in ${MOTION.sheet}ms ease-out both}
.mg-toast.mg-out{animation:mg-toast-out ${MOTION.sheet}ms ease-in both}
.mg-toast-art{flex:none;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;
  font-size:15px;background:${COLOUR.paper};color:${COLOUR.ink}}
.mg-toast-sub{display:block;font-weight:400;font-size:12px;opacity:.8}
.mg-toast-share{pointer-events:auto;flex:none;margin-left:4px;min-height:32px;padding:4px 12px;border-radius:999px;
  border:1px solid ${alpha(COLOUR.card, 0.5)};background:transparent;color:${COLOUR.card};font:700 12px/1 ${FONT.sans};cursor:pointer}
.mg-toast-share:hover,.mg-toast-share:focus-visible{background:${alpha(COLOUR.card, 0.15)};outline:none}
@keyframes mg-toast-in{from{opacity:0;transform:translateY(-10px)}to{opacity:1;transform:none}}
@keyframes mg-toast-out{to{opacity:0;transform:translateY(-8px)}}
@media (prefers-reduced-motion: reduce){.mg-toast,.mg-toast.mg-out{animation:none}}
`;
  (doc.head ?? doc.documentElement).appendChild(st);
}

const pageLang = (doc) => doc.documentElement?.lang;

function render(doc, host, item) {
  const w = toastWords(pageLang(doc));
  const el = doc.createElement('div');
  el.className = 'mg-toast';
  el.setAttribute('role', 'status');
  const art = doc.createElement('span');
  art.className = 'mg-toast-art';
  art.setAttribute('aria-hidden', 'true');
  art.textContent = ART[item.art] ?? '★';
  if (item.kind === 'badge' && TIER_COLOUR[item.tier]) art.style.background = TIER_COLOUR[item.tier];
  if (item.kind === 'level' || item.kind === 'trophy') art.style.background = TIER_COLOUR.legendary;
  const text = doc.createElement('span');
  text.textContent = item.title;
  if (item.sub) {
    const sub = doc.createElement('span');
    sub.className = 'mg-toast-sub';
    sub.textContent = item.sub;
    text.appendChild(sub);
  }
  el.append(art, text);
  
  
  const words = shareTextFor(item);
  if (words) {
    const btn = doc.createElement('button');
    btn.type = 'button';
    btn.className = 'mg-toast-share';
    btn.textContent = w.share;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      playToastSound('share');
      try {
        const u = new URL(publicUrlFor(globalThis.location?.href ?? ''));
        u.searchParams.delete('join');
        u.hash = '';
        shareInvite({ url: u.toString(), title: 'Magestican Studios', text: words })
          .then((res) => {
            
            
            if (res?.via === 'manual') {
              try { globalThis.prompt?.(w.copy, res.url); } catch {  }
              return;
            }
            announceShare(res, { button: btn, idle: w.share, copied: w.copied });
          }, () => {});
      } catch {  }
    });
    el.appendChild(btn);
  }
  host.replaceChildren(el);
  return el;
}


export function installProgressToast(doc = globalThis.document) {
  try {
    if (!doc || typeof doc.addEventListener !== 'function') return false;
    if (doc[FLAG]) return true;
    doc[FLAG] = true;
    loadUiSound(); 
    const queue = [];
    let host = null;
    let busy = false;

    const next = () => {
      const item = queue.shift();
      if (!item) { busy = false; host?.replaceChildren(); return; }
      busy = true;
      let ms = TOAST_MS;
      try {
        injectStyle(doc);
        if (!host || !host.isConnected) {
          host = doc.createElement('div');
          host.className = 'mg-toast-host';
          host.setAttribute('aria-live', 'polite');
          doc.body.appendChild(host);
        }
        const el = render(doc, host, item);
        playToastSound(item.sound);
        ms = shareTextFor(item) ? SHARE_TOAST_MS : TOAST_MS;
        setTimeout(() => { el.classList.add('mg-out'); }, ms - 220);
      } catch {  }
      setTimeout(next, ms);
    };

    doc.addEventListener(PROGRESS_EVENT, (ev) => {
      try {
        queue.push(...queueFrom(ev?.detail, pageLang(doc)));
        if (!busy) next();
      } catch {  }
    });
    return true;
  } catch {
    return false;
  }
}
