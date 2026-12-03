










import { PeerMesh, RECONNECT_GRACE_MS } from './peerMesh.js';

export const SEAT_MS = 10 * 60 * 1000;

export const SAME_ID_TRIES = 10;
export const SAME_ID_RETRY_MS = 700;
const KEY_PREFIX = 'magestican.roomSeat.';

const defaultStorage = () => { try { return globalThis.sessionStorage ?? null; } catch { return null; } };
function navigationType() {
  try { return globalThis.performance?.getEntriesByType?.('navigation')?.[0]?.type ?? 'navigate'; } catch { return 'navigate'; }
}
const isRecord = (r) => !!r && typeof r === 'object' && typeof r.id === 'string' && r.id !== ''
  && typeof r.hostId === 'string' && r.hostId !== '' && Array.isArray(r.peers) && Number.isFinite(r.at);







export function roomSeat(prefix, {
  storage = defaultStorage(), nav = navigationType(), now = () => Date.now(), target = globalThis,
} = {}) {
  const key = KEY_PREFIX + prefix;
  let record = null;
  const clear = () => { try { storage?.removeItem(key); } catch {  } };
  
  if (nav !== 'reload' && nav !== 'back_forward') clear();

  function keep() {
    let rec;
    try { rec = record?.(); } catch { return; } 
    if (rec === undefined) return;
    if (rec === null) { clear(); return; }
    try { storage?.setItem(key, JSON.stringify({ ...rec, at: now() })); } catch {  }
  }
  target?.addEventListener?.('pagehide', keep);
  const doc = target?.document;
  doc?.addEventListener?.('visibilitychange', () => { if (doc.visibilityState === 'hidden') keep(); });

  return {
    track(fn) { record = fn; },
    
    saved() {
      try {
        const r = JSON.parse(storage?.getItem(key) ?? 'null');
        if (isRecord(r) && now() - r.at < SEAT_MS && now() >= r.at) return r;
      } catch {  }
      clear();
      return null;
    },
    clear,
  };
}






export function seatRecord(mesh, { hosting, watch, game = null }) {
  if (!mesh) return null;
  if (!mesh.myId || !mesh.hostId) return undefined; 
  
  if (!hosting && !mesh.connections.size && !mesh._away.size) return null;
  return {
    id: mesh.myId,
    hostId: hosting ? mesh.myId : mesh.hostId,
    hosting,
    watch,
    peers: [...mesh._peers].filter((p) => p !== mesh.myId),
    over: !!game?.over,
    state: game?.state ?? null,
  };
}








export function resumeMesh(rec, { onMesh, onTaken = () => {} }) {
  let timer = null;
  let over = false;
  function attempt(n) {
    const mesh = new PeerMesh({ hostIdHint: rec.id, graceMs: RECONNECT_GRACE_MS });
    mesh.addEventListener('open', () => mesh.resume(rec), { once: true });
    onMesh(mesh);
    mesh.addEventListener('error', (e) => {
      if (over || mesh.myId || !/unavailable-id/.test(e.detail?.message ?? '')) return;
      mesh.destroy();
      if (n + 1 >= SAME_ID_TRIES) { over = true; onTaken(); return; }
      timer = setTimeout(() => attempt(n + 1), SAME_ID_RETRY_MS);
    });
  }
  attempt(0);
  return { cancel() { over = true; clearTimeout(timer); } };
}

const AWAY_WORDS = Object.freeze({
  en: 'Your friend is reconnecting…',
  es: 'Tu amigo se está reconectando…',
  pt: 'Seu amigo está se reconectando…',
  fr: 'Votre ami se reconnecte…',
  de: 'Die andere Person verbindet sich neu…',
  it: 'Il tuo amico si sta ricollegando…',
  tl: 'Kumokonekta ulit ang kaibigan mo…',
  ja: '相手が再接続しています…',
  ko: '친구가 다시 연결하는 중…',
  id: 'Temanmu sedang menyambung kembali…',
  vi: 'Bạn của bạn đang kết nối lại…',
  'zh-Hant': '朋友正在重新連線…',
  'zh-Hans': '朋友正在重新连接…',
});


export function awayWords(lang = 'en') {
  const l = String(lang || 'en');
  if (AWAY_WORDS[l]) return AWAY_WORDS[l];
  if (/^zh-(TW|HK|MO|Hant)/i.test(l)) return AWAY_WORDS['zh-Hant'];
  if (/^zh/i.test(l)) return AWAY_WORDS['zh-Hans'];
  return AWAY_WORDS[l.split('-')[0]] ?? AWAY_WORDS.en;
}
