







import { PeerMesh, brokerPatience } from '../../../web-engine/net/peerMesh.js';
import { stickyRoomCode } from '../../../web-engine/net/stickyRoomCode.js';
import { roomCode, normaliseCode, shareLinkFor } from '../../../web-engine/words/coop.js';
import { MSG, createSeats } from './room.js';



export const PREFIX = 'ssl-';
const CODE_TRIES = 5;
const stickyCode = stickyRoomCode(PREFIX);
export const ROOM_CHECK_MS = 5000;

export const canLink = () => typeof window !== 'undefined' && !!window.Peer && typeof RTCPeerConnection !== 'undefined';
export const joinCodeFrom = (search) => normaliseCode(new URLSearchParams(search || '').get('join') || '', PREFIX);
export const linkFor = (code) => shareLinkFor(location.href.split('?')[0], code);


function clientId() {
  let id = null;
  try { id = localStorage.getItem('scribble-slurp:client'); } catch {  }
  if (!id) {
    id = Math.random().toString(36).slice(2, 12);
    try { localStorage.setItem('scribble-slurp:client', id); } catch {  }
  }
  return id;
}





export function createHostLink({ onCode, onGuests, onMessage, onLeft = () => {}, lobbyInfo = () => ({}), Mesh = PeerMesh, linkable = canLink }) {
  const seats = createSeats();
  let mesh = null;
  let checkTimer = null;
  let playing = false;
  const patience = brokerPatience();

  function lobbyTo(peer, seat) {
    const seated = [0, ...seats.list().map((g) => g.seat)];
    mesh?.send(peer, { ...lobbyInfo(), t: MSG.LOBBY, you: seat, count: seats.count, seats: seated, playing });
  }
  function lobbyAll() {
    for (const g of seats.list()) lobbyTo(g.peer, g.seat);
    onGuests(seats.list());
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
    
    
    if (p.destroyed && patience.ready()) reopen(self);
  }

  function wire(mine) {
    mine.addEventListener('open', (e) => {
      if (mesh !== mine) return;
      mine.opened = true;
      patience.opened();
      mine.host?.();
      stickyCode.keep(e.detail.id);
      onCode(e.detail.id, 'open');
    }, { once: true });
    mine.addEventListener('message', (e) => {
      if (mesh !== mine) return;
      const { from, message } = e.detail;
      if (message?.t === MSG.HELLO) {
        const seat = seats.take(from);
        if (seat < 0) { mine.send(from, { t: MSG.FULL }); return; }
        lobbyAll();
        return;
      }
      if (seats.seatOf(from) < 0) return;
      onMessage(from, message);
    });
    mine.addEventListener('peer-left', (e) => {
      if (mesh !== mine) return;
      if (seats.free(e.detail.id) < 0) return;
      onLeft(e.detail.id);
      lobbyAll();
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
    seats,
    get active() { return !!mesh; },
    
    setPlaying(on) { playing = on; lobbyAll(); },
    
    refresh: lobbyAll,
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
      patience.reset();
      clearInterval(checkTimer);
      try { mesh?.broadcast?.({ t: MSG.END }); } catch {  }
      try { mesh?.destroy(); } catch {  }
      mesh = null;
      for (const g of seats.list()) seats.free(g.peer);
      playing = false;
    },
    send(peer, msg) { if (mesh) mesh.send(peer, msg); },
    broadcast(msg) { if (mesh) for (const g of seats.list()) mesh.send(g.peer, msg); },
  };
}


export function createGuestLink(code, { onMessage, onState, Mesh = PeerMesh }) {
  const client = clientId();
  const mesh = new Mesh({ star: true });
  let joined = false;
  mesh.addEventListener('open', () => { mesh.connectTo(code); onState('joining'); }, { once: true });
  mesh.addEventListener('peer-joined', () => { joined = true; mesh.send(code, { t: MSG.HELLO, client }); });
  mesh.addEventListener('message', (e) => {
    const { from, message } = e.detail;
    if (from !== code || !message || typeof message !== 'object') return;
    if (message.t === MSG.FULL) onState('full');
    else if (message.t === MSG.END) onState('closed');
    else onMessage(message);
  });
  mesh.addEventListener('host-changed', () => onState('closed'));
  mesh.addEventListener('peer-left', (e) => { if (e.detail?.id === code) onState('closed'); });
  mesh.addEventListener('join-failed', () => onState('failed'));
  mesh.addEventListener('error', (e) => { if (!joined) onState(`failed: ${e.detail?.message ?? ''}`); });
  return {
    send(msg) { if (joined) mesh.send(code, msg); },
    leave() { try { mesh.destroy(); } catch {  } },
  };
}
