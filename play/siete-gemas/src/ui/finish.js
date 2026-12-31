


import { brand, border } from './brand.js';




const NONE = { gloss: 18, coat: 0, soft: 0, foil: 0, brush: 0, spark: 0, crease: 0, lacquer: 0, glass: 0 };
export const FINISH = Object.fromEntries(Object.entries({
  champion: { gloss: 14, coat: .8, soft: .3, brush: 1.3 },                             
  spell: { gloss: 60, coat: .6, brush: .15 },                                        
  'champion-gold': { gloss: 90, coat: .3, foil: 1, brush: .8, spark: .8 },             
  'spell-gold': { gloss: 90, coat: .3, foil: 2, brush: .3, spark: .5 },                
  pack: { gloss: 40, coat: .55, crease: 1 },                                           
  back: { gloss: 50, coat: 0, lacquer: 1 },                                           
  stone: { gloss: 160, coat: .9, glass: 1 },                                           
}).map(([k, f]) => [k, { ...NONE, ...f }]));

const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x,-p.y)*.5+.5;gl_Position=vec4(p,0,1);}';
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D art,frame,relief,hole;uniform vec2 lean,at,size;uniform float gloss,coat,soft,foil,brush,spark,crease,lacquer,glass;
float lum(vec2 q){return dot(texture2D(art,at+q*size).rgb,vec3(.3,.59,.11));}
float hash(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
float lump(vec2 q){vec2 c=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(hash(c),hash(c+vec2(1.,0.)),f.x),mix(hash(c+vec2(0.,1.)),hash(c+1.),f.x),f.y);}
float fold(vec2 q){return abs(lump(q*vec2(7.,10.)+3.)-.5)+.5*abs(lump(q*vec2(15.,21.))-.5);}
// a studio: one big window of light, one narrow strip beside it
float room(vec3 r,float s){float a=r.x*.8+r.y*.6;return smoothstep(.1-s,.13+s,a)*(1.-smoothstep(.5-s*.4,.54+s,a))+(.55-s)*smoothstep(-.44,-.4,a)*(1.-smoothstep(-.34,-.3,a));}
// the same window seen in a hard clear coat: two bright panes with a sharp edge, and the picture free on both sides of them
float pane(vec3 r){float a=r.x*.8+r.y*.6;return smoothstep(.13,.142,a)*(1.-smoothstep(.262,.274,a))+.7*smoothstep(.292,.304,a)*(1.-smoothstep(.325,.337,a));}
void main(){
  vec4 f=texture2D(frame,v),n=texture2D(relief,v);float open=texture2D(hole,v).a;
  vec3 view=normalize(vec3((v-.5)*vec2(.5,.7)+lean*.9,1.));vec3 key=normalize(vec3(-.45-lean.x*1.5,-.6-lean.y*1.5,.75));
  vec3 light=vec3(0.),fold3=vec3(0.);vec3 up=normalize(vec3((n.rg-.5)*2.4,.62));
  if(crease>0.){vec2 e=vec2(.004,.003);fold3=vec3(fold(v+vec2(e.x,0.))-fold(v-vec2(e.x,0.)),fold(v+vec2(0.,e.y))-fold(v-vec2(0.,e.y)),0.)*crease*-1.9;}
  if(n.b>.2&&open<.98){
    vec3 N=normalize(up+fold3);vec3 r=reflect(-view,N);
    float s=pow(max(dot(N,normalize(key+view)),0.),gloss)*1.1+room(r,soft*.4+crease*.13)*(.16+.3*step(.5,foil)+.4*crease);
    vec3 c=mix(vec3(1.),f.rgb/max(max(f.r,max(f.g,f.b)),.2),.55);light=c*s;
    if(lacquer>0.)light=light*.6+vec3(.93,.97,1.)*pane(reflect(-view,normalize(vec3((v-.5)*.22+(n.rg-.5)*.06,1.)))+vec3(.05,.03,0.))*lacquer*.36;
  }
  if(open>.02){
    vec3 l;
    if(glass>.5){
      vec3 N=normalize(up+vec3((v-.5)*.8,0.));vec2 q=(v-.5)*2.+lean*.5;
      float s=pow(max(dot(N,normalize(key+view)),0.),gloss)+room(reflect(-view,N),0.)*coat*.5;
      vec3 c=f.rgb/max(max(f.r,max(f.g,f.b)),.2);
      l=vec3(s)+c*smoothstep(.1,.75,dot(q,vec2(.62,.78)))*.5;
    }else{
      vec2 e=vec2(.0028,.002);float h=lum(v);vec2 g=vec2(lum(v+vec2(e.x,0.))-lum(v-vec2(e.x,0.)),lum(v+vec2(0.,e.y))-lum(v-vec2(0.,e.y)));
      vec3 N=normalize(vec3(-g*brush*1.6,1.)+fold3*.6);vec3 r=reflect(-view,N);float w=soft+crease>0.?room(r+vec3(-.1,0.,0.),soft+crease*.13):pane(reflect(-view,vec3(0.,0.,1.)));
      l=vec3(1.,.98,.94)*(w*coat*.42+pow(max(dot(N,normalize(key+view)),0.),mix(70.,16.,step(.01,soft)))*brush*.2);
      if(foil>.5){
        float metal=smoothstep(.34,.85,h);                                // leaf lies where the painter put his lights, so a face keeps its shadows
        vec2 d=vec2(v.x*5.+v.y*7.3,v.x*5.-v.y*7.3),cell=foil>1.5?floor(d):floor(vec2(v.x*4.+.4,v.y*5.8+.2));
        float t=(v.x*1.1+v.y*.8)*3.+(lean.x*3.2+lean.y*2.6)+(hash(cell)-.5)*(foil>1.5?.34:.2),band=pow(.5+.5*sin(t*3.1416),foil>1.5?3.:5.);
        vec3 gold=mix(vec3(1.,.55,.1),vec3(1.,.9,.5),.5+.5*sin(t*6.));
        vec3 prism=.5+.5*cos(6.2832*(t*.8+vec3(0.,.33,.67)));
        l+=(foil>1.5?mix(prism,vec3(1.),.12):gold)*(band*.75+.14)*(.1+.9*metal)*.72;
      }
    }
    light=mix(light,l,open);
  }
  if(spark>0.){                                                              // a grain answers to one angle only
    vec2 q=v*vec2(150.,218.),c=floor(q);float k=hash(c),turn=fract(k*7.+lean.x*1.7+lean.y*1.3);
    float on=step(.965,hash(c+9.))*smoothstep(.1,0.,abs(turn-.5))*smoothstep(.5,.1,length(fract(q)-.5));
    light+=vec3(1.,.95,.8)*on*spark*(open>.5?smoothstep(.3,.7,lum(v)):step(.2,n.b));
  }
  light*=max(f.a,open);float a=clamp(max(light.r,max(light.g,light.b)),0.,1.);gl_FragColor=vec4(min(light,vec3(1.)),a);
}`;

const MAXW = 624, MAXH = 912, live = new Map(), pics = new Map(), NUM = Object.keys(NONE);
let gl, prog, screen, still = false, raf = 0, tick = 0, hand = null, handAt = -1e9;
const U = {};

function start() {
  if (gl !== undefined) return gl;
  screen = document.createElement('canvas'); screen.width = MAXW; screen.height = MAXH; gl = screen.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return gl = null;
  const part = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(prog, s); };
  prog = gl.createProgram(); part(gl.VERTEX_SHADER, VERT); part(gl.FRAGMENT_SHADER, FRAG); gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  for (const n of ['art', 'frame', 'relief', 'hole', 'lean', 'at', 'size', ...NUM]) U[n] = gl.getUniformLocation(prog, n);
  ['art', 'frame', 'relief', 'hole'].forEach((n, i) => gl.uniform1i(U[n], i));
  const none = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, none); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); pics.set('', none);
  screen.addEventListener('webglcontextlost', () => { gl = null; for (const e of live.keys()) drop(e); });
  return gl;
}
function pic(url) { 
  if (pics.has(url)) return pics.get(url);
  pics.set(url, null); const i = new Image();
  i.onload = () => { if (!gl) return; const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); for (const [k, x] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, x); pics.set(url, t); wake(); };
  i.src = url; return null;
}


export const breath = (now, k = 0) => [Math.sin(now / 1900 + k) * .1, Math.sin(now / 2700 + k * 2 + 1) * .07];

export const under = (x, y, cx, cy, w) => { const c = v => Math.max(-1, Math.min(1, v)); return [c((x - cx) / (w * .75)) * .26, c((y - cy) / (w * 1.1)) * .2]; };



export const LOWER = { weaver: .06, basilisk: .06, giant: .06 };

export function coats(card, type, gold, art) {
  const k = border(type, gold), stone = n => ({ into: '.' + n, kind: 'stone', side: 'front', w: 160, h: n === 'cost' ? 160 : 168, pics: ['', brand(`${n}-${card}`), brand(`relief-${n}`), brand(`window-${n}`)] });
  return [
    { into: '.face', before: '.words', kind: k, side: 'front', w: 0, pics: [art, brand(`frame-${k}`), brand(`relief-${k}`), brand(`window-${k}`)], at: [-.02, -.02 - (LOWER[card] || 0)], size: [1.04, 1.04] },
    stone('cost'), ...(type === 'unit' ? [stone('might')] : []),
    { into: '.back', kind: 'back', side: 'back', w: 312, h: 456, pics: ['', brand('back'), brand('relief-back'), ''] },
  ];
}

export const bag = art => [{ into: '.body,.lid', kind: 'pack', w: 624, h: 912, pics: [art, brand('pack'), brand('relief-pack'), brand('window-pack')], at: [-.141, -.2477], size: [1.282, 1.282] }];

export function calm(v) { still = v; }
export function wear(e, list, tilt = e.querySelector('.face')) { 
  if (live.has(e) || !start()) return;
  const coat = list.map(l => ({ ...l, out: [...e.querySelectorAll(l.into)].map(to => { const c = document.createElement('canvas'); c.className = 'fin'; to.insertBefore(c, (l.before && to.querySelector(l.before)) || to.querySelector(':scope > svg')); return { c, x: c.getContext('2d') }; }) })).filter(l => l.out.length);
  live.set(e, { coat, tilt, lean: [0, 0], k: live.size * 1.7, n: live.size }); wake();
}
export function drop(e) { const s = live.get(e); if (!s) return; for (const l of s.coat) for (const o of l.out) o.c.remove(); live.delete(e); if (s.tilt) s.tilt.style.rotate = ''; }
const wake = () => { raf ||= requestAnimationFrame(draw); };

function draw(now) {
  raf = 0; tick++; let seen = false; const many = live.size > 2 && !still;
  for (const [e, s] of live) {
    if (!e.isConnected) { live.delete(e); continue; }
    seen = true; const b = e.getBoundingClientRect(), away = e.classList.contains('flip');
    const to = still ? [.04, .03] : hand && now - handAt < 1400 ? under(hand[0], hand[1], b.x + b.width / 2, b.y + b.height / 2, b.width) : breath(now, s.k);
    s.lean = s.lean.map((v, i) => still ? to[i] : v + (to[i] - v) * .12);
    const [x, y] = s.lean, turn = Math.hypot(x, y);
    if (!still && s.tilt) s.tilt.style.rotate = turn > .002 && !away ? `${(-y / turn).toFixed(3)} ${(x / turn).toFixed(3)} 0 ${(turn * 1.25).toFixed(4)}rad` : '';
    if (many && (tick + s.n) % 2) continue;                                  
    for (const l of s.coat) {
      if (l.side && (l.side === 'back') !== away) continue;
      const t = l.pics.map(pic); if (t.includes(null)) continue;
      const f = FINISH[l.kind], w = l.w || ((e.pos?.w || 0) >= 250 ? MAXW : 416), h = l.h || w * 608 / 416;
      gl.viewport(0, MAXH - h, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      t.forEach((q, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, q); });
      gl.uniform2f(U.lean, x * 2.4, y * 2.4); gl.uniform2fv(U.at, l.at || [0, 0]); gl.uniform2fv(U.size, l.size || [1, 1]);
      for (const n of NUM) gl.uniform1f(U[n], f[n]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      for (const o of l.out) { if (o.c.width !== w) { o.c.width = w; o.c.height = h; } o.x.clearRect(0, 0, w, h); o.x.drawImage(screen, 0, 0, w, h, 0, 0, w, h); }
    }
  }
  if (seen && !still) wake();
}
if (globalThis.document) {
  addEventListener('pointermove', e => { hand = [e.clientX, e.clientY]; handAt = performance.now(); }, { passive: true });
  addEventListener('deviceorientation', e => { if (e.gamma === null || !live.size) return; hand = [innerWidth * (.5 + e.gamma / 60), innerHeight * (.5 + (e.beta - 45) / 60)]; handAt = performance.now(); });
}
