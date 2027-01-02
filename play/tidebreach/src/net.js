




import { PeerMesh } from '../../../web-engine/net/peerMesh.js';
import { stickyRoomCode } from '../../../web-engine/net/stickyRoomCode.js';
import { GAME_PREFIX, roomCode, normaliseCode, gameOfCode, codeGameName } from '../../../web-engine/words/coop.js';
import { createMeshTransport } from '../../../web-engine/rts/net/meshTransport.js';
import { ROOM, openRoom, admit, dismiss, chooseField, deployment, readRoom, readDeployment } from './room.js';

const PREFIX = GAME_PREFIX.tidebreach;
const FRESH_TRIES = 5;

export const OLD_INVITE = 'Hoofrise is now Tidebreach, and that room has closed. Tap With friends to open a new one.';
export const isOldInvite = (code) => /^fup-/i.test(String(code ?? '').trim());
const sticky = stickyRoomCode(PREFIX);

export const forgetRoomCode = () => sticky.forget();
export const canPlayTogether = () => !!globalThis.window?.Peer && typeof RTCPeerConnection !== 'undefined';



function battleWire(mesh) {
  const wire = createMeshTransport(mesh);
  let now = 0; let hear = null; let early = [];
  wire.onMessage((msg) => {
    if (msg.b === now && hear) hear(msg);
    else if (msg.b > now || (msg.b === now && !hear)) { early.push(msg); if (early.length > 4000) early.shift(); }
  });
  return {
    of(battle) {
      now = battle; hear = null;
      return {
        broadcast: (msg) => { if (now === battle) wire.broadcast({ ...msg, b: battle }); },
        onMessage(fn) { hear = fn; const list = early; early = []; for (const m of list) if (m.b === battle) fn(m); else if (m.b > battle) early.push(m); },
      };
    },
    close: () => wire.close(),
  };
}









export function createNet({ squad, force = () => '', onRoom, onStart, onLost }) {
  let mesh = null; let wire = null; let room = null; let me = null; let hosting = false; let status = ''; let joinedTo = null; let current = 0; let busy = false;
  const gave = new Set(); 
  let seats = [];
  const say = (s) => { status = s; onRoom(); };
  const post = (v, more) => mesh?.broadcast({ k: ROOM, v, ...more });
  const publish = () => { if (hosting && room) { post('room', { room }); onRoom(); } };

  function begin(raw) {
    const d = readDeployment(raw);
    if (!d || d.battle <= current) return;
    const seat = d.seats.findIndex((s) => s.id === me);
    current = d.battle;
    room.fighting = true; room.battle = d.battle;
    if (seat < 0 || busy) { onRoom(); return; } 
    busy = true;
    seats = d.seats.map((s) => s.id); gave.clear();
    onStart({ seed: d.seed, province: d.province, foe: d.foe, field: d.field, force: d.force, from: d.from, squads: d.seats.map((s) => s.squad), seat, peers: seats.map((_, i) => i), transport: wire.of(d.battle), hosting });
  }

  function hear(from, msg) {
    if (msg?.k !== ROOM) return;
    if (msg.v === 'hello' && hosting && room) {
      if (admit(room, from, msg.squad)) publish(); else mesh.send(from, { k: ROOM, v: 'full' });
    } else if (msg.v === 'full' && from === room?.hostId) say('Five commanders are in this room already.');
    else if (msg.v === 'gone' && seats[msg.seat] === me && msg.b === current && !gave.has(seats.indexOf(from))) { current += 0.5; onLost(); } 
    else if (hosting) return;
    else if (msg.v === 'room' && (!room || from === room.hostId)) { const r = readRoom(msg.room); if (r && r.hostId === from) { room = r; status = ''; onRoom(); } }
    else if (msg.v === 'go' && from === room?.hostId) begin(msg.go);
  }

  function open(mine) {
    mesh = mine; wire = battleWire(mine);
    const on = (ev, fn) => mine.addEventListener(ev, (e) => { if (mesh === mine) fn(e.detail ?? {}); });
    on('message', (d) => hear(d.from, d.message));
    on('peer-left', ({ id }) => { if (room) { dismiss(room, id); if (hosting) publish(); else onRoom(); } });
    on('host-changed', ({ iAmHost, hostId }) => {
      hosting = !!iAmHost;
      if (!room) return;
      room.hostId = hostId;
      if (hosting) chooseField(room, room.field, force(room.field)); 
      if (hosting && !busy) room.fighting = false;
      publish(); onRoom();
    });
    on('join-failed', ({ reason }) => { api.leave(); say(reason ? `Could not join: ${reason}` : 'Nobody answered. Check the code.'); });
    on('error', ({ message = '' }) => {
      if (/peer-unavailable/.test(message) && !room) { api.leave(); say('Nobody has that room open.'); return; }
      if (!/unavailable-id/.test(message)) say('The connection has trouble. Trying again.');
    });
  }

  const api = {
    get state() { return { room, me, hosting, status, active: !!mesh, joining: !!mesh && !room }; },
    host(attempt = 0) {
      if (mesh) return;
      if (!canPlayTogether()) { say('This browser cannot open a room.'); return; }
      const hint = sticky.hint(attempt, () => roomCode(Math.random, PREFIX), FRESH_TRIES);
      const mine = new PeerMesh(hint ? { hostIdHint: hint } : {});
      open(mine);
      hosting = true;
      mine.addEventListener('error', (e) => {
        if (mesh !== mine || room || !/unavailable-id/.test(e.detail?.message ?? '')) return;
        try { mine.destroy(); } catch {  }
        mesh = null;
        sticky.retry(attempt, () => api.host(attempt + 1));
      });
      mine.addEventListener('open', (e) => { if (mesh !== mine || room) return; me = e.detail.id; mine.host(); room = openRoom(me, squad()); chooseField(room, room.field, force(room.field)); status = ''; onRoom(); });
      say('Opening the room');
    },
    join(typed) {
      const code = normaliseCode(typed, PREFIX);
      if (!code && gameOfCode(typed) === 'uprising') { say(OLD_INVITE); return; }
      if (!code) { const other = gameOfCode(typed); say(other && GAME_PREFIX[other] !== PREFIX ? `That code is for ${codeGameName(other)}.` : 'That code is not complete.'); return; }
      if (code === me) return;
      api.leave();
      if (!canPlayTogether()) { say('This browser cannot join a room.'); return; }
      const mine = new PeerMesh({});
      open(mine);
      joinedTo = code;
      const hello = () => { if (mesh === mine) mine.broadcast({ k: ROOM, v: 'hello', squad: squad() }); };
      mine.addEventListener('open', (e) => { me = e.detail.id; mine.connectTo(joinedTo); }, { once: true });
      mine.addEventListener('peer-joined', hello);
      say('Joining');
    },
    
    choose(field) { if (hosting && room) { chooseField(room, field, force(field)); publish(); } },
    
    deploy(plan) {
      if (!hosting || !room || room.fighting) return;
      admit(room, me, squad()); chooseField(room, room.field, force(room.field));
      const go = deployment(room, plan);
      post('go', { go });
      publish();
      begin(go);
    },
    
    finished() {
      busy = false;
      if (!room) return;
      wire.of(Math.floor(current) + 0.5); 
      if (hosting) { room.fighting = false; admit(room, me, squad()); chooseField(room, room.field, force(room.field)); publish(); } else post('hello', { squad: squad() });
    },
    
    dropped(seat) { gave.add(seat); post('gone', { seat, b: current }); },
    newCode() { forgetRoomCode(); api.leave(); api.host(); },
    leave() {
      sticky.cancel();
      wire?.close();
      const old = mesh;
      mesh = null; wire = null; room = null; me = null; hosting = false; status = ''; current = 0; seats = []; busy = false;
      try { old?.destroy(); } catch {  }
      onRoom();
    },
  };
  return api;
}
