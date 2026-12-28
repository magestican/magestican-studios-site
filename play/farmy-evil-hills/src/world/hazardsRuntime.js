

































import * as THREE from 'three';
import { CLOUD, cloudCards, cloudPixels, cloudUrl } from './gasCloud.js';
import { iron } from './ironwork.js';
import {
  HAZARD, placeHazards, stepHazard, interactHazard, shootHazard, footprint, hazardBlockers,
  hazardLive,
} from '../../../../web-engine/horror/hazards.js';
import { damage } from '../../../../web-engine/horror/health.js';
import { say } from '../../../../web-engine/horror/barks.js';
import { HALL_H } from '../constants.js';
import { makeLeak, makeWire } from './hazards.js';
import { makeSteam, steamTint } from './steam.js';
import { makeFire } from './fire.js';
import { sfxSheet } from '../audio/sheets.js';
import { audio } from '../audio/unlock.js';
import { sparkSfx, creakSfx, breathSfx } from '../audio/synth.js';







const S = { rt: null };

function rtOf(ctx) {
  return S.rt && S.rt.ctx === ctx ? S.rt : null;
}


export function hazardList(ctx) {
  const rt = rtOf(ctx);
  return rt ? rt.list.map((e) => e.h) : [];
}



const RIDING = new Set(['closing', 'held', 'riding', 'settling', 'arriving']);



const ARM_FIRE_M = 22;










export function playerHasControl(ctx) {
  const bootEl = typeof document !== 'undefined' ? document.getElementById('boot') : null;
  if (bootEl && bootEl.style.display !== 'none') return false;     
  if (ctx.intro && !ctx.intro.done) return false;                   
  if (ctx.ride && RIDING.has(ctx.ride.phase)) return false;         
  if (ctx.player?.away || ctx.player?.scripted) return false;       
  return true;
}





const warned = new Set();
function devBuild() {
  const m = typeof document !== 'undefined' && document.querySelector('meta[name="build"]');
  return !m || m.content === 'dev';
}











export function cue(effect, {
  x = null, z = null, gain = 1, rate = 1, when = 0, fallback = null, optional = false,
} = {}) {
  if (x !== null && audio.beyond(x, z)) return 'far';
  const dest = x !== null ? (audio.at(x, z) || undefined) : undefined;
  const names = sfxSheet.effectNames;
  if (names && !names.includes(effect)) {
    if (!warned.has(effect) && !optional) {
      warned.add(effect);
      if (devBuild()) {
        console.warn(`[feh sfx] sfx.json has no slice '${effect}'`
          + (fallback ? ' - using the fallback until lane R9 renders it' : ' - and there is no fallback: it is SILENT'));
      }
    }
    if (fallback) { fallback(dest); return 'fallback'; }
    return 'missing';
  }
  if (sfxSheet.play(effect, { dest, gain, rate, when })) return 'sheet';
  if (fallback) { fallback(dest); return 'fallback'; }
  return 'quiet';
}


function startLoop(effect, x, z, gain) {
  const names = sfxSheet.effectNames;
  if (names && !names.includes(effect)) {
    if (!warned.has(effect)) {
      warned.add(effect);
      if (devBuild()) console.warn(`[feh sfx] no loop slice '${effect}' in sfx.json - the hazard has no bed until lane R9 renders it`);
    }
    return null;
  }
  if (audio.beyond(x, z)) return null;
  const h = sfxSheet.play(effect, { loop: true, dest: audio.at(x, z) || undefined, gain });
  return h && h.stop ? h : null;
}


const hissFallback = (dest, rate = 0.7, gain = 0.9) => {
  if (!sfxSheet.play('breath', { dest, rate, gain })) breathSfx(true);
};





const TEX = {};
function radialTex(key, stops, size = 64, wrap = false) {
  if (TEX[key]) return TEX[key];
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [at, colour] of stops) grad.addColorStop(at, colour);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  
  
  
  if (wrap) { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; }
  TEX[key] = t;
  return t;
}

function cloudTex(way) {
  const key = `cloud${way}`;
  if (TEX[key]) return TEX[key];
  const t = new THREE.DataTexture(cloudPixels(), CLOUD.size, CLOUD.size, THREE.RGBAFormat);
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter;
  t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
  TEX[key] = t;
  return t;
}
const arcTex = () => radialTex('arc', [
  [0, 'rgba(255,255,255,1)'], [0.3, 'rgba(200,225,255,0.85)'], [1, 'rgba(120,170,255,0)'],
]);






function rectMesh(corners, y, material) {
  const g = new THREE.BufferGeometry();
  const p = [];
  for (const c of corners) p.push(c.x, y, c.z);
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  g.setIndex([0, 2, 1, 0, 3, 2]);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, material);
  m.frustumCulled = false;
  return m;
}


function expandRect(h, du, dv) {
  const fp = footprint(h);
  const cx = fp.corners.reduce((n, c) => n + c.x, 0) / 4;
  const cz = fp.corners.reduce((n, c) => n + c.z, 0) / 4;
  return fp.corners.map((c) => {
    const u = (c.x - cx) * h.dir.x + (c.z - cz) * h.dir.z;
    const v = (c.x - cx) * h.lat.x + (c.z - cz) * h.lat.z;
    const u2 = u + Math.sign(u) * du; const v2 = v + Math.sign(v) * dv;
    return { x: cx + h.dir.x * u2 + h.lat.x * v2, z: cz + h.dir.z * u2 + h.lat.z * v2 };
  });
}

const spriteMat = (map, colour, opacity, additive) => new THREE.MeshBasicMaterial({
  map, color: colour, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide,
  blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
});







export const LENS_CLEAR = Object.freeze({ from: 1, to: 3.6 });
export function clearOfLens(mat, { from, to } = LENS_CLEAR) {
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying float vFromLens;\nvoid main() {')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvFromLens = length(mvPosition.xyz);');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vFromLens;\nvoid main() {')
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>\ngl_FragColor.a *= smoothstep(${from.toFixed(2)}, ${to.toFixed(2)}, vFromLens);`);
  };
  mat.customProgramCacheKey = () => `clearOfLens ${from} ${to}`;
  return mat;
}


function standing(w, hgt, x, y, z, yaw, material, rows = 1) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hgt, 1, rows), material);
  m.position.set(x, y, z);
  m.rotation.y = yaw;
  m.frustumCulled = false;
  return m;
}

const yawOf = (dir) => Math.atan2(dir.x, dir.z);
const at = (h, u, v) => ({ x: h.x + h.dir.x * u + h.lat.x * v, z: h.z + h.dir.z * u + h.lat.z * v });





function buildFire(ctx, e) {
  
  const fire = makeFire(e.h);
  e.group.add(fire.floor, fire.flames);
  e.fx = { fire };
}

function buildGas(ctx, e) {
  const h = e.h;
  const g = e.group;
  const yaw = yawOf(h.dir);
  
  
  const mats = [1, -1].map((way) => { const m = clearOfLens(spriteMat(cloudTex(way), 0xffffff, 0.32, false)); m.vertexColors = true; return m; });
  const planes = cloudCards(h.band).map((c) => {
    const p = at(h, c.u, 0); const m = standing(h.half * 2, HALL_H * 0.96, p.x, HALL_H * 0.48, p.z, yaw, mats[c.way > 0 ? 0 : 1], c.tops.length - 1);
    const { uv } = m.geometry.attributes; const tint = [];
    for (let i = 0; i < uv.count; i += 1) {
      tint.push(1, 1, 1, c.tops[Math.round(uv.getY(i) * (c.tops.length - 1))]);
      uv.setXY(i, uv.getX(i) * h.half * 2 * c.scale + c.off[0], uv.getY(i) * HALL_H * c.scale + c.off[1]);
    }
    m.geometry.setAttribute('color', new THREE.Float32BufferAttribute(tint, 4));
    return m;
  });
  for (const p of planes) g.add(p);
  
  const pool = rectMesh(expandRect(h, 0.3, 0), 0.02, new THREE.MeshBasicMaterial({ map: cloudTex(1), color: 0x9aa850, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }));
  g.add(pool);
  
  
  const vg = new THREE.Group();
  vg.position.set(h.valve.x, h.valve.y, h.valve.z);
  vg.rotation.y = Math.atan2(h.valve.nx, h.valve.nz);
  const stem = iron(ctx.kit, [0.07, 0.07, 0.24], 0x6a6a62);
  stem.position.z = 0.1;
  const wheel = ctx.introPaint(new THREE.TorusGeometry(0.17, 0.028, 6, 12).toNonIndexed(), 0x9a7a32);
  wheel.position.z = 0.22;
  const spoke = iron(ctx.kit, [0.3, 0.03, 0.03], 0x9a7a32);
  spoke.position.z = 0.22;
  const spoke2 = spoke.clone(); spoke2.rotation.z = Math.PI / 2;
  wheel.add(spoke, spoke2);
  const pipe = iron(ctx.kit, [0.1, 1.2, 0.1], 0x5a5a52);
  pipe.position.set(0, -0.62, 0.06);
  vg.add(stem, wheel, pipe);
  g.add(vg);
  
  
  const jet = makeLeak(h.valve.x + h.valve.nx * 0.15, 0.95, h.valve.z + h.valve.nz * 0.15,
    [h.valve.nx * 0.9, 0.25, h.valve.nz * 0.9]);
  ctx.leaks.push(jet);
  ctx.deckGroup.add(jet.points);
  e.fx = { mats, planes, pool, wheel, jet, spin: 0, drift: 0 };
}


function spill(geo, seed) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const a = Math.atan2(p.getY(i), p.getX(i));
    const k = 1 + 0.07 * Math.sin(a * 2 + seed) + 0.07 * Math.sin(a * 5 + seed * 2.3);
    p.setXY(i, p.getX(i) * k, p.getY(i) * k);
  }
  return geo;
}

function buildElectric(ctx, e, seed) {
  const h = e.h;
  const g = e.group;
  
  
  
  
  const puddle = new THREE.Mesh(spill(new THREE.CircleGeometry(h.puddleR, 36), seed),
    new THREE.MeshBasicMaterial({ color: 0x1f3142, transparent: true, opacity: 0.55, depthWrite: false }));
  puddle.rotation.x = -Math.PI / 2; puddle.position.set(h.x, 0.012, h.z);
  const rim = new THREE.Mesh(spill(new THREE.RingGeometry(h.puddleR - 0.05, h.puddleR, 36), seed),
    new THREE.MeshBasicMaterial({ color: 0x4a5c70, transparent: true, opacity: 0.55, depthWrite: false }));
  rim.rotation.x = -Math.PI / 2; rim.position.set(h.x, 0.014, h.z);
  g.add(puddle, rim);
  
  
  const wire = makeWire(h.cable.x, h.cable.z, HALL_H - h.cable.tip, seed);
  ctx.wires.push(wire);
  ctx.deckGroup.add(wire.line);
  
  
  const bg = new THREE.Group();
  bg.position.set(h.box.x, h.box.y, h.box.z);
  bg.rotation.y = Math.atan2(h.box.nx, h.box.nz);
  const body = iron(ctx.kit, [0.34, 0.44, 0.14], 0x5c6470);
  body.position.z = 0.07;
  const conduit = iron(ctx.kit, [0.05, HALL_H - h.box.y - 0.3, 0.05], 0x3f444a);
  conduit.position.set(0, (HALL_H - h.box.y - 0.3) / 2 + 0.2, 0.05);
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xff3b2f });
  const lamp = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.07), lampMat);
  lamp.position.set(0.09, 0.14, 0.145);
  bg.add(body, conduit, lamp);
  g.add(bg);
  
  const arcMat = spriteMat(arcTex(), 0xd8e8ff, 0, true);
  const flash = new THREE.Mesh(new THREE.CircleGeometry(h.puddleR * 1.1, 16), arcMat);
  flash.rotation.x = -Math.PI / 2; flash.position.set(h.x, 0.03, h.z);
  const boltMat = spriteMat(arcTex(), 0xffffff, 0, true);
  const bolt = standing(0.16, h.cable.tip, h.x, h.cable.tip / 2, h.z, yawOf(h.dir), boltMat);
  const bolt2 = standing(0.16, h.cable.tip, h.x, h.cable.tip / 2, h.z, yawOf(h.dir) + Math.PI / 2, boltMat);
  g.add(flash, bolt, bolt2);
  e.fx = { puddle, rim, wire, lampMat, arcMat, boltMat, bolt, bolt2, arcT: 0, box: bg };
}

function buildSteam(ctx, e) {
  const h = e.h;
  const g = e.group;
  
  
  const vg = new THREE.Group();
  vg.position.set(h.vent.x, h.vent.y, h.vent.z);
  vg.rotation.y = Math.atan2(h.vent.nx, h.vent.nz);
  const frame = iron(ctx.kit, [0.52, 0.38, 0.09], 0x5a6068);
  frame.position.z = 0.045;
  vg.add(frame);
  for (const y of [-0.1, 0, 0.1]) {
    const slat = iron(ctx.kit, [0.44, 0.045, 0.03], 0x7a8088);
    slat.position.set(0, y, 0.1); slat.rotation.x = 0.5;
    vg.add(slat);
  }
  const pipeH = HALL_H - h.vent.y - 0.2;
  const pipe = iron(ctx.kit, [0.14, pipeH, 0.14], 0x4c5258);
  pipe.position.set(0, pipeH / 2 + 0.19, 0.08);
  vg.add(pipe);
  g.add(vg);
  
  const cloud = makeSteam({ vent: h.vent, across: h.half * 2, width: h.width });
  g.add(cloud.mesh);
  e.fx = { cloud, vent: vg };
}

function buildOne(ctx, h, seed) {
  const e = {
    h, kind: h.kind, id: h.id, group: new THREE.Group(), fx: null, f: null,
    loop: null, damageTaken: 0, blockN: 0, dwell: 0, near: false,
    armed: false, armedAt: null,     
  };
  switch (h.kind) {
    case 'fire': buildFire(ctx, e); break;
    case 'gas': buildGas(ctx, e); break;
    case 'electric': buildElectric(ctx, e, seed); break;
    case 'steam': buildSteam(ctx, e); break;
    default: break;
  }
  ctx.deckGroup.add(e.group);
  return e;
}













export function buildHazards(ctx, seed, claims) {
  const rt = {
    ctx, level: seed, list: [], t: 0, damageTaken: 0, hurtAt: -9, vision: 1, hint: null,
  };
  S.rt = rt;
  if (!ctx.isBoss) {
    const placed = placeHazards(ctx.deck, seed, seed, claims);
    for (const h of placed) rt.list.push(buildOne(ctx, h, seed));
  }
  applyBlockers(ctx, rt);
  setHaze(0);
  return rt;
}

function applyBlockers(ctx, rt) {
  const blockers = [];
  for (const e of rt.list) for (const c of hazardBlockers(e.h)) blockers.push({ ...c, hazard: e.id });
  ctx.solidProps = ctx.solidProps.filter((s) => !s.hazard).concat(blockers);
  for (const e of rt.list) e.blockN = hazardBlockers(e.h).length;
}





function setHaze(k) {
  const el = typeof document !== 'undefined' ? document.getElementById('haze') : null;
  if (!el) return;
  const v = Math.max(0, Math.min(0.9, k * 1.3)).toFixed(3);
  if (el.style.opacity !== v) el.style.opacity = v;
  if (k > 0 && !el.style.getPropertyValue('--gas')) el.style.setProperty('--gas', `url(${cloudUrl()})`);   
}





function hurtBark(ctx, rt) {
  if (rt.t - rt.hurtAt < 4) return;
  rt.hurtAt = rt.t;
  say(ctx.barks, 'hurt');
}

function onEvent(ctx, rt, e, ev) {
  const h = e.h;
  switch (ev) {
    case 'arc': {
      
      
      
      const tip = e.fx.wire.tip;
      ctx.sparkAt([tip[0], tip[1], tip[2]]);
      ctx.sparkFlash = 0.34;
      e.fx.arcT = HAZARD.electric.arcSeconds;
      cue('arcBurst', {
        x: h.x, z: h.z, gain: 0.9,
        fallback: (dest) => { if (!sfxSheet.play('spark', { dest, gain: 0.9 })) sparkSfx(h.x, h.z); },
      });
      break;
    }
    case 'shock':
      
      cue('zap', {
        x: ctx.player.x, z: ctx.player.z, gain: 1.0,
        fallback: (dest) => { if (!sfxSheet.play('spark', { dest, gain: 1.0, rate: 0.8 })) sparkSfx(ctx.player.x, ctx.player.z); },
      });
      hurtBark(ctx, rt);
      break;
    case 'hiss': {
      
      
      
      
      const d = Math.hypot(h.vent.x - ctx.player.x, h.vent.z - ctx.player.z);
      if (d < 20 && !e.loop && sfxSheet.ready && audio.running) e.loop = startLoop('steamLoop', h.vent.x, h.vent.z, 0.6);
      if (!e.loop && d < 20) hissFallback(audio.at(h.vent.x, h.vent.z) || undefined);
      break;
    }
    case 'blast':
      cue('steamBurst', {
        x: h.vent.x, z: h.vent.z, gain: 1.0,
        fallback: (dest) => hissFallback(dest, 0.45, 1.3),
      });
      break;
    case 'stop':
      if (e.kind === 'steam' && e.loop) { e.loop.stop(0.5); e.loop = null; }
      break;
    case 'dying':
      if (e.loop) e.loop.gain.gain.setTargetAtTime(0.25, audio.ctx ? audio.ctx.currentTime : 0, 2);
      break;
    case 'out':
    case 'clear':
      if (e.loop) { e.loop.stop(1.0); e.loop = null; }
      if (e.fx && e.fx.jet) e.fx.jet.points.visible = false;
      break;
    default: break;
  }
}


const GAS_THICK = 0.62;

const steamLight = new THREE.Vector3();


const strength = (h) => ({ fire: h.s.intensity, gas: h.s.density }[h.kind] ?? 1);

function animate(ctx, rt, e, dt) {
  const f = e.f; const fx = e.fx; const t = rt.t;
  if (!fx) return;
  if (ctx.look) ctx.look.setHazard(e.id, strength(e.h));
  switch (e.kind) {
    case 'fire': fx.fire.step(dt, e.h.s.intensity, !!(ctx.access && ctx.access.reducedMotion)); break;
    case 'gas': {
      const d = e.h.s.density;
      for (const m of fx.mats) m.opacity = GAS_THICK * d * (0.9 + 0.1 * Math.sin(t * 0.9));
      fx.pool.material.opacity = 0.6 * d;
      
      fx.drift += dt * (ctx.access && ctx.access.reducedMotion ? 0.006 : 0.045);
      cloudTex(1).offset.set(fx.drift, -fx.drift * 0.35); cloudTex(-1).offset.set(-fx.drift * 0.7, -fx.drift * 0.5);
      if (fx.spin > 0) { fx.spin = Math.max(0, fx.spin - dt); fx.wheel.rotation.z += dt * 9; }
      if (e.h.s.phase !== 'leaking') fx.jet.points.visible = d > 0.35;
      break;
    }
    case 'electric': {
      fx.arcT = Math.max(0, fx.arcT - dt);
      const on = fx.arcT > 0 && e.h.s.phase === 'live';
      fx.arcMat.opacity = on ? (Math.random() > 0.3 ? 0.9 : 0.35) : 0;
      fx.boltMat.opacity = on ? (Math.random() > 0.25 ? 0.95 : 0.3) : 0;
      if (on) {
        fx.bolt.position.x = e.h.x + (Math.random() - 0.5) * 0.12;
        fx.bolt.position.z = e.h.z + (Math.random() - 0.5) * 0.12;
        fx.bolt2.position.copy(fx.bolt.position);
      }
      
      if (e.h.s.phase === 'live') {
        fx.lampMat.color.setHex(0xff3b2f).multiplyScalar(0.75 + 0.25 * Math.sin(t * 5));
      } else fx.lampMat.color.setHex(0x1a0808);
      fx.rim.material.opacity = e.h.s.phase === 'live' ? 0.45 + 0.2 * Math.sin(t * 3) : 0.25;
      break;
    }
    case 'steam': {
      const lit = ctx.look ? ctx.look.lightAt(steamLight, e.h.x, 1.1, e.h.z) : steamLight.set(1, 1, 1);
      const mode = f && f.blast ? 'on' : (f && e.h.s.phase === 'hiss' ? 'hiss' : 'off');
      fx.cloud.step(dt, mode, ctx.camera, steamTint(lit));
      break;
    }
    default: break;
  }
}




function loopIdFor(kind) {
  return { fire: 'fireLoop', gas: 'gasLoop', electric: 'elecLoop', steam: null }[kind] || null;
}

function stepLoops(ctx, e) {
  const id = loopIdFor(e.kind);
  if (!id) return;
  const p = ctx.player;
  const d = Math.hypot(e.h.x - p.x, e.h.z - p.z);
  const live = hazardLive(e.h) && !(e.kind === 'fire' && e.h.s.phase === 'out');
  if (live && !e.loop && d < 14 && sfxSheet.ready && audio.running) {
    e.loop = startLoop(id, e.h.x, e.h.z, e.kind === 'electric' ? 0.5 : 0.7);
    if (!e.loop) e.loopTried = true;
  } else if (e.loop && (!live || d > 19)) {
    e.loop.stop(0.8); e.loop = null;
  }
}



const VALVE_HINT = 'E  -  CLOSE THE VALVE';
const VALVE_HINT_TOUCH = 'STAND HERE  -  CLOSING THE VALVE';
function valveHint(ctx, rt, near) {
  const el = typeof document !== 'undefined' ? document.getElementById('msg') : null;
  if (!el) return;
  const touch = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
  const text = touch ? VALVE_HINT_TOUCH : VALVE_HINT;
  if (near && el.textContent === '') { el.textContent = text; rt.hint = text; }
  if (!near && rt.hint && el.textContent === rt.hint) { el.textContent = ''; rt.hint = null; }
}






export function stepHazards(ctx, dt) {
  const rt = rtOf(ctx);
  const p = ctx.player;
  if (p.staggerT > 0) p.staggerT = Math.max(0, p.staggerT - dt);
  if (!rt) { setHaze(0); return; }
  rt.t += dt;
  
  
  
  if (!playerHasControl(ctx)) {
    for (const e of rt.list) animate(ctx, rt, e, dt);
    return;
  }
  const alive = !p.dead;
  let vision = 1;
  let blockersChanged = false;
  let nearValve = false;
  const touch = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
  for (const e of rt.list) {
    
    
    
    
    
    
    
    
    if (e.kind === 'fire' && !e.armed) {
      if (Math.hypot(e.h.x - p.x, e.h.z - p.z) > ARM_FIRE_M) { animate(ctx, rt, e, dt); stepLoops(ctx, e); continue; }
      e.armed = true; e.armedAt = +rt.t.toFixed(2);
    }
    const f = stepHazard(e.h, dt, alive ? { x: p.x, z: p.z } : null);
    e.h = f.h; e.f = f;
    if (f.damage > 0 && alive) {
      damage(p.vitals, f.damage, e.kind);
      rt.damageTaken += f.damage; e.damageTaken += f.damage;
      hurtBark(ctx, rt);
    }
    if (f.stagger > 0) {
      
      
      p.staggerT = Math.max(p.staggerT || 0, f.stagger);
      ctx.shake = Math.max(ctx.shake, 0.55);
      ctx.flinchT = 0;
    }
    if (f.cough) {
      cue('cough', { x: p.x, z: p.z, gain: 0.85, fallback: (dest) => hissFallback(dest, 1.5, 0.9) });
      say(ctx.barks, 'cough');
      ctx.shake = Math.max(ctx.shake, 0.12);
    }
    if (f.vision < vision) vision = f.vision;
    for (const ev of f.events) onEvent(ctx, rt, e, ev);
    const nb = f.blockers.length;
    if ((nb > 0) !== (e.blockN > 0)) blockersChanged = true;
    animate(ctx, rt, e, dt);
    stepLoops(ctx, e);
    
    if (e.kind === 'gas' && e.h.s.phase === 'leaking') {
      const d = Math.hypot(p.x - e.h.valve.x, p.z - e.h.valve.z);
      if (d <= HAZARD.gas.useReach) {
        nearValve = true;
        if (touch) {
          e.dwell += dt;
          if (e.dwell >= 0.8) closeValve(ctx, e);
        }
      } else e.dwell = 0;
    }
  }
  if (blockersChanged) applyBlockers(ctx, rt);
  rt.vision = vision;
  setHaze(1 - vision);
  valveHint(ctx, rt, nearValve);
}

function closeValve(ctx, e) {
  const r = interactHazard(e.h, ctx.player);
  if (!r.ok) return false;
  e.h = r.h;
  e.fx.spin = 1.2;
  cue('metalGroan', { x: e.h.valve.x, z: e.h.valve.z, gain: 0.9, rate: 1.15, fallback: () => creakSfx(e.h.valve.x, e.h.valve.z) });
  return true;
}


export function interactHazards(ctx) {
  const rt = rtOf(ctx);
  if (!rt) return false;
  for (const e of rt.list) {
    if (e.kind !== 'gas' || e.h.s.phase !== 'leaking') continue;
    if (closeValve(ctx, e)) return true;
  }
  return false;
}










export function shootHazards(ctx, from, dir, at2 = null) {
  const rt = rtOf(ctx);
  if (!rt || !from || !dir) return false;
  const range = at2 ? Math.hypot(at2[0] - from[0], at2[2] - from[2]) + 0.4 : 18;
  for (const e of rt.list) {
    if (e.kind !== 'electric' || e.h.s.phase !== 'live') continue;
    const bx = e.h.box.x - from[0]; const bz = e.h.box.z - from[2];
    const t = bx * dir.x + bz * dir.z;
    if (t < 0 || t > range) continue;
    const hit = { x: from[0] + dir.x * t, z: from[2] + dir.z * t, y: from[1] };
    const r = shootHazard(e.h, hit);
    if (!r.hit) continue;
    e.h = r.h;
    
    ctx.sparkAt([e.h.box.x + e.h.box.nx * 0.1, e.h.box.y, e.h.box.z + e.h.box.nz * 0.1]);
    ctx.sparkFlash = 0.34;
    cue('arcBurst', {
      x: e.h.box.x, z: e.h.box.z, gain: 1.0,
      fallback: (dest) => { if (!sfxSheet.play('spark', { dest, gain: 1.0 })) sparkSfx(e.h.box.x, e.h.box.z); },
    });
    if (e.loop) { e.loop.stop(0.3); e.loop = null; }
    return true;
  }
  return false;
}













export function hazardsVision(ctx) {
  const rt = rtOf(ctx);
  return rt ? rt.vision : 1;
}

export function hazardsDebug(ctx) {
  const rt = rtOf(ctx);
  if (!rt) return [];
  return rt.list.map((e) => ({
    id: e.id, kind: e.kind, x: +e.h.x.toFixed(2), z: +e.h.z.toFixed(2), run: e.h.run, side: e.h.side,
    progress: +e.h.progress.toFixed(1),
    state: e.h.s.phase, active: hazardLive(e.h),
    armed: e.kind === 'fire' ? !!e.armed : null, armedAt: e.armedAt ?? null,
    inside: !!(e.f && e.f.inside),
    arc: !!(e.f && e.f.arc), blast: !!(e.f && e.f.blast),
    intensity: e.h.s.intensity ?? null, density: e.h.s.density ?? null,
    damageTaken: +e.damageTaken.toFixed(2),
    blockers: e.blockN,
    loop: !!e.loop,
    
    
    
    valve: e.h.valve ? { x: +e.h.valve.x.toFixed(2), z: +e.h.valve.z.toFixed(2), nx: e.h.valve.nx, nz: e.h.valve.nz } : null,
    box: e.h.box ? { x: +e.h.box.x.toFixed(2), z: +e.h.box.z.toFixed(2), y: e.h.box.y, nx: e.h.box.nx, nz: e.h.box.nz } : null,
    vent: e.h.vent ? { x: +e.h.vent.x.toFixed(2), z: +e.h.vent.z.toFixed(2), nx: e.h.vent.nx, nz: e.h.vent.nz } : null,
    footprint: footprint(e.h),
  }));
}


export function hazardDamageTaken(ctx) {
  const rt = rtOf(ctx);
  return rt ? +rt.damageTaken.toFixed(2) : 0;
}








export function forceHazard(index, what, { hold = 0 } = {}) {
  const rt = S.rt;
  if (!rt || !rt.list[index]) return null;
  const e = rt.list[index];
  const s = { ...e.h.s };
  switch (what) {
    case 'arc': s.t = s.nextArc; s.arcT = 0; if (hold) { s.arcT = hold; s.hitThisArc = false; } break;
    case 'on': s.offset = -s.t; break;                       
    case 'off': s.offset = HAZARD.steam.on + 0.6 - s.t; break;
    case 'shoot': if (e.kind === 'electric') { s.phase = 'dead'; s.arcT = 0; } break;
    case 'close': if (e.kind === 'gas' && s.phase === 'leaking') { s.phase = 'clearing'; s.closeT = 0; e.fx.spin = 1.2; } break;
    case 'out': if (e.kind === 'fire') { s.t = HAZARD.fire.burnsFor + HAZARD.fire.dieDown; } break;
    default: return null;
  }
  e.h = { ...e.h, s };
  if (what === 'arc' && hold) e.fx.arcT = hold;
  return hazardsDebug(rt.ctx)[index];
}
