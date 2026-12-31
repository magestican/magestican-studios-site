




















export const OFFLINE_HREF = '/#offline-pack';

export const STRINGS = {
  en: {
    home: 'All games',
    open: 'Screen and app options',
    close: 'Close',
    fullscreen: 'Full screen',
    exitFullscreen: 'Exit full screen',
    install: 'Install the app',
    offline: 'Play offline',
    iosHint: 'Tap Share, then Add to Home Screen. The games then open full screen.',
    manualHint: 'Open your browser menu and choose Install or Add to Home Screen.',
  },
  es: {
    home: 'Todos los juegos',
    open: 'Opciones de pantalla y aplicación',
    close: 'Cerrar',
    fullscreen: 'Pantalla completa',
    exitFullscreen: 'Salir de pantalla completa',
    install: 'Instalar la aplicación',
    offline: 'Jugar sin internet',
    iosHint: 'Toca Compartir y luego Añadir a pantalla de inicio. Los juegos se abren a pantalla completa.',
    manualHint: 'Abre el menú del navegador y elige Instalar o Añadir a pantalla de inicio.',
  },
  pt: {
    home: 'Todos os jogos',
    open: 'Opções de tela e aplicativo',
    close: 'Fechar',
    fullscreen: 'Tela cheia',
    exitFullscreen: 'Sair da tela cheia',
    install: 'Instalar o aplicativo',
    offline: 'Jogar sem internet',
    iosHint: 'Toque em Compartilhar e depois em Adicionar à Tela de Início. Os jogos abrem em tela cheia.',
    manualHint: 'Abra o menu do navegador e escolha Instalar ou Adicionar à tela inicial.',
  },
  tl: {
    home: 'Lahat ng laro',
    open: 'Mga opsyon sa screen at app',
    close: 'Isara',
    fullscreen: 'Full screen',
    exitFullscreen: 'Umalis sa full screen',
    install: 'I-install ang app',
    offline: 'Maglaro nang walang internet',
    iosHint: 'I-tap ang Share, tapos Add to Home Screen. Magbubukas ang mga laro nang full screen.',
    manualHint: 'Buksan ang menu ng browser at piliin ang Install o Add to Home Screen.',
  },
  id: {
    home: 'Semua game',
    open: 'Opsi layar dan aplikasi',
    close: 'Tutup',
    fullscreen: 'Layar penuh',
    exitFullscreen: 'Keluar dari layar penuh',
    install: 'Pasang aplikasi',
    offline: 'Main tanpa internet',
    iosHint: 'Ketuk Bagikan, lalu Tambah ke Layar Utama. Game akan terbuka dalam layar penuh.',
    manualHint: 'Buka menu browser dan pilih Instal atau Tambahkan ke layar utama.',
  },
  ja: {
    home: 'すべてのゲーム',
    open: '画面とアプリの設定',
    close: '閉じる',
    fullscreen: '全画面表示',
    exitFullscreen: '全画面表示を終了',
    install: 'アプリをインストール',
    offline: 'オフラインで遊ぶ',
    iosHint: '共有をタップして「ホーム画面に追加」を選ぶと、ゲームが全画面で開きます。',
    manualHint: 'ブラウザのメニューから「インストール」または「ホーム画面に追加」を選んでください。',
  },
  ko: {
    home: '모든 게임',
    open: '화면 및 앱 옵션',
    close: '닫기',
    fullscreen: '전체 화면',
    exitFullscreen: '전체 화면 끝내기',
    install: '앱 설치',
    offline: '오프라인으로 플레이',
    iosHint: '공유를 누른 다음 홈 화면에 추가를 선택하세요. 게임이 전체 화면으로 열립니다.',
    manualHint: '브라우저 메뉴를 열고 설치 또는 홈 화면에 추가를 선택하세요.',
  },
  vi: {
    home: 'Tất cả trò chơi',
    open: 'Tùy chọn màn hình và ứng dụng',
    close: 'Đóng',
    fullscreen: 'Toàn màn hình',
    exitFullscreen: 'Thoát toàn màn hình',
    install: 'Cài đặt ứng dụng',
    offline: 'Chơi không cần mạng',
    iosHint: 'Nhấn Chia sẻ, rồi chọn Thêm vào Màn hình chính. Trò chơi sẽ mở toàn màn hình.',
    manualHint: 'Mở menu trình duyệt và chọn Cài đặt hoặc Thêm vào màn hình chính.',
  },
  de: {
    home: 'Alle Spiele',
    open: 'Bildschirm- und App-Optionen',
    close: 'Schließen',
    fullscreen: 'Vollbild',
    exitFullscreen: 'Vollbild beenden',
    install: 'App installieren',
    offline: 'Offline spielen',
    iosHint: 'Tippe auf Teilen und dann auf „Zum Home-Bildschirm“. Die Spiele öffnen sich dann im Vollbild.',
    manualHint: 'Öffne das Browsermenü und wähle „Installieren“ oder „Zum Startbildschirm hinzufügen“.',
  },
  
  zh: {
    home: '全部游戏',
    open: '屏幕和应用选项',
    close: '关闭',
    fullscreen: '全屏',
    exitFullscreen: '退出全屏',
    install: '安装应用',
    offline: '离线玩',
    iosHint: '点“分享”，再选“添加到主屏幕”。之后游戏会全屏打开。',
    manualHint: '打开浏览器菜单，选择“安装”或“添加到主屏幕”。',
  },
  
  hant: {
    home: '全部遊戲',
    open: '螢幕和應用程式選項',
    close: '關閉',
    fullscreen: '全螢幕',
    exitFullscreen: '離開全螢幕',
    install: '安裝應用程式',
    offline: '離線玩',
    iosHint: '點「分享」，再選「加入主畫面」。之後遊戲會全螢幕打開。',
    manualHint: '打開瀏覽器選單，選「安裝」或「加入主畫面」。',
  },
};


export function stringsFor(lang) {
  const l = String(lang || '').toLowerCase();
  if (/^zh-(hant|tw|hk|mo)/.test(l)) return STRINGS.hant;
  return STRINGS[l.split('-')[0]] || STRINGS.en;
}





export function onLanguage({ win, html }, fn) {
  if (typeof win.MutationObserver !== 'function') return;
  new win.MutationObserver(fn).observe(html, { attributes: true, attributeFilter: ['lang'] });
}






export function fullscreenApi(doc) {
  const root = doc.documentElement || {};
  const request = root.requestFullscreen || root.webkitRequestFullscreen;
  const exit = doc.exitFullscreen || doc.webkitExitFullscreen;
  const enabled = doc.fullscreenEnabled ?? doc.webkitFullscreenEnabled ?? false;
  const supported = Boolean(request && exit && enabled);
  const active = () => Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
  return {
    supported,
    active,
    
    async toggle() {
      if (!supported) return false;
      try {
        if (active()) await exit.call(doc);
        else await request.call(root, { navigationUI: 'hide' });
        return true;
      } catch {
        
        
        return false;
      }
    },
  };
}


export function installMode({ standalone, hasPrompt, ua = '', touchPoints = 0 }) {
  if (standalone) return 'installed';
  if (hasPrompt) return 'prompt';
  
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1);
  return ios ? 'ios' : 'manual';
}













export const HOME_LANGS = ['es', 'pt', 'tl', 'ja', 'ko', 'id', 'vi', 'zh-hant', 'zh-hans'];
export function homeHref({ lang = '', referrer = '', origin = '' } = {}) {
  let code = '';
  try {
    const ref = referrer ? new URL(referrer) : null;
    if (ref && (!origin || ref.origin === origin)) {
      const first = ref.pathname.split('/')[1]?.toLowerCase() || '';
      if (HOME_LANGS.includes(first)) code = first;
    }
  } catch {  }
  if (!code) {
    const l = String(lang).toLowerCase();
    code = HOME_LANGS.find((c) => l === c || l.startsWith(`${c}-`)) || '';
  }
  return code ? `/${code}/#games` : '/#games';
}










export const STRIP_PX = 44;
export function homeMode({ isPlay }) {
  return isPlay ? 'strip' : 'none';
}






export function stripVh(value) {
  const v = String(value ?? '');
  if (v.includes('--mg-strip')) return null;
  const out = v.replace(/(^|[^\w.-])100([dsl]?vh)\b/g, '$1calc(100$2 - var(--mg-strip, 0px))');
  return out === v ? null : out;
}







export function fillNext({ fill, overflow, fits, used = false }) {
  
  
  if (fill && used) return true;
  return fill ? overflow <= 2 * STRIP_PX : Boolean(fits);
}







export function bodyScroll({ fill, overflow, hidden }) {
  return Boolean(fill) && !hidden && overflow > 1;
}








export const BAR_STEPS = 5;
export function barFitStep(fitsAt) {
  for (let s = 0; s < BAR_STEPS; s += 1) if (fitsAt(s)) return s;
  return BAR_STEPS;
}





export function squeezed(items) {
  return [...items].some((el) => el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1);
}


const UNSPACED = { 'すべてのゲーム': ['すべての', 'ゲーム'], '全部游戏': ['全部', '游戏'], '全部遊戲': ['全部', '遊戲'] };






export function stackLines(home) {
  if (UNSPACED[home]) return UNSPACED[home];
  const words = home.split(' ');
  const longest = (lines) => Math.max(...lines.map((s) => s.length));
  let best = [home];
  for (let i = 1; i < words.length; i += 1) {
    const cut = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
    if (longest(cut) < longest(best)) best = cut;
  }
  return best;
}


export function menuModel({ fsSupported, fsActive, install, t }) {
  const rows = [];
  const fs = { id: 'fullscreen', label: fsActive ? t.exitFullscreen : t.fullscreen };
  if (!fsSupported) fs.hint = install === 'ios' ? t.iosHint : t.manualHint;
  rows.push(fs);
  if (install !== 'installed') {
    const row = { id: 'install', label: t.install };
    if (install === 'ios') row.hint = t.iosHint;
    if (install === 'manual') row.hint = t.manualHint;
    rows.push(row);
  }
  rows.push({ id: 'offline', label: t.offline, href: OFFLINE_HREF });
  return rows;
}












export function pickSlot(candidates, obstacles) {
  let best = null;
  for (const c of candidates) {
    let area = 0;
    for (const o of obstacles) {
      const w = Math.min(c.rect.right, o.right) - Math.max(c.rect.left, o.left);
      const h = Math.min(c.rect.bottom, o.bottom) - Math.max(c.rect.top, o.top);
      if (w > 0 && h > 0) area += w * h;
    }
    if (area === 0) return { ...c, area: 0 };
    if (!best || area < best.area) best = { ...c, area };
  }
  return best;
}










export const AVOID_GAP = 12;
export function grow(rect, gap) {
  return { left: rect.left - gap, top: rect.top - gap, right: rect.right + gap, bottom: rect.bottom + gap };
}





export function slotCandidates(vw, vh, gutter = 0) {
  const w = vw <= 600 ? 22 : 30;
  const h = vw <= 600 ? 44 : 48;
  const g = Math.max(0, Number(gutter) || 0);
  const out = [];
  for (const side of ['left', 'right']) {
    for (const frac of [0.34, 0.5, 0.22, 0.66, 0.78, 0.12, 0.88]) {
      const top = Math.round(Math.min(Math.max(frac * vh - h / 2, 4), vh - h - 4));
      const left = side === 'left' ? g : vw - w - g;
      out.push({ side, top, rect: { left, top, right: left + w, bottom: top + h } });
    }
  }
  return out;
}

const CSS = `
.mg-screen { position: fixed; left: 0; top: 34%; z-index: 2147483646; font: 600 15px/1.25 system-ui, -apple-system, 'Segoe UI', sans-serif; }
.mg-screen * { box-sizing: border-box; }
.mg-screen-tab {
  display: flex; align-items: center; justify-content: center;
  width: 30px; height: 48px; padding: 0; margin: 0; cursor: pointer;
  border: 1px solid rgba(255,255,255,0.35); border-left: 0; border-radius: 0 10px 10px 0;
  background: rgba(20,22,28,0.62); color: #fff; opacity: 0.6;
  transition: opacity 0.15s, width 0.15s;
  -webkit-tap-highlight-color: transparent; touch-action: manipulation;
}
.mg-screen-tab:hover, .mg-screen-tab:focus-visible, .mg-screen[data-open="1"] .mg-screen-tab { opacity: 1; width: 36px; }
.mg-screen-tab:focus-visible, .mg-screen-row:focus-visible { outline: 3px solid #ffd257; outline-offset: 2px; }
.mg-screen-tab svg { width: 18px; height: 18px; display: block; }
.mg-screen-menu {
  position: absolute; left: 44px; top: -8px; width: min(280px, calc(100vw - 60px));
  display: none; flex-direction: column; gap: 8px; padding: 12px;
  background: rgba(20,22,28,0.96); color: #fff;
  border: 1px solid rgba(255,255,255,0.25); border-radius: 12px;
  box-shadow: 0 8px 28px rgba(0,0,0,0.45);
}
.mg-screen[data-open="1"] .mg-screen-menu { display: flex; }
.mg-screen-row {
  display: flex; align-items: center; gap: 10px; width: 100%; min-height: 46px;
  padding: 10px 14px; margin: 0; cursor: pointer; text-align: start; text-decoration: none;
  font: inherit; color: #fff; background: rgba(255,255,255,0.10);
  border: 1px solid rgba(255,255,255,0.18); border-radius: 9px;
}
.mg-screen-row:hover { background: rgba(255,255,255,0.2); }
.mg-screen-row svg { width: 20px; height: 20px; flex: 0 0 auto; }
.mg-screen-hint { margin: 0; padding: 2px 4px 4px; font-weight: 500; font-size: 13.5px; line-height: 1.4; color: #e9e4d8; }
.mg-screen-hint[hidden] { display: none; }
.mg-screen[data-side="right"] { left: auto; right: 0; }
.mg-screen[data-side="right"] .mg-screen-tab { border: 1px solid rgba(255,255,255,0.35); border-right: 0; border-radius: 10px 0 0 10px; margin-left: auto; }
.mg-screen[data-side="right"] .mg-screen-menu { left: auto; right: 44px; }
.mg-screen[data-low="1"] .mg-screen-menu { top: auto; bottom: -8px; }
.mg-screen[data-gutter="1"] .mg-screen-tab { border: 1px solid rgba(255,255,255,0.35); border-radius: 10px; }
@media (max-width: 600px) {
  .mg-screen-tab { width: 22px; height: 44px; }
  .mg-screen-tab svg { width: 14px; height: 14px; }
  .mg-screen-tab:hover, .mg-screen-tab:focus-visible, .mg-screen[data-open="1"] .mg-screen-tab { width: 28px; }
  .mg-screen-menu { left: 36px; }
  .mg-screen[data-side="right"] .mg-screen-menu { right: 36px; }
}
/* NAV-1a: THE STUDIO STRIP, one CSS for every game. Outside <body> (a child of <html>), fixed at the top. */
html[data-mg-strip] { --mg-strip: 44px; }
html[data-mg-strip] > body { margin-top: var(--mg-strip) !important; }
/* Fill mode (a full-screen game): the body IS the screen below the strip, and with a transform it is the containing
   block of the game's position:fixed layers, so "inset: 0" starts under the strip instead of behind it. */
html[data-mg-strip][data-mg-fill="1"] > body { position: fixed !important; top: var(--mg-strip) !important; right: 0 !important;
  bottom: 0 !important; left: 0 !important; width: auto !important; height: auto !important; min-height: 0 !important;
  max-height: none !important; margin: 0 !important; transform: translateZ(0); }
/* bodyScroll: a held page a little taller than the screen scrolls inside the body, so its bottom row stays reachable. */
html[data-mg-strip][data-mg-fill="1"][data-mg-scroll="1"] > body { overflow-y: auto !important; overscroll-behavior: contain; }
/* <html> must not be overflow: visible, or the body's overflow is handed to the viewport and the body never scrolls
   (probe nav1a-fx, Fighter EX: body 907 px of content in 620, overflow-y auto in style, yet nothing moved). */
html[data-mg-strip][data-mg-fill="1"][data-mg-scroll="1"] { overflow: hidden !important; }
html[data-mg-measure="1"] > body > *, html[data-mg-strip][data-mg-fill="1"][data-mg-scroll="1"] > body > * { flex-shrink: 0 !important; }
.mg-strip { position: fixed; top: 0; left: 0; right: 0; z-index: 2147483646; box-sizing: border-box;
  height: var(--mg-strip, 44px); display: flex; align-items: center; gap: 8px; padding: 0 6px 0 6px;
  background: #14161c; color: #fff; border-bottom: 1px solid rgba(255,255,255,0.14);
  font: 600 15px/1.2 system-ui, -apple-system, 'Segoe UI', sans-serif; text-align: start; }
.mg-strip * { box-sizing: border-box; }
.mg-strip .mg-home { display: flex; align-items: center; gap: 8px; flex: 0 0 auto; height: 40px; margin: 0; padding: 0 10px 0 6px;
  border-radius: 8px; color: #fff; text-decoration: none; white-space: nowrap; font: 700 15px/1.1 system-ui, -apple-system, 'Segoe UI', sans-serif;
  -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
.mg-strip .mg-home:hover { background: rgba(255,255,255,0.12); }
.mg-strip .mg-home:focus-visible { outline: 3px solid #ffd257; outline-offset: -3px; }
.mg-strip .mg-home img { width: 28px; height: 28px; flex: 0 0 auto; display: block; }
.mg-strip[data-mg-fit="1"] .mg-home-label { font-size: 13px; }
.mg-strip:is([data-mg-fit="2"], [data-mg-fit="3"], [data-mg-fit="4"]) .mg-home-label { font-size: 12px; line-height: 1.05; display: inline-block; }
.mg-strip:is([data-mg-fit="2"], [data-mg-fit="3"], [data-mg-fit="4"]) .mg-home-label > span { display: block; }
.mg-strip:is([data-mg-fit="3"], [data-mg-fit="4"], [data-mg-fit="5"]) .mg-home { padding: 0 4px; gap: 6px; }
.mg-strip:is([data-mg-fit="3"], [data-mg-fit="4"], [data-mg-fit="5"]) .studio-bar { gap: 2px !important; }
.mg-strip:is([data-mg-fit="3"], [data-mg-fit="4"], [data-mg-fit="5"]) .studio-bar > :is(button, a) { width: auto !important; min-width: 40px !important; margin-left: 0 !important;
  margin-right: 0 !important; padding-left: 4px !important; padding-right: 4px !important; }
.mg-strip:is([data-mg-fit="4"], [data-mg-fit="5"]) .studio-track { font-size: 0 !important; }
.mg-strip:is([data-mg-fit="4"], [data-mg-fit="5"]) .studio-track .mg-track-note { font-size: 20px; }
.mg-strip[data-mg-fit="5"] .mg-home-label { display: none; }
.mg-strip-slot { flex: 1 1 auto; min-width: 0; height: 100%; display: flex; align-items: center; justify-content: flex-end; }
/* A game's own studio bar, carried in the strip: its buttons stay, its box becomes the strip's. Its logo link is
   replaced by All games, so there is one way out, not two. */
.mg-strip .studio-bar { position: static !important; display: flex !important; flex: 1 1 auto !important; min-width: 0 !important;
  height: 100% !important; margin: 0 !important; padding: 0 !important; border: 0 !important; background: none !important;
  box-shadow: none !important; color: inherit !important; align-items: center !important; gap: 8px; }
.mg-strip .studio-bar::before, .mg-strip .studio-bar::after { display: none !important; }
.mg-strip .studio-home { display: none !important; }
.mg-strip .mg-screen-tab, .mg-strip .mg-screen[data-open="1"] .mg-screen-tab { height: 40px; }
@media print { .mg-screen, .mg-strip { display: none; } html[data-mg-strip] > body { margin-top: 0 !important; } }
/* DOCKED in a page header ([data-mg-dock], the studio site's header row): an ordinary header icon button whose menu
   drops down under it. magestican-ux UX-07: on the studio pages the floating tab sat over the banner and the cards. */
.mg-screen[data-docked="1"] { position: relative; left: auto; right: auto; top: auto; z-index: 50; }
.mg-screen[data-docked="1"] .mg-screen-tab,
.mg-screen[data-docked="1"][data-open="1"] .mg-screen-tab {
  width: 40px; height: 44px; border: 0; border-radius: 8px; background: transparent; color: currentColor; opacity: 1;
}
.mg-screen[data-docked="1"] .mg-screen-tab:hover { background: rgba(127,127,127,0.16); }
.mg-screen[data-docked="1"] .mg-screen-tab svg { width: 20px; height: 20px; }
.mg-screen[data-docked="1"] .mg-screen-menu { left: auto; right: 0; top: calc(100% + 8px); bottom: auto; }
`;

const ICONS = {
  home: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/></svg>',
  fullscreen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  install: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>',
  offline: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9a14 14 0 0 1 18 0M6.5 12.8a9 9 0 0 1 11 0M10 16.4a4 4 0 0 1 4 0M4 4l16 16"/></svg>',
};













export function applyCss(doc, win, css) {
  try {
    if (win && typeof win.CSSStyleSheet === 'function' && Array.isArray(doc.adoptedStyleSheets)) {
      const sheet = new win.CSSStyleSheet();
      sheet.replaceSync(css);
      doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, sheet];
      return 'adopted';
    }
  } catch {  }
  const style = doc.createElement('style');
  style.textContent = css;
  doc.head.appendChild(style);
  return 'style';
}







export function placeHost(doc, host) {
  let dock = doc.querySelector('[data-mg-dock]');
  const header = dock ? null : doc.querySelector('.site-header');
  if (header) {
    
    dock = header.querySelector('.studio-tools');
    if (!dock) {
      dock = doc.createElement('div');
      dock.className = 'studio-tools';
      dock.setAttribute('data-live', '0');
      header.appendChild(dock);
    }
    dock.setAttribute('data-mg-dock', '');
  }
  if (dock) {
    host.dataset.docked = '1';
    dock.insertBefore(host, dock.firstChild);
    return 'docked';
  }
  doc.body.appendChild(host);
  return 'floating';
}











export function mountStrip({ doc, win, host, t, homeUrl }) {
  const html = doc.documentElement;
  const strip = doc.createElement('div');
  strip.className = 'mg-strip';
  strip.setAttribute('role', 'navigation');
  const home = doc.createElement('a');
  home.className = 'mg-home';
  const logo = doc.createElement('img');
  logo.src = '/assets/logo.svg';
  logo.alt = '';
  logo.width = 28;
  logo.height = 28;
  const label = doc.createElement('span');
  label.className = 'mg-home-label';
  const line = (text) => { const s = doc.createElement('span'); s.textContent = text; return s; };
  const say = () => {
    strip.setAttribute('aria-label', t.home);
    home.href = homeUrl();
    home.setAttribute('aria-label', t.home);
    home.title = t.home;
    const [first, second] = stackLines(t.home);
    label.replaceChildren(line(first));
    if (second) label.append(t.home.includes(' ') ? ' ' : '', line(second));
  };
  say();
  home.append(logo, label);
  const slotEl = doc.createElement('div');
  slotEl.className = 'mg-strip-slot';
  const bar = doc.querySelector('.studio-bar');
  if (bar) slotEl.append(bar);
  const oldHome = bar?.querySelector('.studio-home');
  if (oldHome) { oldHome.dataset.mgHome = '1'; oldHome.setAttribute('aria-hidden', 'true'); oldHome.tabIndex = -1; }
  strip.append(home, slotEl, host);
  html.dataset.mgStrip = '1';
  html.dataset.mgFill = '1';
  doc.documentElement.insertBefore(strip, doc.body);

  
  const find = (obj, name) => {
    for (let o = obj; o; o = Object.getPrototypeOf(o)) {
      const d = Object.getOwnPropertyDescriptor(o, name);
      if (d) return d;
    }
    return null;
  };
  const read = (obj, d) => (d?.get ? d.get.call(obj) : d?.value);
  const ih = find(win, 'innerHeight');
  const realH = () => Number(read(win, ih)) || 0;
  const shrink = (obj, name) => {
    const d = find(obj, name);
    if (!d) return;
    try {
      Object.defineProperty(obj, name, { configurable: true, get: () => Math.max(0, Number(read(obj, d)) - STRIP_PX) });
    } catch {  }
  };
  if (ih) {
    try {
      Object.defineProperty(win, 'innerHeight', { configurable: true, get: () => Math.max(0, realH() - STRIP_PX) });
    } catch {  }
  }
  shrink(html, 'clientHeight');
  if (win.visualViewport) shrink(win.visualViewport, 'height');

  
  const done = new WeakSet();
  const fixStyle = (st) => {
    for (let k = 0; k < st.length; k += 1) {
      const p = st[k];
      const n = stripVh(st.getPropertyValue(p));
      if (n) st.setProperty(p, n, st.getPropertyPriority(p));
    }
  };
  const fixRules = (rules) => {
    for (const r of rules) {
      if (r.style) fixStyle(r.style);
      if (r.cssRules) fixRules(r.cssRules);
    }
  };
  const fixSheets = () => {
    for (const sh of [...doc.styleSheets, ...(doc.adoptedStyleSheets || [])]) {
      if (done.has(sh)) continue;
      let rules = null;
      try { rules = sh.cssRules; } catch { done.add(sh); continue; }   
      if (!rules || rules.length === 0) continue;                        
      done.add(sh);
      fixRules(rules);
    }
    for (const el of doc.querySelectorAll('[style*="vh"]')) fixStyle(el.style);
  };

  
  const hides = (el) => /hidden|clip/.test(win.getComputedStyle(el).overflowY);
  
  
  
  
  const natural = (b) => {
    html.dataset.mgMeasure = '1';
    const o = b.scrollHeight - b.clientHeight;
    delete html.dataset.mgMeasure;
    return o;
  };
  let used = false;
  const checkFill = () => {
    const fill = html.dataset.mgFill === '1';
    const b = doc.body;
    
    
    const was = html.dataset.mgScroll;
    delete html.dataset.mgScroll;
    const hidden = hides(b) || hides(html);
    if (was) html.dataset.mgScroll = was;
    const overflow = fill && !hidden ? natural(b) : 0;
    const fits = !fill && html.scrollHeight <= realH() + 1;
    const next = fillNext({ fill, overflow, fits, used });
    if (next !== fill) {
      html.dataset.mgFill = next ? '1' : '0';
      win.dispatchEvent(new win.Event('resize'));
    }
    const held = html.dataset.mgFill === '1';
    const want = bodyScroll({ fill: held, overflow: held && !hidden ? natural(b) : 0, hidden }) ? '1' : '0';
    if (want !== (html.dataset.mgScroll || '0')) html.dataset.mgScroll = want;
  };

  
  const fits = () => strip.scrollWidth <= strip.clientWidth + 1
    && slotEl.scrollWidth <= slotEl.clientWidth + 1
    && (!bar || (bar.scrollWidth <= bar.clientWidth + 1 && !squeezed(bar.children)));
  const fitBar = () => {
    const s = barFitStep((step) => { strip.dataset.mgFit = String(step); return fits(); });
    strip.dataset.mgFit = String(s);
  };

  const settle = () => { fixSheets(); checkFill(); fitBar(); };
  settle();
  win.dispatchEvent(new win.Event('resize'));
  win.requestAnimationFrame?.(settle);
  if (doc.readyState !== 'complete') {
    win.addEventListener('load', () => { settle(); win.dispatchEvent(new win.Event('resize')); }, { once: true });
  }
  doc.fonts?.ready?.then(fitBar);
  onLanguage({ win, html }, () => { say(); fitBar(); });
  win.setTimeout(settle, 1200);
  win.setInterval(() => { fixSheets(); checkFill(); }, 4000);
  
  
  const soon = () => { used = true; win.requestAnimationFrame?.(() => { fixSheets(); checkFill(); }); };
  doc.addEventListener('toggle', soon, true);
  doc.addEventListener('click', soon, true);
  doc.addEventListener('keydown', soon, true);
  win.addEventListener('resize', (e) => { if (e.isTrusted) fitBar(); });
  return strip;
}






export function mountSiteControls({ doc = document, win = window } = {}) {
  if (doc.querySelector('.mg-screen')) return null;
  const t = { ...stringsFor(doc.documentElement.lang) };
  onLanguage({ win, html: doc.documentElement }, () => {
    Object.assign(t, stringsFor(doc.documentElement.lang));
    tab.setAttribute('aria-label', t.open);
    tab.title = t.open;
    menu.setAttribute('aria-label', t.open);
  });
  const fs = fullscreenApi(doc);
  let deferredPrompt = null;
  let installed = false;

  
  
  
  if (!doc.querySelector('link[rel="manifest"]')) {
    const link = doc.createElement('link');
    link.rel = 'manifest';
    link.href = '/manifest.webmanifest';
    doc.head.appendChild(link);
  }

  applyCss(doc, win, CSS);

  const host = doc.createElement('div');
  host.className = 'mg-screen';
  host.dataset.open = '0';
  const tab = doc.createElement('button');
  tab.type = 'button';
  tab.className = 'mg-screen-tab';
  tab.setAttribute('aria-label', t.open);
  tab.setAttribute('aria-expanded', 'false');
  tab.title = t.open;
  tab.innerHTML = ICONS.fullscreen;
  const menu = doc.createElement('div');
  menu.className = 'mg-screen-menu';
  menu.setAttribute('role', 'group');
  menu.setAttribute('aria-label', t.open);
  const hint = doc.createElement('p');
  hint.className = 'mg-screen-hint';
  hint.setAttribute('role', 'status');
  hint.hidden = true;
  
  
  const mode = homeMode({ isPlay: /^\/play\//.test(win.location?.pathname || '') });
  host.dataset.homeMode = mode;
  host.append(tab, menu);

  const standalone = () => installed
    || win.matchMedia?.('(display-mode: standalone)').matches
    || win.matchMedia?.('(display-mode: fullscreen)').matches
    || win.navigator.standalone === true;

  const setOpen = (open) => {
    host.dataset.open = open ? '1' : '0';
    tab.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (!open) hint.hidden = true;
  };

  const render = () => {
    const rows = menuModel({
      fsSupported: fs.supported,
      fsActive: fs.active(),
      install: installMode({
        standalone: standalone(),
        hasPrompt: Boolean(deferredPrompt),
        ua: win.navigator.userAgent,
        touchPoints: win.navigator.maxTouchPoints,
      }),
      t,
    });
    menu.replaceChildren();
    for (const row of rows) {
      const el = doc.createElement(row.href ? 'a' : 'button');
      if (row.href) el.href = row.href; else el.type = 'button';
      el.className = 'mg-screen-row';
      el.dataset.row = row.id;
      el.innerHTML = ICONS[row.id];
      el.append(doc.createTextNode(row.label));
      if (!row.href) {
        el.addEventListener('click', async () => {
          if (row.hint) { hint.textContent = row.hint; hint.hidden = false; return; }
          if (row.id === 'fullscreen') { await fs.toggle(); setOpen(false); return; }
          if (row.id === 'install' && deferredPrompt) {
            const prompt = deferredPrompt;
            deferredPrompt = null;   
            try { await prompt.prompt(); await prompt.userChoice; } catch {  }
            setOpen(false);
            render();
          }
        });
      }
      menu.append(el);
    }
    menu.append(hint);
  };

  tab.addEventListener('click', () => {
    const open = host.dataset.open !== '1';
    if (open) render();
    setOpen(open);
  });
  
  doc.addEventListener('pointerdown', (e) => {
    if (host.dataset.open === '1' && !host.contains(e.target)) setOpen(false);
  }, true);
  doc.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && host.dataset.open === '1') setOpen(false);
  });
  for (const name of ['fullscreenchange', 'webkitfullscreenchange']) {
    doc.addEventListener(name, () => { if (host.dataset.open === '1') render(); });
  }
  win.addEventListener('beforeinstallprompt', (e) => {
    
    e.preventDefault();
    deferredPrompt = e;
    if (host.dataset.open === '1') render();
  });
  win.addEventListener('appinstalled', () => {
    installed = true;
    deferredPrompt = null;
    if (host.dataset.open === '1') render();
  });

  if (mode === 'strip') {
    
    host.dataset.docked = '1';
    mountStrip({ doc, win, host, t, homeUrl: () => homeHref({ lang: doc.documentElement.lang, referrer: doc.referrer, origin: win.location?.origin }) });
  } else if (placeHost(doc, host) === 'floating') {
    
    const SELECTOR = 'button, a[href], input, select, textarea, [role="button"]';
    const obstacles = () => {
      const list = [];
      for (const el of doc.querySelectorAll(SELECTOR)) {
        if (host.contains(el)) continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        const cs = win.getComputedStyle(el);
        if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) continue;
        list.push(r);
      }
      for (const el of doc.querySelectorAll('[data-mg-avoid]')) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        list.push(grow(r, AVOID_GAP));
      }
      return list;
    };
    const gutter = () => Number(doc.documentElement.dataset.mgGutter) || 0;
    let slot = null;
    
    
    const place = (force) => {
      if (host.dataset.open === '1') return;
      const obs = obstacles();
      if (!force && slot && pickSlot([slot], obs).area === 0) return;   
      const g = gutter();
      const next = pickSlot(slotCandidates(win.innerWidth, win.innerHeight, g), obs);
      if (!next) return;
      slot = next;
      host.dataset.side = next.side;
      if (g > 0) {
        host.dataset.gutter = '1';
        host.style.left = next.side === 'left' ? `${g}px` : 'auto';
        host.style.right = next.side === 'right' ? `${g}px` : 'auto';
      }
      host.dataset.low = next.top > win.innerHeight / 2 ? '1' : '0';   
      host.style.top = `${next.top}px`;
    };
    place(true);
    win.setTimeout(() => place(true), 1200);
    win.addEventListener('resize', () => place(true));
    win.setInterval(() => place(false), 4000);
  }

  
  
  if ('serviceWorker' in win.navigator) {
    const register = () => { win.navigator.serviceWorker.register('/sw.js').catch(() => {}); };
    if (doc.readyState === 'complete') register();
    else win.addEventListener('load', register, { once: true });
  }
  return host;
}







export function soundPastSilentSwitch(win) {
  try {
    const session = win.navigator.audioSession, media = win.navigator.mediaDevices;
    if (!session || !/^\/play\//.test(win.location?.pathname || '')) return;
    session.type = 'playback';
    const ask = media?.getUserMedia;
    if (ask) media.getUserMedia = (wish) => { if (wish?.audio) session.type = 'auto'; return ask.call(media, wish); };
  } catch {  }
}


if (typeof document !== 'undefined' && typeof window !== 'undefined') {
  soundPastSilentSwitch(window);
  
  
  
  const nested = () => {
    if (window.parent === window) return false;
    try { return Boolean(window.parent.document); } catch { return false; }
  };
  const go = () => { try { if (!nested()) mountSiteControls(); } catch {  } };
  if (document.body) go();
  else document.addEventListener('DOMContentLoaded', go, { once: true });
}
