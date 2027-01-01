




























(function () {
  'use strict';
  var d = document;
  var html = d.documentElement;
  var me = d.currentScript;
  var data = (me && me.dataset) || {};
  var LANGS = ['en', 'es', 'pt', 'tl', 'ja', 'ko', 'id', 'vi'];
  var LOADING = {
    en: 'Loading...', es: 'Cargando...', pt: 'Carregando...', tl: 'Naglo-load...',
    ja: '\u8aad\u307f\u8fbc\u307f\u4e2d...', ko: '\ubd88\ub7ec\uc624\ub294 \uc911...', id: 'Memuat...', vi: '\u0110ang t\u1ea3i...',
    'zh-Hant': '\u8f09\u5165\u4e2d...', 'zh-Hans': '\u52a0\u8f7d\u4e2d...',
  };
  var NAMES = {
    truco: { en: 'Trucowise', es: 'Trucowise: Truco Argentino', pt: 'Trucowise: Truco', tl: 'Trucowise: Truco', ja: 'Trucowise \u30c8\u30a5\u30eb\u30fc\u30b3', ko: 'Trucowise \ud2b8\ub8e8\ucf54', id: 'Trucowise: Truco', vi: 'Trucowise: Truco' },
    buraco: { en: 'Buracowise', es: 'Buracowise: Burako', pt: 'Buracowise: Buraco', tl: 'Buracowise: Buraco', ja: 'Buracowise \u30d6\u30e9\u30fc\u30b3', ko: 'Buracowise \ubd80\ub77c\ucf54', id: 'Buracowise: Buraco', vi: 'Buracowise: Buraco' },
    conga: { en: 'Congawise', es: 'Congawise: Conga uruguaya', pt: 'Congawise: Conga', tl: 'Congawise: Conga', ja: 'Congawise コンガ', ko: 'Congawise 콩가', id: 'Congawise: Conga', vi: 'Congawise: Conga' },
    koikoi: { en: 'Hanawise', es: 'Hanawise: Koi-Koi', pt: 'Hanawise: Koi-Koi', tl: 'Hanawise: Koi-Koi', ja: 'Hanawise こいこい 花札', ko: 'Hanawise 하나후다 코이코이', id: 'Hanawise: Koi-Koi', vi: 'Hanawise: Koi-Koi', 'zh-Hant': 'Hanawise 花札 こいこい', 'zh-Hans': 'Hanawise 花札 こいこい' },
    shogi: { en: 'Shogiwise', es: 'Shogiwise: Shogi', pt: 'Shogiwise: Shogi', tl: 'Shogiwise: Shogi', ja: 'Shogiwise 将棋', ko: 'Shogiwise 쇼기', id: 'Shogiwise: Shogi', vi: 'Shogiwise: Shogi', 'zh-Hant': 'Shogiwise 日本將棋', 'zh-Hans': 'Shogiwise 日本将棋' },
    xiangqi: { en: 'Xiangqiwise', es: 'Xiangqiwise: Xiangqi', pt: 'Xiangqiwise: Xiangqi', tl: 'Xiangqiwise: Xiangqi', ja: 'Xiangqiwise シャンチー', ko: 'Xiangqiwise 샹치', id: 'Xiangqiwise: Xiangqi', vi: 'Xiangqiwise: Cờ tướng', 'zh-Hant': 'Xiangqiwise 中國象棋', 'zh-Hans': 'Xiangqiwise 中国象棋' },
    go: { en: 'Weiqiwise', es: 'Weiqiwise: Go', pt: 'Weiqiwise: Go', tl: 'Weiqiwise: Go', ja: 'Weiqiwise 囲碁', ko: 'Weiqiwise 바둑', id: 'Weiqiwise: Go', vi: 'Weiqiwise: Cờ vây', 'zh-Hant': 'Weiqiwise 圍棋', 'zh-Hans': 'Weiqiwise 围棋' },
    lamplighters: { en: 'Lamplighters', es: 'Lamplighters: Nonogramas', pt: 'Lamplighters: Nonogramas', tl: 'Lamplighters: Nonogram', ja: 'Lamplighters \u304a\u7d75\u304b\u304d\u30ed\u30b8\u30c3\u30af', ko: 'Lamplighters \ub124\ubaa8\ub85c\uc9c1', id: 'Lamplighters: Nonogram', vi: 'Lamplighters: Nonogram' },
    fossick: { en: 'Fossick', es: 'Fossick: Caza de fósiles', pt: 'Fossick: Caça aos fósseis', tl: 'Fossick: Hukay ng Fossil', ja: 'Fossick 化石発掘', ko: 'Fossick 화석 발굴', id: 'Fossick: Gali Fosil', vi: 'Fossick: Đào hóa thạch' },
    'abc-jam': { en: 'ABC Jam', es: 'ABC Jam: Juego del abecedario', pt: 'ABC Jam: Jogo do alfabeto', tl: 'ABC Jam: Laro ng Alpabeto', ja: 'ABC Jam アルファベットゲーム', ko: 'ABC Jam 알파벳 게임', id: 'ABC Jam: Permainan Alfabet', vi: 'ABC Jam: Trò chơi bảng chữ cái' },
    flipwake: { en: 'Flipwake', es: 'Flipwake: Shooter de colores', pt: 'Flipwake: Shooter de cores', tl: 'Flipwake: Shooter ng Kulay', ja: 'Flipwake 色切り替えシューティング', ko: 'Flipwake 색 전환 슈팅', id: 'Flipwake: Shooter Warna', vi: 'Flipwake: Bắn súng đổi màu' },
    ringtitans: { en: 'Ringtitans', es: 'Ringtitans: Batalla de robots gigantes', pt: 'Ringtitans: Batalha de robôs gigantes', tl: 'Ringtitans: Labanan ng Higanteng Robot', ja: 'Ringtitans 巨大ロボット対戦', ko: 'Ringtitans 거대 로봇 대전', id: 'Ringtitans: Pertarungan Robot Raksasa', vi: 'Ringtitans: Đại chiến robot khổng lồ' },
    glimmercoil: { en: 'Glimmercoil', es: 'Glimmercoil: Juego de la serpiente', pt: 'Glimmercoil: Jogo da cobrinha', tl: 'Glimmercoil: Laro ng Ahas', ja: 'Glimmercoil スネークゲーム', ko: 'Glimmercoil 뱀 게임', id: 'Glimmercoil: Game Ular', vi: 'Glimmercoil: Trò chơi rắn săn mồi' },
    mossbeard: { en: 'Lullabough', es: 'Lullabough: Aventura gráfica', pt: 'Lullabough: Aventura point-and-click', tl: 'Lullabough: Point-and-click na Pakikipagsapalaran', ja: 'Lullabough ポイント＆クリックアドベンチャー', ko: 'Lullabough 포인트 앤 클릭 어드벤처', id: 'Lullabough: Petualangan Point-and-Click', vi: 'Lullabough: Phiêu lưu trỏ và nhấp' },
    'scribble-slurp': { en: 'Scribble Slurp', es: 'Scribble Slurp: Juego de dibujar', pt: 'Scribble Slurp: Jogo de desenhar', tl: 'Scribble Slurp: Laro ng Pagguhit', ja: 'Scribble Slurp お絵かきゲーム', ko: 'Scribble Slurp 그림 그리기 게임', id: 'Scribble Slurp: Game Menggambar', vi: 'Scribble Slurp: Trò chơi vẽ tranh' },
    'sparkle-scrub': { en: 'Sparkle Scrub', es: 'Sparkle Scrub: Juego de limpiar para niños', pt: 'Sparkle Scrub: Jogo de limpar para crianças', tl: 'Sparkle Scrub: Laro ng Paglilinis para sa Bata', ja: 'Sparkle Scrub 子ども向けおそうじゲーム', ko: 'Sparkle Scrub 어린이 청소 게임', id: 'Sparkle Scrub: Game Bersih-bersih Anak', vi: 'Sparkle Scrub: Trò chơi dọn dẹp cho bé' },
    antics: { en: 'Antics', es: 'Antics: Colonia de Hormigas', pt: 'Antics: Colônia de Formigas', tl: 'Antics: Ant Colony', ja: 'Antics アリの巣観察', ko: 'Antics 개미 키우기', id: 'Antics: Koloni Semut', vi: 'Antics: Nuôi Kiến' },
    'mages-story': { en: 'Mages Story', es: 'Mages Story: Juego de Fantasía', pt: 'Mages Story: Jogo de Fantasia', tl: 'Mages Story: Larong Pantasya', ja: 'Mages Story 塔登りファンタジーゲーム', ko: 'Mages Story 탑 오르기 판타지 게임', id: 'Mages Story: Game Fantasi', vi: 'Mages Story: Trò chơi giả tưởng' },
    'siete-gemas': { en: 'Siete Gemas', es: 'Siete Gemas: Juego de Cartas', pt: 'Siete Gemas: Jogo de Cartas', tl: 'Siete Gemas: Laro ng Baraha', ja: 'Siete Gemas 対戦カードゲーム', ko: 'Siete Gemas 카드 대전 게임', id: 'Siete Gemas: Game Kartu', vi: 'Siete Gemas: Trò chơi thẻ bài' },
    'right-there': { en: 'Right There', es: 'Right There: Busca el Objeto Perdido', pt: 'Right There: Ache o Objeto Perdido', tl: 'Right There: Hanapin ang Nawawalang Bagay', ja: 'Right There 落とし物さがしゲーム', ko: 'Right There 숨은 물건 찾기', id: 'Right There: Cari Barang Hilang', vi: 'Right There: Tìm đồ bị mất' },
    'the-bear-you-drew': { en: 'The bear you drew', es: 'El oso que dibujaste', pt: 'O urso que você desenhou', tl: 'Ang osong iginuhit mo', ja: 'あなたが描いたクマ', ko: '네가 그린 곰', id: 'Beruang gambarmu', vi: 'Chú gấu bạn vẽ' },
    'te-vi': { en: 'Te Vi', es: 'Te Vi: Truco Uruguayo', pt: 'Te Vi: Truco Uruguaio', tl: 'Te Vi: Truco ng Uruguay', ja: 'Te Vi ウルグアイのトゥルーコ', ko: 'Te Vi 우루과이 트루코', id: 'Te Vi: Truco Uruguay', vi: 'Te Vi: Truco Uruguay' },
    'ringtitans-duel': { en: 'Ringtitans Duel', es: 'Ringtitans Duel: Duelo de robots gigantes', pt: 'Ringtitans Duel: Duelo de robôs gigantes', tl: 'Ringtitans Duel: Tunggalian ng Higanteng Robot', ja: 'Ringtitans Duel 巨大ロボット決闘', ko: 'Ringtitans Duel 거대 로봇 결투', id: 'Ringtitans Duel: Duel Robot Raksasa', vi: 'Ringtitans Duel: Đấu tay đôi robot khổng lồ' },
    bluesong: { en: 'Finsong', es: 'Finsong: Juego de Delfines', pt: 'Finsong: Jogo de Golfinhos', tl: 'Finsong: Larong Dolphin', ja: 'Finsong イルカの海ゲーム', ko: 'Finsong 돌고래 바다 게임', id: 'Finsong: Game Lumba-Lumba', vi: 'Finsong: Trò chơi cá heo' },
    emberrise: { en: 'Emberrise', es: 'Emberrise: Juego de plataformas', pt: 'Emberrise: Jogo de plataforma', tl: 'Emberrise: Laro ng Pag-akyat', ja: 'Emberrise 登りアクションゲーム', ko: 'Emberrise 오르기 플랫폼 게임', id: 'Emberrise: Game Platformer Memanjat', vi: 'Emberrise: Trò chơi leo tháp' },
    glassbreak: { en: 'Emberpane', es: 'Emberpane: Rompe ladrillos', pt: 'Emberpane: Quebra-tijolos', tl: 'Emberpane: Laro ng Pagbasag ng Laryo', ja: 'Emberpane ブロック崩し', ko: 'Emberpane 벽돌깨기', id: 'Emberpane: Game Pemecah Bata', vi: 'Emberpane: Trò chơi phá gạch' },
    'tiny-throttle': { en: 'Tiny Throttle', es: 'Tiny Throttle: Carreras de coches RC', pt: 'Tiny Throttle: Corrida de carrinhos RC', tl: 'Tiny Throttle: Karera ng RC na Kotse', ja: 'Tiny Throttle ラジコンレース', ko: 'Tiny Throttle RC카 레이싱', id: 'Tiny Throttle: Balap Mobil RC', vi: 'Tiny Throttle: Đua xe điều khiển' },
    clashwell: { en: 'Clashwell', es: 'Clashwell: Duelo de gemas', pt: 'Clashwell: Duelo de gemas', tl: 'Clashwell: Labanan ng Hiyas', ja: 'Clashwell 落ち物ジェム対戦', ko: 'Clashwell 보석 낙하 대전', id: 'Clashwell: Duel Permata', vi: 'Clashwell: Đấu đá quý' },
    gomoku: { en: 'Gomowise', es: 'Gomowise: Gomoku', pt: 'Gomowise: Gomoku', tl: 'Gomowise: Gomoku', ja: 'Gomowise \u4e94\u76ee\u4e26\u3079', ko: 'Gomowise \uc624\ubaa9', id: 'Gomowise: Gomoku', vi: 'Gomowise: C\u1edd Caro' },
    minesweeper: { en: 'Sweepwise', es: 'Sweepwise: Buscaminas', pt: 'Sweepwise: Campo Minado', tl: 'Sweepwise: Minesweeper', ja: 'Sweepwise \u30de\u30a4\u30f3\u30b9\u30a4\u30fc\u30d1\u30fc', ko: 'Sweepwise \uc9c0\ub8b0\ucc3e\uae30', id: 'Sweepwise: Minesweeper', vi: 'Sweepwise: D\u00f2 M\u00ecn' },
    'word-chain': { en: 'Relaywise', es: 'Relaywise: Palabras Encadenadas', pt: 'Relaywise: Palavras Encadeadas', tl: 'Relaywise: Word Chain', ja: 'Relaywise \u3057\u308a\u3068\u308a', ko: 'Relaywise \ub05d\ub9d0\uc787\uae30', id: 'Relaywise: Sambung Kata', vi: 'Relaywise: N\u1ed1i T\u1eeb', 'zh-Hans': 'Relaywise \u6210\u8bed\u63a5\u9f99', 'zh-Hant': 'Relaywise \u6210\u8a9e\u63a5\u9f8d' },
  };

  
  function zhScript(s) {
    var c = String(s || '').toLowerCase();
    if (c !== 'zh' && c.indexOf('zh-') !== 0 && c.indexOf('zh_') !== 0) return null;
    return /hant|[-_](tw|hk|mo)\b/.test(c) ? 'zh-Hant' : 'zh-Hans';
  }
  function norm(s) {
    if (data.zh === '1' && zhScript(s)) return zhScript(s);
    var c = String(s || '').toLowerCase().split('-')[0];
    if (c === 'fil') c = 'tl';
    if (c === 'in') c = 'id';
    return LANGS.indexOf(c) >= 0 ? c : null;
  }
  function pageLang() {
    try { var q = norm(new URLSearchParams(location.search).get('lang')); if (q) return q; } catch (e) {  }
    try { var s = norm(localStorage.getItem('ms-lang')); if (s) return s; } catch (e) {  }
    var list = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language];
    for (var i = 0; i < list.length; i++) {
      if (String(list[i]).toLowerCase().indexOf('en') === 0) return 'en';
      if (norm(list[i])) return norm(list[i]);
    }
    return 'en';
  }
  var lang = pageLang();
  var names = NAMES[data.game] || {};
  
  
  var name = data.name || names[lang] || names.en || '';
  
  var q = function (s) { return '"' + String(s).replace(/["\\\n\r]/g, '') + '"'; };
  var lines = function (a, b) { return '"' + String(a).replace(/["\\\n\r]/g, '') + '\\A ' + String(b).replace(/["\\\n\r]/g, '') + '"'; };

  function ours(src) {
    try { return new URL(src, location.href).origin === new URL(location.href).origin; } catch (e) { return true; }
  }

  
  function level() {
    var levels = String(data.levels || '').split(',').filter(Boolean);
    if (!levels.length) return null;
    var pick = function (v) { return levels.indexOf(v) >= 0 ? v : null; };
    try { var p = pick(new URLSearchParams(location.search).get('level')); if (p) return p; } catch (e) {  }
    try {
      var raw = JSON.parse(localStorage.getItem(data.levelKey || ''));
      var v = pick(raw && typeof raw === 'object' ? raw.level : raw);
      if (v) return v;
    } catch (e) {  }
    return pick(data.levelDefault) || levels[0];
  }
  function preload(href, extra) {
    var l = d.createElement('link');
    l.rel = 'preload';
    l.as = 'image';
    l.href = href;
    if (extra) l.setAttribute('fetchpriority', extra);
    d.head.appendChild(l);
  }

  var lvl = level();
  var img = 'none';
  if (lvl) {
    var tall = window.matchMedia && window.matchMedia('(max-aspect-ratio: 4/5)').matches;
    var file = './assets/levels/' + lvl + (tall ? '-tall' : '-wide') + '.webp';
    preload(file, 'high');
    try { img = 'url(' + q(new URL(file, location.href).href) + ')'; } catch (e) { img = 'url(' + q(file) + ')'; }
  }
  
  
  if (data.deck) preload(data.deck + ((window.devicePixelRatio || 1) > 1.5 ? 'deck@2x.webp' : 'deck.webp'));

  
  
  
  
  
  
  
  
  
  
  var KITS = { lamplighters: 'stone', minesweeper: 'stone', gomoku: 'wood', truco: 'wood', buraco: 'wood', conga: 'wood', koikoi: 'lacquer', shogi: 'lacquer', xiangqi: 'lacquer', go: 'lacquer', 'word-chain': 'parchment' };
  var kit = data.kit || KITS[data.game] || '';
  if (/^(stone|wood|parchment|lacquer)$/.test(kit) && me && me.src) {
    html.setAttribute('data-kit', kit);
    var sheets = ['skins.css', 'kit.css'];
    for (var k = 0; k < sheets.length; k++) {
      var ln = d.createElement('link');
      ln.rel = 'stylesheet';
      
      
      
      var kitUrl = new URL('kit/' + sheets[k], me.src);
      kitUrl.search = new URL(me.src).search;
      ln.href = kitUrl.href;
      d.head.appendChild(ln);
    }
  }

  var loadingWord = LOADING[lang] || LOADING.en;
  html.style.setProperty('--mg-boot-text', name ? lines(name, loadingWord) : q(loadingWord));
  html.style.setProperty('--mg-boot-img', img);
  html.style.setProperty('--mg-boot-p', '0.08');
  html.classList.add('mg-boot');

  var css = ''
    + 'html.mg-boot body > :not(.studio-bar), html.mg-boot .studio-back { visibility: hidden !important; }'
    + 'html.mg-boot body::before, html.mg-boot-out body::before { content: ""; position: fixed; z-index: 50;'
    + '  left: 0; right: 0; bottom: 0; top: 52px; pointer-events: none;'
    + '  background: linear-gradient(rgba(251,245,228,.25), rgba(251,245,228,.25)), var(--mg-boot-img) center / cover no-repeat, #FBF5E4; }'
    + 'html.mg-boot body::after, html.mg-boot-out body::after { content: var(--mg-boot-text); position: fixed; z-index: 51;'
    + '  left: 50%; top: 45%; transform: translate(-50%, -50%); box-sizing: border-box; width: min(320px, calc(100vw - 32px));'
    + '  padding: 20px 24px 40px; border-radius: 16px; white-space: pre-line; text-align: center; pointer-events: none;'
    + '  font: 700 22px/1.35 Georgia, "Times New Roman", serif; color: #17150F;'
    + '  box-shadow: 0 6px 24px rgba(0,0,0,.28); background-color: rgba(255,253,246,.95);'
    + '  background-image: linear-gradient(#1B6B3A, #1B6B3A), linear-gradient(#E9D3A8, #E9D3A8);'
    + '  background-repeat: no-repeat; background-position: 24px calc(100% - 18px), 24px calc(100% - 18px);'
    + '  background-size: calc((100% - 48px) * var(--mg-boot-p)) 8px, calc(100% - 48px) 8px; }'
    + 'html.mg-boot-out body::before, html.mg-boot-out body::after { opacity: 0; transition: opacity .25s ease; }'
    + '@media (max-width: 560px) { html.mg-boot body::before, html.mg-boot-out body::before { top: 44px; }'
    + '  html.mg-boot body::after, html.mg-boot-out body::after { font-size: 20px; } }'
    + '@media (prefers-reduced-motion: reduce) { html.mg-boot-out body::before, html.mg-boot-out body::after { transition: none; } }';
  var st = d.createElement('style');
  st.id = 'mg-boot-style';
  st.textContent = css;
  d.head.appendChild(st);

  
  var seen = 0;
  var obs = null;
  function bump(n) {
    seen += n;
    var p = 0.08 + 0.84 * (1 - Math.exp(-seen / 28));
    html.style.setProperty('--mg-boot-p', p.toFixed(3));
  }
  try {
    obs = new PerformanceObserver(function (list) { bump(list.getEntries().length); });
    obs.observe({ type: 'resource', buffered: true });
  } catch (e) {  }

  var finished = false;
  var RETRY = 'mg-boot-retried';
  var reloading = false;
  function done() {
    
    if (finished || reloading) return;
    finished = true;
    clearTimeout(watchdog);
    try { if (obs) obs.disconnect(); } catch (e) {  }
    try { sessionStorage.removeItem(RETRY); } catch (e) {  }
    html.style.setProperty('--mg-boot-p', '1');
    html.classList.add('mg-boot-out');
    html.classList.remove('mg-boot');
    setTimeout(function () { html.classList.remove('mg-boot-out'); }, 320);
    for (var i = 0; i < waiters.length; i++) { try { waiters[i](); } catch (e) {  } }
    waiters = [];
  }
  function giveUp() {
    if (finished || reloading) return;
    var retried = false;
    try { retried = sessionStorage.getItem(RETRY) === '1'; sessionStorage.setItem(RETRY, '1'); } catch (e) { retried = true; }
    if (!retried) { reloading = true; location.reload(); return; }
    done();
  }
  var waiters = [];
  var watchdog = setTimeout(giveUp, Number(data.timeout) || 25000);
  
  
  
  window.addEventListener('error', function (e) {
    var t = e && e.target;
    if (t && t.tagName === 'SCRIPT' && !finished && ours(t.src)) giveUp();
  }, true);

  window.mgBoot = {
    done: done,
    get finished() { return finished; },
    
    after: function (fn) { if (finished) fn(); else waiters.push(fn); },
    lang: lang,
  };
}());
