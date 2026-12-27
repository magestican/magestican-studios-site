











import { PeerMesh } from '../../../web-engine/net/peerMesh.js';
import { stickyRoomCode } from '../../../web-engine/net/stickyRoomCode.js';
import { cleanName, normaliseCode, roomCode, shareLinkFor } from '../../../web-engine/words/coop.js';
import { MSG } from './room.js';



export const PREFIX = 'lst-';
export const HOST_KEY = 'host';
const CODE_TRIES = 5;
const stickyCode = stickyRoomCode(PREFIX);
export const ROOM_CHECK_MS = 5000;

export const BACK_MS = 2500;
export const BACK_TRIES = 12;

export const canLink = () => typeof window !== 'undefined' && !!window.Peer && typeof RTCPeerConnection !== 'undefined';
export const joinCodeFrom = (search) => normaliseCode(new URLSearchParams(search || '').get('join') || '', PREFIX);
export const codeFromTyping = (text) => normaliseCode(text, PREFIX);
export const linkFor = (code) => shareLinkFor(location.href.split('?')[0], code);

export const shownCode = (code) => String(code ?? '').slice(PREFIX.length);

const CLIENT_KEY = 'right-there:client';
export function clientId(storage = globalThis.localStorage) {
  let id = null;
  try { id = storage.getItem(CLIENT_KEY); } catch {  }
  if (!id) {
    id = Array.from({ length: 3 }, () => Math.random().toString(36).slice(2, 8)).join('');
    try { storage.setItem(CLIENT_KEY, id); } catch {  }
  }
  return id;
}








export function createHostLink({ onCode, onJoin, onMessage, onLeft = () => {}, Mesh = PeerMesh, linkable = canLink }) {
  
  const keyOf = new Map();
  const peerOf = new Map();
  let mesh = null;
  let checkTimer = null;

  function reopen(self) {
    try { mesh?.destroy(); } catch {  }
    mesh = null;
    onCode(null, 'reopening');
    self.host(0, true);
  }
  function check(self) {
    const p = mesh?.peer;
    if (!p) return;
    if (p.destroyed) reopen(self);
    else if (p.disconnected && typeof p.reconnect === 'function') { try { p.reconnect(); } catch {  } }
  }

  function hello(from, message) {
    const id = typeof message.client === 'string' ? message.client.replace(/[^a-z0-9]/gi, '').slice(0, 32) : '';
    const key = `g:${id || from}`;
    if (!onJoin(key, cleanName(message.name))) { mesh.send(from, { t: MSG.FULL }); return; }
    const older = peerOf.get(key);
    if (older && older !== from) {
      keyOf.delete(older);
      mesh.send(older, { t: MSG.TAKEN });
    }
    keyOf.set(from, key);
    peerOf.set(key, from);
    onMessage(key, message);
  }

  function wire(mine) {
    mine.addEventListener('open', (e) => {
      if (mesh !== mine) return;
      mine.opened = true;
      mine.host?.();
      stickyCode.keep(e.detail.id);
      onCode(e.detail.id, 'open');
    }, { once: true });
    mine.addEventListener('message', (e) => {
      if (mesh !== mine) return;
      const { from, message } = e.detail;
      if (!message || typeof message !== 'object') return;
      if (message.t === MSG.HELLO) hello(from, message);
      else if (keyOf.has(from)) onMessage(keyOf.get(from), message);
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
      if (/unavailable-id/.test(m)) return; 
      if (mine.opened) return; 
      onCode(null, `trouble: ${m}`);
    });
  }

  return {
    get active() { return !!mesh; },
    host(attempt = 0, reopening = false) {
      if (mesh || !linkable()) return;
      const hint = stickyCode.hint(attempt, () => roomCode(Math.random, PREFIX), CODE_TRIES);
      const mine = new Mesh({ hostIdHint: hint ?? undefined, star: true });
      mesh = mine;
      wire(mine);
      mine.addEventListener('error', (e) => {
        if (!/unavailable-id/.test(e.detail?.message ?? '') || mesh !== mine || mine.opened) return;
        try { mine.destroy(); } catch {  }
        mesh = null;
        stickyCode.retry(attempt, () => this.host(attempt + 1, reopening));
      });
      if (attempt === 0 && !reopening) onCode(null, 'opening');
      clearInterval(checkTimer);
      checkTimer = setInterval(() => check(this), ROOM_CHECK_MS);
    },
    
    newCode() { stickyCode.forget(); this.leave(); this.host(0); },
    leave() {
      stickyCode.cancel();
      clearInterval(checkTimer);
      try { mesh?.broadcast?.({ t: MSG.END }); } catch {  }
      try { mesh?.destroy(); } catch {  }
      mesh = null;
      const gone = [...peerOf.keys()];
      keyOf.clear();
      peerOf.clear();
      for (const key of gone) onLeft(key);
    },
    keys: () => [...peerOf.keys()],
    send(key, msg) { if (mesh && peerOf.has(key)) mesh.send(peerOf.get(key), msg); },
  };
}





export function createGuestLink(code, { name = null, client = clientId(), onMessage, onState, Mesh = PeerMesh }) {
  let mesh = null;
  let joined = false;
  let ever = false;
  let over = false;
  let tries = 0;
  let timer = null;

  function stop(state) {
    if (over) return;
    over = true;
    clearTimeout(timer);
    try { mesh?.destroy(); } catch {  }
    onState(state);
  }
  function lost(mine) {
    if (over || mesh !== mine) return;
    joined = false;
    mesh = null;
    try { mine.destroy(); } catch {  }
    if (!ever) { stop('failed'); return; }
    if (tries >= BACK_TRIES) { stop('closed'); return; }
    tries += 1;
    onState('back');
    clearTimeout(timer);
    timer = setTimeout(open, BACK_MS);
  }
  function open() {
    if (over) return;
    const mine = new Mesh({ star: true });
    mesh = mine;
    mine.addEventListener('open', () => { if (mesh === mine) { mine.connectTo(code); if (!ever) onState('joining'); } }, { once: true });
    mine.addEventListener('peer-joined', () => {
      if (mesh !== mine || joined) return;
      joined = true;
      mine.send(code, { t: MSG.HELLO, client, name });
    });
    mine.addEventListener('message', (e) => {
      const { from, message } = e.detail;
      if (mesh !== mine || from !== code || !message || typeof message !== 'object') return;
      if (message.t === MSG.FULL) stop('full');
      else if (message.t === MSG.END) stop('closed');
      else if (message.t === MSG.TAKEN) stop('taken');
      else {
        if (tries || !ever) onState('in');
        ever = true;
        tries = 0;
        onMessage(message);
      }
    });
    mine.addEventListener('host-changed', () => lost(mine));
    mine.addEventListener('peer-left', (e) => { if (e.detail?.id === code) lost(mine); });
    mine.addEventListener('join-failed', () => lost(mine));
    mine.addEventListener('error', () => { if (!joined) lost(mine); });
  }
  open();

  return {
    rename(next) { name = next; if (joined) mesh.send(code, { t: MSG.NAME, name }); },
    send(msg) { if (joined) mesh.send(code, msg); },
    leave() { over = true; clearTimeout(timer); try { mesh?.destroy(); } catch {  } },
  };
}
