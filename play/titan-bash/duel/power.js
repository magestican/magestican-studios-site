


import * as THREE from 'three';
import { V } from './look.js';
import { LIGHT } from './fx.js';


export function makeCloud(scene, max = 7000) {
  const g = new THREE.BufferGeometry(), A = {};
  for (const [k, n] of [['position', 3], ['b', 4], ['v', 3], ['c', 3]]) g.setAttribute(k, A[k] = new THREE.BufferAttribute(new Float32Array(max * n), n).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.ShaderMaterial({
    ...LIGHT, uniforms: { t: { value: 0 }, h: { value: 600 } },
    vertexShader: `uniform float t,h;attribute vec4 b;attribute vec3 v,c;varying vec3 C;varying float O;
void main(){float a=t-b.x,f=a/b.y;C=c;O=0.;gl_PointSize=0.;gl_Position=vec4(2.,2.,2.,1.);if(b.y<=0.||a<0.||f>=1.)return;
vec3 p=position+v*(1.-exp(-2.2*a))/2.2+f*1.3*vec3(sin(a*1.1+b.w*7.),.6*sin(a*.8+b.w*5.),cos(a*.9+b.w*9.));p.y=max(p.y,.2);
vec4 q=viewMatrix*vec4(p,1.);if(q.z>-6.)return;O=smoothstep(0.,.06,f)*smoothstep(1.,.35,f)*smoothstep(6.,20.,-q.z)*(.75+.25*sin(a*2.4+b.w*6.));
gl_PointSize=clamp(b.z*(1.-f*.45)*projectionMatrix[1][1]*h/-q.z,1.6,34.);gl_Position=projectionMatrix*q;}`,
    fragmentShader: `varying vec3 C;varying float O;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float A=pow(1.-r,1.6)*O,k=pow(1.-r,4.)*O;gl_FragColor=vec4(C*A*1.9+vec3(1.1)*k,A*.25);}`,
  });
  const mesh = new THREE.Points(g, m); mesh.frustumCulled = false; mesh.renderOrder = 6; scene.add(mesh);
  let at = 0, from = 0, fresh = 0, seed = 0;
  return {
    height(px) { m.uniforms.h.value = px; },
    add(p, v, life, size, col) {
      A.position.setXYZ(at, p.x, p.y, p.z); A.v.setXYZ(at, v.x, v.y, v.z); A.c.setXYZ(at, col[0], col[1], col[2]); A.b.setXYZW(at, m.uniforms.t.value, life, size, seed = (seed + .618) % 1);
      if (!fresh) from = at; fresh++; at = (at + 1) % max;
    },
    step(dt) {
      m.uniforms.t.value += dt; if (!fresh) return;
      for (const a of Object.values(A)) { 
        const n = a.itemSize, end = from + fresh; if (fresh >= max) a.addUpdateRange(0, max * n); else { a.addUpdateRange(from * n, (Math.min(end, max) - from) * n); if (end > max) a.addUpdateRange(0, (end - max) * n); }
        a.needsUpdate = true;
      }
      fresh = 0;
    },
    clear() { A.b.array.fill(0); A.b.clearUpdateRanges(); A.b.needsUpdate = true; fresh = 0; },
  };
}


export function makeRing(parent, col, z) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    ...LIGHT, uniforms: { c: { value: V(...col) }, o: { value: 0 }, a: { value: 0 }, w: { value: 0 } },
    vertexShader: 'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 c;uniform float o,a,w;varying vec2 q;float L(float d,float s){return smoothstep(s,0.,abs(d));}
void main(){float r=length(q),t=atan(q.y,q.x);if(r>1.)discard;
float s1=smoothstep(.02,.06,abs(fract((t+a)*.9549)-.5)-.09),s2=smoothstep(.02,.08,abs(fract((t-a*1.7)*.4775)-.5)-.12);
float glow=L(r-.84,.14)*.55+L(r-.62,.12)*s1*.5+L(r-.36,.1)*s2*.35,core=L(r-.84,.032)+L(r-.62,.045)*s1+L(r-.36,.035)*s2*.8;
float rays=pow(max(0.,cos(t*6.+a*.6)),24.)*smoothstep(.36,.6,r)*smoothstep(1.,.6,r)*w;
float clear=mix(.22,1.,smoothstep(.45,.8,r));glow*=clear;core*=clear; // the middle stays thin: the machine's own head and back are seen through it
gl_FragColor=vec4((c*(glow*1.7+core*.9+rays*1.1)+vec3(1.1)*core*.7)*o,(glow*.18+core*.5)*o);}`,
  }));
  m.position.z = z; m.renderOrder = 6; m.visible = false; m.userData.light = true; parent.add(m);
  return { mesh: m, set(size, power, turn, rays) { m.visible = power > .02; m.scale.setScalar(Math.max(.01, size)); const u = m.material.uniforms; u.o.value = power; u.a.value = turn; u.w.value = rays; } };
}


const GHOSTS = 4;
export function makeGhosts(scene, meshes, col) {
  const u = { c: { value: V(...col) }, a: { value: new Array(GHOSTS).fill(0) }, foe: { value: V(0, -999, 0) } }, zero = new THREE.Matrix4().makeScale(0, 0, 0);
  const mat = new THREE.ShaderMaterial({
    ...LIGHT, side: THREE.FrontSide, uniforms: u,
    vertexShader: `uniform vec3 foe;uniform float a[${GHOSTS}];varying float O;varying vec3 N,E;void main(){O=a[gl_InstanceID];mat4 M=modelMatrix*instanceMatrix;vec4 w=M*vec4(position,1.);N=normalize(mat3(M)*normal);E=cameraPosition-w.xyz;vec3 T=foe-cameraPosition;float l=length(T),s=length(cross(normalize(E),T))/l;O*=smoothstep(8./l,15./l,s);gl_Position=O<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*w;}`,
    fragmentShader: 'uniform vec3 c;varying float O;varying vec3 N,E;void main(){float r=pow(1.-max(dot(normalize(N),normalize(E)),0.),1.5);gl_FragColor=vec4(c*(.03+r*.34)*O,.05*O);}',
  });
  const all = meshes.map(m => { const i = new THREE.InstancedMesh(m.geometry, mat, GHOSTS); i.frustumCulled = false; i.renderOrder = 5; i.visible = false; scene.add(i); return i; });
  let at = 0, on = false;
  return {
    stamp(root) { at = (at + 1) % GHOSTS; u.a.value[at] = 1; meshes.forEach((m, k) => { let o = m; while (o && o !== root) o = o.parent; all[k].setMatrixAt(at, o ? m.matrixWorld : zero); all[k].instanceMatrix.needsUpdate = true; }); },
    step(dt, foe) { u.foe.value.set(foe.x, foe.y + 9, foe.z); let any = false; for (let i = 0; i < GHOSTS; i++) { u.a.value[i] = Math.max(0, u.a.value[i] - dt / .55); any = any || u.a.value[i] > .01; } if (any !== on) { on = any; for (const i of all) i.visible = on; } },
    clear() { u.a.value.fill(0); },
    leave() { for (const i of all) { scene.remove(i); i.dispose(); } },
  };
}
