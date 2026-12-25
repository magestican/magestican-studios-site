













import { ALL_THINGS, CRITTERS } from './things.js';

export const FACTS_EACH = 2;
export const nameId = (kind) => `name-${kind}`;
export const factId = (kind, n) => `fact-${kind}-${n}`;
export const thingId = (id) => `thing-${id}`;
const factIds = (kind) => Array.from({ length: FACTS_EACH }, (_, i) => factId(kind, i + 1));


export function voiceIds() {
  return [
    ...Object.keys(CRITTERS).flatMap((k) => [nameId(k), ...factIds(k)]),
    ...ALL_THINGS.map((t) => thingId(t.id)),
  ];
}


export function takeFact(progress, kind) {
  const n = ((progress.facts[kind] || 0) % FACTS_EACH) + 1;
  progress.facts[kind] = n;
  return n;
}

const NAMES_WAITING = 2; 
const GRACE_MS = 6000; 









export function createKeeper({
  baseUrl, version = '', on, nextFact, onLine = () => {},
  makeAudio = () => new Audio(),
  fetchJson = (u) => fetch(u).then((r) => (r.ok ? r.json() : null)),
  warm = (u) => { fetch(u).catch(() => {}); },
  setTimer = (fn, ms) => setTimeout(fn, ms),
}) {
  const at = (file) => {
    const u = new URL(file, baseUrl);
    if (version) u.searchParams.set('v', version);
    return u.href;
  };
  let lines = null;
  let el = null;
  let unlocked = false;
  let playing = null; 
  let queue = [];
  let turn = 0; 

  const element = () => {
    if (!el) { el = makeAudio(); el.preload = 'auto'; }
    return el;
  };

  function halt() {
    turn += 1;
    playing = null;
    try { el?.pause(); } catch {  }
  }

  function pump() {
    if (!lines) return; 
    while (!playing && queue.length) {
      if (!on()) { queue = []; return; }
      const next = queue.shift();
      say(next, next.role === 'fact' ? factId(next.kind, nextFact(next.kind)) : next.id);
    }
  }

  function say(item, id) {
    const ln = lines[id];
    if (!ln) return;
    const t = ++turn;
    const done = () => { if (t === turn && playing) { playing = null; pump(); } };
    playing = item;
    try {
      const a = element();
      let clocked = false;
      a.onended = done;
      a.onerror = done;
      
      a.onplaying = () => {
        if (clocked || t !== turn) return;
        clocked = true;
        unlocked = true;
        setTimer(done, ln.ms + 400);
      };
      setTimer(() => { if (!clocked) done(); }, ln.ms + GRACE_MS);
      a.src = at(ln.file);
      
      a.play()?.catch?.((e) => { if (e?.name !== 'AbortError') done(); });
      onLine(id, ln.ms);
    } catch { done(); }
  }

  const ready = Promise.resolve()
    .then(() => fetchJson(at('voice.json')))
    .then((m) => { lines = m?.lines || {}; }, () => { lines = {}; })
    .then(pump);

  return {
    ready,
    
    meet(kind) {
      if (!on()) return;
      if (playing?.role === 'fact') halt();
      const waiting = queue.filter((q) => q.role !== 'fact').slice(1 - NAMES_WAITING);
      queue = [...waiting, { role: 'name', id: nameId(kind) }, { role: 'fact', kind }];
      pump();
    },
    
    thing(id, { tapped = false } = {}) {
      if (!on()) return;
      if (tapped) {
        queue = [];
        if (playing && playing.role !== 'name') halt();
      }
      queue.push({ role: 'thing', id: thingId(id) });
      pump();
    },
    
    stop() {
      queue = [];
      halt();
    },
    
    unlock(silentUrl) {
      if (unlocked || playing) return;
      unlocked = true;
      const refused = (e) => { if (e?.name !== 'AbortError') unlocked = false; };
      try {
        const a = element();
        a.onended = null;
        a.onerror = null;
        a.onplaying = null;
        a.src = silentUrl;
        a.play()?.catch?.(refused);
      } catch (e) { refused(e); }
    },
    

    prepare(thing, pal) {
      const kinds = [...new Set([...thing.critters.map((c) => c.kind), ...(pal ? [pal] : [])])];
      const ids = [thingId(thing.id), ...kinds.flatMap((k) => [nameId(k), ...factIds(k)])];
      return ready.then(() => { if (on()) for (const i of ids) if (lines[i]) warm(at(lines[i].file)); });
    },
  };
}
