


import { STRIDE } from './shapes.js';
import { HILLS, ROWS as LINES, WIDTH, WORLD, landMap } from './world.js';

export const RINGS = 6, WAYS = 10, PERIOD = 3000;      
const R = (v, n = 2) => v.toFixed(n), pick = (f) => `(i==0?${R(f(HILLS[0]))}:i==1?${R(f(HILLS[1]))}:${R(f(HILLS[2]))})`;
const COMMON = `
uniform highp sampler2D land; uniform float base, sink;
uniform vec2 cam, half_; uniform float k, time, still; uniform vec4 rings[${RINGS}]; /* the running ones first: a loop ends at the first empty one */ uniform vec3 ways[${WAYS}];
float h1(float n){return fract(sin(n*12.9898)*43758.5453);}
float song(vec2 w){ float s=0.; for(int i=0;i<${RINGS};i++){ vec4 r=rings[i]; if(r.w<=0.)break; float d=length(w-r.xy)-r.z; s+=r.w*(exp(-d*d/1700.)*1.5+(d<0.?exp(d/330.)*.6:0.)); } return s; }
vec4 landAt(float x,int row){ float u=x/${R(WORLD, 1)}*${WIDTH}.; float i=floor(u); int a=int(i-${WIDTH}.*floor(i/${WIDTH}.)); return mix(texelFetch(land,ivec2(a,row),0),texelFetch(land,ivec2((a+1)%${WIDTH},row),0),u-i); }
float deepOf(int i){ return ${pick((h) => h.depth)}; }
float shift(float f){ return (1.-f)*(base-cam.y)*.35; }
float ridge(int i,float x){ float f=deepOf(i); return landAt(cam.x+(x-cam.x)/f,2)[i]-sink-shift(f); }      // the line of a row of hills, where it is seen
float sandY(float x){ return landAt(x,2).w-sink; }
float inRock(vec2 w){ vec4 l=landAt(w.x,0); return min(w.y-l.y,l.z-w.y); }      // more than 0 inside
float seen(vec2 w,float f){ float s=1.; for(int i=0;i<3;i++) if(deepOf(i)>f-.01) s*=smoothstep(-3.,8.,w.y-ridge(i,w.x)); s*=smoothstep(-6.,5.,w.y-sandY(w.x)); if(f<.99) s*=smoothstep(4.,-4.,inRock(w)); return s; }      // what stands behind hills, sand and rock is hidden
float sway(float h,float x,float f){ return still*h*h/(h+220.)*.10*(sin(time*.6+x*f*.0012+f*9.)+.45*sin(time*1.1+h*.012+x*f*.0024+f*5.)); }      // the phase goes by the drawn width and slowly: by the bare x it squeezed a far leaf until it folded over itself (BS-60)
float near_(vec2 w){ float s=0.; for(int i=0;i<${WAYS};i++){ vec2 d=w-ways[i].xy; s+=ways[i].z*exp(-dot(d,d)/9000.); } return s; }
`;
const DOT = `#version 300 es
precision mediump float; in vec3 col; in float soft; out vec4 o;
void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.)discard;
  o=vec4(col*mix(exp(-d*d*4.2),smoothstep(1.,.86,d)*(.62+.38*d*d),smoothstep(.2,.7,soft)),0.); }`;

const SEA_V = `#version 300 es
in vec2 q; out vec2 v; void main(){v=q*2.-1.; gl_Position=vec4(v,0,1);}`;
const SEA_F = `#version 300 es
precision highp float; in vec2 v; out vec4 o; ${COMMON}
uniform vec4 lamp; uniform float moonlit;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float cloud(vec2 p){return noise(p)*.55+noise(p*2.1+7.)*.3+noise(p*4.3+3.)*.15;}
float swell(float x){return sin(x*.012+time*.9)*7.+sin(x*.027-time*1.3)*4.+sin(x*.005+time*.4)*9.;}
void main(){
  vec2 rel=v*half_, w=cam+rel; float s=w.y-swell(w.x), edge=1.5*half_.y*abs(dFdy(v.y)), air=smoothstep(-edge,edge,s); vec3 c, sky;      // the line between air and water is mixed over three small pixels, or it has steps
  vec4 water=landAt(w.x,1); vec3 T=water.rgb;
  vec2 moon=vec2(half_.x*.42,min(360.,cam.y+half_.y-64.));      // it hangs in the picture, and sinks into the sea when the eye goes down
  float mx=rel.x-moon.x;
  if(air>0.){
    c=mix(vec3(.050,.105,.215),vec3(.012,.018,.066),smoothstep(0.,640.,w.y));
    float d=length(vec2(mx,w.y-moon.y)); c+=vec3(.30,.42,.60)*exp(-d/150.)*.55*moonlit;
    float veil=cloud(vec2((w.x*.12+rel.x)*.004+time*.006,w.y*.011)); c+=vec3(.07,.10,.20)*smoothstep(.5,.85,veil)*exp(-abs(w.y-240.)/230.);
    for(int i=0;i<3;i++){ float n=float(i), u=(w.x*.16+rel.x)*.0052+n*2.1, bend=sin(u*1.7+time*.11+n)*46.+sin(u*4.3-time*.17)*17., foot=w.y-150.-n*85.-bend, ray=.55+.45*noise(vec2(u*17.+n*9.,time*.35)); c+=water.a*(n<.5?vec3(.05,.62,.42):n<1.5?vec3(.04,.42,.55):vec3(.30,.16,.62))*ray*smoothstep(-16.,14.,foot)*exp(-max(foot,0.)/(95.+30.*n))*.62; }      // northern lights
    float disc=smoothstep(58.,53.,d), seas=cloud(vec2(mx,w.y)*.022+3.); c=mix(c,vec3(.70,.84,.95)*(1.02-.42*smoothstep(.42,.66,seas))*(1.-.35*smoothstep(20.,58.,length(vec2(mx+16.,w.y-moon.y-14.)))),disc*moonlit);
    c+=vec3(.10,.30,.40)*exp(-max(s,0.)/26.)*.55; sky=c;
  }
  if(air<1.){ s=min(s,0.); float in3[3]; bool over=false; for(int i=0;i<3;i++){ in3[i]=ridge(i,w.x)-w.y; over=over||in3[i]>=(i==0?14.:i==1?7.:4.); } float u=sandY(w.x)-w.y; over=over||u>=7.;      // over: a hill or the sand hides all the water here, so its noise is not asked for (BS-74)
    float lit=song(w); vec3 G=mix(vec3(1.),T,.85); c=vec3(0.);
    if(!over){
    float deep=clamp(-w.y/1100.,0.,1.); c=mix(mix(vec3(.050,.300,.390),vec3(.030,.205,.320),smoothstep(0.,.42,deep)),vec3(.022,.110,.225),smoothstep(.35,1.,deep)); c=mix(c,vec3(.010,.040,.105),smoothstep(1000.,1900.,-w.y)); c*=T;
    vec2 far=cam*.35+rel; float a=cloud(far*.0021+vec2(time*.008,0.)), b=cloud(far*.0026+vec2(9.,time*.01));
    c+=(vec3(.000,.170,.170)*smoothstep(.42,.86,a)+vec3(.085,.030,.170)*smoothstep(.50,.88,b))*T;
    float q=(cam.x*.6+rel.x)*.0052+w.y*.0021, ray=noise(vec2(q*1.5,time*.07))*noise(vec2(q*3.1+4.,time*.11)); c+=vec3(.16,.42,.48)*smoothstep(.12,.85,ray)*exp(w.y/430.)*.75;
    float line=exp(s/9.); c+=vec3(.42,.80,.88)*line*.55+vec3(.10,.36,.42)*exp(s/60.)*.5;
    if(mx*mx<72000.&&s>-760.) c+=vec3(.75,.85,.85)*moonlit*exp(-mx*mx/9000.)*exp(s/95.)*smoothstep(.5,1.,noise(vec2(w.x*.047+time*.25,w.y*.115+time*.8+2.3*sin(w.x*.021+time*.4)+1.1*sin(w.x*.053-w.y*.03))))*.6;
    if(water.a>0.) c+=water.a*vec3(.02,.26,.22)*exp(w.y/260.)*noise(vec2((cam.x*.5+rel.x)*.009,time*.12))*.9; }
    for(int i=0;i<3;i++){ float in_=in3[i]; vec3 rock=G*(i==0?vec3(.026,.180,.275):i==1?vec3(.018,.125,.215):vec3(.014,.092,.165));
      rock+=G*vec3(.0,.055,.065)*exp(-max(in_,0.)/150.); c=mix(c,rock,smoothstep(0.,i==0?14.:i==1?7.:4.,in_)); c+=vec3(.16,.62,.80)*lit*exp(-abs(in_-5.)/(i==0?15.:9.))*(i==0?.35:.6); }
    vec4 l=landAt(w.x,0); float thick=l.z-l.y, k_=thick>4.?min(w.y-l.y,l.z-w.y)+(noise(w*.045)*20.+noise(w*.013)*18.-15.)*smoothstep(20.,150.,thick):-99.;      // rock in the open water
    if(k_>-14.){ float up=clamp((w.y-l.y)/max(thick,1.),0.,1.); vec3 rock=G*(vec3(.016,.095,.155)+vec3(.012,.060,.080)*cloud(w*.012)+vec3(.02,.17,.20)*smoothstep(.55,1.,up)*exp(-max(l.z-w.y,0.)/38.)); c=mix(c,rock,smoothstep(-2.,5.,k_)); c+=vec3(.10,.44,.55)*(lit+.16)*exp(-abs(k_-3.)/8.); }
    c=mix(c,G*(vec3(.014,.088,.150)+vec3(.02,.15,.17)*exp(-max(u,0.)/30.)),smoothstep(0.,7.,u)); c+=vec3(.10,.44,.50)*lit*exp(-abs(u-3.)/12.)*.7;
    vec2 d=w-lamp.xy; c+=vec3(.045,.19,.34)*lamp.z*exp(-dot(d,d)/42000.);
    for(int i=0;i<${RINGS};i++){ vec4 r=rings[i]; if(r.w<=0.)break; vec2 e=w-r.xy; float g=length(e)-r.z; c+=(vec3(.30,.85,1.)*exp(-g*g/16.)*.55+vec3(.08,.34,.46)*exp(-abs(g)/26.)*.42)*r.w; }
    c=air>0.?mix(c,sky,air):c;
  }
  c+=(hash(gl_FragCoord.xy+fract(time))-.5)/170.; o=vec4(c,0.);      // the fourth number is how near the nearest form is: nothing yet
}`;

const LAY_F = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D under; uniform float seed; float hash(vec2 p){p=fract(p*vec2(123.34,456.21)+seed);p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){ o=vec4(texture(under,v*.5+.5).rgb+(hash(gl_FragCoord.xy)-.5)/170.,1.); }`;

const BEAST_V = `#version 300 es
precision highp float; ${COMMON}
layout(location=0) in vec3 a_p; layout(location=1) in vec3 a_n; layout(location=2) in vec3 a_c; layout(location=3) in vec4 a_m; layout(location=4) in vec3 a_f;
uniform vec4 put; uniform vec4 turn; uniform vec4 life; uniform vec4 look; uniform vec2 loose; uniform vec3 push; uniform vec4 hull;   // hull middle x y, half length, half height of the body that hides, put x y scale angle, turn roll yaw tilt bend, life beat much gather star, look lit alpha size tint
out vec3 col; out float soft;
vec2 rot(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(p.x*c-p.y*s,p.x*s+p.y*c);}
float open_(vec3 p){      // how far a light of the animal is seen past its own body: a flipper shone through the whale's head while it turned (BS-57). The way to the eye is turned back into the animal, and asked whether it goes through the hull
  if(hull.w<=0.) return 1.; vec3 d=vec3(0.,0.,1.), r=vec3(hull.z,hull.w,hull.w*.8); d.yz=rot(d.yz,-turn.z); d.xy=rot(d.xy,-put.w); d.xz=rot(d.xz,-turn.y); d.yz=rot(d.yz,-turn.x);
  vec3 q=(p-vec3(hull.xy,0.))/r; d/=r; float t=-dot(q,d)/dot(d,d); return t<=0.?1.:mix(1.,mix(.06,1.,smoothstep(.80,1.,length(q+t*d))),smoothstep(1.,1.12,length(q))); }
void main(){
  float seed=a_m.y, s2=h1(seed*77.+float(gl_VertexID)*.013); vec3 p=a_p+a_f*sin(life.x-a_m.z)*life.y, n=a_n;
  float back=max(0.,.45-p.x); p.yz=rot(p.yz,turn.x); n.yz=rot(n.yz,turn.x); p.y+=turn.w*back*back;
  p.xz=rot(p.xz,turn.y); n.xz=rot(n.xz,turn.y); p.xy=rot(p.xy,put.w); n.xy=rot(n.xy,put.w); p.yz=rot(p.yz,turn.z); n.yz=rot(n.yz,turn.z);
  float e=clamp(life.z*1.9-seed*.9,0.,1.); e=e*e*(3.-2.*e);
  float r1=h1(seed*133.7+float(gl_VertexID)*.0171), r2=h1(s2*57.3+seed*9.1), a=6.28318*r1+still*time*(.06+.12*s2), q=.12+pow(r2,.62)*(1.+.45*s2*s2); vec2 cloud=vec2(cos(a)*loose.x,sin(a)*loose.y)*q;
  if(loose.y<0.){ float x=(r1+r2-1.)*1.15, h=pow(max(0.,1.-x*x),1.6); cloud=vec2(x*loose.x+12.*still*sin(time*.3+seed*40.),-185.+pow(s2,.55)*h*-loose.y+7.*still*sin(time*.5+seed*70.)); }
  vec2 way=p.xy*put.z-cloud, w=put.xy+mix(cloud,p.xy*put.z,e)+vec2(-way.y,way.x)*.5*sin(e*3.1416)*(1.-e);
  w+=still*.9*vec2(sin(time*(.8+seed)+seed*50.),cos(time*(.7+s2)+s2*80.))*step(life.w,.5);
  if(push.z>0.){ vec2 d=w-push.xy; w+=normalize(d+.01)*push.z*exp(-dot(d,d)/26000.); }
  float rim=1.-abs(normalize(n).z), front=(n.z>0.?1.:.42)*mix(.22,1.,smoothstep(-.20,.02,p.z)); float g=mix(.55,(.25+1.25*pow(rim,2.3))*front,e)*a_m.w; if(a_m.w>2.) g=mix(g,n.z>0.?1.7:0.,e);
  g*=.80+.20*mix(1.,sin(time*(1.+2.*s2)+seed*90.),still); g=mix(g,.9*a_m.w,life.w);
  g*=mix(1.,open_(a_p),e*(1.-life.w)); g*=look.x+song(w)*.75*(1.-life.w);
  vec2 r=w-cam; gl_Position=vec4(r/half_,0,1);
  float big=a_m.x*look.z*(1.+.22*p.z)*mix(1.35,1.,e); gl_PointSize=clamp(big*k*5.4,2.,90.); soft=0.; 
  col=mix(pow(a_c,vec3(1.7)),vec3(.80,.93,1.),look.w)*pow(max(g,0.),.8)*look.y;
  if(look.x<0.) col=vec3(look.y*(1.-rim)*e*smoothstep(-.95,-.5,a_p.x)*smoothstep(1.,.78,a_p.x)); }`;      


const FORM_V = `#version 300 es
precision highp float; ${COMMON}
layout(location=0) in vec4 a_p; layout(location=1) in vec4 a_c; layout(location=2) in float a_h;   // x y depth lamp (-1 = a river) | light cover | height above its root
uniform float awake, flow; out vec2 w; out vec4 c; flat out float f;
void main(){ f=a_p.z; vec2 r=vec2(mod(a_p.x-cam.x+${R(WORLD / 2, 1)},${R(WORLD, 1)})-${R(WORLD / 2, 1)},a_p.y-cam.y-shift(f)); r.x=r.x*f+sway(a_h,a_p.x,f); w=cam+r; c=vec4(a_c.rgb*(a_p.w<0.?flow:mix(1.,awake,a_p.w)),a_c.a); gl_Position=vec4(r/half_,0,1); }`;
const FORM_F = `#version 300 es
precision highp float; in vec2 w; in vec4 c; flat in float f; out vec4 o; ${COMMON}
uniform float whole;      // 1 = hidden behind hills later, by VEIL_F; what only adds light ends at the surface: a high eye lifts far rows, and the flat tops of the shafts stood in the air (BS-56)
void main(){ float s=whole>.5?1.:seen(w,f); if(c.a<.004) s*=smoothstep(6.,-34.,w.y); vec3 q=c.rgb*(1.+song(w)*(.5+f)); q/=max(1.,max(q.r,max(q.g,q.b))/.92); o=vec4(q*s,c.a*s); }      // a song over a river does not burn out to white`;


const HAZE = [{ depth: .34, cover: .78, blur: 2.1 }, { depth: .58, cover: .92, blur: 1.05 }], ROWS = [.34, .58, .82, 1];
const VEIL_F = `#version 300 es
precision highp float; in vec2 v; out vec4 o; ${COMMON}
uniform sampler2D under; uniform float f, cover;
void main(){ vec2 w=cam+v*half_; float s=seen(w,f)*cover; if(s<.004) discard; o=texture(under,v*.5+.5)*s; }`;

const BLUR_F = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D under; uniform vec2 blur;
void main(){ vec2 u=v*.5+.5, d=blur*.7071*.55; o=texture(under,u)*.2+(texture(under,u+vec2(blur.x,0.))+texture(under,u-vec2(blur.x,0.))+texture(under,u+vec2(0.,blur.y))+texture(under,u-vec2(0.,blur.y))
  +texture(under,u+d)+texture(under,u-d)+texture(under,u+vec2(d.x,-d.y))+texture(under,u+vec2(-d.x,d.y)))*.1; }`;


const DUST_V = `#version 300 es
precision highp float; ${COMMON}
layout(location=0) in vec4 a_p; layout(location=1) in vec4 a_c; layout(location=2) in vec4 a_m;   // x y depth height | colour size | seed soft kind bright
uniform vec3 her; uniform float awake; uniform sampler2D nearest; out vec3 col; out float soft;
void main(){
  float kind=a_m.z, s=a_m.x, s2=h1(s*91.), f=a_p.z; vec2 p=a_p.xy; float g=1.; bool rises=kind>4.5, rooted=(kind>.5&&kind<1.5)||rises, drifts=kind<.5||(kind>2.5&&!rises);
  if(kind>.1&&kind<.5) p+=still*(vec2(time*6.,0.)+vec2(sin(time*.33+p.y*.01047+p.x*.01257),cos(time*.27+p.x*.01885))*13.+vec2(sin(time*.5+s*40.),cos(time*.4+s2*40.))*3.);
  else if(drifts) p+=still*(vec2(time*(4.+9.*s),0.)+vec2(sin(time*(.2+.3*s)+s*40.),cos(time*(.16+.3*s2)+s2*40.))*26.);
  vec2 r=vec2(mod(p.x-cam.x*f+${(PERIOD / 2).toFixed(1)},${PERIOD.toFixed(1)})-${(PERIOD / 2).toFixed(1)},p.y-cam.y);
  if(drifts) r.y=mod(p.y-cam.y*f+900.,1800.)-900.;
  float hid=1.;
  if(rooted){ float h=a_p.w, u=fract(s*7.3+time*still*(.05+.05*s2)); r=vec2((mod(p.x-cam.x+${R(WORLD / 2, 1)},${R(WORLD, 1)})-${R(WORLD / 2, 1)})*f,p.y-cam.y-shift(f));
    if(rises){ r+=vec2(sin(time*still*1.3+s*50.+u*9.)*(5.+22.*u),u*h); g=smoothstep(0.,.05,u)*smoothstep(1.,.7,u); } else r.x+=sway(h,p.x,f);
    vec2 w=cam+r, d=w-her.xy; if(f>.75&&!rises) r.x+=sign(d.x+.01)*her.z*min(h*.5,70.)*exp(-dot(d,d)/11000.); if(all(lessThan(abs(r),half_+150./k+1.))) hid=seen(cam+r,f)*(1.-smoothstep(f+.05,f+.17,textureLod(nearest,r/half_*.5+.5,0.).a)); }      // and what stands behind a nearer form
  if(any(greaterThan(abs(r),half_+150./k+1.))){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=1.; col=vec3(0.); soft=0.; return; }      // outside the picture, its widest light too: two of three on a phone (BS-74)
  vec2 w=cam+r; float sung=song(w), by=near_(w);
  if(drifts) g=smoothstep(8.,-40.,w.y)*smoothstep(0.,90.,w.y-landAt(w.x,0).x+sink)*(f<1.2?smoothstep(4.,-10.,inRock(w)):1.);
  float tw=mix(1.,.62+.38*sin(time*(.5+1.3*s2)+s*60.),still);
  if(kind>1.5&&kind<2.5) g*=(.45+.55*tw)*smoothstep(20.,160.,w.y); else if(drifts&&kind>.5) g*=.7+.3*tw; else g*=(tw*.9+.25)*(rooted?awake:1.);
  float up=kind>1.5&&!rises?0.:1.; g=g*a_m.w+(rooted&&!rises?1.:g)*up*(sung*1.15+by*.9)*mix(.5,1.,f)*(a_m.y>.3?.12:1.);
  if(drifts&&kind>.5) g+=sung*.10*g; g*=hid;
  float px=a_c.w*k*(1.+.5*up*min(sung,1.)); gl_Position=vec4(r/half_,0,1); gl_PointSize=clamp(px*2.,1.6,300.); soft=a_m.y; col=a_c.rgb*g; if(drifts) col*=mix(vec3(1.),landAt(w.x,1).rgb,.6); }`;

const LOOSE_V = `#version 300 es
precision highp float; layout(location=0) in vec4 a_p; layout(location=1) in vec4 a_c; uniform vec2 cam, half_; uniform float k; out vec3 col; out float soft;
void main(){ gl_Position=vec4((a_p.xy-cam)/half_,0,1); gl_PointSize=clamp(a_p.z*k*2.,1.5,400.); soft=a_p.w; col=a_c.rgb*a_c.a; }`;

const WORD_V = `#version 300 es
precision highp float; layout(location=0) in vec4 a_p; uniform vec2 screen; uniform float k, time, still, t, alpha; uniform vec4 put, wave; uniform vec2 from; uniform vec3 c0, c1, c2; out vec3 col; out float soft;
float h1(float n){return fract(sin(n*12.9898)*43758.5453);}
void main(){ float s=a_p.w, s2=h1(s*33.), e=clamp(t*1.7-s*.7,0.,1.); e=e*e*(3.-2.*e); float a=s*40.; vec2 home=put.xy+a_p.xy*put.z;
  vec2 src=from.x<-9000.?home+vec2(cos(a),sin(a))*(40.+150.*s2)*put.w:from+vec2(cos(a),sin(a))*24.*s2; vec2 p=mix(src,home,e); vec2 d=home-src; p+=vec2(-d.y,d.x)*.3*sin(e*3.1416)*(s2-.5);
  p+=still*.6*vec2(sin(time*(.8+s)+s*50.),cos(time*(.7+s2)+s2*80.));
  float r=length(home-wave.xy)-wave.z, hit=wave.w*exp(-r*r/900.); p+=normalize(home-wave.xy+.01)*hit*7.;
  gl_Position=vec4(p.x/screen.x*2.-1.,1.-p.y/screen.y*2.,0,1); gl_PointSize=clamp(a_p.z*k*(3.6+2.5*hit),1.8,60.); soft=0.;
  float u=clamp(a_p.x/260.+.5,0.,1.); vec3 c=u<.5?mix(c0,c1,u*2.):mix(c1,c2,u*2.-1.);
  col=c*alpha*smoothstep(0.,.15,e)*(mix(1.,.76+.24*sin(time*(1.+2.*s)+s*90.),still)+hit); }`;

const NONE = [0, 0, 0, 0];

export function reachOf(data) { let far = 0; for (let i = 0; i < data.length; i += STRIDE) far = Math.max(far, Math.hypot(data[i], data[i + 1], data[i + 2]) + Math.hypot(data[i + 13], data[i + 14], data[i + 15])); return far; }

export const spreadOf = (reach, { scale, bend = 0, gather = 1, loose = [100, 100], push = [0, 0, 0] }) => {
  const own = scale * (reach + Math.abs(bend) * (reach + .45) ** 2), cloud = gather < 1 ? 1.6 * Math.hypot(loose[0], loose[1]) + 200 : 0; return (own + cloud) * (gather < 1 ? 1.5 : 1) + push[2] + 2;
};
export const POOL = 9000;      
export class GL {
  constructor(canvas) {
    const g = this.g = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!g) throw new Error('no webgl2');
    this.canvas = canvas; this.k = 1;
    const make = (vs, fs) => {
      const p = g.createProgram();
      for (const [type, src] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]]) { const s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s)); g.attachShader(p, s); }
      g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p));
      const u = {}; for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) { const a = g.getActiveUniform(p, i).name; u[a.replace('[0]', '')] = g.getUniformLocation(p, a); } return { p, u };
    };
    this.prog = { sea: make(SEA_V, SEA_F), lay: make(SEA_V, LAY_F), form: make(FORM_V, FORM_F), veil: make(SEA_V, VEIL_F), blur: make(SEA_V, BLUR_F), beast: make(BEAST_V, DOT), dust: make(DUST_V, DOT), loose: make(LOOSE_V, DOT), word: make(WORD_V, DOT) };
    this.quad = this.points(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), [2]);
    this.pool = this.points(new Float32Array(8 * POOL), [4, 4], g.DYNAMIC_DRAW); g.enable(g.BLEND);
    g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA32F, WIDTH, LINES, 0, g.RGBA, g.FLOAT, landMap()); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.NEAREST], [g.TEXTURE_MAG_FILTER, g.NEAREST], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v); g.activeTexture(g.TEXTURE0);      
  }
  
  draw(kind, first, n) { if (!this.blind) this.g.drawArrays(kind, first, n); }
  size(w, h, css) { this.canvas.width = w; this.canvas.height = h; this.css = css; this.dpr = w / css[0]; this.g.viewport(0, 0, w, h); }
  points(data, parts, use = this.g.STATIC_DRAW) {
    const g = this.g, vao = g.createVertexArray(), b = g.createBuffer(), wide = parts.reduce((a, c) => a + c, 0); g.bindVertexArray(vao); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, data, use);
    let off = 0; parts.forEach((n, i) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, g.FLOAT, false, wide * 4, off * 4); off += n; }); return { vao, b, n: data.length / wide };
  }
  beast(data) { return Object.assign(this.points(data, [3, 3, 3, 4, 3]), { reach: reachOf(data) }); }
  dust(data) { return this.points(data, [4, 4, 4]); }
  form(data, cuts) { return Object.assign(this.points(data, [4, 4, 1]), { cuts }); }      
  word(data) { return this.points(data, [4]); }
  free(p) { this.g.deleteBuffer(p.b); this.g.deleteVertexArray(p.vao); }
  
  frame(f) { this.f = f; this.k = this.canvas.width / (f.half[0] * 2); }
  use(name) {
    const { p, u } = this.prog[name], g = this.g, f = this.f; g.useProgram(p); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_COLOR);
    if (u.cam) g.uniform2fv(u.cam, f.cam); if (u.half_) g.uniform2fv(u.half_, f.half); if (u.k) g.uniform1f(u.k, this.k); if (u.time) g.uniform1f(u.time, f.time); if (u.still) g.uniform1f(u.still, f.still);
    if (u.rings) g.uniform4fv(u.rings, f.rings); if (u.ways) g.uniform3fv(u.ways, f.ways); if (u.land) g.uniform1i(u.land, 1); if (u.base) g.uniform1f(u.base, f.base); if (u.sink) g.uniform1f(u.sink, f.sink || 0); if (u.flow) g.uniform1f(u.flow, f.flow || 0); if (u.nearest) g.uniform1i(u.nearest, 2); if (u.under) g.uniform1i(u.under, 0); return u;
  }
  
  sea(lamp, moonlit, forms = []) {
    const g = this.g, part = this.dpr > 1.4 ? .5 : .66, w = Math.max(2, Math.round(this.canvas.width * part)), h = Math.max(2, Math.round(this.canvas.height * part)), at = this.under = this.small(this.under, w, h, 2), row = this.row = this.small(this.row, w >> 1, h >> 1, 0), soft = this.soft = this.small(this.soft, w >> 1, h >> 1, 0, false);
    const into = (t) => { g.bindFramebuffer(g.FRAMEBUFFER, t.m); g.viewport(0, 0, t.w, t.h); };
    into(at); this.water(lamp, moonlit);
    ROWS.forEach((depth, i) => {      
      const some = forms.filter(({ p }) => p.cuts[i]); if (!some.length) return; const haze = HAZE[i];
      if (haze) { into(row); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); }
      for (const { p, awake } of some) this.drawForm(p, awake, i, depth, !!haze);
      if (haze) {
        this.settle(row); g.bindFramebuffer(g.FRAMEBUFFER, soft.f); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, row.t); g.bindVertexArray(this.quad.vao);
        const b = this.use('blur'); g.disable(g.BLEND); g.uniform2f(b.blur, haze.blur / row.w, haze.blur / row.h); this.draw(g.TRIANGLE_STRIP, 0, 4); g.enable(g.BLEND);
        into(at); const u = this.use('veil'); this.nearer(depth); g.bindTexture(g.TEXTURE_2D, soft.t); g.uniform1f(u.f, depth); g.uniform1f(u.cover, haze.cover); this.draw(g.TRIANGLE_STRIP, 0, 4);
      }
    });
    this.settle(at); g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, this.canvas.width, this.canvas.height); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, at.t);
    const u = this.use('lay'); g.bindVertexArray(this.quad.vao); g.disable(g.BLEND); g.uniform1f(u.seed, this.f.time % 1); this.draw(g.TRIANGLE_STRIP, 0, 4); g.enable(g.BLEND);
  }
  
  nearer(depth) { const g = this.g; g.blendColor(0, 0, 0, depth); g.blendFuncSeparate(g.ONE, g.ONE_MINUS_SRC_ALPHA, g.CONSTANT_ALPHA, g.ONE_MINUS_SRC_ALPHA); }
  
  settle(t) { const g = this.g; g.bindFramebuffer(g.READ_FRAMEBUFFER, t.m); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, t.f); g.blitFramebuffer(0, 0, t.w, t.h, 0, 0, t.w, t.h, g.COLOR_BUFFER_BIT, g.NEAREST); }
  
  small(at, w, h, unit, dots = true) {
    const g = this.g; at ||= { t: g.createTexture(), f: g.createFramebuffer(), m: dots && g.createFramebuffer(), s: dots && g.createRenderbuffer(), w: 0, h: 0 }; if (at.w === w && at.h === h) return at; at.w = w; at.h = h; g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, at.t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null);
    for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v); g.bindFramebuffer(g.FRAMEBUFFER, at.f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, at.t, 0);
    if (dots) { g.bindRenderbuffer(g.RENDERBUFFER, at.s); g.renderbufferStorageMultisample(g.RENDERBUFFER, 4, g.RGBA8, w, h); g.bindFramebuffer(g.FRAMEBUFFER, at.m); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.RENDERBUFFER, at.s); } g.activeTexture(g.TEXTURE0); return at;
  }
  water(lamp, moonlit) { const g = this.g, u = this.use('sea'); g.disable(g.BLEND); g.bindVertexArray(this.quad.vao); g.uniform4fv(u.lamp, lamp); g.uniform1f(u.moonlit, moonlit); this.draw(g.TRIANGLE_STRIP, 0, 4); g.enable(g.BLEND); }
  drawForm(p, awake, i, depth, whole) { const g = this.g, u = this.use('form'); if (whole) g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); else this.nearer(depth); g.bindVertexArray(p.vao); g.uniform1f(u.awake, awake); g.uniform1f(u.whole, whole ? 1 : 0); this.draw(g.TRIANGLES, p.cuts.slice(0, i).reduce((a, b) => a + b, 0), p.cuts[i]); }
  drawDust(p, her, awake = 1) { const g = this.g, u = this.use('dust'); g.bindVertexArray(p.vao); g.uniform3fv(u.her, her); g.uniform1f(u.awake, awake); this.draw(g.POINTS, 0, p.n); }
  drawBeast(p, { x, y, scale, angle = 0, roll = 0, yaw = 0, tilt = .3, bend = 0, beat = 0, much = 1, gather = 1, star = 0, lit = 1, alpha = 1, size = 1, tint = 0, loose = [100, 100], push = [0, 0, 0], part = 1, most = 1e9, solid = 0 }) {
    if (!p) return;      
    const far = spreadOf(p.reach, { scale, bend, gather, loose, push }) + 45 / this.k, { cam, half } = this.f; if (Math.abs(x - cam[0]) > half[0] + far || Math.abs(y - cam[1]) > half[1] + far || (alpha <= .002 && solid <= .001)) return;      
    const g = this.g, u = this.use('beast'); g.bindVertexArray(p.vao);
    g.uniform4f(u.put, x, y, scale, angle); g.uniform4f(u.turn, roll, yaw, tilt, bend); g.uniform4f(u.life, beat, much, gather, star); g.uniform4f(u.look, lit, alpha, size, tint); g.uniform2fv(u.loose, loose); g.uniform3fv(u.push, push); g.uniform4fv(u.hull, p.hull || NONE);
    if (solid > .001) { g.blendFunc(g.ZERO, g.ONE_MINUS_SRC_COLOR); g.uniform4f(u.look, -1, solid, size * 7, 0); this.draw(g.POINTS, 0, Math.floor(p.n * .12)); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_COLOR); g.uniform4f(u.look, lit, alpha, size, tint); }      
    this.draw(g.POINTS, 0, Math.min(most, Math.floor(p.n * part)));
    if (!star) { g.uniform4f(u.look, lit, alpha * .10, size * 6, tint); this.draw(g.POINTS, 0, Math.floor(p.n * .12)); }      
  }
  
  
  drawLoose(data, n, screen = false, shade = false) {
    if (!n) return; const g = this.g, u = this.use('loose'); if (shade) g.blendFunc(g.ZERO, g.ONE_MINUS_SRC_COLOR); g.bindVertexArray(this.pool.vao); g.bindBuffer(g.ARRAY_BUFFER, this.pool.b); g.bufferSubData(g.ARRAY_BUFFER, 0, data, 0, n * 8);
    if (screen) { const [w, h] = this.css; g.uniform2f(u.cam, w / 2, h / 2); g.uniform2f(u.half_, w / 2, -h / 2); g.uniform1f(u.k, this.dpr); } this.draw(g.POINTS, 0, n);
  }
  drawWord(p, { x, y, scale = 1, t = 1, alpha = 1, colours, from = [-9999, 0], spread = 1, wave = [0, 0, 0, 0] }) {
    if (alpha <= .004) return; const g = this.g, u = this.use('word'); g.bindVertexArray(p.vao); g.uniform2fv(u.screen, this.css); g.uniform1f(u.k, this.dpr); g.uniform1f(u.t, t); g.uniform1f(u.alpha, alpha);
    g.uniform4f(u.put, x, y, scale, spread); g.uniform4fv(u.wave, wave); g.uniform2fv(u.from, from); g.uniform3fv(u.c0, colours[0]); g.uniform3fv(u.c1, colours[1]); g.uniform3fv(u.c2, colours[2]); this.draw(g.POINTS, 0, p.n);
  }
}
export { STRIDE };
