











import { LORE_CHAPTERS, sentencesOf, titleSaid } from '../../../../web-engine/horror/lore.js';
import { audio } from '../audio/unlock.js';


export const PAUSE = Object.freeze({ sentence: 0.32, title: 0.6 });
const KEY = 'feh.papers';


export const spokenOf = (ch) => [titleSaid(ch), ...sentencesOf(ch.text)];
export const fileOf = (ch, n) => `${ch.voice}/${ch.id}-${n}.m4a`;


export function makeReader({ out = audio, get = (url) => fetch(url), onLine = () => {}, wait = (f, ms) => setTimeout(f, ms) } = {}) {
  const got = new Map();
  let run = 0; let src = null; let failed = null;
  const load = (ch, n) => {
    const file = fileOf(ch, n);
    if (!got.has(file)) {
      const p = (async () => {
        const ctx = out.ensure();
        const r = await get(new URL(`../../assets/papers/${file}`, import.meta.url));
        if (!r.ok) throw new Error(`${file} ${r.status}`);
        return ctx.decodeAudioData(await r.arrayBuffer());
      })();
      p.catch((e) => { failed = String(e?.message || e); got.delete(file); });   
      got.set(file, p);
    }
    return got.get(file);
  };
  function stop() {
    run++;
    if (src) { src.onended = null; try { src.stop(); } catch {  } src = null; }
    onLine(-1);
  }
  async function play(ch) {
    stop();
    const me = run; const ctx = out.ensure();
    if (!ctx) return false;
    if (ctx.state === 'suspended') ctx.resume();
    failed = null;
    const n = spokenOf(ch).length;
    for (let i = 0; i < n; i++) load(ch, i);
    try {
      for (let i = 0; i < n; i++) {
        const buffer = await load(ch, i);
        if (me !== run) return false;
        await new Promise((done) => {
          src = ctx.createBufferSource(); src.buffer = buffer;
          src.connect(out.sfxBus); src.onended = done; src.start();
          onLine(i);
        });
        await new Promise((done) => { wait(done, 1000 * (i ? PAUSE.sentence : PAUSE.title)); });
        if (me !== run) return false;
      }
    } catch {  }
    if (me === run) stop();
    return !failed;
  }
  return { play, stop, load, get failure() { return failed; }, get speaking() { return !!src; } };
}

export function readFound(store = globalThis.localStorage) {
  try { const a = JSON.parse(store.getItem(KEY)); return LORE_CHAPTERS.filter((c) => a.includes(c.id)).map((c) => c.id); } catch { return []; }
}







export function installPapers({ show, pause, onRead = () => {}, doc = document, reader = null }) {
  const el = (id) => doc.getElementById(id);
  let open = null; let fromShelf = false;
  const mark = (n) => {
    doc.querySelectorAll('#paperSheet [data-line]').forEach((s) => s.classList.toggle('said', Number(s.dataset.line) === n));
    if (n > 0) doc.querySelector('#paperSheet .said')?.scrollIntoView({ block: 'nearest' });
    const b = el('paperVoice'); if (b) b.textContent = n >= 0 ? 'STOP THE VOICE' : 'READ ALOUD';
  };
  const voice = reader || makeReader({ onLine: mark });

  function read(ch, shelf) {
    pause(true);
    if (doc.getElementById('pause').style.display === 'none') return false;   
    open = ch; fromShelf = shelf;
    const found = readFound();
    if (!found.includes(ch.id)) try { localStorage.setItem(KEY, JSON.stringify([...found, ch.id])); } catch {  }
    el('paperSheet').dataset.voice = ch.voice;
    el('loreTitle').textContent = ch.title;
    el('loreTitle').dataset.line = '0';
    const body = el('loreBody'); body.textContent = '';
    sentencesOf(ch.text).forEach((text, i) => {      
      const s = doc.createElement('span'); s.dataset.line = String(i + 1); s.textContent = text;
      body.append(s, ' ');
    });
    show('paper');
    audio.duck(true);
    el('paperVoice').hidden = false;
    
    voice.play(ch).then((ok) => { if (open === ch && !ok && voice.failure) el('paperVoice').hidden = true; });
    return true;
  }
  
  function put() {
    if (!open) return;
    const shelf = fromShelf;
    open = null; voice.stop(); audio.duck(false);
    if (shelf) onRead();
  }
  
  function close() {
    if (!open) return;
    if (fromShelf) { pause(false); return; }
    put(); list(); show('papers');
  }
  function list() {
    const host = el('paperList'); host.textContent = '';
    const found = readFound();
    for (const ch of LORE_CHAPTERS.filter((c) => found.includes(c.id))) {
      const b = doc.createElement('button');
      b.type = 'button'; b.className = 'menuBtn'; b.textContent = ch.title.replace(/^MEMO - /, '');
      b.addEventListener('click', () => read(ch, false));
      host.append(b);
    }
    el('paperNone').hidden = found.length > 0;
    el('paperCount').textContent = `${found.length} / ${LORE_CHAPTERS.length}`;
  }
  el('paperClose').addEventListener('click', close);
  el('paperVoice').addEventListener('click', () => { if (voice.speaking) voice.stop(); else if (open) voice.play(open); });
  doc.addEventListener('keydown', (e) => { if (open && e.code === 'KeyE' && !e.repeat) { e.stopImmediatePropagation(); close(); } }, true);
  return { read, put, close, list, near: (ch) => voice.load(ch, 0).catch(() => {}), get open() { return open; }, voice };
}






export function readSpot(at, W, H, size, map = null, head = null) {
  const min = 12 + size.w / 2;
  let x = Math.min(W - min, Math.max(min, at ? (at.left / 100) * W : W / 2));
  let y = Math.min(H * 0.56, Math.max(64 + size.h / 2, at ? (at.top / 100) * H : H * 0.42));
  if (map && x + size.w / 2 > map.left - 8 && x - size.w / 2 < map.right + 8
    && y + size.h / 2 > map.top - 8 && y - size.h / 2 < map.bottom + 8) {
    const left = map.left - 8 - size.w / 2;          
    const right = map.right + 8 + size.w / 2;
    if (left >= min) x = left;
    else if (right <= W - min) x = right;
    else y = map.bottom + 8 + size.h / 2 <= H * 0.6 ? map.bottom + 8 + size.h / 2 : map.top - 8 - size.h / 2;
  }
  const onHim = (px, py) => head && Math.abs(px - head.x) < size.w / 2 + 16 && py + size.h / 2 > head.y - 6 && py - size.h / 2 < head.y + 60;
  const free = (px, py) => px >= min && px <= W - min && py >= 12 + size.h / 2 && !onHim(px, py)
    && !(map && px + size.w / 2 > map.left - 8 && px - size.w / 2 < map.right + 8 && py + size.h / 2 > map.top - 8 && py - size.h / 2 < map.bottom + 8);
  if (onHim(x, y)) {      
    const beside = size.w / 2 + 18;
    const spot = [[x, Math.min(y, head.y - 7 - size.h / 2)], [head.x + beside, y], [head.x - beside, y], [W - min, (map ? map.bottom + 8 : 64) + size.h / 2]].find(([px, py], n) => free(px, py) && (n > 0 || py >= 64 + size.h / 2));
    if (spot) [x, y] = spot;
  }
  return { x: Math.round(x), y: Math.round(y) };
}
