

import * as THREE from 'three';
import { SOWN_LASTS } from '../sim/social.js';
import { LEAVES, MOST_LEAVES } from '../sim/species.js';
import { dark } from '../sim/hours.js';
import { QUEEN, roomFill } from '../sim/colony.js';
import { queenNow } from '../sim/founding.js';
import { crumbDepth, crumbsIn, raining } from '../sim/year.js';
import { paleness } from '../keeper.js';
import { biteSpots, heightAt, nextBite, rims, widthAt } from './leafBites.js';
import { clearFor, passer } from './before.js';
import { bothShot, dropSpot, footing, FOV, GLASS, groundAt, holeAt, leafYaw, nearBig, overHeap, pose, project, rideShot, steady, tankBox, under } from './layout.js';
import { OUT, stepOn, stoop } from './legs.js';
import { HOW, leftOf, standing } from './manners.js';
import { JAWS } from './models.js';
import { AntPool, BIT, Bits, HEAPED, leafColour, leafInside, motes, pieceMesh, PIECE_TOP, ringMesh, room } from './standins.js';
import { orangePieces } from './orangePiece.js';
import { cover } from './pictures.js';
import { moonOnStage, NightRoom } from './nightRoom.js';
import { Torch } from './torch.js';
import { holds, lift, SISTER, stand, Wings } from './year.js';
import { Earth } from './trouble.js';
import { send } from './cost.js';
import { LeafLot } from './leafLot.js';
import { wearOf } from './leafWear.js';
import { withered } from '../sim/clean.js';
import { cuttings, LeafHeap, MOST_CUTTINGS } from './heaps.js';
import { LARDER } from '../sim/stores.js';
import { createSharp, frameTook } from './sharp.js';
import { CLEAR, coneFor, fade, HomeStandin, inCone, Places } from './homeStandin.js';

const SMALL = 26; 
const HELD = 40 + MOST_CUTTINGS; 
const SHOWN = 5, CLOSE = 0.65; 
const round = ({ p, at, size }) => { const [a, b, c] = at?.u ?? [0, 1, 0], k = 0.4 * size; return { x: p.x + a * k, y: p.y + b * k, z: p.z + c * k, size: 0.9 * size + 0.5 }; }; 
const MARK = 24; 
const HOP = 0.45, HIGH = 0.9; 
const MOST = 640; 
const UP = new THREE.Vector3(0, 1, 0), FLAT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
const V3 = (a) => new THREE.Vector3(...a);
const spots = {}, spotsOf = (kind) => (spots[kind] ??= biteSpots(LEAVES[kind].pieces, leafInside(kind))); 
const s_ = (n) => { const v = Math.sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); }; 
const lerpAngle = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;



const toward = (p) => [Math.max(-1.1, Math.min(1.1, Math.atan2(-p.z, p.x - 0.33))), Math.max(-0.7, Math.min(0.5, Math.atan2(p.y - 0.42, Math.max(0.35, Math.hypot(p.x - 0.33, p.z)))))];
const HOLD = [0.88, 0.37], TILT = -0.12; 
const MOON = 14; 
const FUNGUS = new THREE.Color('#e3d3a4'); 
const CLODS = 3, LUMPS = 17; 
const LOAD = { earth: 0.25, waste: 0.22, tuft: 0.21, bit: 0.19, pebble: 0.23 };
const placeOf = (a) => `${a.zone}${a.leaf || ''}${a.path && a.onPath ? 'p' : ''}`;


const LEVEL = [0, 0, 0, 0]; 
const seenAs = () => ({ zone: '', caste: '', leaf: 0, side: 0, state: '', low: undefined, path: null, onPath: false, x: 0, y: 0, z: 0, nx: 0, ny: 0, tx: 0, ty: 0, k: 0, face: undefined, h: 0 });
function note(o, a) {
  o.zone = a.zone; o.caste = a.caste; o.leaf = a.leaf; o.side = a.side; o.state = a.state; o.low = a.low; o.path = a.path; o.onPath = a.onPath;
  o.x = a.x; o.y = a.y; o.z = a.z; o.nx = a.nx; o.ny = a.ny; o.tx = a.tx; o.ty = a.ty; o.k = a.k; o.face = a.face; o.h = a.h;
  return o;
}
const mix = (was, is, k) => (was === undefined || is === undefined ? is : was + (is - was) * k);

function blend(o, was, k) {
  o.x = mix(was.x, o.x, k); o.y = mix(was.y, o.y, k); o.z = mix(was.z, o.z, k); o.nx = mix(was.nx, o.nx, k); o.ny = mix(was.ny, o.ny, k);
  o.tx = mix(was.tx, o.tx, k); o.ty = mix(was.ty, o.ty, k); o.k = mix(was.k, o.k, k); o.face = mix(was.face, o.face, k); o.h = lerpAngle(was.h, o.h, k);
}


const paleOf = (t, born) => (born > 1 ? Math.max(0, Math.min(1, 3 - (t - born) / 30)) : 0);
export class Tank {
  constructor(canvas, { still = false, renderer = null } = {}) { 
    this.still = still;
    const r = this.renderer = renderer ?? new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
    r.shadowMap.enabled = true; r.shadowMap.autoUpdate = false;  r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.2;
    const s = this.scene = new THREE.Scene(); s.background = room(); this.nightRoom = new NightRoom(s, s.background);
    this.camera = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(FOV), 1, 1, 1200);

    this.sky = new THREE.HemisphereLight('#e6f1ff', '#a98256', 1.5); s.add(this.sky);
    const sun = this.sun = new THREE.DirectionalLight('#fff1d2', 2.6);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.shadow.radius = 5;
    s.add(sun, sun.target);
    this.lamp = new THREE.PointLight('#ffb45c', 60, 0, 1.6); s.add(this.lamp);
    this.cloth = 0; this.torch = new Torch(s); this.redOn = false; this.red = 0; 

    this.nest = new HomeStandin(s); this.places = new Places(s);
    this.pool = new AntPool(s, MOST);
    this.pieces = pieceMesh(s, MOST + HELD); this.leafHeap = new LeafHeap(); this.slices = null; 
    this.bits = new Bits(s, 1300); this.falls = []; this.wet = 0; 
    this.dust = motes(s, 60);
    this.target = ringMesh(s); 
    this.marker = ringMesh(s); 
    this.rings = Array.from({ length: 6 }, () => ({ mesh: ringMesh(s), t: 1 }));
    this.leaves = new Map(); this.rec = new Map(); this.lot = new LeafLot(s, MOST_LEAVES, spotsOf);
    this.t = 0; this.fills = {}; this.now = seenAs(); this.leafOf = new Map();
    this.mix = new THREE.Color(); this.orbit = null; this.sunAt = new THREE.Vector3(16, 30, 40);
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.w = new THREE.Vector3(); this.c = new THREE.Color();
  }

  resize(w, h, dpr) {
    this.w_ = w; this.h_ = h;
    const most = Math.min(dpr, 2); if (this.sharp?.most !== most) this.sharp = createSharp(most);
    this.dots = this.sharp.dots; this.renderer.setPixelRatio(this.dots); this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    cover(this.scene.background, w, h, [0.3, 0.6]); 
  }

  
  took(seconds) { const dots = frameTook(this.sharp, seconds); if (dots) this.renderer.setPixelRatio(this.dots = dots); }

  
  before(colony) {
    for (const a of colony.ants) {
      const r = this.rec.get(a.id) ?? this.meet(a);
      r.place = placeOf(a); note(r.was, a);
    }
  }
  meet(a) {
    const r = { place: null, was: seenAs(), at: null, where: '', size: 1, away: false, gone: 0, phase: a.id * 1.3, q: new THREE.Quaternion(), p: new THREE.Vector3(), root: new THREE.Matrix4(), moving: 0, edge: 0, feet: LEVEL, born: this.t, ready: false };
    this.rec.set(a.id, r);
    return r;
  }

  
  sync(colony, k, dt) {
    this.glow(dt);
    const c = colony, t = this.t += dt;
    this.home = c.home;
    this.nest.update(c); this.nest.arrive(dt);
    this.fills = Object.fromEntries(c.rooms.map((id) => [id, c.home.room(id).kind === 'garden' && (!c.founding || roomFill(c, id) > 0) ? Math.max(0.0001, roomFill(c, id)) : 0])); 
    this.nest.grow(this.fills, paleness(c));
    this.nest.nursery(c.brood, c.species.stages, this.fills, t, this.still, c.ants, dt, (id) => { const r = this.rec.get(id); return r?.holds && !r.away ? r.holds : null; });
    this.nest.heap(c, dt);
    this.nest.weather(dt);
    if (!this.still) this.nest.breathe(t);
    this.drawLeaves(c, dt);
    
    this.owed = (this.owed ?? 0) + dt; if (!this.calm || !this.waited) { this.drawAnts(c, k, this.owed); this.owed = 0; }
    this.dust.visible = !this.still;
    if (!this.still) { this.dust.position.x = (this.orbit?.x ?? 0) + Math.sin(t * 0.05) * 2; this.dust.position.y = Math.sin(t * 0.09) * 0.6; }
    for (const r of this.rings) if (r.t < 1) {
      r.t = Math.min(1, r.t + dt / 0.7);
      r.mesh.visible = r.t < 1; r.mesh.scale.setScalar(r.size * (0.3 + r.t)); r.mesh.material.opacity = 1 - r.t;
    }
  }

  
  mark(at, size, dt) {
    const m = this.marker;
    if (!at || !this.view) { const b = m.userData.born = Math.max(0, (m.userData.born || 0) - dt / 0.35); m.material.opacity = 0.85 * b; m.visible = b > 0; return; }
    const born = m.userData.born = Math.min(1, (m.userData.born || 0) + dt / 0.35), px = Math.abs(this.onScreen(at.x, at.y + 1, at.z).y - this.onScreen(at.x, at.y, at.z).y) || 1;
    m.visible = true; m.position.set(at.x, at.y, at.z); m.quaternion.copy(this.camera.quaternion).multiply(FLAT);
    m.scale.setScalar(Math.max(size, MARK / px) * (this.still ? 1 : 1.6 - 0.6 * born + Math.sin(this.t * 4) * 0.05)); m.material.opacity = 0.85 * born;
  }

  

  whichOne(id, asked) {
    const r = this.rec.get(id), at = this.rode?.id === id && this.find(id);
    return at && (asked || this.rode.t < SHOWN || r.crowd > 0) ? { ...at, size: 1.05 * r.size + 0.15 } : null;
  }

  drawAnts(c, k, dt) {
    const pool = this.pool, castes = c.species.castes, ease = 1 - Math.exp(-dt * 11);
    pool.begin(); this.bits.begin();
    let pieces = 0, slices = 0;
    const piece = (kind, m, gone = 0) => {
      if (kind === 'orange') { const o = this.slices ??= orangePieces(this.scene, MOST + HELD); o.gone.array[slices] = gone; o.setMatrixAt(slices++, m); return; }
      this.pieces.gone.array[pieces] = gone; this.pieces.setMatrixAt(pieces, m); this.pieces.setColorAt(pieces++, this.c.set(leafColour(kind)));
    };
    this.leafOf.clear(); for (const l of c.leaves) this.leafOf.set(l.id, l);
    const see = { home: c.home, fills: this.fills, leaf: (id) => this.leafOf.get(id), tops: (id) => this.leaves.get(id)?.tops };
    const seat = queenNow(c), Q = this.queenRec ??= { p: new THREE.Vector3(), q: new THREE.Quaternion(), ready: false }; 
    if (!seat) { this.queen = null; Q.ready = false; } else { const throne = pose(seat, see); this.root(throne, QUEEN, Q, Q.ready ? ease : 1); Q.ready = true; this.queen = { p: throne.p, size: QUEEN }; }
    const fed = c.ants.some((a) => a.act?.kind === 'queen' || a.act?.kind === 'serve'), meal = c.ants.find((a) => a.act?.kind === 'serve' && a.act.t < a.act.span * 0.88), T = this.table ??= { bow: 0, turn: 0 }, soon = 1 - Math.exp(-dt * 5);
    const [side, down] = meal && this.rec.get(meal.id)?.jaw ? toward(this.w.copy(this.rec.get(meal.id).jaw).applyMatrix4(this.m.copy(this.m2).invert())) : [0, 0]; 
    T.bow += ((meal ? 1 : 0) - T.bow) * soon; T.turn += (side - T.turn) * soon; T.nod = (T.nod ?? 0) + ((meal ? down : 0) - (T.nod ?? 0)) * soon;
    if (seat) pool.add(this.m2, seat.walks ? this.t * 9 : this.t * 0.6, { queen: true, moving: seat.walks ? 1 : this.still ? 0 : 0.12, head: 0.95, feel: [0.15 + Math.sin(this.t * (fed ? 6 : 1.4)) * 0.2, 0.15 + Math.sin(this.t * (fed ? 5.3 : 1.7) + 1) * 0.2], nod: Math.sin(this.t * 0.8) * 0.06 * (1 - T.bow) + T.nod + T.bow * Math.sin(this.t * 7) * 0.1, turn: Math.sin(this.t * 0.37) * 0.25 * (1 - T.bow) + T.turn });
    if (seat) this.queen.jaws = (this.queenJaws ??= new THREE.Vector3()).copy(JAWS).applyMatrix4(pool.skull);
    for (const p of c.home.litter ?? []) this.pebble(c, p);
    this.sisters(c);
    this.scraps(c, see, piece); this.larder(c, piece, dt); this.sown(c, see);
    const riders = [], alive = new Set();
    for (const a of c.ants) {
      alive.add(a.id);
      const r = this.rec.get(a.id) ?? this.meet(a);
      if (a.zone === 'leaf') { riders.push([a, r]); continue; }
      const now = note(this.now, a), size = castes[a.caste].scale, was = this.w.copy(r.p);
      if (r.place === placeOf(a)) blend(now, r.was, k);
      const at = pose(now, see);
      r.feeds = a.act?.brood ?? a.plan?.brood; r.where = a.zone === 'arena' ? 'arena' : a.path && a.onPath ? 'tunnel' : 'room'; r.leaf = a.leaf; r.leafUp = !!a.carry; r.at = at; r.size = size;
      if (r.ready && !this.inView(at.p)) { r.p.set(...at.p); r.away = true; r.load = null; continue; } 
      r.away = false;
      const grown = size * Math.min(1, 0.35 + (this.t - r.born) * 0.4);
      this.root(at, grown, r, r.ready ? ease : 1);
      const first = !r.ready, walked = r.ready ? was.distanceTo(r.p) : 0;
      r.ready = true;
      r.moving += ((walked > dt * 0.25 ? 1 : 0) - r.moving) * Math.min(1, dt * 9);
      r.edge += ((at.edge ?? 0) - r.edge) * Math.min(1, dt * 9);
      r.phase += stepOn(Math.min(walked, 0.6), size, r.edge);
      const way = r.where === 'tunnel' ? footing(a, see, this.stands(r), OUT, size) : LEVEL, soon = first ? 1 : Math.min(1, dt * 14);
      if (r.where === 'tunnel' || r.feet !== LEVEL) { r.feet = r.feet.map((v, i) => v + (way[i] - v) * soon); if (way === LEVEL && r.feet.every((v) => Math.abs(v) < 0.002)) r.feet = LEVEL; }
      const act = HOW[a.act?.kind], up = act?.({ t: this.t, s: a.id, done: 1 - a.act.t / a.act.span, y: 0, n: 0 }).rear ?? 0; r.rear = (r.rear ?? 0) + (up - (r.rear ?? 0)) * Math.min(1, dt * 7);
      const feet = Math.abs(r.rear) > 0.004 ? standing(r.feet, r.rear) : r.feet; if (feet !== r.feet) this.m2.multiply(this.m.makeRotationZ(r.rear));
      const lift = stoop(r.feet); this.w.setFromMatrixColumn(this.m2, 1).multiplyScalar(lift); for (const i of [0, 1, 2]) this.m2.elements[12 + i] += this.w.getComponent(i);
      if (r.hop < HOP) { r.hop += dt; if (r.hop > 0) this.m2.elements[13] += HIGH * Math.sin(Math.PI * Math.min(1, r.hop / HOP)); }
      r.root.copy(this.m2);
      const look = this.manner(c, a, r, see, dt);
      if (r.gone > 0.97) { r.high = a.carry ? (LEAVES[a.carry].size * 0.14 + 0.72) * PIECE_TOP : 1; r.load = null; continue; } 
      if (!pool.add(this.m2, r.phase, { ...look, feet, lift, gone: r.gone, moving: r.moving, edge: r.edge, blade: this.bladeOf(a), shade: 0.88 + (a.id % 7) * 0.045, pale: paleOf(this.t, r.born), soldier: a.caste === 'major', head: a.caste === 'major' ? 1.25 : a.caste === 'minim' ? 0.95 : 1.05 })) continue;
      if (r.gone < 0.5) this.jaws(c, a, r, see, size); else r.load = null;
      if (a.carry) {
        const g = LEAVES[a.carry].size * 0.14 + 0.72;
        this.m.makeRotationZ(TILT + Math.sin(r.phase * 0.5) * 0.05).scale(this.v.setScalar(g)).setPosition(...HOLD, 0); r.high = g * PIECE_TOP;
        this.m.premultiply(r.root);
        const other = a.act?.kind === 'pass' && this.rec.get(a.act.with);
        if (other?.ready && !other.away) { 
          const done = 1 - a.act.t / a.act.span, f = a.act.role === 'does' ? Math.min(0.5, Math.max(0, done - 0.15) * 1.43) : Math.max(0, 0.5 - Math.max(0, done - 0.5) * 1.43);
          this.v.set(...HOLD, 0).applyMatrix4(other.root); this.w.setFromMatrixPosition(this.m).lerp(this.v, f); this.m.setPosition(this.w);
        }
        piece(a.carry, this.m, r.gone);
      }
    }
    for (const [a, r] of riders) {
      const on = this.rec.get(a.on);
      if (!on?.ready || on.away) { if (on?.at) { r.at = on.at; r.where = on.where; r.p.copy(on.p); } continue; }
      const s = castes[a.caste].scale;
      this.m.makeScale(s, s, s).setPosition(HOLD[0] - Math.sin(TILT) * (on.high ?? 1), HOLD[1] + Math.cos(TILT) * (on.high ?? 1), 0).premultiply(on.root);
      r.root.copy(this.m); r.p.setFromMatrixPosition(this.m); r.q.copy(on.q); r.at = on.at; r.size = s; r.ready = true; r.moving = 0; r.where = on.where; r.gone = on.gone;
      if (r.gone < 0.97) pool.add(r.root, r.phase, { gone: r.gone, moving: 0, head: 1.05, turn: Math.sin(this.t * 1.3 + a.id) * 0.7, nod: 0.15, feel: [Math.sin(this.t * 3 + a.id) * 0.2, Math.sin(this.t * 2.6 + a.id * 2) * 0.2] });
    }
    this.plugs(c, dt); this.fall(dt);
    pool.end(); this.bits.end();
    this.pieces.count = pieces; send(this.pieces); if (this.slices) { this.slices.count = slices; this.slices.visible = slices > 0; send(this.slices); }
    if (this.rec.size > alive.size) for (const id of this.rec.keys()) if (!alive.has(id)) this.rec.delete(id);
  }
  
  manner(c, a, r, see, dt) {
    const t = this.t, s = a.id, act = a.act, idle = Math.sin(t * 1.1 + s * 2) * 0.16 * (1 - r.moving * 0.5);
    let nod = Math.sin(t * 1.7 + s) * 0.07, turn = idle, narrow = 0.15, reach = 0, grip = 0, dip = [Math.sin(t * 2.3 + s) * 0.16 + 0.1, Math.sin(t * 2.9 + s * 1.7) * 0.16 + 0.1], quick = 9;
    if (a.carry) { nod = 0.3; turn = 0; } else if (a.load) nod = 0.12;
    if (a.state === 'cut') { const b = Math.sin(t * 7 + s); nod = -0.2 + b * 0.12; turn = b * 0.3; reach = 1; grip = 1; quick = 30; }
    if (a.state === 'bite') { nod = 0.05 + Math.sin(t * 9 + s) * 0.24; turn = Math.sin(t * 5.3 + s) * 0.5; narrow = 0.8; reach = 0.55; quick = 30; }
    if (a.startle > 0) { nod = 0.45; turn = Math.sin(t * 16 + s) * 0.25; dip = [-0.5, -0.5]; quick = 30; }
    if (a.state === 'drink') { nod = -0.42 + Math.sin(t * 4 + s) * 0.05; turn = 0; narrow = 0.7; dip = [0.5, 0.5]; } 
    else if (a.why === 'thirst' && a.zone === 'arena' && r.moving < 0.4) { nod = -0.35; narrow = 0.8; dip = [0.25 + Math.sin(t * 9 + s) * 0.2, 0.25 - Math.sin(t * 9 + s) * 0.2]; } 
    else if (a.nap && a.state === 'work' && !act) { nod = -0.3; turn = 0; narrow = 0; dip = [0.75, 0.75]; quick = 3; } 
    const o = act?.with ? this.rec.get(act.with) : null, body = act?.kind === 'groom' && act.role === 'does';
    const goal = o?.ready ? this.w.set(0.62, body ? 0.5 : 0.42, 0).applyMatrix4(o.root) : act?.at ? this.spot(c, a, act, see) : null;
    const how = HOW[act?.kind];
    if (how) {
      const [y, n] = goal ? toward(goal.applyMatrix4(this.m.copy(r.root).invert())) : [0, 0], h = how({ t, s, done: 1 - act.t / act.span, y, n });
      ({ nod, turn, narrow, dip } = h); reach = h.reach ?? 0; grip = h.grip ?? 0; quick = h.quick ?? 14;
    } else if (goal) {
      const [y, n] = toward(goal.applyMatrix4(this.m.copy(r.root).invert()));
      turn = a.carry ? y * 0.4 : y; nod = a.carry ? 0.3 : n;
      const tap = (k, amp) => 0.25 + Math.sin(t * k + s) * amp;
      if (act.kind === 'greet' || act.kind === 'feel' || act.kind === 'pass') { narrow = 0.9; dip = [tap(15, 0.32), 0.25 - Math.sin(t * 15 + s) * 0.32]; reach = act.kind === 'pass' ? 0.5 : 0; }
      else if (act.kind === 'groom' && act.role === 'has') { nod = 0.28; turn *= 0.35; narrow = 0; dip = [0.75, 0.75]; } 
      else if (act.kind === 'groom' || act.kind === 'queen') { narrow = 0.8; reach = 0.45; nod += Math.sin(t * 8 + s) * 0.16; turn += Math.sin(t * 2.1 + s) * 0.3; dip = [tap(9, 0.15), tap(8, 0.15)]; }
      else if (act.kind === 'clip') { narrow = 0.7; reach = 0.7; grip = 1; nod = -0.3 + Math.sin(t * 9 + s) * 0.14; }
      else { nod = -0.35 + Math.sin(t * 5 + s) * 0.1; narrow = 0.7; } 
      quick = Math.max(quick, 14);
    } else if (act?.kind === 'clean') { 
      const left = Math.sin(t * 1.9 + s) > 0; reach = 1; narrow = 0.75; nod = -0.3; turn = left ? 0.3 : -0.3; dip = left ? [0.2, 1 + Math.sin(t * 7) * 0.2] : [1 + Math.sin(t * 7) * 0.2, 0.2];
    } else if (act) { nod = -0.4 + Math.sin(t * 6 + s) * 0.14; narrow = 0.6; reach = act.kind === 'pluck' || act.kind === 'plant' ? 0.6 : 0; } 
    const h = r.held ??= { nod, turn, narrow, reach, grip, feel: dip.slice() }, k = 1 - Math.exp(-dt * quick);
    h.nod += (nod - h.nod) * k; h.turn += (turn - h.turn) * k; h.narrow += (narrow - h.narrow) * k; h.reach += (reach - h.reach) * k; h.grip += (grip - h.grip) * k; h.rub = t * 1.4 + s * 0.37;
    for (const i of [0, 1]) h.feel[i] += (dip[i] - h.feel[i]) * Math.min(1, k * 2);
    return h;
  }
  
  spot(c, a, act, see) {
    if (act.kind === 'serve') return this.w.copy(this.queenJaws);
    const { x, z } = act.at, p = a.zone === 'arena' ? [x, groundAt(c.home, x, z), z] : pose({ zone: 'nest', x, y: c.home.room(a.room)?.y ?? a.y, z, nx: 0, ny: 1, h: 0 }, see).p;
    return this.w.set(p[0], p[1] + (act.kind === 'queen' ? 0.7 : 0.12), p[2]);
  }
  
  jaws(c, a, r, see, size) {
    r.holds = a.load === 'baby' ? (r.holds ?? new THREE.Vector3()).copy(JAWS).applyMatrix4(this.pool.skull) : null; if (r.holds) { r.load = null; return; } 
    const hex = a.load === 'bit' ? leafColour(a.bit) : BIT[a.load], at = this.v2 ??= new THREE.Vector3();
    if (a.load) {
      at.copy(JAWS).applyMatrix4(this.pool.skull); r.jaw = (r.jaw ?? new THREE.Vector3()).copy(at);
      const food = a.act?.kind === 'eat' || a.act?.kind === 'serve', left = food ? leftOf(a.act) : 1;
      if (a.act?.kind === 'serve') at.lerp(this.queenJaws, 0.55); 
      r.big = LOAD[a.load] * Math.sqrt(size) * Math.cbrt(left); if (HEAPED[a.load]) this.bits.heap(at, LOAD[a.load] * 1.15 * Math.sqrt(size), HEAPED[a.load], s_(a.id), left); else this.bits.add(at, r.big, hex, s_(a.id)); r.hex = hex; r.load = a.load;
    } else if (r.load) { if (r.big > 0.02) this.falls.push({ p: r.jaw.clone(), y: this.landing(c, a, r, see) + 0.1, v: 0, t: 0, size: r.big, hex: r.hex }); r.load = null; }
    if (a.act?.kind === 'weed') { 
      const done = 1 - a.act.t / a.act.span; at.copy(JAWS).applyMatrix4(this.pool.skull); at.y -= (1 - done) * 0.16 * size;
      this.bits.heap(at, LOAD.waste * Math.sqrt(size) * (0.9 + 0.35 * done), HEAPED.weed, s_(a.id));
    }
    if (a.state !== 'bite' && a.act?.kind !== 'clip') return;
    const dig = a.state === 'bite', n = dig ? 6 : 3;
    for (let i = 0; i < n; i++) {
      const u = this.t * (dig ? 1.25 : 1) + i / n + a.id * 0.37, f = u % 1, q = Math.floor(u) * 7 + i;
      at.set(1.15 + s_(q) * 0.25, 0.75 + s_(q + 0.3) * 0.5, (s_(q + 0.6) - 0.5) * 1.1).applyMatrix4(r.root);
      at.y -= f * f * 1.5 * size; at.z += (s_(q) - 0.5) * f * 0.8; at.y = Math.max(at.y, r.at.p[1] + 0.05);
      this.bits.add(at, (0.05 + s_(q + 0.8) * 0.085) * (f > 0.85 ? (1 - f) / 0.15 : 1), dig ? (i % 2 ? BIT.earth : BIT.dust) : '#9ccc5a', q);
    }
  }
  
  landing(c, a, r, see) {
    const { x, z } = r.jaw, room = r.where === 'room' && c.home.room(a.room);
    return r.where === 'arena' ? groundAt(c.home, x, z) : room ? pose({ zone: 'nest', x: Math.max(room.x - room.hw * 0.98, Math.min(room.x + room.hw * 0.98, x)), y: room.y, z, nx: 0, ny: 1, h: 0 }, see).p[1] : r.at.p[1];
  }
  
  plugs(c, dt) {
    const seen = this.plugged ??= new Map(), any = c.home.mouths.some((m) => crumbsIn(c, m.id) || seen.get(m.id));
    if (!any && !this.earth) return;
    (this.earth ??= new Earth(this.scene, CLODS * 80, LUMPS * 80)).begin(); 
    if (any) for (const m of c.home.mouths) {
      const n = crumbsIn(c, m.id), was = seen.get(m.id) ?? 0;
      if (!n && !was) continue;
      const now = this.still ? n : was + Math.max(-dt * 6, Math.min(dt * 6, n - was));
      seen.set(m.id, now);
      for (let i = 0; i < now; i++) {
        const here = Math.min(1, now - i);
        for (let k = 0; k < LUMPS; k++) { 
          const q = i * LUMPS + k, big = k < CLODS, across = big ? ((k + 0.3 + (i % 2) * 0.4) / CLODS) * 2 - 1 : s_(q + 0.2) * 2 - 1;
          this.earth.add(this.w.set(m.hole.x + across * (big ? 1.25 : 1.55) + (s_(q) - 0.5) * 0.3, 0.3 - crumbDepth(i) + (s_(q + 0.3) - 0.5) * 0.4, 0.2 + s_(q + 0.6) * 1.5), (big ? 0.34 + 0.16 * s_(q + 0.9) : 0.06 + 0.12 * s_(q + 0.9)) * here, q, !big);
        }
      }
    }
    this.earth.end();
  }
  
  sisters(c) {
    const all = c.flight?.all ?? [], { t } = this, w = this.wings;
    if (!w && !all.length) return;
    (w ?? (this.wings = new Wings(this.scene))).begin();
    for (const s of all) {
      if (s.phase === 'in') continue;
      const how = holds(s, this.still); this.root(stand(c, s), SISTER, null, 1); lift(this.m2, how.body);
      this.pool.add(this.m2, s.t * 9, { queen: true, moving: s.phase === 'out' ? 1 : 0, legs: how.legs, head: 0.95, feel: [0.15 + Math.sin(t * 2.2 + s.id) * 0.2, 0.15 + Math.sin(t * 2.7 + s.id) * 0.2], nod: Math.sin(t + s.id) * 0.08, turn: Math.sin(t * 0.6 + s.id * 2) * 0.25 });
      this.wings.add(this.m2, how.wings);
    }
    this.wings.end();
  }
  
  pebble(c, p) {
    const f = Math.min(1, p.t / 0.55), hop = p.t > 0.55 && p.t < 0.85 ? Math.sin(((p.t - 0.55) / 0.3) * Math.PI) * 0.5 : 0;
    const up = c.ants.find((a) => a.heaves === p.id && a.act?.kind === 'heave'), high = up ? Math.max(0, 0.6 - up.act.t / up.act.span) * 1.4 * c.species.castes[up.caste].scale * 0.7 : 0; 
    this.bits.add(this.w.set(p.x, groundAt(c.home, p.x, p.y) + p.size * 0.6 + (1 - f * f) * 7 + hop + high, p.y), p.size, BIT.pebble, p.id * 1.7);
  }
  
  fall(dt) {
    for (const f of this.falls) {
      if (f.rolls) { 
        f.t += dt; if (f.t < 0) continue;
        const d = f.from + f.far * (1 - (1 - Math.min(1, f.t / 1.5)) ** 2), x = f.x + Math.cos(f.ang) * d, z = Math.min(GLASS - 0.7, Math.sin(f.ang) * d); 
        this.bits.add(f.p.set(x, groundAt(this.home, x, z) + f.size * 0.5, z), f.size * Math.min(1, (2.4 - f.t) / 0.5), f.hex, d * 3 + f.ang);
        continue;
      }
      f.t += dt; f.v += 26 * dt; f.p.y = Math.max(f.y, f.p.y - f.v * dt);
      this.bits.add(f.p, f.size * Math.min(1, (2.4 - f.t) / 1.6), f.hex, f.size * 40);
    }
    if (this.falls.length) this.falls = this.falls.filter((f) => f.t < 2.4).slice(-80);
  }
  
  scraps(c, see, piece) {
    for (const s of c.scraps) {
      const { p } = pose({ zone: 'nest', x: s.x, y: c.home.room(s.room).y, z: s.z, nx: 0, ny: 1, h: s.h }, see);
      if (!this.inView(p)) continue;
      const g = (LEAVES[s.kind].size * 0.14 + 0.72) * Math.sqrt(s.left / s.of), low = Math.min(1, s.t / 3);
      this.q.setFromEuler(new THREE.Euler(-Math.PI / 2 + 0.22, 0, s.h, 'YXZ'));
      this.m.compose(this.w.set(p[0], p[1] + 0.16, p[2]), this.q, this.v.setScalar(g * low)).multiply(new THREE.Matrix4().makeTranslation(0, -0.65, 0));
      piece(s.kind, this.m);
    }
  }
  
  larder(c, piece, dt) {
    const r = c.home.room(LARDER), h = this.leafHeap.see(c, dt), all = cuttings(r);
    if (!h.kinds.length || !this.inView([all[0].x, r.y + 1, all[0].z])) return;
    this.turn ??= new THREE.Quaternion(); this.foot ??= new THREE.Matrix4().makeTranslation(0, -0.58, 0); this.lean ??= new THREE.Euler(0, 0, 0, 'YXZ');
    h.kinds.forEach((kind, i) => {
      const o = all[i], k = i === h.kinds.length - 1 ? Math.max(0.05, h.grown) : 1, down = Math.min(0.15 + o.out * 0.6, 0.12 + o.y * 0.8); 
      this.q.setFromEuler(this.lean.set(down * Math.sin(o.ang), 0, -down * Math.cos(o.ang))).multiply(this.turn.setFromEuler(this.lean.set(-Math.PI / 2, 0, i * 2.4)));
      this.m.compose(this.w.set(o.x, r.y + o.y, o.z), this.q, this.v.setScalar(o.k * 1.75 * k)).multiply(this.foot);
      piece(kind, this.m);
    });
  }
  
  sown(c, see) {
    for (const s of c.sown) {
      const { p } = pose({ zone: 'nest', x: s.x, y: c.home.room(s.room).y, z: s.z, nx: 0, ny: 1, h: 0 }, see);
      if (!this.inView(p)) continue;
      const age = SOWN_LASTS - s.t, white = Math.max(0, Math.min(1, (age - 8) / 30)), size = (0.17 + 0.13 * white) * Math.min(1, age * 2) * Math.min(1, s.t / 5);
      this.bits.add(this.w.set(p[0], p[1] + size * 0.5, p[2]), size, this.mix.set(leafColour(s.kind)).lerp(FUNGUS, white), s.x * 40);
    }
  }
  
  root({ p, f, u }, size, r, ease) {
    const F = V3(f), U = V3(u), S = new THREE.Vector3().crossVectors(F, U);
    this.q.setFromRotationMatrix(this.m.makeBasis(F, U, S));
    if (r) { r.q.slerp(this.q, ease); r.p.lerp(V3(p), Math.min(1, ease * 2.2)); }
    this.m2 = (this.m2 ?? new THREE.Matrix4()).compose(r ? r.p : V3(p), r ? r.q : this.q, this.v.setScalar(size));
  }

  
  stands(r) { return { p: r.p.toArray(), f: this.v.set(1, 0, 0).applyQuaternion(r.q).toArray(), u: this.w.set(0, 1, 0).applyQuaternion(r.q).toArray() }; }
  
  bladeOf(a) { const v = a.leaf && this.leaves.get(a.leaf); return v && v.drop >= 1 ? { x: v.mesh.position.x, y: v.mesh.position.y, z: v.mesh.position.z, yaw: v.yaw, lean: v.leans } : null; }

  drawLeaves(c, dt) {
    const seen = new Set(), climbed = new Set(); for (const a of c.ants) if (a.leaf) climbed.add(a.leaf);
    for (const l of c.leaves) {
      seen.add(l.id);
      let v = this.leaves.get(l.id);
      if (!v) this.leaves.set(l.id, v = { mesh: new THREE.Object3D(), whole: { value: 0 }, cuts: 0, high: heightAt(l.kind, 1), kind: l.kind, yaw: leafYaw(l), leans: l.lean ?? 0, onTwig: 'lean' in l, drop: this.t < 0.2 ? 1 : 0 });
      if (!v.gone && (climbed.has(l.id) || l.left < LEAVES[l.kind].pieces)) Object.assign(v, spotsOf(l.kind), { gone: new Set(), tops: null }); 
      const total = LEAVES[l.kind].pieces;
      if (v.gone && v.gone.size < total - l.left) {
        const cutter = c.ants.filter((a) => a.leaf === l.id && a.state === 'down').sort((a, b) => b.k - a.k)[0], side = cutter?.side ?? 1;
        while (v.gone.size < Math.min(total, total - l.left)) { const i = nextBite(v, v.gone, side); v.gone.add(i); v.cuts = (v.cuts | (1 << i)) >>> 0; }
      }
      if (v.gone && v.eaten !== v.gone.size) { v.eaten = v.gone.size; v.want = rims(l.kind, v.spots, v.gone, v.r); v.tops ??= v.want.map((q) => ({ ...q, w: q.w.slice() })); }
      const soft = Math.min(1, dt * 4);
      v.tops?.forEach((q, i) => { q.top += (v.want[i].top - q.top) * soft; q.w.forEach((x, j) => { q.w[j] += (v.want[i].w[j] - x) * soft; }); }); 
      v.drop = Math.min(1, v.drop + dt / 0.9);
      const f = 1 - v.drop; 
      v.mesh.position.set(l.x, groundAt(c.home, l.x, l.y) + f * f * 9, l.y);
      v.mesh.rotation.set(Math.cos(f * 7) * f * 0.4, v.yaw + f * 2, Math.sin(f * 9) * f * 0.5 - v.leans);
      const k = withered(l); 
      if (k !== v.dry) { v.dry = k; const w = wearOf(k); v.color = w.color; v.lean = w.lean; v.mesh.scale.set(w.wide, w.high, 1); }
      if (v.lean) { v.mesh.rotation.z += v.lean; v.mesh.rotation.x += v.lean * 0.3; } 
    }
    for (const id of this.leaves.keys()) if (!seen.has(id)) this.leaves.delete(id);
    this.lot.begin(); for (const v of this.leaves.values()) this.lot.add(v); this.lot.end();
  }

  
  

  daylight(hour = this.hour ?? 12) {
    this.hour = hour;
    const n = dark(hour), day = Math.max(0, Math.sin(((hour - 5.5) / 13.5) * Math.PI)), a = Math.max(-1, Math.min(1, ((hour - 12.5) / 7) * 0.9));
    const mix = (light, night) => (n ? light + (night - light) * n : light);
    this.sunAt.set(mix(a * 26, MOON), 30, 42); 
    this.sun.color.set('#ff9d57').lerp(this.c.set('#fff3da'), Math.min(1, day * 1.6)).lerp(this.c.set('#a9c2ff'), n);
    this.sun.intensity = mix(2.5 + 0.7 * day, 1.5);
    this.sky.color.set('#eef4ff').lerp(this.c.set('#a3b8f0'), n); this.sky.intensity = mix(1.6 + 0.4 * day, 1.6);
    this.lamp.intensity = mix(25, 80);
    const room = 0.85 + 0.2 * day; this.scene.backgroundIntensity = room; this.nightRoom.set(n, room, this.cloth, this.wet);
    if (this.wet) { this.sun.intensity *= 1 - 0.3 * this.wet; this.sun.color.lerp(this.c.set('#dbe8ff'), 0.6 * this.wet); this.sky.color.lerp(this.c.set('#cfe0fb'), 0.6 * this.wet); this.sky.intensity *= 1 + 0.12 * this.wet; } 
  }
  
  rain(c, dt) {
    const want = raining(c) ? 1 : 0, was = this.wet;
    if (!this.still) this.nightRoom.mesh.material.uniforms.time.value += dt;
    if (was === want) return;
    this.wet = this.still ? want : Math.max(0, Math.min(1, was + Math.sign(want - was) * dt / 3)); this.daylight();
  }
  
  glow(dt) {
    const want = this.redOn ? 1 : 0;
    const close = Math.max(0, Math.min(1, (this.cm() - 22) / 18)), was = this.red; 
    if (was !== want) this.red = this.still ? want : Math.max(0, Math.min(1, was + Math.sign(want - was) * dt * 2));
    if (was || this.red) this.pool.glow(this.red * (1 - 0.92 * close));
    this.torch.draw(this.red, this.w_ ?? 1, this.h_ ?? 1, this.dots ?? 1, dt, this.still, moonOnStage(this.scene.background), close);
  }

  
  lens(inset) { return { w: this.w_, h: this.h_, inset }; }
  ride(ant, yaw, close = false) {
    const r = this.rec.get(ant.id);
    if (!r?.at) return null;
    const size = r.size ?? 1, shot = { ...rideShot(r.at, size, r.where, yaw, this.lens()), id: ant.id, with: ant.act?.with ?? ant.on };
    if (r.where === 'arena') Object.assign(shot, overHeap(this.home, r.at, size, shot));
    const mate = ant.act?.with && this.rec.get(ant.act.with), o = ['queen', 'serve'].includes(ant.act?.kind) || ant.plan?.kind === 'serve' ? this.queen : mate?.at ? { p: mate.at.p, size: mate.size ?? 1 } : null;
    if (o && Math.hypot(...o.p.map((v, i) => v - r.at.p[i])) < 5) return bothShot(shot, r.at, size, o, o.size, this.lens());
    const q = this.queen, near = q && r.where !== 'arena' ? nearBig(r.at.p, q.p) : 0; 
    if (near) { const both = bothShot(shot, r.at, size, q, q.size, this.lens()); for (const p of ['x', 'y', 'z', 'dist']) shot[p] += (both[p] - shot[p]) * near; if (near > 0.5) return shot; }
    if (close) { const [x, y, z] = r.at.f, k = 0.6 * size; Object.assign(shot, { x: shot.x + x * k, y: shot.y + y * k, z: shot.z + z * k, dist: shot.dist * 0.62 }); } 
    return shot;
  }
  
  thinLeaf(v, may, dt) {
    if (!may && !v.whole.value) return;
    v.mesh.updateMatrixWorld();
    const hit = may && [0, 0.2, 0.4, 0.6, 0.8, 1].some((k) => [-0.8, 0, 0.8].some((s) => inCone(this.v.set(s * widthAt(v.kind, k * v.high), k * v.high, 0).applyMatrix4(v.mesh.matrixWorld), this.camera.position, CLEAR.at.value, coneFor(v))));
    fade({ whole: v.whole, all: [] }, hit, dt); 
  }
  


  passers(shot, lens, dt) {
    const mine = shot.id ?? shot.seen, her = mine && this.rec.get(mine), at = (r) => ({ p: r.p.toArray(), f: r.at.f, u: r.at.u, size: r.size });
    if (!this.rode || this.rode.id !== shot.id) this.rode = { id: shot.id, t: 0 }; else this.rode.t += dt;
    if (her) her.crowd = Math.max(0, (her.crowd ?? 0) - dt);
    for (const [id, r] of this.rec) {
      if (her?.at && r !== her && r.ready && !r.away && r.at !== her.at && r.gone < 0.5 && Math.abs(r.p.z - her.p.z) < 9 && Math.hypot(r.p.x - her.p.x, r.p.y - her.p.y) < CLOSE * (r.size + her.size)) her.crowd = 1.5; 
      const near = her?.at && r !== her && r.at && r.at !== her.at && id !== shot.with && r.p.distanceTo(her.p) < 9;
      if (near) passer(r, { ...at(r), leaf: r.leafUp }, at(her), lens, dt); else r.going = false;
      if (r.going || r.gone) { r.gone += ((r.going ? 1 : 0) - r.gone) * Math.min(1, dt * 9); if (!r.going && r.gone < 0.02) r.gone = 0; }
    }
    this.nest.clearBabies(her?.at ? at(her) : null, lens, her?.feeds, dt);
  }
  aim(shot, dt, speed) {
    if (!shot) return;
    const beside = shot.id && this.rec.get(shot.id), her = beside || (shot.with && this.rec.get(shot.with)), open = clearFor(beside, her);
    const mid = open ?? (beside?.at && beside); if (mid) CLEAR.at.value.set(mid.p.x, mid.p.y + 0.5 * mid.size, mid.p.z, mid.where === 'arena' ? mid.p.y + 0.12 : Math.min(mid.p.y + 0.12, -0.1)); 
    CLEAR.size.value += ((open ? 2.6 * Math.max(0.7, open.size) : 0) - CLEAR.size.value) * Math.min(1, dt * 6); if (CLEAR.size.value < 0.05 && !open) CLEAR.size.value = 0;
    this.nest.thinWhole(this.camera.position, !!open, dt);
    const stands = (r) => ({ p: r.p.toArray(), f: r.at.f, u: r.at.u, size: r.size });
    const [lx, ly, lz] = steady(shot, tankBox(this.home)).p; 
    this.passers(shot, [lx, ly, lz], dt);
    this.nest.clearRoots({ x: lx, y: ly, z: lz }, her?.at ? stands(her) : null, dt, her?.at ? [...this.rec.values()].filter((r) => r !== her && r.where === 'tunnel' && r.at && r.p.distanceTo(her.p) < 14).map(stands) : []); 
    for (const [id, v] of this.leaves) this.thinLeaf(v, !!open && open.leaf !== id, dt); 
    
    const out = (open ?? beside)?.where === 'arena', cut = !out ? 1 : shot.behind ? 0.6 : 0; 
    this.cut = (this.cut ?? 1) + (cut - (this.cut ?? 1)) * Math.min(1, dt * 6);
    CLEAR.ground.value = this.cut < 0.05 ? 0 : CLEAR.size.value * this.cut;
    CLEAR.hole.value = 1 - Math.min(1, CLEAR.ground.value / 1.5); 
    const o = this.orbit, k = o && !this.still ? 1 - Math.exp(-dt * speed) : 1;
    if (!o) this.orbit = { ...shot };
    else {
      const along = (shot.id && o.id === shot.id) || (shot.with && o.with === shot.with); 
      for (const p of ['x', 'y', 'z']) { if (along) o[p] += shot[p] - this.last[p]; o[p] += (shot[p] - o[p]) * k; }
      for (const p of ['yaw', 'tilt']) o[p] += (shot[p] - o[p]) * k;
      o.dist *= (shot.dist / o.dist) ** k; o.id = shot.id; o.with = shot.with;
    }
    this.last = shot;
    const c = this.view = steady(this.orbit, tankBox(this.home)), cam = this.camera;
    const far = (this.h_ * this.dots) / (2 * Math.tan(FOV / 2) * c.dist) < SMALL;
    if (far !== this.far) { this.far = far; this.pool.detail(far); this.pieces.geometry = far ? this.pieces.far : this.pieces.near; this.nest.detail(far); this.bits.detail(far); }
    this.nest.facing(c.p[2]);
    cam.position.set(...c.p); cam.up.copy(UP); cam.lookAt(this.v.set(...c.p).add(this.w.set(...c.fwd))); cam.updateMatrixWorld();
    
    const { x, y, yaw } = this.orbit, reach = Math.min(95, Math.max(16, c.dist * 0.42)), S = this.sun.shadow.camera;
    this.sun.target.position.set(x, y, 0); this.sun.position.copy(this.sunAt).multiplyScalar(1 + reach / 40).applyAxisAngle(UP, yaw).add(this.sun.target.position);
    if (Math.abs(reach - (this.reach ?? 0)) > reach * 0.04) { this.reach = reach; Object.assign(S, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 420 }); S.updateProjectionMatrix(); }
    this.lamp.position.set(x + Math.sin(yaw) * 17, Math.min(4, y + 6), Math.cos(yaw) * 17);
  }

  
  inView(point) {
    if (!this.view) return true;
    const p = project(point, this.view, this.lens()), m = 40 + (this.h_ * 2.2) / (0.51 * Math.max(1, p.z));
    return p.z > 0 && p.x > -m && p.x < this.w_ + m && p.y > -m && p.y < this.h_ + m;
  }
  
  under(px, py) { return this.view && under(px, py, this.view, this.lens()); }
  
  dropAt(px, py) { return dropSpot(px, py, this.view, this.lens(), this.home); }
  
  find(id) { const r = this.rec.get(id); return r?.ready && this.view ? round(r) : null; }
  hop(id) { const r = this.rec.get(id); if (r && !this.still && !(r.hop < HOP)) r.hop = 0; } 
  
  antsOnScreen(colony) {
    return colony.ants.map((a) => {
      const r = this.rec.get(a.id);
      if (!r?.ready || r.gone > 0.5) return { id: a.id, z: -1, x: 0, y: 0 }; 
      const v = project([r.p.x, r.p.y, r.p.z], this.view, this.lens());
      return { id: a.id, x: v.x, y: v.y, z: v.z, bonus: a.carry ? 8 : 0 };
    });
  }
  onScreen(x, y, z = 0) { return project([x, y, z], this.view, this.lens()); }
  
  cm() { if (!this.orbit) return 10; const { x, y } = this.orbit; return Math.abs(this.onScreen(x, y + 1).y - this.onScreen(x, y).y) || 1; }
  showTarget(at, size) { 
    this.target.visible = !!at;
    if (at) { this.target.position.set(at.x, 0.4, at.y); this.target.scale.setScalar(size * 0.6 * (1 + Math.sin(this.t * 6) * 0.06)); }
  }
  
  jolt(x, y) {
    if (this.still) return;
    for (const r of this.rec.values()) { const d = Math.hypot(r.p.x - x, r.p.y - y); if (r.ready && !r.away && d < 6) r.hop = -d * 0.05; }
    this.crumbs(x, y, 9, [BIT.dust, BIT.earth]);
  }
  
  crumbs(x, y, n, hex = [BIT.waste]) {
    if (this.still) return;
    for (let i = 0; i < n; i++) this.falls.push({ p: new THREE.Vector3(x + (s_(i + this.t) - 0.5) * 1.6, y + s_(i * 3 + this.t) * 0.8, GLASS + 0.4), y: y - 60, v: -5 - s_(i * 7 + this.t) * 5, t: 0.4, size: 0.12 + s_(i * 5) * 0.14, hex: hex[i % hex.length] });
  }
  
  roll(x, z) {
    if (this.still) return;
    const m = this.home.mouths.reduce((p, q) => (Math.abs(q.x - x) < Math.abs(p.x - x) ? q : p)), hole = holeAt(m), from = Math.max(2.2, Math.hypot(x - hole, z)), ang = Math.atan2(Math.abs(z) + 0.8, x - hole);
    for (let i = 0; i < 5; i++) this.falls.push({ rolls: true, p: new THREE.Vector3(), x: hole, ang: ang + (i ? (s_(i * 3 + this.t) - 0.5) * 0.7 : 0), from, far: 7.4 - from + s_(i + this.t), t: -i * 0.12, size: i ? 0.14 + s_(i * 5) * 0.08 : LOAD.earth, hex: BIT.earth });
  }
  ring(x, y, z = 0, size = 1.6) { 
    const r = this.rings.reduce((a, b) => (a.t > b.t ? a : b));
    r.t = 0; r.size = size; r.mesh.position.set(x, y, z); r.mesh.quaternion.copy(this.camera.quaternion).multiply(FLAT);
  }
  


  shadows() {
    const o = this.orbit, was = this.shaded, fast = !this.far || !o || !was || Math.abs(o.x - was.x) + Math.abs(o.y - was.y) > 0.05 || Math.abs(o.yaw - was.yaw) > 0.003 || Math.abs(o.dist / was.dist - 1) > 0.002
      || [...this.leaves.values()].some((v) => v.drop < 1) || [...this.nest.modules.values()].some((m) => m.t < 1);
    this.calm = !fast;
    if (!fast && !this.waited) { this.waited = true; return false; }
    this.waited = false; if (o) this.shaded = { x: o.x, y: o.y, yaw: o.yaw, dist: o.dist };
    return true;
  }
  draw() { this.renderer.shadowMap.needsUpdate = this.shadows(); this.renderer.render(this.scene, this.camera); }
}
