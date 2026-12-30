

import * as THREE from 'three';
import { currentVariant } from '../render/joSheets.js';
import { RUN_SPEED } from '../sim/constants.js';
import { createBurrow, inFront } from './burrow.js';
import { createCast, GOLD, pulseAt } from './cast.js';
import { air } from './haze.js';
import { createFloatNote, createPuppet, openAt, poseOf, strideAt, swimTurn } from './hero.js';
import { createLand } from './land.js';
import { createLook } from './look.js';
import { groundAt, smooth } from './road.js';
import { createScenery, seeded } from './scenery.js';
import { bring } from './shapes.js';
import { hang } from './skins.js';
import { createHalos, createSparks, pointScale } from './sparks.js';
import { freeFor, liftIn, overTarget } from './title-frame.js';
import { createWeather } from './weather.js';

const FOV = 32;
const TALL = 13; 
const WIDE = 14.5; 

const PAPER = ['#ffffff', '#fff08a', '#a8dcf8', '#a8f0cc'];
const UPRIGHT = 0.92; 
const LEAN = 0.34; 
const LARGER = 1.22; 
const JO = 2.2; 
const JO_TALL = 1.2; 
const BOLT = 1.85;
const FREE = 2.4; 
const MIDRIFF = 0.95; 
const ROAD_AT_END = 0.56; 
const SKY = {
  vertexShader:
    'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `
varying vec3 vDir; uniform vec3 uTop, uMid, uLow, uGlowC, uSun, uSun2, uTwo; uniform float uClear, uTwoOn, uTime;
void main() {
  vec3 d = normalize(vDir);
  float h = max(d.y, 0.);
  vec3 c = mix(uLow, uMid, smoothstep(.0, .2, h));
  c = mix(c, uTop, smoothstep(.12, .62, h));
  float s = max(dot(d, uSun), 0.);
  c = mix(c, uGlowC, pow(s, 7.) * .75);
  c += uGlowC * uClear * (pow(s, 90.) * .3 + smoothstep(.9982, .9986, s) * .8);
  // the small second sun, green as a mint
  float s2 = max(dot(d, uSun2), 0.);
  float disc = smoothstep(.9988, .9998, s2);
  c = mix(c, uTwo, uClear * uTwoOn * (pow(s2, 40.) * .4 + pow(s2, 400.) * .25) * (1. - disc));
  c = mix(c, mix(uTwo, vec3(1.), .3 * disc), uClear * uTwoOn * disc * .85);
  // soft bands of cloud, lit from the sun's side
  float band = sin(d.x * 7. + uTime * .012 + sin(d.y * 31.) * .7) * sin(d.y * 46. + d.x * 5.);
  c = mix(c, uGlowC, smoothstep(.45, 1., band) * smoothstep(.05, .16, h) * (1. - smoothstep(.2, .5, h)) * .3);
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`,
};


export function createRunView(canvas, map, { calm = false } = {}) {
  const { shift, clock, hill } = map;
  const { shots } = shift;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 900);
  const xEnd = RUN_SPEED * clock.at(shift.song.bars - 1, 5);

  
  const skyU = {
    uTop: { value: new THREE.Color() },
    uMid: { value: new THREE.Color() },
    uLow: air.uHaze,
    uGlowC: air.uGlow,
    uSun: { value: new THREE.Vector3() },
    uSun2: { value: new THREE.Vector3() },
    uTwo: { value: new THREE.Color() },
    uTwoOn: { value: 1 }, 
    uClear: { value: 1 }, 
    uTime: air.uTime,
  };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(800, 32, 20),
    new THREE.ShaderMaterial({ ...SKY, uniforms: skyU, side: THREE.BackSide, depthWrite: false }),
  );
  sky.renderOrder = -10;
  const neighbour = new THREE.Group();
  const moonMat = new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.55, depthWrite: false });
  const ringMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false });
  neighbour.add(new THREE.Mesh(new THREE.SphereGeometry(52, 32, 24), moonMat), new THREE.Mesh(new THREE.RingGeometry(66, 96, 64), ringMat));
  neighbour.children[1].rotation.set(1.25, 0.25, 0);
  neighbour.traverse((o) => {
    o.renderOrder = -9;
  });
  scene.add(sky, neighbour);

  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 26, bottom: -26, near: 1, far: 170 });
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.06;
  const fill = new THREE.HemisphereLight(0xffffff, 0x888888, 1.5);
  const lamp = new THREE.PointLight(0xffd9a0, 0, 14, 1.4);
  
  const front = new THREE.DirectionalLight(0xffffff, 1);
  scene.add(sun, sun.target, fill, lamp, front, front.target);

  bring(shift.shapes);
  hang(shift.board);
  const colours = createLook(map);
  const scenery = createScenery(map, colours);
  const cast = createCast(map, colours);
  const burrow = createBurrow(map, colours);
  if (burrow) scene.add(burrow.group);
  const sparks = createSparks();
  const lights = createHalos(scenery.halos, air.uPulse);
  const day = createWeather(map, { calm });
  scene.add(createLand(map, colours), scenery.group, scenery.front.group, cast.group, sparks.points, lights, day.group);

  
  const jo = new THREE.Group();
  const figure = new THREE.Group();
  figure.scale.setScalar(JO);
  jo.add(figure);
  const joPuppet = createPuppet(() => `jo-${currentVariant()}`);
  figure.add(joPuppet.mesh);
  const stamps = [...map.things, ...map.finds.flatMap((f) => f.things)].filter((th) => th.kind === 'bug');
  const note = createFloatNote();
  scene.add(note.mesh);
  let stamping = false;
  let paperAt = -9; 
  let hurtAt = -9;
  let leans = 0; 
  let squash = 0; 
  
  const bolt = new THREE.Group();
  bolt.scale.setScalar(BOLT);
  const boltPuppet = createPuppet(() => 'bolt');
  bolt.add(boltPuppet.mesh);
  scene.add(bolt);
  const caster = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.3 * JO, 0.5 * JO, 4, 8).translate(0, 0.55 * JO, 0),
    new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
  );
  caster.castShadow = true;
  jo.add(caster);
  scene.add(jo);
  const joTint = new THREE.Color();

  const target = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const card = new THREE.Vector3(); 
  const mint = new THREE.Color('#c4f2dc');
  let camY = hill(0);
  let [span, across, aspect] = [TALL, WIDE, 1];
  
  let news = [];
  let lastT = -1;
  let shake = 0;
  let swims = 0; 
  let turn = 0; 

  
  const outAt = ( x,  y) => (burrow?.softAt(x) ? inFront(hill(x) - y) : 0);
  const soil = new THREE.Color();
  
  function clods(x, y, z, n, up) {
    for (const tone of  (['a', 'path', 'b']))
      sparks.burst([x, y, z], {
        n,
        speed: 5,
        up,
        color: colours.groundColor(tone, x, soil),
        life: 0.8,
        size: 0.55,
        fall: 20,
        vel: [3, 0, 0],
      });
  }

  function resize( w,  h, ratio = Math.min(2, devicePixelRatio || 1)) {
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    aspect = w / h;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    span = Math.max(TALL, WIDE / aspect);
    across = span * aspect;
    pointScale.value = (h * ratio) / (2 * Math.tan((FOV * Math.PI) / 360));
  }

  function shotAt( bar) {
    let i = shots.length - 2;
    while (i > 0 && shots[i][0] > bar) i--;
    const [p, q] = [shots[i], shots[i + 1]];
    const k = smooth(q[0] - 3, q[0] + 1, bar);
    return { far: p[1] + (q[1] - p[1]) * k, turn: p[2] + (q[2] - p[2]) * k };
  }

  
  function on(e, t) {
    news.push(e);
    const at = [e.x, e.y + 0.9, 0.3];
    if (e.type === 'sample') sparks.burst(at, { n: 3, speed: 3, color: '#ffffff', life: 0.4, size: 0.22, vel: [RUN_SPEED * 0.6, 0, 0] });
    if (e.type === 'gold') sparks.burst(at, { n: 9, speed: 5, up: 2, color: GOLD, life: 0.6, size: 0.3, vel: [RUN_SPEED * 0.6, 0, 0] });
    if (e.type === 'found') {
      sparks.burst([e.x, e.y + 1.6, -0.9], { n: 26, speed: 11, color: GOLD, life: 0.6, size: 0.45, ring: true, vel: [RUN_SPEED, 0, 0] });
      for (const color of [GOLD, '#ffffff', GOLD])
        sparks.burst([e.x, e.y + 2.6, 0.3], {
          n: 9,
          speed: 5,
          up: 7,
          color,
          life: 1.1,
          size: 0.45,
          fall: 11,
          vel: [RUN_SPEED * 0.8, 0, 0],
        });
      cast.found(e.x, e.y, t);
      shake = 0.15;
    }
    if (e.type === 'bug' || (e.type === 'gold' && e.thing.kind === 'bug')) {
      
      sparks.burst([e.x, e.y + 1.6, -0.9], { n: 12, speed: 8, color: '#22b48c', life: 0.4, size: 0.3, ring: true });
      sparks.burst([e.x, e.y + 1.6, -0.9], { n: 7, speed: 5, up: 3, color: '#ffffff', life: 0.7, size: 0.3, fall: 12 });
      shake = 0.1;
    }
    if (e.type === 'bounce' || e.type === 'caught') {
      for (const color of PAPER) sparks.burst([e.x, e.y, 0], { n: 5, speed: 4, up: 4, color, life: 0.9, size: 0.6, fall: 9 });
      shake = 0.12;
    }
    if (e.type === 'bell') {
      for (const color of PAPER) sparks.burst([e.x, e.y + 0.3, 0], { n: 8, speed: 5, up: 9, color, life: 1, size: 0.45, fall: 9 });
      shake = 0.2;
    }
    if (e.type === 'land' && e.fall > 0.8)
      sparks.burst([e.x, e.y + 0.1, 0.4], { n: 7, speed: 2.6, up: 1.4, color: '#f4ecd4', life: 0.5, size: 0.35, fall: 6, vel: [3, 0, 0] });
    if (e.type === 'dig') clods(e.x, e.y + 0.2, 1, 7, e.out ? 9 : 6);
    if (e.type === 'burst') clods(e.x, e.y + 1, 2, 3, 5);
    if (e.type === 'fill') {
      for (const d of [1, 3, 5]) clods(e.x + d, e.y, 0.6, 5, 8);
      shake = 0.15;
    }
    if (e.type === 'bowled') {
      clods(e.x, e.y + 0.5, 0.4, 3, 7);
      sparks.burst([e.x, e.y + 1, 0.4], { n: 10, speed: 8, color: '#fff0b0', life: 0.4, size: 0.35, ring: true });
      if (e.thing.kind === 'block') shake = 0.3;
    }
    if (e.type === 'hurt') sparks.burst(at, { n: 22, speed: 6, up: 4, color: '#e8564e', life: 0.8, size: 0.4, fall: 14 });
    if (e.thing && !['bell', 'hurt', 'miss'].includes(e.type)) cast.hit(e.thing, t);
  }

  let free = 1;
  
  function clockOut(above) {
    free = above;
    const [x, y] = scenery.clock;
    for (const d of [-2.4, 2.4])
      for (const color of PAPER) sparks.burst([x + d, y + 9.5, -3], { n: 14, speed: 7, up: 8, color, life: 2.2, size: 0.55, fall: 7 });
    shake = 0.2;
  }

  const rnd = seeded(5);
  
  function dust( t,  look) {
    if (rnd() < look.rain * 1.5) return;
    const x = RUN_SPEED * t;
    const z = 5 - rnd() * 26;
    const p = [x + (rnd() - 0.3) * (34 - z), hill(x) + rnd() * 11 - 1, z];
    sparks.burst(p, { color: PAPER[Math.floor(rnd() * 4)], life: 3, size: 0.13, spread: 0.4, vel: [1.6, 0.5, 0] });
  }

  
  let rain = 0;
  



  function draw(sim, dt, { running = true, after = 0, over = null } = {}) {
    const t = sim.t + after;
    const bar = clock.barAt(t);
    const pulse = calm ? 0 : pulseAt(clock, t);
    const look = colours.lightAt(bar);
    rain = look.rain;
    const jumped = Math.abs(t - lastT) > 1;
    lastT = t;
    air.uTime.value = t;
    air.uPulse.value = pulse;
    air.uHaze.value.copy(look.low);
    air.uGlow.value.copy(look.glow);
    air.uDensity.value = look.density;
    air.uRim.value = look.rim;
    air.uLamp.value = look.lamp;
    air.uJoX.value = sim.x;
    skyU.uTop.value.copy(look.top);
    skyU.uMid.value.copy(look.mid);

    
    const shot = shotAt(bar);
    const x = Math.min(sim.x, xEnd);
    const road = (hill(x - 4) + hill(x) * 2 + hill(x + 5) * 2 + hill(x + 11)) / 6;
    const want = road + Math.max(-1, sim.y - hill(sim.x)) * 0.42;
    camY = jumped ? want : camY + (want - camY) * (1 - Math.exp(-dt * 5));
    shake *= Math.exp(-dt * 9);
    const far = aspect < 1 ? UPRIGHT : shot.far;
    const tall = span * far;
    const dist = tall / 2 / Math.tan((FOV * Math.PI) / 360);
    
    const aside = after && (calm ? 1 : smooth(0.5, 1.9, after));
    
    target.set(
      x + across * far * (aspect < 1 ? 0.2 : 0.23 + 0.15 * aside),
      camY + tall * (aspect < 1 ? 0.27 - (0.25 + Math.max(0, ROAD_AT_END - free)) * aside : 0.19),
      0,
    );
    const pitch = aspect < 1 ? LEAN : 0.13;
    if (over) {
      
      const slope = Math.tan((FOV * Math.PI) / 360);
      const u = Math.cos(pitch) / tall; 
      const { rest, room } = freeFor(over, aspect < 1 ? 0.3 : 0.27, JO * JO_TALL * (aspect < 1 ? LARGER : 1) * u, aspect);
      target.y = sim.y - overTarget(rest - liftIn((sim.y - hill(sim.x)) * u, room), dist, pitch, slope);
    }
    camera.position.set(
      target.x + Math.sin(shot.turn) * dist,
      target.y + Math.sin(pitch) * dist + (calm ? 0 : shake * Math.sin(t * 70)),
      Math.cos(shot.turn) * Math.cos(pitch) * dist,
    );
    camera.lookAt(target);
    camera.updateMatrixWorld();
    air.uCamY.value = camera.position.y;
    air.uMistY.value = road - 4.2;
    air.uStart.value = dist + 5;
    sky.position.copy(camera.position);

    
    const el = (look.el * Math.PI) / 180;
    dir.set(0.36, Math.tan(el), -0.93).normalize();
    skyU.uSun.value.copy(dir);
    skyU.uSun2.value.set(0.12, Math.tan(el * 0.65 + 0.03), -0.99).normalize();
    skyU.uClear.value = 1 - look.rain;
    const late = 1 - smooth(5, 16, look.el);
    skyU.uTwo.value.copy(mint).lerp(look.glow, 0.45 * late);
    skyU.uTwoOn.value = 1 - 0.3 * late;
    air.uRain.value = look.rain;
    const lit = (Math.max(look.el, 17) * Math.PI) / 180;
    dir.set(0.55, Math.tan(lit), -0.62).normalize();
    const snap = Math.round(target.x * 4) / 4;
    sun.target.position.set(snap + 3, road, -2);
    sun.position.copy(sun.target.position).addScaledVector(dir, 80);
    sun.color.copy(look.sun);
    sun.intensity = look.power;
    fill.color.copy(look.sky);
    fill.groundColor.copy(look.earth);
    fill.intensity = look.fill;
    front.color.copy(look.sky).lerp(look.glow, 0.7); 
    front.intensity = 1.25;
    front.position.set(target.x - 14, road + 16, 30);
    front.target.position.set(target.x, road, 0);
    air.uSunV.value.copy(skyU.uSun.value).transformDirection(camera.matrixWorldInverse);
    air.uUpV.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse);
    neighbour.position.copy(camera.position).add(new THREE.Vector3(-150 + bar * 1.1, 205, -640));
    moonMat.color.copy(look.mid).lerp(look.glow, 0.5);
    ringMat.color.copy(moonMat.color);
    ringMat.opacity = 0.32 * (1 - look.rain);
    moonMat.opacity = 0.4 * (1 - look.rain);

    
    const loose = outAt(sim.x, sim.y);
    jo.position.set(sim.x, sim.y, 0.15 + (FREE - 0.15) * loose);
    lamp.position.set(sim.x + 0.5, sim.y + 1.6, jo.position.z + 1.65);
    lamp.intensity = look.lamp * 9;
    for (const e of news) {
      if (e.type === 'hurt') hurtAt = t;
      if (e.type === 'land') squash = 1;
      if (e.type === 'jump' || e.type === 'bounce' || e.type === 'caught' || e.type === 'bell') squash = -1;
    }
    news = [];
    if (jumped) {
      hurtAt = -9;
      note.clear();
    }
    if (!sim.floating || stamping) paperAt = t;
    
    const stamp =
      stamps.find((th) => Math.abs(th.t - t) < 0.4 && th.t > t - 0.12 && Math.abs( (th.y) - sim.y) < 2.4)?.t ?? null;
    const pose = poseOf(clock, sim, { stamp, hurtAt, running, paperAt });
    stamping = pose.clip === 'air_stamp'; 
    joPuppet.show(pose.clip, pose.at);
    squash *= Math.exp(-dt * 13);
    const larger = aspect < 1 ? LARGER : 1;
    figure.scale.set(larger * JO * (1 + 0.16 * squash), larger * JO * (1 - 0.2 * squash), JO);
    bolt.scale.setScalar(larger * BOLT);
    const hands = joPuppet.hands(pose.clip, pose.at); 
    note.update(t, dt, hands && { x: sim.x, y: sim.y, hands, sx: figure.scale.x, sy: figure.scale.y, open: openAt(t, paperAt) });
    joTint.copy(look.sun).lerp(look.sky, 0.4).lerp(new THREE.Color('#ffffff'), 0.68);
    joPuppet.material.color.copy(joTint);
    boltPuppet.material.color.copy(joTint);
    note.material.color.copy(joTint);
    const b = cast.boltAt(t);
    const dug = outAt(b.x, b.y);
    bolt.position.set(b.x, b.y + (b.waits ? 0.05 : 0.35) + 0.08 * Math.sin(t * 5), -0.5 + (FREE - 0.1) * dug);
    const leansTo = b.waits
      ? 0
      : b.looks !== null
        ? Math.max(-0.4, Math.min(0.45, b.looks))
        : Math.max(-0.4, Math.min(0.4, b.vy * 0.03)) - 0.14;
    bolt.rotation.z = jumped ? leansTo : bolt.rotation.z + (leansTo - bolt.rotation.z) * Math.min(1, dt * 16);
    boltPuppet.show(b.waits || b.looks !== null ? 'wave' : 'fly', strideAt(clock, t));
    const slope = sim.grounded ? Math.atan2((groundAt(map, sim.x + 0.4, t) ?? sim.y) - sim.y, 0.4) : 0;
    const lies = sim.diving || sim.under;
    swims = jumped ? Number(lies) : swims + (Number(lies) - swims) * Math.min(1, dt * (lies ? 22 : 12));
    turn = jumped || swims < 0.05 ? swimTurn(RUN_SPEED, sim.vy) : turn + (swimTurn(RUN_SPEED, sim.vy) - turn) * Math.min(1, dt * 20);
    leans += (slope * 0.6 - leans) * Math.min(1, dt * 14);
    figure.rotation.z = leans + (turn - leans) * swims;
    
    const [mid, a] = [MIDRIFF * larger, (turn - leans) * swims];
    figure.position.set(Math.sin(a) * mid, mid - Math.cos(a) * mid, 0);

    burrow?.update(sim, b.x);
    sparks.time(t);
    if (jumped) {
      sparks.clear();
      cast.reset(sim.met, sim.finds);
    }
    if (running) {
      
      if (rnd() < 0.35 + 0.65 * sim.light)
        sparks.burst([sim.x - 0.7, sim.y + 0.7, jo.position.z - 0.55], {
          color: PAPER[Math.floor(rnd() * 4)],
          life: 0.4 + 1.1 * sim.light,
          size: 0.2 + 0.12 * sim.light,
          spread: 0.3,
          up: 0.5,
        });
      if (dug > 0.5) clods(b.x + 0.6, b.y + 1, 2, 1, 2);
      if (!b.waits)
        sparks.burst([b.x - 0.1, b.y + 0.3, bolt.position.z - 0.1], {
          color: '#2fe0d0',
          life: 0.25,
          size: 0.2,
          spread: 0.12,
          vel: [0, -2, 0],
        });
      if (b.looks !== null && rnd() < 0.6) {
        const v = 9 + 5 * rnd();
        const [vx, vy] = [Math.cos(b.looks) * v, Math.sin(b.looks) * v];
        sparks.burst([b.x + 0.5, b.y + 1.2, bolt.position.z + 0.3], { color: GOLD, life: 0.45, size: 0.26, spread: 0.2, vel: [vx, vy, 0] });
      }
      dust(t, look);
    }
    card
      .set(-0.84, 0.88, 0.5)
      .unproject(camera)
      .sub(camera.position)
      .normalize()
      .multiplyScalar(dist * 0.6)
      .add(camera.position);
    cast.update(t, pulse, card, sim.finds);
    day.update(t, look, target);
    scenery.front.group.visible = Boolean(shift.front);
    if (shift.front) scenery.front.update(camera, x);
    renderer.render(scene, camera);
  }

  
  function place(deep) {
    const hide = [jo, note.mesh, sparks.points, scenery.front.group, neighbour, ...cast.group.children.filter((m) => m.name !== 'road')];
    hide.push(...day.group.children.filter((m) => m.name === 'rain'));
    hide.push(...scenery.group.children.filter((m) => ['clock_hour', 'clock_minute'].includes(m.name)));
    for (const m of  (cast.group.children))
      if (m.visible && m.userData.plain)  (m.material).map = m.userData.plain(); 
    if (deep) hide.push(sky, lights);
    
    const notes =  (scenery.group.children).filter((m) => m.name === 'note' && m.instanceColor);
    const pale = notes.map((m) =>  (m.instanceColor).array.slice());
    const c = new THREE.Color();
    for (const m of deep ? [] : notes) {
      const ink =  (m.instanceColor);
      for (let i = 0; i < ink.count; i++)
        c.fromBufferAttribute(ink, i)
          .offsetHSL(0, 0.3, -0.13)
          .toArray(ink.array, i * 3);
      ink.needsUpdate = true;
    }
    const was = hide.map((m) => m.visible);
    for (const m of hide) m.visible = false;
    if (deep) {
      const dist = camera.position.distanceTo(target);
      scene.fog = new THREE.Fog(0x000000, dist * 0.55, dist + 170); 
      const flat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
      flat.onBeforeCompile = (sh) => {
        
        
        sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '').replace(
          '#include <fog_fragment>',
          `float near = (1.0 / max(vFogDepth, fogNear) - 1.0 / fogFar) / (1.0 / fogNear - 1.0 / fogFar);
             gl_FragColor = vec4(vec3(pow(clamp(near, 0.0, 1.0), 0.6)), 1.0);`,
        );
      };
      scene.overrideMaterial = flat;
    }
    renderer.render(scene, camera);
    scene.fog = scene.overrideMaterial = null;
    notes.forEach((m, i) => {
      const ink =  (m.instanceColor);
      ink.array.set(pale[i]);
      ink.needsUpdate = true;
    });
    hide.forEach((m, i) => {
      m.visible = was[i];
    });
  }

  
  function warm() {
    
    const was = [];
    scene.traverse((o) => {
      was.push([o, o.visible, o.frustumCulled]);
      o.visible = true;
      o.frustumCulled = false;
    });
    renderer.render(scene, camera);
    for (const [o, v, f] of was) [o.visible, o.frustumCulled] = [v, f];
  }

  
  function whereIsJo() {
    const box = new THREE.Box2();
    for (const [x, y] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ]) {
      const p = new THREE.Vector3(x, y, 0).applyMatrix4(joPuppet.mesh.matrixWorld).project(camera);
      box.expandByPoint(new THREE.Vector2((1 + p.x) / 2, (1 - p.y) / 2));
    }
    return [box.min.x, box.min.y, box.max.x, box.max.y];
  }

  return { resize, draw, clockOut, whereIsJo, place, warm, on, rain: () => rain, renderer, info: () => renderer.info.render };
}
