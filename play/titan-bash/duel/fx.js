

import * as THREE from 'three';
import { V, rgb } from './look.js';

const N = 1500, MIST = [.46, .38, .62], DUST = [.56, .48, .70];
export const rv = (n, up = 0) => V((Math.random() - .5) * n, (Math.random() - .5) * n + up, (Math.random() - .5) * n);
export const LIGHT = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
const card = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0];
function many(n, names, shader, order) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(card, 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  for (const k of names) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage));
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...LIGHT, ...shader })); mesh.frustumCulled = false; mesh.renderOrder = order; g.instanceCount = 0; return { g, mesh, a: g.attributes };
}


export function makeBeams(scene, max = 220) {
  const { g, mesh, a } = many(max, ['a', 'b', 'c', 'd'], {
    vertexShader: `attribute vec4 a,b,c,d;varying vec2 q;varying float L;varying vec4 C;varying float K;
void main(){vec3 A=(viewMatrix*vec4(a.xyz,1.)).xyz,B=(viewMatrix*vec4(b.xyz,1.)).xyz;float n=-1.6;C=c;K=b.w;
if(A.z>n&&B.z>n){gl_Position=vec4(2.,2.,2.,1.);return;} if(A.z>n)A=mix(B,A,(n-B.z)/(A.z-B.z)); if(B.z>n)B=mix(A,B,(n-A.z)/(B.z-A.z));
float w=a.w*mix(1.,d.x,position.x*.5+.5);vec3 t=B-A;float l=length(t);t/=max(l,1e-4);vec3 m=mix(A,B,position.x*.5+.5),s=normalize(cross(t,normalize(m)));
vec3 p=m+t*position.x*w+s*position.y*w;q=vec2(position.x*(l*.5+a.w)/a.w,position.y);L=l*.5/a.w;gl_Position=projectionMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec2 q;varying float L;varying vec4 C;varying float K;void main(){float d=length(vec2(max(abs(q.x)-L,0.),q.y));if(d>1.)discard;
float g=pow(1.-d,2.4),k=smoothstep(K,K*.4,d);gl_FragColor=vec4((C.rgb*(g*1.5+k*.8)+vec3(1.5)*k)*C.a,(g*.35+k*.65)*C.a);}`,
  }, 7); scene.add(mesh); let n = 0;
  return {
    begin() { n = 0; },
    add(p, q, w, col, o = 1, core = .2, end = 1) { if (n >= max) return; a.a.setXYZW(n, p.x, p.y, p.z, w); a.b.setXYZW(n, q.x, q.y, q.z, core); a.d.setXYZW(n, end, 0, 0, 0); a.c.setXYZW(n++, col[0], col[1], col[2], o); },
    end() { g.instanceCount = n; for (const k of ['a', 'b', 'c', 'd']) a[k].needsUpdate = true; },
  };
}


export function makeBand(scene, col, n, power = 1) {
  const g = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(new Float32Array(n * 6), 3).setUsage(THREE.DynamicDrawUsage), uv = new Float32Array(n * 4), ix = [];
  for (let i = 0; i < n; i++) { uv.set([i / (n - 1), 0, i / (n - 1), 1], i * 4); if (i < n - 1) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  g.setAttribute('position', pos); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...LIGHT, uniforms: { c: { value: V(...col) }, o: { value: power }, arc: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 c;uniform float o,arc;varying vec2 u;void main(){float f=1.-u.x,e=clamp(mix(sin(u.y*3.14159),pow(max(u.y,0.),2.2),arc),.0001,1.),k=mix(pow(e,8.)*f*f,smoothstep(.86,.97,u.y)*f,arc),A=(e*f*f*1.2+k)*o;gl_FragColor=vec4(c*A*1.25+vec3(1.1)*k*o,min(A,1.)*.4);}' }));
  m.frustumCulled = false; m.renderOrder = 6; m.visible = false; scene.add(m);
  return { mesh: m, arc() { m.material.uniforms.arc.value = 1; return this; }, set(pairs) { m.visible = pairs.length > 2; if (!m.visible) return; for (let i = 0; i < n; i++) { const [a, b] = pairs[Math.min(i, pairs.length - 1)]; pos.setXYZ(i * 2, a.x, a.y, a.z); pos.setXYZ(i * 2 + 1, b.x, b.y, b.z); } pos.needsUpdate = true; } };
}

export function makeFx(scene, calm = false) {
  const parts = Array.from({ length: N }, () => ({ life: 0 })), beams = makeBeams(scene); let at = 0;
  const { g, mesh, a: A } = many(N, ['a', 'c', 'e', 'v'], {
    vertexShader: `attribute vec4 a,c,e,v;varying vec2 q;varying vec4 C;varying vec3 E;varying float Q;void main(){q=position.xy;C=c;E=e.xyz;vec4 p=viewMatrix*vec4(a.xyz,1.);
Q=e.w;if(e.x>1.5&&e.x<2.5){vec2 d=(viewMatrix*vec4(v.xyz,0.)).xy;float l=length(d);d=l>.01?d/l:vec2(1.,0.);p.xy+=d*position.x*(a.w+l*.022)+vec2(-d.y,d.x)*position.y*a.w;}
else{float s=sin(e.y),k=cos(e.y);p.xy+=mat2(k,s,-s,k)*position.xy*a.w;p.z+=a.w*.35;}gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying vec2 q;varying vec4 C;varying vec3 E;varying float Q;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float r=length(q);if(E.x<.5){float f=n(q*2.+E.z)*.5+n(q*4.+E.z)*.25,A=C.a*smoothstep(1.,.2,r+f*.5);gl_FragColor=vec4(C.rgb*(.85+q.y*.2)*A,A);}
else if(E.x>2.5){float z=n(q*1.8+E.z)*.6+n(q*4.2+E.z-Q*1.6)*.4,b=smoothstep(1.,.3,r+(z-.5)*.75),t=clamp(1.3-Q*1.55-r*.5+(z-.5)*.8,0.,1.3);
vec3 K=mix(vec3(.17,.13,.24),vec3(1.,.27,.10),smoothstep(.08,.42,t));K=mix(K,mix(vec3(1.5,.8,.28),C.rgb*1.5,.25),smoothstep(.42,.8,t));K=mix(K,vec3(2.1,1.75,1.3),smoothstep(.85,1.2,t));float A=C.a*b*smoothstep(1.,.72,r)*(1.-smoothstep(.6,1.,Q));if(A<.004)discard;gl_FragColor=vec4(K*A,A);}
else{float A=pow(max(1.-r,0.),1.7)*C.a,k=pow(max(1.-r,0.),5.)*C.a;gl_FragColor=vec4(C.rgb*A*2.1+vec3(1.3)*k,A*.3);}}`,
  }, 6); g.instanceCount = N; scene.add(mesh);
  
  const rings = Array.from({ length: 22 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...LIGHT, uniforms: { c: { value: V(1, 1, 1) }, o: { value: 0 }, w: { value: .1 } }, vertexShader: 'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;uniform float o,w;varying vec2 q;void main(){float r=length(q),d=abs(r-.86),g=smoothstep(w,0.,d),k=smoothstep(w*.28,0.,d),i=smoothstep(.2,.86,r)*step(r,.86)*.12;gl_FragColor=vec4((c*(g*g*1.4+i)+vec3(1.2)*k)*o,(g*.3+i)*o);}' })); m.visible = false; m.renderOrder = 6; scene.add(m); return { m, life: 0 }; });
  
  const puff = (k, p, v, s, grow, life, c, a = 1, drag = 1.5, lift = 0) => { at = (at + 1) % N; Object.assign(parts[at], { k, x: p.x, y: p.y, z: p.z, vx: v.x, vy: v.y, vz: v.z, s, grow, life, max: life, c, a, drag, lift, rot: Math.random() * 6, id: Math.random() * 90 }); };
  const zero = V(0, 0, 0), HOT = [1, .8, .5], lamps = []; let clock = 0, lastFlash = -9;
  
  const flash = (p, s, c) => { if (calm || clock - lastFlash < .36) return; lastFlash = clock; puff(1, p, zero, s, s * 3, .16, c, .8); };
  const lamp = (p, c, power, reach, life) => { lamps.push({ p: p.clone(), c, power, reach, life, max: life }); if (lamps.length > 6) lamps.shift(); };
  const fx = {
    puff, beams, flash, lamp, cloud: null,
    glow(add) { for (const l of lamps.slice(-3)) add(l.p, l.c, l.power * (l.life / l.max), l.reach); },
    fire: (p, s, life = .7, v = rv(4, 3)) => puff(3, p, v, s, s * 1.3, life, HOT, 1, 1.4, 5),
    
    fireball(p, R, c = HOT) {
      flash(p, R * 1.1, [1, .72, .42]); lamp(p, [1, .6, .3], 2.6, R * 4, .7);
      const n = Math.round(calm ? 8 : 10 + R * 1.6); for (let i = 0; i < n; i++) { const d = rv(2, .25).normalize(), a = Math.random(); puff(3, p.clone().addScaledVector(d, R * .3 * a), d.multiplyScalar(R * (1.2 + 2.2 * a)), R * (.3 + .28 * Math.random()), R * .55, .6 + Math.random() * .6, c, 1, 2.6, 3 + R * .8); }
      for (let i = 0; i < R * .45; i++) puff(0, V(p.x, p.y + R * .5, p.z), rv(R * 2.2, R * 1.6), R * .3, R * .4, 1.2 + Math.random() * 1.1, MIST, .3, 1.6, 12); 
      fx.burst(p, V(0, 1, 0), c, R * 3.2, .6); fx.burst(p, rv(1), [1, .75, .5], R * 1.9, .4); fx.sparks(p, calm ? 10 : 16 + R * 3, HOT, 70 + R * 5);
      if (fx.cloud) for (let i = 0; i < R * (calm ? 3 : 14); i++) fx.cloud.add(p, rv(R * 5, R * .8), 1.4 + Math.random() * 2, .2 + Math.random() * .4, Math.random() < .6 ? [1, .62, .3] : c);
    },
    
    shock(p, R) { fx.burst(V(p.x, .5, p.z), V(0, 1, 0), [.9, .8, 1], R * 1.6, .5); const n = calm ? 8 : 22; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * .2; puff(0, V(p.x + Math.cos(a) * 3, 1, p.z + Math.sin(a) * 3), V(Math.cos(a) * R * 2.4, 2, Math.sin(a) * R * 2.4), 2, 5, .8 + Math.random() * .6, DUST, .5, 2.4, 1); } },    smoke: (p, s = 2, life = 2) => puff(0, p, rv(3, 7), s, 3, life, MIST, .5, .6, 4),
    steam: p => puff(0, p, rv(5, 16), .9, 5, .7, [.92, .88, 1], .45, 2, 2),
    dust(p, n = 1, s = 2) { for (let i = 0; i < n; i++) puff(0, V(p.x + (Math.random() - .5) * 3, .8, p.z + (Math.random() - .5) * 3), rv(9, 3), s, s * 2.2, .7 + Math.random() * .5, DUST, .34); },
    sparks(p, n, c = HOT, fast = 70) { for (let i = 0; i < n; i++) puff(2, p, rv(fast, 10), .16 + Math.random() * .16, 0, .3 + Math.random() * .5, c, 1, 1.6, -46); },
    motes(p, v, c, n = 1) { for (let i = 0; i < n; i++) puff(1, p, rv(9, 1).add(v), .22 + Math.random() * .34, -.2, .5 + Math.random() * .7, c, 1, 1.4, 2); },
    burst(p, dir, c, size = 16, life = .42) { const r = rings.find(r => r.life <= 0); if (!r) return; Object.assign(r, { life, max: life, size: calm ? size * .5 : size }); r.m.position.copy(p); r.m.lookAt(p.clone().add(dir)); r.m.material.uniforms.c.value.set(...c); },
    muzzle(p, v, c = HOT, big = 1) { puff(1, p, v, 2 * big, 6 * big, .1, c); fx.sparks(p, 5 * big, c, 46); },
    blast(p, big = 1, c = [1, .55, .3]) { if (big >= .9) flash(p, 3 * big, c); lamp(p, c, 1.2 * big, 14 * big, .3); for (let i = 0; i < 6 * big; i++) fx.fire(p, 1.9 * big, .55 + Math.random() * .3, rv(17 * big, 3)); fx.burst(p, rv(1), c, 9 * big, .34); fx.sparks(p, 22 * big, c); for (let i = 0; i < 5 * big; i++) puff(0, p, rv(16 * big, 8), 1.6 * big, 4, .7 + Math.random() * .5, MIST, .4, 2, 3); fx.motes(p, zero, c, 8 * big); },
    clash(p, c1, c2) { fx.sparks(p, 60, c1, 120); fx.sparks(p, 60, c2, 120); fx.sparks(p, 24, [1, 1, 1], 90); fx.burst(p, V(0, 1, 0), c1, 26, .5); fx.burst(p, rv(1), c2, 20, .4); flash(p, 5, [1, .95, .9]); lamp(p, [1, .9, .85], 2.4, 40, .5); if (fx.cloud) for (let i = 0; i < (calm ? 20 : 150); i++) fx.cloud.add(p, rv(56, 4), .9 + Math.random() * 1.4, .2 + Math.random() * .4, i % 2 ? c1 : c2); },
    collapse(x, z, w) { for (let i = 0; i < 26; i++) puff(0, V(x + (Math.random() - .5) * w * 2.4, Math.random() * 16, z + (Math.random() - .5) * w * 2.4), rv(16, 3), 3.4, 5, 1.1 + Math.random() * .9, DUST, .4, 1.4, 1); },
    clear() { for (const p of parts) p.life = 0; lamps.length = 0; if (fx.cloud) fx.cloud.clear(); for (const r of rings) { r.life = 0; r.m.visible = false; } },
    step(dt) {
      const { a, c, e, v } = A; clock += dt; for (let i = lamps.length - 1; i >= 0; i--) if ((lamps[i].life -= dt) <= 0) lamps.splice(i, 1);
      for (let i = 0; i < N; i++) {
        const p = parts[i]; if (p.life <= 0) { a.array[i * 4 + 3] = 0; c.array[i * 4 + 3] = 0; continue; }
        p.life -= dt; const d = Math.exp(-p.drag * dt); p.vx *= d; p.vz *= d; p.vy = p.vy * d + p.lift * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y < .2) { p.y = .2; p.vy = Math.abs(p.vy) * .35; } p.z += p.vz * dt; p.s = Math.max(.02, p.s + p.grow * dt);
        const f = Math.max(0, p.life / p.max), al = p.a * (p.k === 3 ? 1 : p.k ? Math.min(1, f * 2) : Math.min(1, f * 1.6) * Math.min(1, (1 - f) * 8 + .2));
        a.setXYZW(i, p.x, p.y, p.z, p.s); c.setXYZW(i, p.c[0], p.c[1], p.c[2], al); e.setXYZW(i, p.k, p.rot, p.id, 1 - f); v.setXYZW(i, p.vx, p.vy, p.vz, 0);
      }
      for (const k of ['a', 'c', 'e', 'v']) A[k].needsUpdate = true;
      for (const r of rings) { r.m.visible = r.life > 0; if (r.life <= 0) continue; r.life -= dt; const f = Math.max(0, r.life / r.max), k = 1 - f * f * f; r.m.scale.setScalar(.5 + r.size * k); r.m.material.uniforms.o.value = f * (calm ? .5 : 1); r.m.material.uniforms.w.value = .05 + .1 * f; }
    },
  };
  return fx;
}


export function makeShots(scene, fx) {
  const live = new Map();
  return {
    born(id, from, colour, k) { live.set(id, { from: from.clone(), col: rgb(colour), k, age: 0, p: from.clone(), old: [] }); },
    at(id) { const s = live.get(id); return s && s.p; },
    col(id) { const s = live.get(id); return s && s.col; },
    
    glow(add) { let n = 0; for (const s of live.values()) if (s.k !== 'racks' && n++ < 2) add(s.p, s.col, s.k === 'shot' ? 1.6 : .7, s.k === 'shot' ? 22 : 13); },
    step(shots, units, dt, ahead) {
      const seen = new Set();
      for (const q of shots) {
        const s = live.get(q.id); if (!s) continue; seen.add(q.id); s.age += dt; const foe = units[q.foe], miss = s.k === 'racks', big = s.k === 'shot', v = miss ? Math.min(110, q.v + 60 * q.age) : q.v;
        const x = q.x + Math.sin(q.a) * v * ahead, z = q.z + Math.cos(q.a) * v * ahead, d = Math.hypot(foe.x - x, foe.z - z), join = Math.min(1, s.age / (miss ? .5 : .1));
        const y0 = q.y + q.e * v * ahead + 3.4, y = miss ? y0 + Math.min(1, s.age * 2.2) * Math.min(20, d * .42) : y0, p = V(x, y, z).lerp(V(s.from.x + (x - s.from.x) * .8, s.from.y, s.from.z + (z - s.from.z) * .8), 1 - join);
        if (miss) { 
          s.old.unshift(p); s.old.length = Math.min(s.old.length, 11); for (let i = 0; i < s.old.length - 1; i++) fx.beams.add(s.old[i], s.old[i + 1], 1.1 * (1 - i / 11), s.col, .8 * (1 - i / 11), .2); fx.beams.add(p, p, 1.7, s.col, 1, .3);
        } else {
          const back = p.clone().sub(s.from), l = back.length(), tail = p.clone().addScaledVector(back, -Math.min(l, big ? 52 : 15) / Math.max(l, .01));
          fx.beams.add(tail, p, big ? 4.6 : 1.35, s.col, 1, big ? .3 : .2); if (big) { fx.beams.add(p, p, 6.4, s.col, 1, .3); if (fx.cloud) for (let i = 0; i < 5; i++) fx.cloud.add(p.clone().addScaledVector(back, -i * .8 / Math.max(l, 1)), rv(20), .7 + Math.random() * 1.1, .2 + Math.random() * .35, s.col); }
          if (Math.random() < dt * (big ? 90 : 22)) fx.puff(2, p, rv(big ? 34 : 16, 4), .16, 0, .35, s.col, 1, 1.5, -20);
        }
        s.p = p;
      }
      for (const id of live.keys()) if (!seen.has(id)) live.delete(id);
    },
    clear() { live.clear(); },
  };
}
