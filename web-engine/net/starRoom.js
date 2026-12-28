























import { PeerMesh, RECONNECT_GRACE_MS, brokerPatience } from './peerMesh.js';
import { REUSE_RETRY_MS } from './stickyRoomCode.js';

export const ROOM_CHECK_MS = 5000;

export const BACK_MS = 2500;
export const BACK_FOR_MS = 90000;

export const DOOR_WAIT_MS = 40000;
const BACK_DIAL_MS = 10000;





export const ANSWER_WAIT_MS = 10000;

export const HEIR_WAIT_MS = RECONNECT_GRACE_MS;
export const MOVED_WAIT_MS = 800;
export const HEIRS = 2;

const OWN_TRIES = 8;
const CODE_TRIES = 5;


export function keyFor(client, code) {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (const ch of `${code}|${client}`) {
    const c = ch.charCodeAt(0);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return `g:${(4294967296 * (2097151 & b) + (a >>> 0)).toString(36)}`;
}


const doorId = () => `g-${Array.from({ length: 3 }, () => Math.random().toString(36).slice(2, 8)).join('')}-0`;


export function phoneId(storeKey, storage = globalThis.localStorage) {
  let id = null;
  try { id = storage.getItem(storeKey); } catch {  }
  if (!id) {
    id = Array.from({ length: 3 }, () => Math.random().toString(36).slice(2, 8)).join('');
    try { storage.setItem(storeKey, id); } catch {  }
  }
  return id;
}













export function createStarHost({
  msg, sticky, newCode, code = null, cleanName = (n) => n, onCode, onJoin, onMessage, onAway = () => {}, onLeft = () => {},
  onReplaced = () => {}, Mesh = PeerMesh, linkable = () => true, ownTries = OWN_TRIES,
}) {
  
  const keyOf = new Map();
  const peerOf = new Map();
  let mesh = null;
  let own = code;
  let checkTimer = null;
  let ownTimer = null;
  let heirs = [];
  let silent = 0; 
  const patience = brokerPatience();

  function close() {
    sticky.cancel();
    patience.reset();
    clearInterval(checkTimer);
    clearTimeout(ownTimer);
    try { mesh?.destroy(); } catch {  }
    mesh = null;
  }
  function replaced() {
    const lost = own;
    close();
    onReplaced(lost);
  }
  function reopen(self) {
    try { mesh?.destroy(); } catch {  }
    mesh = null;
    onCode(null, 'reopening');
    self.host(0, true);
  }
  function check(self) {
    const p = mesh?.peer;
    if (!p) return;
    
    silent = mesh.opened || p.disconnected ? 0 : silent + ROOM_CHECK_MS;
    if ((p.destroyed || silent >= ANSWER_WAIT_MS) && patience.ready()) reopen(self);
  }

  function hello(from, message) {
    const id = typeof message.client === 'string' ? message.client.replace(/[^a-z0-9]/gi, '').slice(0, 32) : '';
    const key = keyFor(id || from, own);
    if (!onJoin(key, cleanName(message.name))) { mesh.send(from, { t: msg.FULL }); return; }
    const older = peerOf.get(key);
    if (older && older !== from) {
      keyOf.delete(older);
      mesh.send(older, { t: msg.TAKEN });
    }
    keyOf.set(from, key);
    peerOf.set(key, from);
    onMessage(key, message);
  }

  function wire(mine) {
    mine.addEventListener('open', (e) => {
      if (mesh !== mine) return;
      mine.opened = true;
      patience.opened();
      mine.host?.();
      own = e.detail.id;
      if (!code) sticky.keep(own); 
      onCode(own, 'open');
    }, { once: true });
    mine.addEventListener('message', (e) => {
      if (mesh !== mine) return;
      const { from, message } = e.detail;
      if (!message || typeof message !== 'object') return;
      if (message.t === msg.HELLO) hello(from, message);
      else if (keyOf.has(from)) onMessage(keyOf.get(from), message);
    });
    mine.addEventListener('peer-away', (e) => {
      if (mesh === mine && keyOf.has(e.detail.id)) onAway(keyOf.get(e.detail.id));
    });
    mine.addEventListener('peer-left', (e) => {
      if (mesh !== mine) return;
      const key = keyOf.get(e.detail.id);
      if (!key) return; 
      keyOf.delete(e.detail.id);
      peerOf.delete(key);
      onLeft(key);
    });
    mine.addEventListener('error', (e) => {
      if (mesh !== mine) return;
      const m = e.detail?.message ?? 'unknown';
      if (/unavailable-id/.test(m)) {
        if (mine.opened) replaced(); 
        return; 
      }
      if (mine.opened) return; 
      onCode(null, `trouble: ${m}`);
    });
  }

  return {
    get active() { return !!mesh; },
    host(attempt = 0, reopening = false) {
      if (mesh || !linkable()) return;
      const fixed = code ?? (reopening ? own : null);
      const hint = fixed ?? sticky.hint(attempt, newCode, CODE_TRIES);
      const mine = new Mesh({ hostIdHint: hint ?? undefined, star: true, graceMs: RECONNECT_GRACE_MS });
      mesh = mine;
      if (fixed) own = fixed;
      wire(mine);
      mine.addEventListener('error', (e) => {
        if (!/unavailable-id/.test(e.detail?.message ?? '') || mesh !== mine || mine.opened) return;
        try { mine.destroy(); } catch {  }
        mesh = null;
        const next = () => this.host(attempt + 1, reopening);
        if (!fixed) sticky.retry(attempt, next);
        else if (attempt + 1 >= ownTries) replaced();
        else ownTimer = setTimeout(next, REUSE_RETRY_MS);
      });
      if (attempt === 0 && !reopening) onCode(null, 'opening');
      silent = 0;
      clearInterval(checkTimer);
      checkTimer = setInterval(() => check(this), ROOM_CHECK_MS);
    },
    
    newCode() {
      try { mesh?.broadcast?.({ t: msg.END }); } catch {  }
      heirs = [];
      sticky.forget();
      code = null;
      this.leave();
      this.host(0);
    },
    
    share(state) {
      heirs = [...peerOf.keys()].slice(0, HEIRS);
      heirs.forEach((key, rank) => this.send(key, { t: msg.HEIR, rank, state }));
    },
    
    leave() {
      try { mesh?.broadcast?.({ t: heirs.some((k) => peerOf.has(k)) ? msg.MOVED : msg.END }); } catch {  }
      close();
      heirs = [];
      const gone = [...peerOf.keys()];
      keyOf.clear();
      peerOf.clear();
      for (const key of gone) onLeft(key);
    },
    keys: () => [...peerOf.keys()],
    send(key, m) { if (mesh && peerOf.has(key)) mesh.send(peerOf.get(key), m); },
  };
}









export function createStarGuest(code, {
  msg, name = null, client, back = null, onMessage, onState, onTakeOver = null, Mesh = PeerMesh, now = () => performance.now(),
}) {
  let mesh = null;
  let joined = false;
  let ever = !!back;
  let heard = false; 
  let over = false;
  let timer = null;
  let heir = back?.heir ?? null; 
  let lostAt = back ? now() : null;
  let until = back?.until ?? (back ? now() + BACK_FOR_MS : null);
  let moved = false;
  let resting = false; 

  function stop(state) {
    if (over) return;
    over = true;
    clearTimeout(timer);
    try { mesh?.destroy(); } catch {  }
    onState(state);
  }
  const myTurn = () => !!heir && !!onTakeOver && lostAt !== null
    && now() - lostAt >= (moved ? MOVED_WAIT_MS : HEIR_WAIT_MS) + heir.rank * HEIR_WAIT_MS;

  function lost(mine) {
    if (over || mesh !== mine || resting) return;
    joined = false;
    if (!ever) { stop('failed'); return; }
    if (lostAt === null) { lostAt = now(); until = lostAt + BACK_FOR_MS; }
    heard = false;
    if (now() >= until) { stop('closed'); return; }
    resting = true;
    try { mine.connections?.get(code)?.close(); } catch {  }
    onState('back');
    clearTimeout(timer);
    timer = setTimeout(open, moved ? MOVED_WAIT_MS : BACK_MS);
  }
  function dial(mine) {
    if (mine.peer?.disconnected) { lost(mine); return; } 
    if (ever) mine.connectTo(code, BACK_DIAL_MS); else { mine.connectTo(code); onState('joining'); }
  }
  function open() {
    resting = false;
    if (over) return;
    if (myTurn()) {
      over = true;
      clearTimeout(timer);
      try { mesh?.destroy(); } catch {  }
      onTakeOver({ state: heir.state, age: now() - heir.at, until, heir });
      return;
    }
    if (mesh?.wasOpen && !mesh.peer?.destroyed) { dial(mesh); return; }
    try { mesh?.destroy(); } catch {  }
    const mine = new Mesh({ hostIdHint: doorId(), star: true });
    mesh = mine;
    clearTimeout(timer);
    timer = setTimeout(() => lost(mine), ever ? ANSWER_WAIT_MS : DOOR_WAIT_MS);
    mine.addEventListener('open', () => {
      if (mesh !== mine || mine.wasOpen) return; 
      mine.wasOpen = true;
      resting = false; 
      clearTimeout(timer);
      if (myTurn()) open(); else dial(mine);
    });
    mine.addEventListener('peer-joined', () => {
      if (mesh !== mine || joined) return;
      joined = true;
      mine.send(code, { t: msg.HELLO, client, name });
    });
    mine.addEventListener('message', (e) => {
      const { from, message } = e.detail;
      if (mesh !== mine || from !== code || !message || typeof message !== 'object') return;
      if (message.t === msg.FULL) stop('full');
      else if (message.t === msg.END) stop('closed');
      else if (message.t === msg.TAKEN) stop('taken');
      else if (message.t === msg.MOVED) { moved = true; lost(mine); }
      else if (message.t === msg.HEIR) heir = { rank: Number(message.rank) || 0, state: message.state, at: now() };
      else {
        if (!heard) {
          
          if (lostAt !== null && heir && heir.at < lostAt) heir = null;
          onState('in');
        }
        heard = true;
        ever = true;
        lostAt = null;
        moved = false;
        onMessage(message);
      }
    });
    mine.addEventListener('host-changed', () => lost(mine));
    mine.addEventListener('peer-left', (e) => { if (e.detail?.id === code) lost(mine); });
    mine.addEventListener('join-failed', () => lost(mine));
    mine.addEventListener('error', (e) => {
      if (joined || mesh !== mine) return;
      
      if (!mine.wasOpen && /^network/.test(e.detail?.message ?? '')) {
        if (mine.refused) return;
        mine.refused = true;
        clearTimeout(timer);
        timer = setTimeout(() => lost(mine), ever ? Math.max(0, until - now()) : DOOR_WAIT_MS);
        return;
      }
      lost(mine);
    });
  }
  open();

  return {
    get heir() { return heir; },
    rename(next, m) { name = next; if (joined) mesh.send(code, { ...m, name }); },
    send(m) { if (joined) mesh.send(code, m); },
    leave() { over = true; clearTimeout(timer); try { mesh?.destroy(); } catch {  } },
  };
}
