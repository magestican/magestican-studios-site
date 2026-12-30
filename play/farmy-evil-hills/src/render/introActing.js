





import * as THREE from 'three';
import { FEED_THROWS, INTRO_ACTING } from '../../../../web-engine/horror/intro.js';
import { FILM_CLIPS } from '../../../../web-engine/horror/anim/xanderFilm.js';

const GRAINS = 18;                 
const GRAVITY = 2.4;               
const FLOOR = 0.06;
const TAKES = [-1, 3.9, 6.5];      


const BUCKET_AT = [1.15, 0, 2.39];

export const RISE_ENDS = INTRO_ACTING.riseAt + FILM_CLIPS.rise.seconds;

const smooth = (u) => { const t = Math.max(0, Math.min(1, u)); return t * t * (3 - 2 * t); };

const during = (t, a, b, soft = 0.18) => smooth((t - a) / soft + 1) * (1 - smooth((t - b) / soft));


export function feedGrip(t) {
  let held = 0; let open = 0;
  FEED_THROWS.forEach((at, i) => { held = Math.max(held, during(t, TAKES[i], at - 0.05, 0.08)); open = Math.max(open, during(t, at + 0.04, at + 0.5)); });
  return 0.5 + 0.42 * held - 0.42 * open * (1 - held);
}


export const callGrip = (t) => [0.5 - 0.4 * Math.max(during(t, 3.2, 4.3), during(t, 9.8, 10.6)), 0.62 - 0.45 * during(t, 10.1, 10.7)];


export function grainAt(i, t, height) {
  const r = (n) => { const v = Math.sin((i + 1) * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); };
  const ahead = 0.55 + r(1) * 1.0; const up = 0.35 + r(2) * 0.75; const side = (r(3) - 0.5) * 0.9;
  const lands = (up + Math.sqrt(up * up + 2 * GRAVITY * Math.max(0, height - FLOOR))) / GRAVITY;
  const s = Math.max(0, Math.min(t, lands));
  return [ahead * s, t >= lands ? FLOOR - height : up * s - (GRAVITY * s * s) / 2, side * s];
}

function painted(geo, hex, mat) {
  const g = geo.index ? geo.toNonIndexed() : geo; const n = g.attributes.position.count;
  const c = new THREE.Color(hex); const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 1) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(n * 2).fill(0), 2));
  g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
}



function makeBucket(mat, down = false) {
  const b = new THREE.Group();
  const add = (geo, hex, y) => { const m = painted(geo, hex, mat); m.position.y = y; b.add(m); return m; };
  add(new THREE.CylinderGeometry(0.17, 0.125, 0.28, 14), 0xd3d9d6, -0.31);
  add(new THREE.CylinderGeometry(0.166, 0.154, 0.075, 14), 0xc2382b, -0.262);
  add(new THREE.CylinderGeometry(0.18, 0.18, 0.026, 14), 0xf0f2ec, -0.17);
  add(new THREE.CylinderGeometry(0.152, 0.152, 0.014, 14), 0xe0b552, -0.154);   
  const bail = add(new THREE.TorusGeometry(0.176, 0.009, 5, 14, Math.PI), 0x6d7679, down ? -0.148 : -0.165); if (down) bail.rotation.x = 1.5;
  return b;
}
const STANDS = 0.45;   





export function makeIntroActing({ him, xander, moon, mat }) {
  const carried = makeBucket(mat); carried.rotation.x = Math.PI / 2;
  const hang = new THREE.Group(); hang.add(carried); xander.add(hang); hang.visible = false;
  const put = makeBucket(mat, true); put.position.set(BUCKET_AT[0], BUCKET_AT[1] + STANDS, BUCKET_AT[2]); put.rotation.y = 0.5;
  moon.add(put); put.visible = false;
  const grain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.034, 0.022, 0.028), new THREE.MeshBasicMaterial({ color: 0xe2ba62 }), GRAINS * FEED_THROWS.length);
  grain.frustumCulled = false; moon.add(grain);
  const thrown = FEED_THROWS.map(() => null);
  const m4 = new THREE.Matrix4(); const at = new THREE.Vector3(); const ahead = new THREE.Vector3(); const gone = new THREE.Matrix4().makeScale(0, 0, 0);
  let was = null; let lean = 0;

  function feed(t, palm) {
    FEED_THROWS.forEach((when, k) => {
      if (!thrown[k] && palm && t >= when) {
        xander.updateWorldMatrix(true, false); moon.updateWorldMatrix(true, false);
        at.fromArray(palm); xander.localToWorld(at); moon.worldToLocal(at);
        ahead.set(1, 0, 0).transformDirection(xander.matrixWorld);
        thrown[k] = { x: at.x, y: at.y, z: at.z, dx: ahead.x, dz: ahead.z };
      }
      const h = thrown[k];
      for (let i = 0; i < GRAINS; i += 1) {
        if (!h) { grain.setMatrixAt(k * GRAINS + i, gone); continue; }
        const [f, u, s] = grainAt(i + k * GRAINS, t - when, h.y);
        m4.makeRotationY(i * 1.7).setPosition(h.x + h.dx * f - h.dz * s, h.y + u, h.z + h.dz * f + h.dx * s);
        grain.setMatrixAt(k * GRAINS + i, m4);
      }
    });
    grain.instanceMatrix.needsUpdate = true;
  }

  return {
    put,
    
    begin(shotId) {
      hang.visible = false; put.visible = shotId === 'call' || shotId === 'ship';
    },
    
    farm(dt, t) {
      const [l, r] = him.play(dt, 'farm', t, [0.95, feedGrip(t)]);
      hang.visible = true; hang.position.fromArray(l);
      
      const v = was && dt > 0 ? (l[0] - was) / dt : 0; was = l[0];
      lean += (Math.max(-0.3, Math.min(0.3, v * 0.6)) - lean) * Math.min(1, dt * 6); hang.rotation.y = lean;
      feed(t, r);
    },
    
    call(dt, t) { him.play(dt, 'call', t, callGrip(t)); },
    
    rise(dt, t) {
      const u = Math.max(0, t - INTRO_ACTING.riseAt); const g = 0.15 + 0.4 * smooth((u - 2.4) / 1.0);
      him.play(dt, 'rise', u, [g, g]);
    },
    
    settle(t) { feed(t, null); },
    dispose() {
      xander.remove(hang); moon.remove(put); moon.remove(grain);
      for (const b of [carried, put]) b.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      grain.geometry.dispose(); grain.material.dispose(); grain.dispose();
    },
  };
}
