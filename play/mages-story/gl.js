
const NOISE = `float h1(float n){return fract(sin(n*12.9898)*43758.5453);}`;
const FILL = `#version 300 es
in vec2 q; out vec2 v; uniform vec4 box; uniform vec2 stage; uniform vec3 spin;      // spin: the point it turns round and how far; a picture() sets it, for all else it is 0
void main(){v=q; vec2 d=box.xy+q*box.zw-spin.xy; float c=cos(spin.z), n=sin(spin.z); vec2 p=(spin.xy+vec2(d.x*c-d.y*n,d.x*n+d.y*c))/stage; gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0,1);}`;

const PLACE = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D dreamT, clearT, freeT, ownT; uniform vec2 stage; uniform vec3 at; uniform float freed, dream, dim, alpha, time;
const vec2 S=vec2(1216.,832.);
void main(){
  vec2 p=(v*stage-at.yz)/at.x/S;
  vec2 e=min(p,1.-p)*S/70.; float ins=clamp(min(e.x,e.y),0.,1.); ins=ins*ins*(3.-2.*ins);
  vec3 air=vec3(0.);      // beyond the picture: its own mirrored air, of the dream and of the dark alike, or the dark stops at the edge of the picture
  if(ins<1.){ vec2 far=abs(mod(p+vec2(.006*sin(time*.11),.004*cos(time*.09))+1.,2.)-1.), b=vec2(.03,.02);
    air=mix(textureLod(clearT,far,5.).rgb+textureLod(clearT,far+b,5.).rgb+textureLod(clearT,far-b,5.).rgb,textureLod(dreamT,far,5.).rgb+textureLod(dreamT,far+b,5.).rgb+textureLod(dreamT,far-b,5.).rgb,dream)/3.; }
  vec3 shade=(textureLod(freeT,p,3.).rgb-textureLod(clearT,p,3.).rgb)*freed;      // the dream has no picture of its own without the creature: its shade is taken out of it, as soft as the dream is
  vec3 im=mix(mix(texture(clearT,p).rgb,texture(ownT,p).rgb,freed),max(texture(dreamT,p).rgb+shade,0.),dream);
  o=vec4(mix(air,im,ins)*dim*alpha,alpha);
}`;

const PICTURE = `#version 300 es
precision mediump float; in vec2 v; out vec4 o; uniform sampler2D tex; uniform float lit, alpha, flip; uniform highp vec4 cut;
void main(){ vec4 c=texture(tex,cut.xy+cut.zw*vec2(flip>0.?1.-v.x:v.x,v.y)); float g=dot(c.rgb,vec3(.333));
  o=vec4(mix(vec3(g)*.55,c.rgb,lit)*(.34+.66*lit),c.a)*alpha; }`;


const NIGHT = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform float alpha; uniform vec2 stage;
void main(){ vec2 d=abs(v-.5)*3.6; float q=exp(-(pow(d.x,2.6)+pow(d.y,2.6)))-.0098; q=max(q,0.)*alpha;
  q+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5)-.5)/255.; o=vec4(vec3(.012,.02,.05)*q,q); }`;

const GLOW = `#version 300 es
precision mediump float; in vec2 v; out vec4 o; uniform vec3 col; uniform float alpha, cover;
void main(){ float d=length(v-.5)*2., g=alpha*(exp(-d*d*5.)-.0067)*step(d,1.); o=vec4(col*g,min(1.,g)*cover); }`;


const FILM = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D tex; uniform vec2 stage; uniform vec4 put, front; uniform float alpha;
void main(){ vec2 p=v*stage, m=put.zw, s=((p-put.xy-m)/front.z+m)/stage; float a=alpha*(front.y>0.?1.-smoothstep(front.x-front.y,front.x,p.x):step(p.x,front.x));
  o=vec4(texture(tex,vec2(s.x,1.-s.y)).rgb*a,a); }`;


const BEAM = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform vec4 box; uniform vec4 edge, fade; uniform vec3 col; uniform float alpha, soft, dark;
void main(){ float x=box.x+v.x*box.z, t=v.y, m=min(x-mix(edge.x,edge.z,t),mix(edge.y,edge.w,t)-x);
  float g=smoothstep(0.,soft,m)*mix(fade.x,fade.y,t)*smoothstep(0.,fade.z,t)*smoothstep(0.,fade.w,1.-t)*alpha;
  o=dark>0.?vec4(col*g,g):vec4(col*g,0.); }`;


const FLY = `#version 300 es
precision highp float; ${NOISE}
layout(location=0) in vec2 a_p; layout(location=1) in vec2 a_rc; layout(location=2) in vec2 a_gh; layout(location=3) in float a_z; layout(location=4) in vec4 a_b;
uniform vec2 stage; uniform vec3 at; uniform float dream, k, time, alpha, still, gain; uniform vec3 touch; uniform vec4 beast; uniform vec2 mid; uniform vec3 lunge, pull[2]; uniform vec2 shift, by[2]; uniform vec3 hues[4]; uniform float own, face, boned; uniform highp sampler2D bones;
out vec3 col; out float soft;
vec2 held(float j,int r,vec2 p){ vec4 m=texelFetch(bones,ivec2(int(j+.5),r),0); return vec2(m.x*p.x-m.y*p.y,m.y*p.x+m.x*p.y)+m.zw; }      // where a bone has taken it: bones.js rows()
void main(){
  float s1=h1(float(gl_VertexID)*.013+.1), s2=h1(float(gl_VertexID)*.027+.7); vec2 p=a_p/16.; float r=a_rc.x/256., c=min(a_rc.y/256.,40.), z=a_z/256.;
  int h=int(a_gh.y+.5); bool his=h>7; if(his)h-=8;      // web.export.py marks the creature's own lights with 8, the lens discs with 4
  bool limb=boned>.5&&a_b.x<254.5;
  if(limb){ int r=int(a_b.w/255.*7.+s1*.999); p=mix(held(a_b.x,r,p),held(a_b.y,r,p),a_b.z/255.); }      // hair takes an older row, and so follows late
  float amp=(2.4+c*.35)*still;
  p+=amp*vec2(sin(time*.62+p.y*.017+z*.21),cos(time*.5+p.x*.013+z*.33));
  p+=still*(1.+c*.5)*vec2(sin(time*(.5+s1)+s2*40.),cos(time*(.4+s2)+s1*40.));
  float gone=0., near=1.;
  if(his){
    near=1.75*own; p.x=mid.x+(p.x-mid.x)*face;      // own = how much of its light it has; face -1 = it looks the other way
    vec2 to=shift, m=(p-beast.xy)/max(beast.z,1.); float head=exp(-dot(m,m)); p+=(p-mid)*beast.w;
    for(int i=0;i<2;i++){ vec2 e=(p-pull[i].xy)/pull[i].z; to+=by[i]*exp(-dot(e,e)); }      // a hand or a leg goes somewhere by itself
    p+=to+lunge.xy*(.25+.75*head)+(limb?0.:still)*vec2(0,2.5*sin(time*1.3+p.x*.01));      // what has bones breathes by itself
    gone=clamp((lunge.z-s1)*5.,0.,1.); p+=gone*gone*vec2((s2-.5)*420.,-120.-420.*s2);
  }
  vec2 q=at.yz+p*at.x, d=q-touch.xy; q+=normalize(d+.001)*touch.z*70.*exp(-dot(d,d)/9000.);
  float R=max(r*at.x,.42), D=c*dream*at.x, rad=R+D;
  gl_Position=vec4(q.x/stage.x*2.-1.,1.-q.y/stage.y*2.,0,1);
  gl_PointSize=clamp(rad*k*(2.+1.6*(1.-D/rad)),1.5,250.);
  soft=D/rad; bool lens=h>3; if(lens)h-=4;
  float e=a_gh.x/50.*gain*near*(1.-gone)*(.55+.45*mix(1.,sin(time*(.7+2.*s2)+s1*30.),still));
  e*=mix(1.,min(1.,(lens?5.:1.6)*(R*R)/(rad*rad)),smoothstep(0.,.5,soft));
  col=pow(hues[h],vec3(1.5))*pow(max(e,0.),.62)*alpha*(lens?.42*dream:1.);
}`;
const FLYF = `#version 300 es
precision mediump float; in vec3 col; in float soft; out vec4 o;
void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.)discard;
  o=vec4(col*mix(exp(-d*d*4.5),smoothstep(1.,.84,d)*(.7+.3*d*d),smoothstep(.15,.6,soft)),0.); }`;


const INK = `#version 300 es
precision highp float; ${NOISE}
layout(location=0) in vec4 a_ps; layout(location=1) in vec4 a_c; layout(location=2) in vec3 a_s;
uniform vec2 stage; uniform float k, time, alpha, still, t; uniform vec4 put; uniform vec3 touch;
out vec3 col;
void main(){
  float s=a_s.y, e=clamp(t*1.6-a_s.z*.6,0.,1.); e=e*e*(3.-2.*e);
  vec2 way=a_ps.xy-a_ps.zw; vec2 p=mix(a_ps.zw,a_ps.xy,e)+vec2(-way.y,way.x)*.35*sin(e*3.1416)*(s-.5);
  p+=still*.55*vec2(sin(time*(.8+s)+s*50.),cos(time*(.7+s)+s*80.));
  float c=cos(put.w), n=sin(put.w); p=put.xy+put.z*vec2(p.x*c-p.y*n,p.x*n+p.y*c);
  vec2 d=p-touch.xy; p+=normalize(d+.001)*touch.z*46.*exp(-dot(d,d)/3600.);
  gl_Position=vec4(p.x/stage.x*2.-1.,1.-p.y/stage.y*2.,0,1);
  gl_PointSize=clamp(a_s.x*k*7.4*mix(1.,put.z,.5),2.6,160.);
  col=a_c.rgb*pow(a_c.a,.6)*1.75*alpha*smoothstep(0.,.12,e+step(1.,t))*mix(1.,.72+.28*sin(time*(1.+2.*s)+s*90.),still);
}`;
const INKF = `#version 300 es
precision mediump float; in vec3 col; out vec4 o;
void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.)discard; o=vec4(col*(exp(-d*d*8.5)+.10*(1.-d)*(1.-d)),0.); }`;

export const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

export class GL {
  constructor(canvas) {
    const g = this.g = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!g) throw new Error('no webgl2');
    this.canvas = canvas;
    const make = (vs, fs) => {
      const p = g.createProgram();
      for (const [type, src] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]]) {
        const s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s);
        if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s));
        g.attachShader(p, s);
      }
      g.linkProgram(p);
      const u = {}, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const a = g.getActiveUniform(p, i).name; u[a.replace('[0]', '')] = g.getUniformLocation(p, a); }
      return { p, u };
    };
    this.prog = { place: make(FILL, PLACE), picture: make(FILL, PICTURE), glow: make(FILL, GLOW), night: make(FILL, NIGHT), film: make(FILL, FILM), beam: make(FILL, BEAM), fly: make(FLY, FLYF), ink: make(INK, INKF) };
    this.quad = g.createVertexArray(); g.bindVertexArray(this.quad);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), g.STATIC_DRAW);
    for (const n of ['place', 'picture', 'glow', 'night', 'beam', 'film']) { const l = g.getAttribLocation(this.prog[n].p, 'q'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0); }
    g.enable(g.BLEND); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    this.hues = new Float32Array(['#4dffa6', '#4fdcff', '#a583ff', '#ffd060'].flatMap(rgb));
    this.touch = [0, 0, 0]; this.time = 0; this.still = 1;
  }
  size(w, h, sw, sh) { this.canvas.width = w; this.canvas.height = h; this.stage = [sw, sh]; this.k = w / sw; this.pan(); }
  
  pan(x = 0, y = 0) { this.by = [Math.round(x * this.k), Math.round(-y * this.k)]; this.g.viewport(...this.by, this.canvas.width, this.canvas.height); }
  
  film(draw) {
    const g = this.g, { width: w, height: h } = this.canvas, f = this.reel ||= { t: g.createTexture(), b: g.createFramebuffer() }; g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, f.t);
    if (f.w !== w || f.h !== h) { [f.w, f.h] = [w, h]; g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null); for (const n of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, n, g.LINEAR); for (const n of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, n, g.CLAMP_TO_EDGE); }
    g.bindFramebuffer(g.FRAMEBUFFER, f.b); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, f.t, 0); g.bindTexture(g.TEXTURE_2D, null); g.clear(g.COLOR_BUFFER_BIT); try { draw(); } finally { g.bindFramebuffer(g.FRAMEBUFFER, null); }
  }
  
  lay({ alpha = 1, zoom = 1, x = 0, y = 0, front = 1e6, edge = 0 }, mid) { if (alpha > .003) this.flat('film', [0, 0, ...this.stage], (u, g) => { g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.reel.t); g.uniform1i(u.tex, 0); g.uniform4f(u.put, x, y, ...mid); g.uniform4f(u.front, Math.min(front, 1e6), edge, zoom, 0); g.uniform1f(u.alpha, alpha); }); }
  texture(img, old) {
    const g = this.g, t = old || g.createTexture(); g.bindTexture(g.TEXTURE_2D, t);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, img); g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
    for (const w of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, w, g.CLAMP_TO_EDGE);
    return t;
  }
  points(data, stride, attrs) {
    const g = this.g, vao = g.createVertexArray(), b = g.createBuffer(); g.bindVertexArray(vao);
    g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, data, g.STATIC_DRAW);
    attrs.forEach(([n, type, off], i) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, type, false, stride, off); });
    return { vao, b, n: data.byteLength / stride };
  }
  lights(buf) { const g = this.g; return this.points(buf, 12, [[2, g.SHORT, 0], [2, g.UNSIGNED_SHORT, 4], [2, g.UNSIGNED_BYTE, 8], [1, g.UNSIGNED_SHORT, 10]]); }
  
  tie(p, ties) { const g = this.g; g.bindVertexArray(p.vao); p.tie = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, p.tie); g.bufferData(g.ARRAY_BUFFER, ties, g.STATIC_DRAW); g.enableVertexAttribArray(4); g.vertexAttribPointer(4, 4, g.UNSIGNED_BYTE, false, 4, 0); return p; }
  bones(rows, high) {
    const g = this.g, wide = rows.length / 4 / high; g.activeTexture(g.TEXTURE4); g.bindTexture(g.TEXTURE_2D, this.skeleton ||= g.createTexture());      
    if (!this.boned) { this.boned = true; for (const n of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, n, g.NEAREST); }
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA32F, wide, high, 0, g.RGBA, g.FLOAT, rows); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.activeTexture(g.TEXTURE0);
  }
  ink(f32) { const g = this.g; return this.points(f32, 44, [[4, g.FLOAT, 0], [4, g.FLOAT, 16], [3, g.FLOAT, 32]]); }
  free(p) { this.g.deleteBuffer(p.b); this.g.deleteVertexArray(p.vao); }
  use(name) {
    const { p, u } = this.prog[name], g = this.g; g.useProgram(p); g.uniform2fv(u.stage, this.stage);
    if (u.time) g.uniform1f(u.time, this.time); if (u.k) g.uniform1f(u.k, this.k); if (u.still) g.uniform1f(u.still, this.still); if (u.touch) g.uniform3fv(u.touch, this.touch);
    return u;
  }
  flat(name, box, set, add) {
    const g = this.g, u = this.use(name); g.bindVertexArray(this.quad); g.blendFunc(g.ONE, add ? g.ONE : g.ONE_MINUS_SRC_ALPHA);
    g.uniform4fv(u.box, box); set(u, g); g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
  }
  place(pl, at, dream, dim, alpha, freed = 0) {
    this.flat('place', [0, 0, ...this.stage], (u, g) => {
      g.activeTexture(g.TEXTURE3); g.bindTexture(g.TEXTURE_2D, pl.own || pl.free || pl.clear); g.uniform1i(u.ownT, 3);      
      g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D, pl.free || pl.clear); g.uniform1i(u.freeT, 2); g.uniform1f(u.freed, freed);
      g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, pl.clear); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, pl.dream);
      g.uniform1i(u.dreamT, 0); g.uniform1i(u.clearT, 1); g.uniform3fv(u.at, at); g.uniform1f(u.dream, dream); g.uniform1f(u.dim, dim); g.uniform1f(u.alpha, alpha);
    });
  }
  picture(tex, box, { lit = 1, alpha = 1, flip = 0, cut = [0, 0, 1, 1], spin = [0, 0, 0] } = {}) {      
    this.flat('picture', box, (u, g) => { g.bindTexture(g.TEXTURE_2D, tex); g.uniform1i(u.tex, 0); g.uniform1f(u.lit, lit); g.uniform1f(u.alpha, alpha); g.uniform1f(u.flip, flip); g.uniform4fv(u.cut, cut); g.uniform3fv(u.spin, spin); });
  }
  night(x, y, rx, ry, much) { this.flat('night', [x - rx * 1.8, y - ry * 1.8, rx * 3.6, ry * 3.6], (u, g) => g.uniform1f(u.alpha, much)); }
  
  glow(x, y, rx, ry, col, alpha, cover = 0) { this.flat('glow', [x - rx, y - ry, rx * 2, ry * 2], (u, g) => { g.uniform3fv(u.col, col); g.uniform1f(u.alpha, alpha); g.uniform1f(u.cover, cover); }); }
  
  beam([a, b, y0], [c, d, y1], col, alpha, { soft = 20, fade = [1, 1], ends = [.001, .001], dark = false } = {}) {
    if (alpha <= .003) return; const x0 = Math.min(a, c), x1 = Math.max(b, d);
    this.flat('beam', [x0, y0, x1 - x0, y1 - y0], (u, g) => { g.uniform4f(u.edge, a, b, c, d); g.uniform4f(u.fade, ...fade, ...ends); g.uniform3fv(u.col, col); g.uniform1f(u.alpha, alpha); g.uniform1f(u.soft, soft); g.uniform1f(u.dark, dark ? 1 : 0); }, !dark);
  }
  
  within([x, y, w, h], draw) { const g = this.g, k = this.k; g.enable(g.SCISSOR_TEST); g.scissor(Math.round(x * k) + this.by[0], Math.round(this.canvas.height - (y + h) * k) + this.by[1], Math.max(0, Math.round(w * k)), Math.max(0, Math.round(h * k))); draw(); g.disable(g.SCISSOR_TEST); }
  flies(p, part, { at, dream, alpha, gain, beast = [0, 0, 1, 0], mid = [0, 0], lunge = [0, 0, 0], shift = [0, 0], pull = [0, 0, 1, 0, 0, 1], by = [0, 0, 0, 0], own = 1, face = 1, bones = null }) {
    if (bones) this.bones(bones, 8); const g = this.g, u = this.use('fly'); g.bindVertexArray(p.vao); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_COLOR);      
    g.uniform3fv(u.at, at); g.uniform1f(u.dream, dream); g.uniform1f(u.alpha, alpha); g.uniform1f(u.gain, gain); g.uniform3fv(u.hues, this.hues);
    g.uniform4fv(u.beast, beast); g.uniform2fv(u.mid, mid); g.uniform3fv(u.lunge, lunge); g.uniform2fv(u.shift, shift); g.uniform3fv(u.pull, pull); g.uniform2fv(u.by, by); g.uniform1f(u.own, own); g.uniform1f(u.face, face); g.uniform1i(u.bones, 4); g.uniform1f(u.boned, bones ? 1 : 0); g.drawArrays(g.POINTS, 0, Math.floor(p.n * part));
  }
  draw(p, { x = 0, y = 0, s = 1, turn = 0, t = 1, alpha = 1 } = {}) {
    if (!p.n || alpha <= .003) return;
    const g = this.g, u = this.use('ink'); g.bindVertexArray(p.vao); g.blendFunc(g.ONE, g.ONE);
    g.uniform4f(u.put, x, y, s, turn); g.uniform1f(u.t, t); g.uniform1f(u.alpha, alpha); g.drawArrays(g.POINTS, 0, p.n);
  }
}
