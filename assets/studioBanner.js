









































import { headerTools } from './headerDock.js';

const MUSIC_SRC = '/play/shared/audio/lofi.js';
const MUSIC_BTN_SRC = '/play/shared/ui/musicButton.js';
const LIVE_SRC = '/play/shared/ui/liveBadge.js';
const PERSON_SRC = '/web-engine/site/whenPerson.js';










































const CSS = `
.site-header .studio-tools {
  display: flex; align-items: center; gap: 6px;
  margin-left: auto; flex: 0 0 auto;
  /* RESERVE THE BUTTON'S SLOT. The div mounts at once but the button waits on two dynamic
     imports, so on production the header reflowed ~1.7 s in and pushed the language switch
     44 px left - the only layout shift on the home page (CLS 0.001, 2026-10-16). */
  min-width: var(--dock-w, 48px); min-height: 44px;   /* --dock-w: styles.css, from 781 px */
}
/* THE DOCK ORDER (headerDock.js): what's new, the leaderboard flag, the screen menu, then music and the live badge. */
.site-header .studio-tools > .mg-news-btn { order: 1; }
.site-header .studio-tools > .tblb-btn { order: 2; }
.site-header .studio-tools > .mg-screen { order: 3; }
.site-header .studio-tools > .device-qr-summon { order: 3; }
.site-header .studio-tools > .studio-music { order: 4; }
.site-header .studio-tools > .studio-live { order: 5; }
.site-header .studio-music {
  display: inline-flex; align-items: center; justify-content: center;
  width: 48px; height: 44px; padding: 0;
  background: transparent; border: 0; border-radius: 8px;
  color: currentColor; cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.site-header .studio-music:hover { background: rgba(127,127,127,0.16); }
.site-header .studio-music:focus-visible { outline: 3px solid currentColor; outline-offset: 2px; }
.site-header .studio-music .mg-slash { display: none; }
.site-header .studio-music[aria-pressed="false"] .mg-slash { display: block; }
.site-header .studio-music[aria-pressed="false"] .mg-note { opacity: 0.45; }
.site-header .studio-music[aria-pressed="false"] { opacity: 0.75; }

.site-header .studio-live {
  color: inherit;
  background: rgba(127, 127, 127, 0.14);
  border-color: rgba(127, 127, 127, 0.42);
}
.site-header .studio-live:hover,
.site-header .studio-live:focus-visible {
  background: rgba(127, 127, 127, 0.24);
  border-color: currentColor;
}
@media (max-width: 700px) {
  .site-header { flex-wrap: nowrap; }
  .site-header .brand { order: 0; }
  .site-header nav { order: 0; flex: 1 1 auto; flex-basis: auto; min-width: 0; }
  .site-header .studio-tools { order: 1; margin-left: auto; }
  .site-header .studio-music { width: 44px; height: 40px; }
  .site-header .studio-tools { min-width: var(--dock-w, 44px); min-height: 40px; }
}
@media (max-width: 480px) {
  .site-header .brand-name { display: none; }
}
/* PHONES (asked 2026-11-18, "Make that top section more responsive"): at 390 px the
   badge read "1 game live" and ran off the right edge. The short form keeps a word
   beside the count; the full sentence stays in the button's aria-label. styles.css
   sends the controls right by giving the brand margin-right: auto. */
@media (max-width: 560px) {
  .site-header .studio-tools { margin-left: 0; gap: 4px; }
  .site-header .studio-live { margin-left: 0; padding: 6px 12px; font-size: 18px; gap: 6px; }
  .site-header .studio-live .live-text { display: none; }
  .site-header .studio-live .live-short { display: inline; }
}
/* 320 px with the Lv chip: ~13 px short, so the tightest padding that keeps 18 px type. */
@media (max-width: 340px) {
  .site-header .studio-tools { gap: 2px; }
  .site-header .studio-live { padding: 6px 9px; }
  .site-header .studio-music { width: 40px; }
  .site-header .studio-tools { min-width: var(--dock-w, 40px); }
}
/* THE DOCK ON NARROW PHONES (2026-12-10): brand, language, bell, flag, screen and music fit 320 px with 20 px to
   spare (measured), but not with the live badge too. While somebody is live, under 400 px, the docked buttons
   narrow to 36 px and the leaderboard flag steps out (it is Splatbarn's board, one tap away on Splatbarn's page). */
@media (max-width: 400px) {
  .site-header .studio-tools > .mg-news-btn, .site-header .studio-tools > .mg-screen .mg-screen-tab,
  .site-header .studio-tools > .tblb-btn { width: 36px; min-width: 36px; }
  .site-header .studio-tools:has(> .studio-live[data-live="1"]) > .tblb-btn { display: none; }
}
`;

const NOTE_SVG = `
<svg viewBox="0 0 32 32" width="24" height="24" aria-hidden="true" focusable="false">
  <path class="mg-note" d="M18 6.5 L27 4.5 V17.2" fill="none" stroke="currentColor"
        stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  <circle class="mg-note" cx="15.4" cy="18.6" r="3.4" fill="currentColor"/>
  <circle class="mg-note" cx="24.4" cy="16.6" r="3.4" fill="currentColor"/>
  <path d="M3 12.5 H6.5 L11 8.5 V23.5 L6.5 19.5 H3 Z" fill="currentColor"/>
  <path class="mg-slash" d="M4 27 L28 5" fill="none" stroke="currentColor"
        stroke-width="2.8" stroke-linecap="round"/>
</svg>`;









export async function mountStudioBanner(doc = globalThis.document) {
  const header = doc?.querySelector?.('.site-header');
  if (!header) return null;
  if (header.querySelector('#music-btn') || doc.getElementById('studio-banner-css')) return null;   

  const style = doc.createElement('style');
  style.id = 'studio-banner-css';
  style.textContent = CSS;
  doc.head.appendChild(style);

  
  
  
  
  
  const tools = headerTools(doc);

  
  
  
  
  try {
    const [music, { wireMusicButton }] = await Promise.all([
      import(MUSIC_SRC),
      import(MUSIC_BTN_SRC),
    ]);
    const btn = doc.createElement('button');
    btn.id = 'music-btn';
    btn.className = 'studio-music';
    btn.type = 'button';
    btn.setAttribute('aria-pressed', 'false');
    btn.setAttribute('aria-label', 'Play music');
    btn.title = 'Play music';
    btn.innerHTML = NOTE_SVG;
    tools.appendChild(btn);
    wireMusicButton({ music, announce: () => {} });
  } catch {  }

  
  
  
  
  
  
  
  if (document.documentElement.hasAttribute('data-tracks-nothing')) return tools;
  
  
  
  import(PERSON_SRC)
    .then(({ whenPerson }) => whenPerson().then(() => import(LIVE_SRC)))
    .then(({ mountLiveBadge }) => mountLiveBadge({ host: tools }))
    .catch(() => {  });

  return tools;
}



if (typeof document !== 'undefined') {
  
  
  import('./overlayHistory.js').then((m) => m.installOverlayHistory()).catch(() => {});
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { mountStudioBanner(); });
  } else {
    mountStudioBanner();
  }
}
