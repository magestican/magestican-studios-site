





















import { PeerMesh, RECONNECT_GRACE_MS } from '../../../web-engine/net/peerMesh.js';
import { roomSeat, resumeMesh, seatRecord } from '../../../web-engine/net/roomSeat.js';
import { stickyRoomCode } from '../../../web-engine/net/stickyRoomCode.js';
import { roomCode, normaliseCode, GAME_PREFIX } from '../../../web-engine/words/coop.js';
import { WMSG, sanitiseMatch } from '../../../web-engine/wordchain/wordchainMatch.js';
import { exchangeCards } from '../../../web-engine/progress/peerCards.js';
import {
  ROLE, createWatchers, helloFor, roleOf, sanitiseWatchers,
} from '../../../web-engine/net/watchers.js';
import {
  SYNC, SYNC_VERSION, createLogSender, createLogReceiver,
} from '../../../web-engine/net/logSync.js';

const MY_PREFIX = GAME_PREFIX.wordchain;


const CODE_TRIES = 5;


const sticky = stickyRoomCode(MY_PREFIX);

export const forgetRoomCode = () => sticky.forget();

const seat = roomSeat(MY_PREFIX);
export const savedSeat = () => seat.saved();


















export function createNet({ snapshot, onMatch, onProposal, onPeers, onStatus, onArrival = () => {}, onUnseat = () => {}, save = () => null }) {
  let mesh = null;
  let myId = null;
  let hosting = false;
  
  let myRole = ROLE.PLAY;
  
  let resuming = null;

  const peers = () => (mesh ? [...mesh._peers] : []);
  const say = (kind, detail) => { try { onStatus(kind, detail); } catch {  } };

  
  
  const book = createWatchers({
    onSeat: (id) => { if (!hosting) return; onArrival(id); sendMatch(); onPeers(peers(), myId); say('joined'); },
    onUnseat: (id) => { if (!hosting) return; onUnseat(id); sendMatch(); onPeers(peers(), myId); },
    onChange: () => { if (hosting) sendMatch(); onPeers(peers(), myId); },
  });
  const hello = () => ({ ...helloFor(WMSG.HELLO, myId, myRole), sync: SYNC_VERSION });

  
  
  const sender = createLogSender({ list: 'log' });
  const receiver = createLogReceiver({ list: 'log' });
  
  const syncing = new Set();

  



  function sendMatch({ full = false } = {}) {
    if (!mesh || !hosting) return;
    const m = snapshot();
    const everyone = peers().every((p) => p === myId || syncing.has(p));
    const body = sender.next(
      { seats: m.seats, lang: m.lang, link: m.link, timer: m.timer, log: m.log, watchers: book.list() },
      { full: full || !everyone },
    );
    if (body) mesh.broadcast({ t: body.k === SYNC.DELTA ? WMSG.DELTA : WMSG.LOG, ...body });
  }

  
  function sendFullTo(peer, extra = {}) {
    if (!mesh || !hosting || !peer) return;
    sendMatch();
    const body = sender.current();
    if (body) mesh.send(peer, { t: WMSG.LOG, ...body, ...extra });
  }

  seat.track(() => seatRecord(mesh, { hosting, watch: myRole === ROLE.WATCH, game: save() }));

  function wire() {
    exchangeCards(mesh, 'word-chain');
    mesh.addEventListener('open', (e) => {
      myId = e.detail.id;
      onPeers(peers(), myId);
      say(resuming ? 'back' : hosting ? 'open' : 'joining');
    });
    mesh.addEventListener('peer-joined', (e) => {
      const who = e.detail?.peerId ?? e.detail?.id;
      onPeers(peers(), myId);
      
      if (!hosting && e.detail?.back) receiver.reset();
      
      
      if (hosting && who) book.arrived(who);
      
      
      if (!hosting && who) mesh.send(who, hello());
      
      
      if (hosting) sendMatch({ full: true });
      else say('joined');
    });
    mesh.addEventListener('peer-away', () => { onPeers(peers(), myId); say('away'); });
    mesh.addEventListener('peer-left', (e) => {
      const who = e.detail?.peerId ?? e.detail?.id;
      if (who) { book.left(who); syncing.delete(who); }
      onPeers(peers(), myId);
      say('left', who); 
    });
    mesh.addEventListener('message', (e) => {
      const { message, from } = e.detail;
      if (!message || typeof message !== 'object') return;
      if (message.t === WMSG.HELLO) {
        
        const who = from || (typeof message.by === 'string' ? message.by : null);
        if (who && Number(message.sync) >= SYNC_VERSION) syncing.add(who);
        if (who) book.hello(who, roleOf(message));
        
        if (hosting) sendMatch();
        onPeers(peers(), myId);
        return;
      }
      if (message.t === WMSG.LOG || message.t === WMSG.DELTA) {
        
        
        
        if (hosting) return;
        const got = receiver.take(message, from);
        if (got.kind === 'need') { mesh.send(from, { t: WMSG.NEED, by: myId }); return; }
        if (got.kind !== 'full' && got.kind !== 'append') return;
        book.adopt(sanitiseWatchers(got.value.watchers));
        onMatch(sanitiseMatch(got.value), { nack: message.nack === true });
        return;
      }
      if (message.t === WMSG.NEED) {
        
        if (hosting) sendFullTo(from);
        return;
      }
      if (message.t === WMSG.ACT) {
        if (!hosting) return;
        
        if (book.isWatcher(from) || book.isWatcher(message.by)) return;
        onProposal({ ...message.action, by: message.by }, from);
      }
    });
    mesh.addEventListener('host-changed', (e) => {
      hosting = !!e.detail.iAmHost;
      
      sender.reset();
      receiver.reset();
      say('host');
      onPeers(peers(), myId);
      if (hosting) sendMatch({ full: true });
    });
    mesh.addEventListener('join-failed', (e) => say('failed', e.detail?.reason ?? ''));
    mesh.addEventListener('error', (e) => {
      const message = e.detail?.message ?? 'unknown';
      if (/unavailable-id/.test(message)) return; 
      say('trouble', message);
    });
  }

  return {
    get id() { return myId; },
    get hosting() { return hosting; },
    get active() { return !!mesh; },
    
    get watching() { return myRole === ROLE.WATCH; },
    
    get watchers() { return book.count; },
    
    isWatcher: (id) => book.isWatcher(id),
    peers,

    
    host(attempt = 0) {
      if (mesh) return;
      const hint = sticky.hint(attempt, () => roomCode(Math.random, MY_PREFIX), CODE_TRIES);
      const mine = new PeerMesh({ ...(hint && { hostIdHint: hint }), graceMs: RECONNECT_GRACE_MS });
      mesh = mine;
      hosting = true;
      myRole = ROLE.PLAY;
      wire();
      mine.addEventListener('error', (e) => {
        if (!/unavailable-id/.test(e.detail?.message ?? '')) return;
        if (mesh !== mine) return;
        try { mine.destroy(); } catch {  }
        mesh = null;
        sticky.retry(attempt, () => this.host(attempt + 1));
      });
      mine.addEventListener('open', () => mine.host(), { once: true });
      if (attempt === 0) say('opening');
    },

    




    join(typed, { watch = false } = {}) {
      const hostId = normaliseCode(typed, MY_PREFIX);
      if (!hostId) return { error: 'code' };
      if (mesh) return {};
      mesh = new PeerMesh({ graceMs: RECONNECT_GRACE_MS });
      hosting = false;
      myRole = watch ? ROLE.WATCH : ROLE.PLAY;
      wire();
      mesh.addEventListener('open', () => {
        mesh.connectTo(hostId);
        if (myRole === ROLE.WATCH) book.hello(myId, ROLE.WATCH);
        setTimeout(() => { mesh?.broadcast(hello()); }, 400);
      }, { once: true });
      say('joining');
      return {};
    },

    
    resume(rec) {
      if (mesh) return;
      hosting = rec.hosting === true;
      myId = rec.id; 
      myRole = rec.watch ? ROLE.WATCH : ROLE.PLAY;
      resuming = resumeMesh(rec, {
        onMesh: (tried) => {
          mesh = tried;
          if (myRole === ROLE.WATCH) tried.addEventListener('open', () => book.hello(myId, ROLE.WATCH), { once: true });
          wire();
        },
        onTaken: () => { mesh = null; resuming = null; say('failed'); },
      });
      say('joining');
    },

    
    propose(action) {
      if (!mesh || myRole === ROLE.WATCH) return;
      mesh.tellHost({ t: WMSG.ACT, action, by: myId });
    },

    
    publish: () => sendMatch(),

    
    refuse: (peer) => sendFullTo(peer, { nack: true }),

    leave() {
      sticky.cancel();
      resuming?.cancel();
      resuming = null;
      seat.clear();
      try { mesh?.destroy(); } catch {  }
      mesh = null;
      myId = null;
      hosting = false;
      myRole = ROLE.PLAY;
      book.reset();
      sender.reset();
      receiver.reset();
      syncing.clear();
      onPeers([], null);
      say('left');
    },
  };
}



let peerJs = null;
export function fetchPeer(doc = document) {
  if (window.Peer) return Promise.resolve(true);
  peerJs ??= new Promise((ok) => {
    const src = new URL('../../../web-engine/vendor/peerjs-1.5.4/peerjs.min.js', import.meta.url).href;
    const script = Object.assign(doc.createElement('script'), { src, onload: () => ok(true), onerror: () => { peerJs = null; script.remove(); ok(false); } });
    doc.head.append(script);
  });
  return peerJs;
}


export async function canPlayTogether() {
  if (typeof window === 'undefined' || typeof RTCPeerConnection === 'undefined') return false;
  return await fetchPeer() && !!window.Peer;
}
