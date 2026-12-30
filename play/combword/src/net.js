










import { PeerMesh, RECONNECT_GRACE_MS } from '../../../web-engine/net/peerMesh.js';
import { roomSeat, resumeMesh, seatRecord } from '../../../web-engine/net/roomSeat.js';
import { stickyRoomCode } from '../../../web-engine/net/stickyRoomCode.js';
import { exchangeCards } from '../../../web-engine/progress/peerCards.js';
import { MSG, ROOM_PREFIX, mergeMoves, normaliseCode, puzzleKey, roomCode, rowOf, sayingText } from '../../../web-engine/words/coop.js';

const CODE_TRIES = 5;



const HOST_SILENCE_MS = 60_000;
const MESH = { graceMs: RECONNECT_GRACE_MS, hostTimeoutMs: HOST_SILENCE_MS };

const sticky = stickyRoomCode('fcx-'); 
export const forgetRoomCode = () => sticky.forget();
const seat = roomSeat(ROOM_PREFIX);
export const savedSeat = () => seat.saved();


export const isHiveGame = (game) => /^bee(-[a-z]{2})?$/.test(String(game ?? ''));














export function createNet({ snapshot, onMoves, onPeers, onRows, onHive, onMode, onOtherGame, onSay, onStatus, save }) {
  let mesh = null; let myId = null; let hosting = false; let resuming = null; let guestOf = null;
  
  let hostKey = null;
  let joinedAt = Date.now();
  const rows = new Map();

  const peers = () => (mesh ? [...mesh._peers] : []);
  const mine = (now = snapshot()) => ({ by: myId, game: now.game, index: now.index, done: now.done, total: now.total, joinedAt, name: now.name });
  const everyone = () => peers().map((id) => (id === myId ? mine() : rows.get(id) ?? { by: id }));
  const hello = () => {
    const now = snapshot();
    return { t: MSG.HELLO, game: now.game, index: now.index, moves: now.moves, where: mine(now), mode: now.mode, session: null };
  };
  const mergeIn = (incoming, game, index) => {
    const now = snapshot(); const key = puzzleKey(now.game, now.index);
    if (puzzleKey(game ?? now.game, index ?? now.index) === key) onMoves(mergeMoves(now.moves, incoming ?? [], key));
  };

  function drop() {
    sticky.cancel(); resuming?.cancel(); resuming = null; seat.clear();
    try { mesh?.destroy(); } catch {  }
    mesh = null; myId = null; guestOf = null; hosting = false; hostKey = null; rows.clear();
    onPeers([], null);
  }

  function heard({ message, from }) {
    if (!message || typeof message !== 'object') return;
    const fromHost = !hosting && from === mesh?.hostId;
    if (message.where && (message.t === MSG.HELLO || message.t === MSG.WHERE)) rows.set(from, rowOf(message.where, from));
    if (message.t === MSG.HELLO) {
      if (fromHost && message.game) {
        if (!isHiveGame(message.game)) { onOtherGame(message.game, mesh.hostId); return; }
        const key = puzzleKey(message.game, message.index);
        if (message.mode) onMode(message.mode);
        if (key !== hostKey) { hostKey = key; onHive(message.game, message.index, message.moves ?? []); }
      }
      if (message.ask) mesh.send(from, hello());
      mergeIn(message.moves, message.game, message.index);
      onPeers(peers(), myId);
    } else if (message.t === MSG.MOVE) mergeIn([message.move]);
    else if (message.t === MSG.SAY && sayingText(message.say)) onSay({ say: message.say, by: from });
    onRows(everyone());
  }

  function wire() {
    exchangeCards(mesh, 'farmy-crosswords');
    mesh.addEventListener('open', (e) => { myId = e.detail.id; onPeers(peers(), myId); onStatus(resuming ? 'back' : hosting ? 'open' : 'joining'); });
    mesh.addEventListener('peer-joined', () => { onPeers(peers(), myId); mesh.broadcast(hello()); onRows(everyone()); onStatus('joined'); });
    mesh.addEventListener('peer-away', () => onStatus('away'));
    mesh.addEventListener('peer-left', (e) => { rows.delete(e.detail?.peerId ?? e.detail?.id); onPeers(peers(), myId); onRows(everyone()); onStatus('left'); });
    mesh.addEventListener('message', (e) => heard(e.detail));
    mesh.addEventListener('host-changed', (e) => {
      hosting = !!e.detail.iAmHost;
      onPeers(peers(), myId);
      if (hosting) onStatus('host');
      else if (e.detail.reason === 'redirect') mesh.tellHost({ ...hello(), ask: true });
    });
    mesh.addEventListener('join-failed', () => { const late = guestOf; drop(); if (!late || !api.join(late)) onStatus('failed'); });
    mesh.addEventListener('error', (e) => { if (!/unavailable-id/.test(e.detail?.message ?? '')) onStatus('trouble'); });
  }

  seat.track(() => {
    const kept = save();
    return seatRecord(mesh, { hosting, watch: false, game: kept && { ...kept, state: { ...kept.state, net: { joinedAt, hostKey } } } });
  });

  const api = {
    get id() { return myId; },
    get hosting() { return hosting; },
    get active() { return !!mesh; },
    
    get hostId() { return hosting ? myId : mesh?.hostId ?? null; },
    peers,

    host(attempt = 0) {
      if (mesh) return;
      const hint = sticky.hint(attempt, () => roomCode(), CODE_TRIES);
      const opened = new PeerMesh({ ...(hint && { hostIdHint: hint }), ...MESH });
      mesh = opened; hosting = true;
      wire();
      opened.addEventListener('error', (e) => {
        if (!/unavailable-id/.test(e.detail?.message ?? '') || mesh !== opened) return;
        try { opened.destroy(); } catch {  }
        mesh = null;
        sticky.retry(attempt, () => this.host(attempt + 1));
      });
      opened.addEventListener('open', () => opened.host(), { once: true });
      if (attempt === 0) onStatus('opening');
    },

    
    join(typed) {
      const hostId = normaliseCode(typed);
      if (!hostId) return false;
      if (mesh) return true;
      mesh = new PeerMesh(MESH);
      hosting = false;
      wire();
      mesh.addEventListener('open', () => { mesh.connectTo(hostId); setTimeout(() => mesh?.broadcast(hello()), 400); }, { once: true });
      onStatus('joining');
      return true;
    },

    
    rejoin(rec) {
      if (mesh) return;
      hosting = rec.hosting === true; myId = rec.id;
      
      guestOf = hosting ? null : rec.hostId;
      joinedAt = rec.state?.net?.joinedAt ?? joinedAt; hostKey = rec.state?.net?.hostKey ?? null;
      resuming = resumeMesh(rec, {
        onMesh: (tried) => { mesh = tried; mesh.hostTimeoutMs = HOST_SILENCE_MS; wire(); },
        onTaken: () => { const late = guestOf; drop(); if (!late || !api.join(late)) onStatus('failed'); },
      });
      onStatus('joining');
    },

    share: (move) => mesh?.broadcast({ t: MSG.MOVE, move }),
    
    resync: () => { mesh?.broadcast(hello()); if (mesh) onRows(everyone()); },
    say: (id) => mesh?.broadcast({ t: MSG.SAY, say: id, by: myId }),
    here() { if (mesh) { mesh.broadcast({ t: MSG.WHERE, where: mine() }); onRows(everyone()); } },
    leave() { drop(); onStatus('gone'); },
  };
  return api;
}


export const canPlayTogether = () => typeof window !== 'undefined' && !!window.Peer && typeof RTCPeerConnection !== 'undefined';
