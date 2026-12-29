


import * as THREE from 'three';

THREE.ColorManagement.enabled = false; 
const C = (r, g, b) => new THREE.Vector3(r, g, b);
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const rgb = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];

export const LIGHTS = 6;
export const LOOK = {
  ground: 0x4a5178, walls: [0x4a68d8, 0x6a56d6, 0x3a86cc, 0x8456c8], stone: 0x7f86b8, neon: [0x37f0e0, 0xff4fa8, 0xffb52e, 0x7d8cff],
  u: {
    uSun: { value: V(-.62, .5, -.6).normalize() }, uSunCol: { value: C(1, .74, .56) }, uSky: { value: C(.62, .62, .86) }, uGnd: { value: C(.40, .28, .44) },
    uTop: { value: C(.09, .13, .42) }, uMid: { value: C(.50, .30, .66) }, uLow: { value: C(.98, .56, .44) },
    uFogCol: { value: C(.50, .34, .62) }, uFog: { value: new THREE.Vector2(70, 400) }, uShade: { value: C(.05, .04, .14) },
    uL: { value: Array.from({ length: LIGHTS }, () => new THREE.Vector4(0, -999, 0, 1)) }, uLc: { value: Array.from({ length: LIGHTS }, () => V(0, 0, 0)) },
  },
};

let lit = 0;
export const lights = {
  begin() { lit = 0; for (const c of LOOK.u.uLc.value) c.set(0, 0, 0); },
  add(p, col, power, reach) { if (lit >= LIGHTS) return; LOOK.u.uL.value[lit].set(p.x, p.y, p.z, reach); LOOK.u.uLc.value[lit++].set(col[0], col[1], col[2]).multiplyScalar(power); },
};


let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; seed = 7; draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
const grey = v => `rgb(${v | 0},${v | 0},${v | 0})`;


export function plateAtlas(no) {
  const q = 256;
  return canvasTex(q * 4, q * 2, x => {
    for (let i = 0; i < 8; i++) {
      x.save(); x.translate(i % 4 * q, (i >> 2) * q); x.beginPath(); x.rect(0, 0, q, q); x.clip();
      x.fillStyle = grey(236); x.fillRect(0, 0, q, q); x.lineWidth = 5; x.strokeStyle = 'rgba(20,20,50,.5)';
      const line = (...p) => { x.beginPath(); p.forEach(([a, b], k) => k ? x.lineTo(a * q, b * q) : x.moveTo(a * q, b * q)); x.stroke(); };
      if (i === 1) line([0, .3], [.6, .3], [.75, .45], [.75, 1]);
      if (i === 2) { line([0, .25], [1, .25]); line([.2, .25], [.2, 1]); }
      if (i === 3) { x.fillStyle = '#23243c'; x.fillRect(0, 0, q, q); x.fillStyle = grey(200); for (let k = 0; k < 4; k++) x.fillRect(16, 22 + k * 60, q - 32, 26); }
      if (i === 4) { x.fillStyle = grey(205); x.fillRect(0, 0, q, q); x.fillStyle = 'rgba(10,10,40,.45)'; for (let k = 0; k < 3; k++) x.fillRect(0, 40 + k * 80, q, 14); }
      if (i === 5) { x.fillStyle = grey(210); x.fillRect(0, q * .42, q, q * .16); }
      if (i === 6) { x.fillStyle = '#20203a'; x.font = `italic 800 ${q * .72}px "Barlow Condensed","Arial Narrow",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(no, q / 2, q * .54); }
      if (i === 7) { x.fillStyle = '#191a30'; x.fillRect(0, 0, q, q); x.strokeStyle = grey(150); x.lineWidth = 14; x.beginPath(); x.arc(q / 2, q / 2, q * .36, 0, 7); x.stroke(); }
      x.restore();
    }
  });
}

export const facadeTex = () => canvasTex(1024, 1024, x => { 
  const q = 1024, u = 128, lamp = ['#ffe4b8', '#ffe4b8', '#ffd596', '#ffe4b8', '#a8f0ff', '#ffb0dc'];
  const g = x.createLinearGradient(0, 0, q, q); g.addColorStop(0, grey(132)); g.addColorStop(.5, grey(100)); g.addColorStop(1, grey(132)); x.fillStyle = g; x.fillRect(0, 0, q, q);
  for (let i = 0; i < 8; i++) {
    let on = 0, c = '';
    for (let j = 0; j < 8; j++) {
      if (on-- <= 0) { on = 1 + rnd() * 4 | 0; c = rnd() < .46 ? lamp[rnd() * 6 | 0] : ''; }
      x.fillStyle = c || `rgba(20,24,70,${.35 + rnd() * .2})`; x.fillRect(j * u + 7, i * u + 30, u - 14, u - 52);
    }
    x.fillStyle = 'rgba(10,10,40,.55)'; x.fillRect(0, i * u, q, 12);
  }
});

export const groundTex = () => canvasTex(1024, 1024, x => { 
  const q = 1024, u = q / 40; x.fillStyle = grey(168); x.fillRect(0, 0, q, q);
  for (let k = 0; k < 18; k++) { const a = rnd() * q, b = rnd() * q, r = q * (.06 + rnd() * .14); for (const [m, n] of [[0, 0], [q, 0], [-q, 0], [0, q], [0, -q]]) { const g = x.createRadialGradient(a + m, b + n, r * .3, a + m, b + n, r); g.addColorStop(0, 'rgba(40,40,60,.55)'); g.addColorStop(1, 'rgba(40,40,60,0)'); x.fillStyle = g; x.fillRect(0, 0, q, q); } }
  x.strokeStyle = 'rgba(15,15,40,.5)'; x.lineWidth = .16 * u; for (let i = 0; i <= 40; i += 10) { x.beginPath(); x.moveTo(i * u, 0); x.lineTo(i * u, q); x.moveTo(0, i * u); x.lineTo(q, i * u); x.stroke(); }
  x.fillStyle = '#fff'; for (let i = 1; i < 40; i += 8) x.fillRect(19.7 * u, i * u, .6 * u, 4 * u);
});


const ENV = `uniform vec3 uTop,uMid,uLow,uSun,uSunCol;
vec3 env(vec3 d){float y=d.y;vec3 q=mix(uLow,uMid,smoothstep(.0,.30,y));q=mix(q,uTop,smoothstep(.22,.75,y));q=mix(q,uMid*.35,smoothstep(.02,-.25,y));float s=max(dot(d,normalize(vec3(uSun.x,.1,uSun.z))),0.);return q+uSunCol*(pow(s,6.)*.35+pow(s,60.)*.5);}
`;


export function material(map, kind, own) {
  const m = new THREE.ShaderMaterial({
    defines: kind === 'shadow' ? { SHADOW: 1 } : kind === 'mirror' ? { LIGHTS, MIRROR: 1 } : { LIGHTS },
    uniforms: { map: { value: map }, uHit: { value: 0 }, uHitP: { value: V(0, 0, 0) }, uRim: { value: C(0, 0, 0) }, uFade: { value: 1 }, uFogMax: { value: 1 }, uGround: { value: 0 }, uGloss: { value: .25 }, uWin: { value: 0 }, uPow: { value: 1 }, ...own, ...LOOK.u },
    vertexShader: `
attribute vec4 acol; uniform vec3 uSun; uniform vec2 uFog; varying vec4 vC; varying vec3 vN,vP; varying vec2 vU; varying float vF;
void main(){
  mat4 M=modelMatrix; vC=acol;
  #ifdef USE_INSTANCING
  M=M*instanceMatrix;
  #endif
  #ifdef USE_INSTANCING_COLOR
  vC.rgb*=instanceColor;
  #endif
  vec4 w=M*vec4(position,1.); vN=normalize(mat3(M)*normal);
  #ifdef SHADOW
  w.xyz-=uSun*max(w.y-.08,0.)/uSun.y; w.y=.08;
  #endif
  vP=w.xyz;
  #ifdef MIRROR
  w.y=-w.y; w.x+=sin(w.y*2.3)*.10;
  #endif
  vec4 mv=viewMatrix*w; vF=smoothstep(uFog.x,uFog.y,length(mv.xyz)); gl_Position=projectionMatrix*mv; vU=uv;
}`,
    fragmentShader: kind === 'shadow' ? `uniform vec3 uShade; uniform float uFade; varying float vF; void main(){gl_FragColor=vec4(uShade,.5*(1.-vF)*uFade);}` : ENV + `
uniform sampler2D map; uniform vec3 uSky,uGnd,uFogCol,uHitP,uRim; uniform float uHit,uFogMax,uGround,uFade,uGloss,uWin,uPow; uniform vec4 uL[LIGHTS]; uniform vec3 uLc[LIGHTS];
varying vec4 vC; varying vec3 vN,vP; varying vec2 vU; varying float vF;
void main(){
  float fog=min(vF,uFogMax);
  vec3 t=texture2D(map,vU).rgb, b=t*vC.rgb, N=normalize(vN), E=normalize(cameraPosition-vP);
  float wet=uGround*(1.-t.r); if(uGround>.5) N=normalize(N+vec3(sin(vP.x*1.7+vP.z*.6),0.,cos(vP.z*1.9-vP.x*.5))*.012*smoothstep(110.,25.,distance(cameraPosition,vP)));
  vec3 R=reflect(-E,N); float nv=max(dot(N,E),0.), fr=pow(1.-nv,4.), nl=dot(N,uSun);
  vec3 c=b*(mix(uGnd,uSky,N.y*.5+.5)+uSunCol*max(nl*.8+.2,0.)*.85);
  vec3 e=env(R); float g=uGloss*(.16+.84*fr);
  c+=e*g*.8+vec3(1.,.95,.92)*smoothstep(.50,.56,R.y)*smoothstep(.86,.70,R.y)*uGloss*.11; // one long soft highlight, as on a car
  c=mix(c,e*vec3(.72,.66,.80),uGround*clamp(.16+wet*.6+fr*.6,0.,.85));
  c+=uRim*pow(1.-nv,3.);
  vec3 z=vec3(0.); for(int i=0;i<LIGHTS;i++){vec3 d=uL[i].xyz-vP;float r=uL[i].w,a=1./(1.+dot(d,d)/(r*r)*4.);vec3 l=normalize(d);
    z+=uLc[i]*a*a*(b*1.7+.05)*(.3+.7*max(dot(N,l),0.)); z+=uLc[i]*a*(uGround*1.1+uGloss*.35)*pow(max(dot(R,l),0.),mix(26.,46.,uGround));}
  c+=z*max(0.,1.25-max(c.r,max(c.g,c.b)))/(1.+max(z.r,max(z.g,z.b))); // a light never washes a machine out
  float w=uWin*smoothstep(.62,.8,max(t.r,max(t.g,t.b))); c=mix(c,t*1.02,w);
  c=mix(c,vC.rgb*uPow,vC.a);
  if(uHit>0.){float d=length(vP-uHitP); c+=vec3(1.,.75,.45)*uHit*smoothstep(4.2,.4,d)*.9;}
  vec3 f=mix(uFogCol,uLow,pow(max(dot(-E,normalize(vec3(uSun.x,.1,uSun.z))),0.),5.)*.7);
  gl_FragColor=vec4(mix(c,f,fog*(1.-max(vC.a,w)*.55)),uFade);
  #ifdef MIRROR
  gl_FragColor.a=.42*smoothstep(17.,0.,vP.y)*(1.-fog);
  #endif
}` });
  if (kind === 'shadow') Object.assign(m, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, stencilWrite: true, stencilRef: 0, stencilFuncMask: 127, stencilFunc: THREE.EqualStencilFunc, stencilZPass: THREE.IncrementStencilOp });
  
  if (kind === 'mirror') Object.assign(m, { transparent: true, depthWrite: false, depthTest: false, side: THREE.BackSide, stencilWrite: true, stencilRef: 128, stencilFuncMask: 128, stencilFunc: THREE.EqualStencilFunc, stencilZPass: THREE.ZeroStencilOp });
  if (kind === 'street') Object.assign(m, { stencilWrite: true, stencilRef: 128, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
  return m;
}


export function fadeTo(m, v) { m.uniforms.uFade.value = v; if (!m.defines.SHADOW) { m.transparent = v < .995; m.depthWrite = v >= .995; } }

export function makeSky() {
  const u = LOOK.u, sky = new THREE.Mesh(new THREE.SphereGeometry(1400, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uTop: u.uTop, uMid: u.uMid, uLow: u.uLow, uSun: u.uSun, uSunCol: u.uSunCol, t: { value: 0 } },
    vertexShader: 'varying vec3 d; void main(){d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: ENV + `uniform float t; varying vec3 d;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float F(vec2 p){float v=0.,m=.5;for(int i=0;i<4;i++){v+=m*n(p);p=p*2.03+7.;m*=.5;}return v;}
void main(){vec3 D=normalize(d);float y=max(D.y,0.);vec3 q=env(vec3(D.x,max(D.y,.0),D.z));
 vec2 p=D.xz/(D.y+.2); float k=smoothstep(.50,.72,F(vec2(p.x*.55+t*.004,p.y*2.1)))*smoothstep(.03,.16,y)*smoothstep(.75,.3,y);
 q=mix(q,mix(vec3(1.,.62,.55),vec3(.80,.42,.72),smoothstep(.05,.35,y)),k*.55);
 vec2 s=vec2(atan(D.x,D.z)*90.,D.y*150.);float r=h(floor(s));q+=vec3(.9,.92,1.)*step(.985,r)*smoothstep(.45,.1,length(fract(s)-.5))*smoothstep(.35,.7,y)*(.6+.4*sin(t*1.3+r*900.));
 gl_FragColor=vec4(min(q,vec3(1.04)),1.);}`,
  }));
  sky.renderOrder = -5; sky.frustumCulled = false; return sky;
}


export function makeScreen(renderer) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), scene = new THREE.Scene(); scene.add(quad); quad.frustumCulled = false;
  const pass = fs => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, g: { value: null }, g2: { value: null }, r: { value: new THREE.Vector2() }, k: { value: 0 }, w: { value: 0 }, q: { value: V(1, 1, 1) } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D t,g,g2;uniform vec2 r;uniform float k,w;uniform vec3 q;' + fs });
  const last = pass(`float h(float n){return fract(sin(n)*43758.5);}
void main(){vec3 c=texture2D(t,u).rgb+texture2D(g,u).rgb*.55+texture2D(g2,u).rgb*.6;vec2 d=u-.5;float l=length(d);
if(w>.01){float a=atan(d.y,d.x)*26.,i=floor(a),f=abs(fract(a)-.5),z=h(i),y=fract(l*1.6-k*(1.6+z)+z*7.);c+=mix(q,vec3(1.),.35)*step(.62,h(i*3.1))*smoothstep(.16,.0,f)*smoothstep(0.,.12,y)*smoothstep(.5,.12,y)*smoothstep(.36,.62,l)*w*.6;}
c*=1.-dot(d,d)*.35;float m=max(c.r,max(c.g,c.b)),o=max(m-1.,0.);c=mix(c/max(m,1.),vec3(1.),clamp(o*.4,0.,1.));gl_FragColor=vec4(c,1.);}`);
  const bright = pass('void main(){vec3 c=texture2D(t,u).rgb;float m=max(c.r,max(c.g,c.b));gl_FragColor=vec4(min(c*smoothstep(1.08,1.5,m),vec3(3.)),1.);}');
  const copy = pass('void main(){gl_FragColor=texture2D(t,u);}');
  const blur = pass('void main(){vec3 c=vec3(0.);float q=0.;for(int i=-5;i<=5;i++){float f=float(i),z=exp(-f*f*.09);c+=texture2D(t,u+r*f).rgb*z;q+=z;}gl_FragColor=vec4(c/q,1.);}');
  let rt, a, b, c, d; const run = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(scene, cam); };
  const soft = (x, y) => { blur.uniforms.t.value = x.texture; blur.uniforms.r.value.set(1.3 / x.width, 0); run(blur, y); blur.uniforms.t.value = y.texture; blur.uniforms.r.value.set(0, 1.3 / x.height); run(blur, x); };
  const half = { type: THREE.HalfFloatType }; 
  return {
    size(w, h) { [rt, a, b, c, d].forEach(t => t && t.dispose()); rt = new THREE.WebGLRenderTarget(w, h, { ...half, stencilBuffer: true, samples: 4 }); renderer.properties.get(rt).__ignoreDepthValues = true;  [a, b] = [0, 0].map(() => new THREE.WebGLRenderTarget(w >> 2, h >> 2, half)); [c, d] = [0, 0].map(() => new THREE.WebGLRenderTarget(w >> 4, h >> 4, half)); },
    draw(world, camera, time, rush = 0, col) {
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(world, camera);
      bright.uniforms.t.value = rt.texture; run(bright, a); soft(a, b); copy.uniforms.t.value = a.texture; run(copy, c); soft(c, d);
      const u = last.uniforms; u.t.value = rt.texture; u.g.value = a.texture; u.g2.value = c.texture; u.k.value = time; u.w.value = rush; if (col) u.q.value.set(...col); run(last, null);
    },
  };
}
