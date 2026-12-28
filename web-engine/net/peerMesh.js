
































import { HostWatch, HOST_HEARTBEAT_MS, HOST_TIMEOUT_MS } from './hostElection.js';

const IS_PEER_AVAILABLE = () => typeof window !== 'undefined' && !!window.Peer;







const HEARTBEAT = '__hb';


const BYE = '__bye';
const BYE_FLUSH_MS = 150;


const HOST_IS = '__host';







export const RECONNECT_GRACE_MS = 12000;

export const RESUME_MS = 15000;

export const TELL_HOST_MS = 7500;

const REDIAL_MS = 5000;






export const PEER_TIMEOUT_MS = 15000;





































export const JOIN_TIMEOUT_MS = 20000;

export const ICE_CONFIG = Object.freeze({
  iceServers: Object.freeze([
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun.relay.metered.ca:80' },
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    { urls: 'turn:global.relay.metered.ca:80', username: '45c8d791d6a4229a258f2050', credential: 'gjuQjwsJEW7gFA1B' },
    { urls: 'turn:global.relay.metered.ca:80?transport=tcp', username: '45c8d791d6a4229a258f2050', credential: 'gjuQjwsJEW7gFA1B' },
    { urls: 'turn:global.relay.metered.ca:443', username: '45c8d791d6a4229a258f2050', credential: 'gjuQjwsJEW7gFA1B' },
    
    { urls: 'turns:global.relay.metered.ca:443?transport=tcp', username: '45c8d791d6a4229a258f2050', credential: 'gjuQjwsJEW7gFA1B' },
  ]),
});









export const BROKER_WAIT_MS = 2000;
export const BROKER_WAIT_MAX_MS = 60000;

export const BROKER_STEADY_MS = 10000;
export function brokerWait(tries, random = Math.random) {
  if (tries <= 0) return 0;
  return Math.min(BROKER_WAIT_MAX_MS, BROKER_WAIT_MS * 2 ** (tries - 1)) * (0.75 + random() * 0.5);
}









export function brokerPatience({ now = Date.now, random = Math.random } = {}) {
  let tries = 0;
  let since = null;
  let at = null;
  return {
    opened() { since = now(); },
    ready() {
      if (at === null) {
        if (since !== null && now() - since >= BROKER_STEADY_MS) tries = 0;
        since = null;
        at = now() + brokerWait(tries++, random);
      }
      if (now() < at) return false;
      at = null;
      return true;
    },
    reset() { tries = 0; since = null; at = null; },
  };
}

export class PeerMesh extends EventTarget {
  










  constructor({ hostIdHint, star = false, graceMs = 0, hostTimeoutMs = HOST_TIMEOUT_MS } = {}) {
    super();
    if (!IS_PEER_AVAILABLE()) throw new Error('window.Peer (PeerJS) not loaded');
    this.star = star;
    this.graceMs = graceMs;
    this.hostTimeoutMs = hostTimeoutMs;
    
    this._away = new Map();
    
    this._resume = null;
    this.peer = new window.Peer(hostIdHint || undefined, {
      
      
      
      
      
      
      debug: hostIdHint ? 0 : 1,
      config: ICE_CONFIG,
    });
    
    this.connections = new Map();
    this.myId = null;
    this.isHost = false;
    
    this.hostId = null;
    
    this._forHost = null;
    this._peers = new Set();  
    
    this._watch = null;
    this._heartbeatTimer = null;
    this._pollTimer = null;
    this._joinTimer = null;
    this._brokerTimer = null;
    this._brokerTries = 0;
    this._brokerSince = null;

    this.peer.on('open', (id) => {
      this._brokerSince = this._now();
      this.myId = id;
      this._peers.add(id);
      this._startHostWatch();
      this._dispatch('open', { id });
    });
    this.peer.on('error', (err) => {
      
      if (this._resume && err?.type === 'peer-unavailable') {
        for (const [id, tried] of this._resume.tries) if (!err.message || err.message.endsWith(id)) tried.failed = true;
        return;
      }
      this._dispatch('error', { message: String(err.type || err) });
    });
    this.peer.on('connection', (conn) => this._onIncoming(conn));
    
    
    
    this.peer.on('disconnected', () => {
      if (this._destroyed || this.peer.destroyed || typeof this.peer.reconnect !== 'function') return;
      if (this._brokerSince !== null && this._now() - this._brokerSince >= BROKER_STEADY_MS) this._brokerTries = 0;
      this._brokerSince = null;
      const again = () => {
        if (this._destroyed || this.peer.destroyed || this.peer.disconnected === false) return;
        try { this.peer.reconnect(); } catch {  }
      };
      const wait = brokerWait(this._brokerTries++);
      clearTimeout(this._brokerTimer);
      if (wait) this._brokerTimer = setTimeout(again, wait); else again();
    });
    
    
    this._onPageHide = () => this.broadcast({ t: BYE, soft: true });
    globalThis.addEventListener?.('pagehide', this._onPageHide);
  }

  host() {
    this.isHost = true;
    this.hostId = this.myId;
    if (this._watch) this._watch.hostId = this.myId;
    this._dispatch('role', { role: 'host' });
  }

  





  connectTo(hostId, timeoutMs = JOIN_TIMEOUT_MS) {
    this.isHost = false;
    this.hostId = hostId;
    if (this._watch) {
      this._watch.hostId = hostId;
      this._watch.addPeer(hostId, this._now());
    }
    this._dispatch('role', { role: 'joiner' });
    
    if (this._joinTimer) { clearTimeout(this._joinTimer); this._joinTimer = null; }
    const conn = this.peer.connect(hostId, { reliable: true });
    this._wireConnection(conn);

    
    
    
    
    
    
    
    
    
    
    
    if (timeoutMs > 0) {
      this._joinTimer = setTimeout(() => {
        if (this.connections.has(hostId)) return;             
        const reachedBroker = !!this.myId;
        this._dispatch('join-failed', {
          hostId,
          stage: reachedBroker ? 'traversal' : 'signalling',
          reason: reachedBroker
            ? 'Could not open a channel to the other player. Usually a network that blocks direct connections.'
            : 'Could not reach the matchmaking server.',
        });
      }, timeoutMs);
    }
  }

  




  resume({ hostId, hosting, peers = [] }) {
    const now = this._now();
    const ids = [...new Set([hostId, ...peers])].filter((id) => id && id !== this.myId);
    this.isHost = !!hosting;
    this.hostId = this.isHost ? this.myId : hostId;
    this._watch.hostId = this.hostId;
    for (const id of ids) {
      this._peers.add(id);
      this._watch.addPeer(id, now);
      this._away.set(id, now + RESUME_MS);
    }
    this._dispatch('role', { role: this.isHost ? 'host' : 'joiner' });
    if (!ids.length) return;
    this._resume = { ids, until: now + RESUME_MS, tries: new Map() };
    this._redial();
  }

  
  _redial() {
    const r = this._resume;
    if (!r) return;
    const now = this._now();
    if (now >= r.until) {
      this._resume = null;
      
      if (!this.connections.size && !this.isHost) {
        this._away.clear();
        this._watch.hostId = null;
        this._dispatch('join-failed', { hostId: this.hostId, stage: 'resume', reason: 'The room has closed.' });
      }
      return;
    }
    for (const id of r.ids) {
      if (this.connections.has(id) || !this._away.has(id)) continue;
      const tried = r.tries.get(id);
      if (tried && !tried.failed && now - tried.at < REDIAL_MS) continue;
      const conn = this.peer.connect(id, { reliable: true });
      if (!conn) continue; 
      r.tries.set(id, { conn, at: now, failed: false });
      this._wireConnection(conn);
      if (tried) try { tried.conn.close(); } catch {  }
    }
  }

  
  
  
  _onIncoming(conn) {
    this._wireConnection(conn);
  }

  _wireConnection(conn) {
    let opened = false;
    
    
    const stale = () => {
      const now = this.connections.get(conn.peer);
      return now ? now !== conn : (opened || this._away.has(conn.peer));
    };
    conn.on('open', () => {
      opened = true;
      const back = this.connections.has(conn.peer) || this._away.has(conn.peer);
      this._away.delete(conn.peer);
      
      if (this._joinTimer) { clearTimeout(this._joinTimer); this._joinTimer = null; }
      this.connections.set(conn.peer, conn);
      this._peers.add(conn.peer);
      this._watch?.addPeer(conn.peer, this._now());
      this._dispatch('peer-joined', { id: conn.peer, back });
      if (this.graceMs && this.hostId) conn.send({ t: HOST_IS, id: this.hostId });
      
      if (this._forHost && conn.peer === this.hostId) {
        const { msg, until } = this._forHost;
        this._forHost = null;
        if (this._now() < until) conn.send(msg);
      }
      
      
      if (this.isHost && !this.star) {
        const existing = [...this._peers].filter(id => id !== conn.peer);
        conn.send({ t: 'peer-list', peers: existing });
      }
    });
    conn.on('data', (msg) => this._onData(conn.peer, msg));
    conn.on('close', () => this._onConnectionGone(conn.peer, 'closed', stale));
    conn.on('error', (err) => {
      if (stale()) return;
      this._dispatch('error', { message: `conn ${conn.peer}: ${err}` });
      
      
      
      
      
      
      this._onConnectionGone(conn.peer, 'error', stale);
    });
  }

  
  _holdPlace(id) {
    if (!this.graceMs || !this.connections.has(id)) return false;
    this.connections.delete(id);
    this._away.set(id, this._now() + this.graceMs);
    this._dispatch('peer-away', { id });
    return true;
  }

  
  _forgiveOwnSleep() {
    const slept = this._now() - this._polledAt - HOST_HEARTBEAT_MS;
    this._polledAt = this._now();
    if (slept > HOST_HEARTBEAT_MS) this._watch?.forgive(slept);
  }

  
  
  _tendAway() {
    this._redial();
    for (const [id, until] of [...this._away]) {
      if (this._now() < until) this._watch?.see(id, this._now());
      else this._onConnectionGone(id, 'timeout');
    }
  }

  
  _followHost(fromId, id) {
    if (!this.graceMs || typeof id !== 'string' || !id || id === this.hostId) return;
    if (id === this.myId || (fromId !== this.hostId && !this._resume)) return;
    const previousHost = this.hostId;
    this._peers.add(id);
    this._watch.hostId = id;
    this._watch.addPeer(id, this._now());
    this._applyHostChange({ hostId: id, iAmHost: false, previousHost, reason: 'redirect' });
    if (!this.connections.has(id) && !this._resume?.ids.includes(id)) {
      this._wireConnection(this.peer.connect(id, { reliable: true }));
    }
  }

  
  
  
  
  
  _onConnectionGone(id, reason, stale = null) {
    if (stale && (stale() || this._holdPlace(id))) return;
    this._forget(id);
    
    
    
    
    const change = this._watch?.removePeer(id, this._now(), reason);
    if (change) this._applyHostChange(change);
  }

  
  _forget(id) {
    this._away.delete(id);
    const known = this.connections.has(id) || this._peers.has(id);
    this.connections.delete(id);
    this._peers.delete(id);
    if (known) this._dispatch('peer-left', { id });
  }

  _onData(fromId, msg) {
    
    
    
    this._watch?.see(fromId, this._now());
    if (msg && msg.t === HEARTBEAT) return;
    if (msg && msg.t === HOST_IS) { this._followHost(fromId, msg.id); return; }
    if (msg && msg.t === BYE) {
      if (msg.soft && this._holdPlace(fromId)) return;
      this._onConnectionGone(fromId, 'left');
      return;
    }
    if (msg && msg.t === 'peer-list') {
      
      for (const pid of msg.peers) {
        if (pid === this.myId) continue;
        
        
        
        
        
        this._peers.add(pid);
        this._watch?.addPeer(pid, this._now());
        if (this.connections.has(pid)) continue;
        const c = this.peer.connect(pid, { reliable: true });
        this._wireConnection(c);
      }
      return;
    }
    this._dispatch('message', { from: fromId, message: msg });
  }

  broadcast(msg) {
    for (const conn of this.connections.values()) {
      try { conn.send(msg); } catch {  }
    }
  }

  




  tellHost(msg) {
    this._forHost = null;
    if (this.graceMs && !this.isHost && !this.connections.has(this.hostId)) {
      this._forHost = { msg, until: this._now() + TELL_HOST_MS };
      return;
    }
    this.broadcast(msg);
  }

  send(peerId, msg) {
    const c = this.connections.get(peerId);
    if (c) try { c.send(msg); } catch {  }
  }

  

  _now() {
    return (typeof performance !== 'undefined' && performance.now)
      ? performance.now() : Date.now();
  }

  _startHostWatch() {
    if (this._watch) return;
    this._watch = new HostWatch({
      self: this.myId, hostId: this.hostId, timeoutMs: this.hostTimeoutMs,
    });
    this._heartbeatTimer = setInterval(() => {
      
      
      
      
      this.broadcast({ t: HEARTBEAT });
    }, HOST_HEARTBEAT_MS);
    this._polledAt = this._now();
    this._pollTimer = setInterval(() => {
      this._forgiveOwnSleep();
      this._tendAway();
      const change = this._watch?.poll(this._now());
      if (change) {
        
        
        if (change.previousHost) this._forget(change.previousHost);
        this._applyHostChange(change);
      }
      for (const id of this._watch?.silentPeers(this._now(), PEER_TIMEOUT_MS, [...this.connections.keys()]) ?? []) {
        
        
        const conn = this.connections.get(id);
        this._onConnectionGone(id, 'timeout');
        try { conn?.close(); } catch {  }
      }
    }, HOST_HEARTBEAT_MS);
  }

  _applyHostChange(change) {
    this._forHost = null;
    this.hostId = change.hostId;
    this.isHost = !!change.iAmHost;
    this._dispatch('host-changed', {
      hostId: change.hostId,
      iAmHost: !!change.iAmHost,
      previousHost: change.previousHost,
      reason: change.reason,
    });
  }

  
  
  
  destroy() {
    if (this._destroyed) return;
    this.broadcast({ t: BYE });
    this._destroyed = true;
    clearInterval(this._heartbeatTimer);
    clearInterval(this._pollTimer);
    this._heartbeatTimer = null;
    this._pollTimer = null;
    if (this._joinTimer) { clearTimeout(this._joinTimer); this._joinTimer = null; }
    clearTimeout(this._brokerTimer);
    globalThis.removeEventListener?.('pagehide', this._onPageHide);
    setTimeout(() => { try { this.peer.destroy(); } catch {  } }, BYE_FLUSH_MS);
  }

  _dispatch(type, detail) {
    if (this._destroyed) return;
    this.dispatchEvent(new CustomEvent(type, { detail }));
  }
}
