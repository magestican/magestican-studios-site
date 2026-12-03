



import { Block, ROCK, TREASURE, MATERIALS, SHALE, SANDSTONE, OPAL, ICE, EMPTY, STILL_SPEED } from './structure.js';
import { buildSpec, hash } from './levels.js';
import { LooseBodies, rotate, GRAVITY } from './physics.js';

export const DT = 1 / 60;
export const MAX_CRACKS = 3;



const TURN_K = 58;
const TURN_C = 2 * Math.sqrt(TURN_K);
const MAX_SPIN = 22;




const CRACK_FORCE = 1300;
const CRACK_MIN_CUBES = 3;
const ROCK_SHOCK_FORCE = 360;
const CRACK_GAP = 0.3;



const TEAR_SPIN = 2.6;


const COLLAPSE_WINDOW = 1.2;
const COLLAPSE_SHARE = 0.26;
const COLLAPSE_MIN = 14;

const MALLET_POWER = 2.6;



export const REACH = Object.freeze({
  chisel: Object.freeze({ power: 1.7, radius: 3.0, tire: 0.05 }),
  saw: Object.freeze({ power: 1.2, radius: 3.0, tire: 0.06 }),
  drill: Object.freeze({ power: 1.5, radius: 2.8, tire: 0.06 }),
  hammer: Object.freeze({ power: 3.4, radius: 4.2, tire: 0.12 }),
});
const SAW_REACH = 2;  
const DRILL_DEPTH = 4;



export const FUSE = 3;
const BLAST_DEPTH = 2;      
const BLAST_RADIUS = 2.2;
const BLAST_CRACK = 1.01;   
const SIDES = Object.freeze([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]);


const SLAB_THROW = 22;

const SLAB_CLEAR = 28;



export const POUR_WAIT = 1.2;

export const POUR_NEXT = 0.5;



export const SUN = Object.freeze(normalize3([-0.55, 0.82, 0.5]));
export const SUNWARD = 0.87;  
export const MELT = 5;        
export const THAW = 5;        
const SUN_TICK = 0.1;

function normalize3(v) { const l = Math.hypot(...v); return v.map((c) => c / l); }

export class Game {
  
  constructor(RAPIER, level, opts = {}) {
    this.level = level;
    const spec = buildSpec(level);
    this.spec = spec;
    this.block = new Block(spec);
    this.block.calibrate();
    this.original = this.block.kind.slice();
    this.originalMat = this.block.mat.slice();
    this.rockStart = this.block.rockLeft;
    const [nx, ny, nz] = spec.size;
    this.radius = Math.hypot(nx, ny, nz) / 2;
    
    
    
    
    this.benchY = -(this.radius + 1.0);
    this.floorY = this.benchY - this.radius * 2;
    this.loose = new LooseBodies(RAPIER, { floorY: this.floorY, maxBodies: opts.mobile ? 180 : 420 });
    this.q = [0, 0, 0, 1];
    this.qT = [0, 0, 0, 1];
    this.w = [0, 0, 0];     
    this.alpha = [0, 0, 0];
    this.state = 'play';
    this.reason = '';
    this.cracks = 0;
    this.time = 0;
    this.pokes = 0;
    this.largestFall = 0;
    this.loadFalls = 0; 
    this.fallLog = [];
    this.lastCrackAt = -1;
    this.events = [];
    this.gone = new Uint8Array(this.block.n);
    this.lastPoseFree = true;
    this.accum = 0;
    this.tremor = 0;
    this.fuse = null;
    this.chips = 0; 
    this.sand = this.block.mat.some((m, i) => m === SANDSTONE && this.block.kind[i] === ROCK);
    this.trickle = new Map(); 
    this.run = new Map(); 
    this.ice = this.block.mat.some((m, i) => m === ICE && this.block.kind[i] === ROCK);
    this.warmth = new Float32Array(this.ice ? this.block.n : 0); 
    this.bare = 0; 
    this.sunAt = 0;
    this.block.flood();
    this.loose.syncStructure(this.block);
    this.loose.setPose(this.q);
  }

  
  
  turn(axis, angle) {
    const len = Math.hypot(axis[0], axis[1], axis[2]);
    if (!len || !angle) return;
    const s = Math.sin(angle / 2) / len;
    this.qT = normalize(mul([axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(angle / 2)], this.qT));
  }

  gravityLocal() { return rotate(conj(this.q), [0, -1, 0]); }

  
  
  step() {
    this.time += DT;
    const b = this.block;

    
    const err = toAngular(mul(this.qT, conj(this.q)));
    const prev = this.w.slice();
    for (let c = 0; c < 3; c++) {
      this.w[c] += (TURN_K * err[c] - TURN_C * this.w[c]) * DT;
      this.w[c] = Math.max(-MAX_SPIN, Math.min(MAX_SPIN, this.w[c]));
      this.alpha[c] = (this.w[c] - prev[c]) / DT;
    }
    const wm = Math.hypot(this.w[0], this.w[1], this.w[2]);
    if (wm > 1e-7) {
      const s = Math.sin((wm * DT) / 2) / wm;
      this.q = normalize(mul([this.w[0] * s, this.w[1] * s, this.w[2] * s, Math.cos((wm * DT) / 2)], this.q));
    }
    const qi = conj(this.q);
    const gL = rotate(qi, [0, -1, 0]);
    const wL = rotate(qi, this.w);
    const aL = rotate(qi, this.alpha);

    if (this.state === 'play') {
      b.loads(gL, wL, aL, 1 / GRAVITY);
      const broke = b.fatigue(DT, wm >= STILL_SPEED);
      for (const i of b.creaks) { const p = this.worldOf(i); this.events.push({ type: 'creak', i, x: p[0], y: p[1], z: p[2] }); }
      b.creaks.length = 0;
      if (broke) {
        this.events.push({ type: 'snap', strength: Math.min(1, b.maxUtil) });
        const held = b.rockLeft;
        this.takeLoose(wm);
        this.loadFalls += held - b.rockLeft;
      }
      if (this.sand) this.pour(gL);
      if (this.ice) this.thaw();
      if (this.fuse) this.burn();
      this.tremor += (Math.min(1.3, b.maxUtil) - this.tremor) * Math.min(1, DT * 9);
    }
    b.shiver(DT, gL, wL, aL, 1 / GRAVITY);

    this.loose.setPose(this.q);
    if (b.changed) { this.loose.syncStructure(b); b.changed = false; }
    const blows = this.loose.step();
    for (const blow of blows) this.onBlow(blow);
    for (const i of this.loose.trim()) { this.gone[i] = 1; }

    if (this.state === 'play') {
      this.checkCollapse();
      if (this.state === 'play' && b.rockLeft === 0) this.win();
    } else if (this.state === 'freed' || this.state === 'fallen') {
      this.endTimer -= DT;
      if (this.endTimer <= 0) { this.result = this.state === 'freed' ? 'won' : 'lost'; this.state = 'done'; }
    }
  }

  onBlow(blow) {
    const strength = Math.min(1, blow.force / 1500);
    this.events.push({ type: blow.onFloor ? 'clack' : 'knock', strength, x: blow.x, y: blow.y, z: blow.z, size: blow.chunk.cells.length });
    if (this.loose.shouldSplit(blow)) { this.loose.split(blow.chunk); this.events.push({ type: 'burst', strength, x: blow.x, y: blow.y, z: blow.z }); }
    if (blow.cube < 0 || this.state !== 'play') return;
    const b = this.block;
    if (!b.kind[blow.cube]) return;
    if (b.kind[blow.cube] === TREASURE) {
      
      
      
      if (blow.force > CRACK_FORCE && blow.chunk.cells.length >= CRACK_MIN_CUBES && !blow.chunk.cracked) {
        blow.chunk.cracked = true;
        this.crack(blow.cube, 'blow');
      }
    } else if (blow.force > ROCK_SHOCK_FORCE) {
      b.shock(blow.cube, Math.min(1.4, blow.force / 1400), 2.2, 0.02);
    }
  }

  crack(i, why) {
    if (this.time - this.lastCrackAt < CRACK_GAP) return;
    this.lastCrackAt = this.time;
    this.block.cracks[i] = Math.min(3, this.block.cracks[i] + 1);
    this.cracks++;
    this.block.shock(i, 1.2, 2.5, 0);
    const p = rotate(this.q, this.block.pos(i));
    this.events.push({ type: 'crack', why, i, x: p[0], y: p[1], z: p[2], count: this.cracks });
    if (this.cracks >= MAX_CRACKS) this.lose('broken');
  }

  
  takeLoose(wm) {
    const b = this.block;
    
    const groups = this.detachedWithTouch();
    if (!groups.length) return;
    let count = 0;
    for (const { cells, touched } of groups) {
      count += cells.length;
      this.spawnChunk(cells);
      if (wm > TEAR_SPIN && touched >= 0) this.crack(touched, 'tear');
    }
    this.largestFall = Math.max(this.largestFall, count);
    this.fallLog.push({ t: this.time, n: count });
    this.events.push({ type: 'fall', n: count });
    b.changed = true;
  }

  detachedWithTouch() {
    const b = this.block;
    b.flood();
    const out = [];
    const seen = new Uint8Array(b.n);
    for (let i = 0; i < b.n; i++) {
      if (!b.kind[i] || b.depth[i] >= 0 || seen[i]) continue;
      const cells = [i];
      seen[i] = 1;
      for (let h = 0; h < cells.length; h++) b.eachBond(cells[h], (j) => { if (!seen[j]) { seen[j] = 1; cells.push(j); } });
      out.push({ cells, touched: this.treasureBeside(cells) });
    }
    for (const g of out) for (const i of g.cells) b.release(i);
    if (out.length) b.flood();
    return out;
  }

  treasureBeside(cells) {
    const b = this.block;
    for (const i of cells) {
      const [x, y, z] = b.xyz(i);
      for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
        if (b.at(x + dx, y + dy, z + dz) === TREASURE) return b.idx(x + dx, y + dy, z + dz);
      }
    }
    return -1;
  }

  
  worldOf(i) {
    const b = this.block;
    const r = b.pos(i);
    const off = [r[0] + b.u[i * 3] + b.p[i * 3], r[1] + b.u[i * 3 + 1] + b.p[i * 3 + 1], r[2] + b.u[i * 3 + 2] + b.p[i * 3 + 2]];
    return rotate(this.q, off);
  }

  spawnChunk(cells, extra = [0, 0, 0]) {
    const world = cells.map((i) => { const p = this.worldOf(i); return { i, x: p[0], y: p[1], z: p[2] }; });
    let mx = 0, my = 0, mz = 0;
    for (const c of world) { mx += c.x; my += c.y; mz += c.z; }
    mx /= world.length; my /= world.length; mz /= world.length;
    
    const v = [
      this.w[1] * mz - this.w[2] * my + extra[0],
      this.w[2] * mx - this.w[0] * mz + extra[1],
      this.w[0] * my - this.w[1] * mx + extra[2],
    ];
    return this.loose.addChunk(world, this.q, v, this.w);
  }

  checkCollapse() {
    const cutoff = this.time - COLLAPSE_WINDOW;
    this.fallLog = this.fallLog.filter((f) => f.t >= cutoff);
    const lately = this.fallLog.reduce((sum, f) => sum + f.n, 0);
    if (lately >= Math.max(COLLAPSE_MIN, Math.ceil(this.rockStart * COLLAPSE_SHARE))) this.lose('collapse');
  }

  
  lose(reason) {
    if (this.state !== 'play') return;
    this.state = 'fallen';
    this.reason = reason;
    this.endTimer = 3.2;
    const b = this.block;
    const pieces = [];
    const seen = new Uint8Array(b.n);
    
    const treasure = [];
    for (let i = 0; i < b.n; i++) if (b.kind[i] === TREASURE) { treasure.push(i); seen[i] = 1; }
    for (let i = 0; i < b.n; i++) {
      if (!b.kind[i] || seen[i]) continue;
      const lump = [i];
      seen[i] = 1;
      for (let h = 0; h < lump.length && lump.length < 5; h++) {
        b.eachBond(lump[h], (j) => { if (!seen[j] && lump.length < 5) { seen[j] = 1; lump.push(j); } });
      }
      pieces.push(lump);
    }
    const worlds = [...pieces, treasure].filter((p) => p.length);
    for (const p of worlds) {
      const spread = [(Math.random() - 0.5) * 2.4, Math.random() * 1.6, (Math.random() - 0.5) * 2.4];
      this.spawnChunk(p, spread);
    }
    for (const p of worlds) for (const i of p) b.release(i);
    b.changed = true;
    this.events.push({ type: 'collapse', reason });
  }

  win() {
    this.state = 'freed';
    this.endTimer = 0.2;
    this.events.push({ type: 'freed' });
  }

  grade() {
    if (this.cracks === 0 && this.largestFall <= 6) return 'mint';
    if (this.cracks <= 1) return 'fine';
    return 'worn';
  }

  pour(gL) {
    const b = this.block, loose = b.unsupported(gL);
    for (const i of this.trickle.keys()) if (!loose.includes(i)) { this.trickle.delete(i); this.run.delete(i); }
    const go = [];
    const { axis, dir } = this.faceOf([0, 1, 0]);
    for (const i of loose) {
      if (!this.trickle.has(i)) {
        this.trickle.set(i, this.time + (this.run.has(i) ? POUR_NEXT : POUR_WAIT));
        const p = this.worldOf(i);
        this.events.push({ type: 'trickle', i, x: p[0], y: p[1] - 0.5, z: p[2] });
      } else if (this.time >= this.trickle.get(i)) go.push(i);
    }
    if (!go.length) return;
    for (const i of go) {
      const p = this.worldOf(i);
      this.spawnChunk([i], [(Math.random() - 0.5) * 0.8, -1, (Math.random() - 0.5) * 0.8]);
      b.release(i);
      this.trickle.delete(i);
      const at = b.xyz(i);
      at[axis] += dir;
      const n = (this.run.get(i) || 0) + 1;
      this.largestFall = Math.max(this.largestFall, n);
      if (b.at(...at)) this.run.set(b.idx(...at), n);
      this.events.push({ type: 'pour', i, x: p[0], y: p[1], z: p[2] });
    }
    this.fallLog.push({ t: this.time, n: go.length });
    b.changed = true;
    this.takeLoose(0);
  }

  
  thaw() {
    if (this.time < this.sunAt) return;
    this.sunAt = this.time + SUN_TICK;
    const b = this.block, w = this.warmth, lit = b.lit(rotate(conj(this.q), SUN), SUNWARD);
    const on = new Set(lit);
    for (let i = 0; i < w.length; i++) if (w[i] > 0 && !on.has(i)) w[i] = Math.max(0, w[i] - SUN_TICK / MELT);
    let bare = -1, water = -1;
    for (const i of lit) {
      if (b.kind[i] === TREASURE) { bare = i; continue; }
      if (b.mat[i] !== ICE) continue;
      const [x, y, z] = b.xyz(i);
      w[i] += SUN_TICK / (MELT * (0.7 + 0.6 * hash(x, y, z, 5)));
      if (w[i] < 1) continue;
      w[i] = 0;
      water = i;
      b.release(i);
    }
    if (water >= 0) {
      const p = this.worldOf(water);
      this.events.push({ type: 'melt', x: p[0], y: p[1], z: p[2] });
      b.changed = true;
      this.takeLoose(0);
    }
    if (bare < 0) { this.bare = Math.max(0, this.bare - SUN_TICK); return; }
    const was = Math.ceil(this.bare);
    this.bare += SUN_TICK;
    if (this.bare >= THAW) { this.bare = 0; this.lastCrackAt = -1; this.crack(bare, 'thaw'); return; }
    if (Math.ceil(this.bare) !== was) {
      const p = this.worldOf(bare);
      this.events.push({ type: 'thaw', x: p[0], y: p[1], z: p[2] });
    }
  }

  
  
  marks(i, normal) {
    const out = this.sheet(i, normal), b = this.block;
    if (!this.sand || b.kind[i] !== ROCK || b.hp[i] > 1) return out;
    const gL = this.gravityLocal();
    const { axis, dir } = this.faceOf([0, 1, 0]);
    if (!b.standsSquare(gL)) return out;
    const at = b.xyz(i);
    for (at[axis] += dir; b.at(...at) === ROCK && b.mat[b.idx(...at)] === SANDSTONE; at[axis] += dir) out.push(b.idx(...at));
    return out;
  }

  
  faceOf(normal) {
    const n = rotate(conj(this.q), normal);
    const axis = [0, 1, 2].reduce((a, c) => (Math.abs(n[c]) > Math.abs(n[a]) ? c : a), 0);
    return { axis, dir: n[axis] < 0 ? -1 : 1 };
  }

  
  
  reach(i, tool, normal) {
    const b = this.block, out = { rock: [], treasure: [] };
    if (!REACH[tool] || b.kind[i] !== ROCK || !normal) return out;
    const { axis, dir } = this.faceOf(normal);
    const at = b.xyz(i);
    const cell = (du, dv, deep = 0) => {
      const c = at.slice();
      c[(axis + 1) % 3] += du; c[(axis + 2) % 3] += dv; c[axis] -= dir * deep;
      return c;
    };
    const add = (into, c) => {
      const kind = b.at(...c);
      if (kind === ROCK) into.rock.push(b.idx(...c));
      else if (kind === TREASURE) into.treasure.push(b.idx(...c));
      return kind;
    };
    
    const flat = (into, c) => { const over = c.slice(); over[axis] += dir; if (!b.at(...over)) add(into, c); };
    if (tool === 'chisel') {
      
      
      let best = null;
      for (const u of [1, -1]) for (const v of [1, -1]) {
        const o = { rock: [], treasure: [] };
        for (const [du, dv] of [[0, 0], [u, 0], [0, v], [u, v]]) flat(o, cell(du, dv));
        if (!best || o.rock.length - o.treasure.length * 5 > best.rock.length - best.treasure.length * 5) best = o;
      }
      return best;
    }
    if (tool === 'hammer') {
      for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) flat(out, cell(u, v));
      return out;
    }
    if (tool === 'saw') {
      
      const along = [0, 0, 0];
      along[(axis + 1) % 3] = 1;
      const other = [0, 0, 0];
      other[(axis + 2) % 3] = 1;
      const level = Math.abs(rotate(this.q, along)[0]) >= Math.abs(rotate(this.q, other)[0]);
      for (let k = -SAW_REACH; k <= SAW_REACH; k++) flat(out, level ? cell(k, 0) : cell(0, k));
      return out;
    }
    
    for (let d = 0; d < DRILL_DEPTH; d++) {
      const c = cell(0, 0, d);
      if (b.at(...c) === TREASURE) break;
      add(out, c);
    }
    return out;
  }

  
  
  sheet(i, normal) {
    const b = this.block;
    if (b.mat[i] !== SHALE || b.kind[i] !== ROCK || !normal || !this.level.seams) return [i];
    const { axis, dir } = this.faceOf(normal);
    if (axis !== this.level.seams.axis) return [i];
    const lifts = (j) => {
      if (b.kind[j] !== ROCK || b.mat[j] !== SHALE) return false;
      const at = b.xyz(j), over = at.slice();
      over[axis] += dir;
      return !b.at(...over) && !SIDES.some(([x, y, z]) => b.at(at[0] + x, at[1] + y, at[2] + z) === TREASURE);
    };
    if (!lifts(i)) return [i];
    const out = [i], seen = new Set(out);
    for (let h = 0; h < out.length; h++) {
      const at = b.xyz(out[h]);
      for (const step of SIDES) {
        if (step[axis]) continue;
        const c = at.map((v, k) => v + step[k]);
        if (!b.at(...c)) continue;
        const j = b.idx(...c);
        if (!seen.has(j) && lifts(j)) { seen.add(j); out.push(j); }
      }
    }
    return out;
  }

  
  liftSheet(i, cells, normal) {
    const b = this.block;
    b.shock(i, MATERIALS[SHALE].shock, 2.6, 0.03);
    const p = this.worldOf(i);
    
    
    const up = Math.max(0, normal[1]), away = (p[0] < 0 ? -1 : 1) * SLAB_THROW * up;
    const slab = this.spawnChunk(cells, [normal[0] * 3.4 + away, normal[1] * (3.4 + 4 * up) + 0.8, normal[2] * 3.4]);
    this.loose.passThrough(slab, SLAB_CLEAR);
    for (const c of cells) b.release(c);
    this.events.push({ type: 'dig', x: p[0], y: p[1], z: p[2], mat: SHALE, mallet: false });
    this.events.push({ type: 'sheet', x: p[0], y: p[1], z: p[2], n: cells.length });
    b.changed = true;
    this.takeLoose(0);
    return 'dig';
  }

  strikeWide(i, tool, normal) {
    const b = this.block, set = this.reach(i, tool, normal), how = REACH[tool];
    if (!set.rock.length) return null;
    this.pokes++;
    for (const t of set.treasure) this.crack(t, tool);
    if (this.state !== 'play') return 'treasure';
    const shock = MATERIALS[b.mat[i]].shock * how.power;
    const take = set.rock.filter((c) => b.hp[c] <= 1);
    for (const c of set.rock) {
      if (b.hp[c] <= 1) continue;
      b.hp[c]--;
      const p = this.worldOf(c);
      this.events.push({ type: 'chip', x: p[0], y: p[1], z: p[2], mat: b.mat[c], hp: b.hp[c] });
    }
    b.shock(i, shock, how.radius, how.tire);
    this.knockOut(take, normal, tool === 'hammer');
    return take.length ? 'dig' : 'chip';
  }

  
  knockOut(take, normal, hard, force = 1) {
    const b = this.block;
    for (const c of take) {
      const p = this.worldOf(c);
      const out = normal || p;
      const len = Math.hypot(out[0], out[1], out[2]) || 1;
      const speed = (2.6 + Math.random() * 1.6) * force;
      this.spawnChunk([c], [(out[0] / len) * speed + (Math.random() - 0.5) * 1.2, (out[1] / len) * speed + 1.6, (out[2] / len) * speed + (Math.random() - 0.5) * 1.2]);
      b.release(c);
      this.events.push({ type: 'dig', x: p[0], y: p[1], z: p[2], mat: this.originalMat[c], mallet: hard });
    }
    b.changed = true;
    this.takeLoose(0);
  }

  
  blastAt(i, normal) {
    const b = this.block;
    if (b.kind[i] !== ROCK || !normal) return null;
    const { axis, dir } = this.faceOf(normal);
    const centre = b.xyz(i);
    centre[axis] -= dir * BLAST_DEPTH;
    const out = { rock: [], cracks: [], centre };
    const r = Math.ceil(BLAST_RADIUS);
    for (let dz = -r; dz <= r; dz++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const far = Math.hypot(dx, dy, dz);
      if (far > BLAST_RADIUS) continue;
      const c = [centre[0] + dx, centre[1] + dy, centre[2] + dz];
      const kind = b.at(...c);
      if (kind === TREASURE) { if (far <= BLAST_CRACK) out.cracks.push(b.idx(...c)); continue; }
      if (kind !== ROCK) continue;
      if (SIDES.some(([x, y, z]) => b.at(c[0] + x, c[1] + y, c[2] + z) === TREASURE)) continue;
      out.rock.push(b.idx(...c));
    }
    return out;
  }

  
  light(i, normal) {
    if (this.state !== 'play' || this.fuse) return false;
    const plan = this.blastAt(i, normal);
    if (!plan || !plan.rock.length) return false;
    const { axis, dir } = this.faceOf(normal);
    this.fuse = { i, axis, dir, left: FUSE };
    const p = this.worldOf(i);
    this.events.push({ type: 'fuse', i, x: p[0], y: p[1], z: p[2] });
    return true;
  }

  
  snuff() {
    if (!this.fuse) return false;
    this.fuse = null;
    this.events.push({ type: 'snuff' });
    return true;
  }

  fuseNormal() {
    const n = [0, 0, 0];
    n[this.fuse.axis] = this.fuse.dir;
    return rotate(this.q, n);
  }

  burn() {
    const f = this.fuse;
    
    if (this.block.kind[f.i] !== ROCK) { this.fuse = null; this.events.push({ type: 'snuff', lost: true }); return; }
    f.left -= DT;
    if (f.left > 0) return;
    const normal = this.fuseNormal();
    const plan = this.blastAt(f.i, normal);
    this.fuse = null;
    this.pokes++;
    const p = this.worldOf(f.i);
    this.events.push({ type: 'blast', x: p[0], y: p[1], z: p[2], n: plan.rock.length });
    
    if (plan.cracks.length) { this.lastCrackAt = -1; this.crack(plan.cracks[0], 'blast'); }
    if (this.state !== 'play') return;
    this.block.shock(f.i, 3.2, 5.5, 0.16);
    this.knockOut(plan.rock, normal, true, 2.2);
  }

  
  strike(i, tool, normal) {
    if (this.state !== 'play') return null;
    const b = this.block;
    const kind = b.kind[i];
    if (kind === EMPTY) return null;
    if (REACH[tool] && kind === ROCK) return this.strikeWide(i, tool, normal);
    this.pokes++;
    if (kind === TREASURE) {
      this.lastCrackAt = -1;
      this.crack(i, 'poke');
      return 'treasure';
    }
    const m = MATERIALS[b.mat[i]];
    const mallet = tool === 'mallet';
    const shock = m.shock * (mallet ? MALLET_POWER : 1);
    if (!mallet && b.hp[i] > 1) {
      b.hp[i]--;
      b.shock(i, shock * 0.6, 2.2, 0.015);
      const p = rotate(this.q, b.pos(i));
      this.events.push({ type: 'chip', x: p[0], y: p[1], z: p[2], mat: b.mat[i], hp: b.hp[i] });
      return 'chip';
    }
    const slab = mallet ? [i] : this.sheet(i, normal);
    if (slab.length > 1) return this.liftSheet(i, slab, normal);
    const take = [i];
    if (mallet) {
      const [x, y, z] = b.xyz(i);
      for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
        const X = x + dx, Y = y + dy, Z = z + dz;
        const at = b.at(X, Y, Z);
        if (at === ROCK) take.push(b.idx(X, Y, Z));
        
        if (at === TREASURE) this.crack(b.idx(X, Y, Z), 'mallet');
      }
    }
    if (this.state !== 'play') return 'treasure';
    b.shock(i, shock, mallet ? 3.6 : 2.6, mallet ? 0.09 : 0.03);
    
    if (!mallet && b.mat[i] === OPAL) {
      this.chips++;
      const p = this.worldOf(i);
      this.events.push({ type: 'opal', x: p[0], y: p[1], z: p[2], n: this.chips });
    }
    this.knockOut(take, normal, mallet);
    return mallet ? 'mallet' : 'dig';
  }

  
  pick(origin, dir) {
    const qi = conj(this.q);
    const o = rotate(qi, origin), d = rotate(qi, dir);
    const hit = this.block.raycast(o[0], o[1], o[2], d[0], d[1], d[2]);
    if (!hit) return null;
    const n = [0, 0, 0];
    n[hit.axis] = hit.dir;
    hit.normal = rotate(this.q, n);
    return hit;
  }

  drain() { const e = this.events; this.events = []; return e; }

  free() { this.loose.free(); }
}

export function mul(a, b) {
  const [ax, ay, az, aw] = a, [bx, by, bz, bw] = b;
  return [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz];
}
export function conj(q) { return [-q[0], -q[1], -q[2], q[3]]; }
export function normalize(q) { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; }
function toAngular(q) {
  
  const s = q[3] < 0 ? -1 : 1;
  const x = q[0] * s, y = q[1] * s, z = q[2] * s, w = q[3] * s;
  const v = Math.hypot(x, y, z);
  if (v < 1e-9) return [0, 0, 0];
  const angle = 2 * Math.atan2(v, w);
  return [(x / v) * angle, (y / v) * angle, (z / v) * angle];
}
