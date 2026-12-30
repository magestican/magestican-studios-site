

























import { PeerMesh } from '../../../web-engine/net/peerMesh.js';
import { RECONNECT_GRACE_MS } from '../../../web-engine/net/peerMesh.js';
import { roomSeat, seatRecord, resumeMesh, awayWords } from '../../../web-engine/net/roomSeat.js';
import { stickyRoomCode } from '../../../web-engine/net/stickyRoomCode.js';
import { exchangeCards } from '../../../web-engine/progress/peerCards.js';
import {
  MSG, mergeMoves, puzzleKey, roomCode, normaliseCode, sayingText, gameOfCode, codeGameName, rowOf,
} from '../../../web-engine/words/coop.js';












const CODE_TRIES = 5;


const sticky = stickyRoomCode('fcx-');

export const forgetRoomCode = () => sticky.forget();

const seat = roomSeat('fcx-');
export const savedSeat = () => seat.saved();




















export function createNet({
  snapshot, onMoves, onPeers, onPuzzle, onStatus,
  onPresence = () => {}, onSay = () => {}, onStart = () => {}, onResume = () => {},
  onSession = () => {}, onMode = () => {}, save = () => null,
}) {
  let mesh = null;
  let myId = null;
  let hosting = false;
  









  const presence = new Map();

  
  let resuming = null;
  
  let hostKey = null;

  const peers = () => (mesh ? [...mesh._peers] : []);
  const announce = (s) => { try { onStatus(s); } catch {  } };

  const fromHost = (from) => !hosting && !!mesh && from === mesh.hostId;

  function track() {
    seat.track(() => {
      const kept = save();
      return seatRecord(mesh, {
        hosting,
        watch: false,
        game: kept && { ...kept, state: { ...kept.state, net: { joinedAt, hostKey, rows: [...presence.values()] } } },
      });
    });
  }

  function wire() {
    
    
    
    exchangeCards(mesh, 'farmy-crosswords');
    mesh.addEventListener('open', (e) => {
      myId = e.detail.id;
      onPeers(peers(), myId);
      announce(resuming ? 'You are back in the room.' : hosting ? 'Room open. Share the link.' : 'Connecting...');
    });

    mesh.addEventListener('peer-joined', (e) => {
      onPeers(peers(), myId);
      
      
      
      
      
      sendHello();
      announce(e.detail?.back ? 'Everybody is connected.' : 'Somebody joined.');
    });

    mesh.addEventListener('peer-away', () => announce(awayWords('en')));

    mesh.addEventListener('peer-left', (e) => {
      const gone = e.detail?.peerId ?? e.detail?.id;
      if (gone) presence.delete(gone);
      onPeers(peers(), myId);
      onPresence(everyone());
      announce('Somebody left the room.');
    });

    mesh.addEventListener('message', (e) => {
      const { message, from } = e.detail;
      if (!message || typeof message !== 'object') return;

      if (message.t === MSG.HELLO) {
        if (message.where) { presence.set(from, rowOf(message.where, from)); onPresence(everyone()); }
        
        
        
        
        
        
        
        
        if (fromHost(from) && message.game) {
          const key = puzzleKey(message.game, message.index);
          if (key !== hostKey) { hostKey = key; onPuzzle(message.game, message.index, message.mode, mesh.hostId); }
          if (message.mode) onMode(message.mode);
          if (message.session) onSession(message.session);
        }
        if (message.ask) mesh.send(from, hello());
        mergeIn(message.moves, message.game, message.index);
        onPeers(peers(), myId);
        return;
      }
      if (message.t === MSG.MOVE) {
        const now = snapshot();
        mergeIn([message.move], now.game, now.index);
        return;
      }
      if (message.t === MSG.WHERE && message.where) {
        presence.set(from, rowOf(message.where, from));
        onPresence(everyone());
        return;
      }
      if (message.t === MSG.START && fromHost(from)) {
        
        
        
        hostKey = puzzleKey(message.start?.game, message.start?.index);
        onStart(message.start);
        return;
      }
      if (message.t === MSG.RESUME && fromHost(from)) { onResume(); return; }
      if (message.t === MSG.SAY) {
        
        
        
        
        if (!sayingText(message.say)) return;
        onSay({ say: message.say, by: message.by });
      }
    });

    mesh.addEventListener('host-changed', (e) => {
      
      
      
      hosting = !!e.detail.iAmHost;
      announce(hosting ? 'You are hosting the room now.' : 'The room has a new host.');
      onPeers(peers(), myId);
      
      if (!hosting && e.detail.reason === 'redirect') mesh.tellHost({ ...hello(), ask: true });
    });

    mesh.addEventListener('join-failed', (e) => {
      
      if (resuming) { drop(); announce(e.detail?.reason ?? 'The room has closed.'); return; }
      announce(`Could not join: ${e.detail?.reason ?? 'no answer'}. The link may have expired.`);
    });

    mesh.addEventListener('error', (e) => {
      
      
      
      
      const message = e.detail?.message ?? 'unknown';
      if (/unavailable-id/.test(message)) return;
      announce(`Connection trouble: ${message}.`);
    });
  }

  function mergeIn(incoming, game, index) {
    const now = snapshot();
    const key = puzzleKey(game ?? now.game, index ?? now.index);
    if (key !== puzzleKey(now.game, now.index)) return;
    onMoves(mergeMoves(now.moves, incoming ?? [], key));
  }

  function hello() {
    const now = snapshot();
    return {
      t: MSG.HELLO, game: now.game, index: now.index, moves: now.moves,
      where: mine(now), mode: now.mode, session: hosting ? now.session ?? null : null,
    };
  }
  
  function sendHello({ ask = false } = {}) {
    mesh?.broadcast(ask ? { ...hello(), ask: true } : hello());
  }

  function drop() {
    sticky.cancel();
    resuming?.cancel();
    resuming = null;
    seat.clear();
    try { mesh?.destroy(); } catch {  }
    mesh = null;
    myId = null;
    hosting = false;
    hostKey = null;
    presence.clear();
    onPeers([], null);
  }

  
  
  
  
  
  
  
  let joinedAt = Date.now();

  function mine(now = snapshot()) {
    return {
      by: myId, game: now.game, index: now.index, done: now.done ?? 0, total: now.total ?? 0,
      joinedAt, name: now.name ?? null, solved: now.solved ?? {},
    };
  }

  
  function everyone() {
    const rows = [];
    for (const id of peers()) {
      rows.push(id === myId ? mine() : (presence.get(id) ?? { by: id }));
    }
    return rows;
  }

  track();
  return {
    get id() { return myId; },
    get hosting() { return hosting; },
    get active() { return !!mesh; },
    peers,
    track,

    





    host(attempt = 0) {
      if (mesh) return;
      const hint = sticky.hint(attempt, () => roomCode(), CODE_TRIES);
      const mine = new PeerMesh({ ...(hint && { hostIdHint: hint }), graceMs: RECONNECT_GRACE_MS });
      mesh = mine;
      hosting = true;
      wire();
      mine.addEventListener('error', (e) => {
        if (!/unavailable-id/.test(e.detail?.message ?? '')) return;
        if (mesh !== mine) return;           
        try { mine.destroy(); } catch {  }
        mesh = null;
        sticky.retry(attempt, () => this.host(attempt + 1));
      });
      mine.addEventListener('open', () => mine.host(), { once: true });
      if (attempt === 0) announce('Opening a room...');
    },

    
    join(typed) {
      
      
      
      
      
      const hostId = normaliseCode(typed);
      if (!hostId) {
        const other = gameOfCode(typed);
        const name = other && other !== 'crosswords'
          ? codeGameName(other) : null;
        return {
          error: name
            ? `That is a ${name} code. Open ${name} to use it.`
            : 'That code does not look right. Check it and try again.',
        };
      }
      if (mesh) return;
      mesh = new PeerMesh({ graceMs: RECONNECT_GRACE_MS });
      hosting = false;
      wire();
      mesh.addEventListener('open', () => {
        mesh.connectTo(hostId);
        
        
        
        setTimeout(() => sendHello(), 400);
      }, { once: true });
      announce('Joining...');
    },

    
    rejoin(rec) {
      if (mesh) return;
      const kept = rec.state?.net ?? {};
      hosting = rec.hosting === true;
      myId = rec.id;
      
      if (Number.isFinite(kept.joinedAt)) joinedAt = kept.joinedAt;
      hostKey = kept.hostKey ?? null;
      for (const row of kept.rows ?? []) if (row?.by && row.by !== myId) presence.set(row.by, row);
      resuming = resumeMesh(rec, {
        onMesh: (tried) => { mesh = tried; wire(); },
        onTaken: () => { drop(); announce('Could not get back into the room.'); },
      });
      announce('Joining...');
    },

    
    share(move) {
      if (!mesh) return;
      mesh.broadcast({ t: MSG.MOVE, move });
    },

    
    resync: sendHello,

    
    start(spec) {
      if (!mesh) return;
      mesh.broadcast({ t: MSG.START, start: spec });
    },

    
    resume() {
      if (!mesh) return;
      mesh.broadcast({ t: MSG.RESUME });
    },

    
    say(id) {
      if (!mesh) return;
      mesh.broadcast({ t: MSG.SAY, say: id, by: myId });
    },

    






    here() {
      if (!mesh) return;
      const where = mine();
      presence.set(myId, where);
      mesh.broadcast({ t: MSG.WHERE, where });
      onPresence(everyone());
    },

    leave() {
      drop();
      announce('You left the room.');
    },
  };
}


export const canPlayTogether = () => typeof window !== 'undefined'
  && !!window.Peer
  && typeof RTCPeerConnection !== 'undefined';
