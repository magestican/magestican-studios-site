




import * as THREE from 'three';
import { moonScenery, venusScenery, groundGeometry, lumpy } from './introScenery.js';

export const INTRO_SET = {
  title: { x: 0, z: -600 }, moonFarm: { x: 0, z: -600 }, call: { x: 0, z: -600 },
  ship: { x: 0, z: -600 }, transit: { x: 150, z: -600 }, crash: { x: 300, z: -600 },
  wreck: { x: 300, z: -600 },
};

export const INTRO_EARTH = {
  title: [9, 13, -34], moonFarm: [-36, 11.5, 5.5], call: [-34, 11.5, -4], ship: [-24, 15, -40],
};

export const INTRO_FALL = { from: [15, 14, -10], to: [1.6, 1.0, -1.7], time: 2.7 };




export const INTRO_SUN = {
  moon: { dir: [-0.42, 0.42, 0.72], shadow: 0.62, shade: 0x05070d, painted: [0.54, 0.47, 0.43] },
  venus: { dir: [-0.72, 0.3, 0.1], shadow: 0.45, shade: 0x140804, painted: [0.62, 0.51, 0.44] },
};




function fire(hot, cool, power, fall) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false,
    uniforms: { uHot: { value: new THREE.Color(hot) }, uCool: { value: new THREE.Color(cool) }, uPower: { value: power }, uFall: { value: fall } },
    vertexShader: `varying vec3 vN; varying vec3 vE; varying float vUp;
void main() {
  vec4 p = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal); vE = normalize(-p.xyz); vUp = uv.y;
  gl_Position = projectionMatrix * p;
}`,
    fragmentShader: `precision highp float;
uniform vec3 uHot; uniform vec3 uCool; uniform float uPower; uniform float uFall;
varying vec3 vN; varying vec3 vE; varying float vUp;
void main() {
  float through = max(dot(normalize(vN), normalize(vE)), 0.0); float up = 1.0 - vUp * uFall;
  gl_FragColor = vec4(mix(uCool, uHot, through * up) * uPower * through * up, 1.0);
}`,
  });
}

export function exhaust(basic, knots = [0.75, 1.1]) {
  const group = new THREE.Group(); group.position.y = 0.3;
  const cone = (r, h, m) => { const g = new THREE.ConeGeometry(r, h, 14, 6, true); g.rotateX(Math.PI); g.translate(0, -h / 2, 0); const c = basic(new THREE.Mesh(g, m)); c.renderOrder = 2; group.add(c); return c; };   
  const flame = cone(0.72, 2.9, fire(0xffb45a, 0xff6a20, 1.3, 1)); const core = cone(0.36, 1.9, fire(0xfff4d0, 0xffa040, 1, 1));
  const mach = knots.map((y, i) => {
    const r = 0.16 - i * 0.06; const g = new THREE.SphereGeometry(1, 10, 8); g.scale(r, r * 1.3, r);
    const d = basic(new THREE.Mesh(g, fire(0xdfeeff, 0x6fa8ff, 0.9, 0))); d.position.y = -y; d.renderOrder = 2; group.add(d); return d;
  });
  const flicker = (rnd = Math.random) => {
    flame.scale.y = 0.8 + rnd() * 0.4; core.scale.y = 0.75 + rnd() * 0.4;
    for (const d of mach) d.scale.setScalar(0.8 + rnd() * 0.4);
  };
  return { group, flame, core, mach, flicker };
}


export function radioLampGlass(r = 0.075) {
  const g = new THREE.LatheGeometry([[r, 0], [r, 0.05], [r * 0.93, 0.085], [r * 0.68, 0.118], [r * 0.32, 0.136], [0, 0.14]].map(([x, y]) => new THREE.Vector2(x, y)), 12).toNonIndexed();
  const at = g.attributes.position; const col = new Float32Array(at.count * 3);
  for (let i = 0; i < at.count; i += 1) {
    
    const side = (at.getX(i) * 0.8 - at.getZ(i) * 0.6) / r; const v = Math.max(0.42, Math.min(1, 0.5 + at.getY(i) * 3.1 + side * 0.22));
    col[i * 3] = v; col[i * 3 + 1] = v; col[i * 3 + 2] = v;
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}


export function makeIntroStage({ mat }) {
  
  
  
  
  function introPaintVaried(geo, hex, amount = 0.12) {
    const nn = geo.attributes.position.count;
    const col = new Float32Array(nn * 3);
    const c = new THREE.Color(hex);
    let sd = 1234567;
    const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    for (let i = 0; i < nn; i += 1) {
      const k = 1 + (rnd() * 2 - 1) * amount;
      col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k;
    }
    geo.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(nn * 2).fill(0), 2));
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, mat);
  }

  
  
  function introPlanetTexture(w, h, painter) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    painter(cv.getContext('2d'), w, h);
    const tex = new THREE.CanvasTexture(cv);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    return tex;
  }

  
  
  function softDisc(r, n = 24) {
    const g = new THREE.CircleGeometry(r, n); const p = g.attributes.position; const c = [];
    for (let i = 0; i < p.count; i += 1) c.push(1, 1, 1, i === 0 ? 1 : 0);
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4));
    return g;
  }
  const softMat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, vertexColors: true, depthWrite: false, side: THREE.DoubleSide });

  function introPaint(geo, hex) {
    const nn = geo.attributes.position.count;
    const col = new Float32Array(nn * 3);
    const c = new THREE.Color(hex);
    for (let i = 0; i < nn; i += 1) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    geo.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(nn * 2).fill(0), 2));
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, mat);
  }

  
  
  
  
  
  
  
  
  
  
  function introRocket(basic, variant = 'pad') {
    const g = new THREE.Group();
    const bits = { beacons: [], screens: [], survivor: null };
    const dead = variant === 'wreck';
    const glow = (w, h, hex) => {
      const m = basic(new THREE.Mesh(new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: hex })));
      g.add(m);
      return m;
    };

    
    const skirt = introPaintVaried(new THREE.CylinderGeometry(0.78, 1.15, 0.9, 12).toNonIndexed(), 0x33363a, 0.2);
    skirt.position.y = 0.45; g.add(skirt);
    const lower = introPaintVaried(new THREE.CylinderGeometry(0.85, 0.92, 2.2, 12).toNonIndexed(), 0xd9dde0, 0.05);
    lower.position.y = 2.0; g.add(lower);
    const stripe = introPaint(new THREE.CylinderGeometry(0.935, 0.94, 0.18, 12).toNonIndexed(), 0xb04a3a);
    stripe.position.y = 2.72; g.add(stripe);
    const collar = introPaint(new THREE.CylinderGeometry(0.87, 0.87, 0.5, 12).toNonIndexed(), 0x44484d);
    collar.position.y = 3.35; g.add(collar);
    const upper = introPaintVaried(new THREE.CylinderGeometry(0.66, 0.84, 1.9, 12).toNonIndexed(), 0xc8ccd0, 0.05);
    upper.position.y = 4.55; g.add(upper);
    const crew = introPaintVaried(new THREE.CylinderGeometry(0.52, 0.66, 0.9, 12).toNonIndexed(), 0xd9dde0, 0.05);
    crew.position.y = 5.95; g.add(crew);
    const nose = introPaint(new THREE.ConeGeometry(0.53, 1.5, 12).toNonIndexed(), 0xb04a3a);
    nose.position.y = 7.15; g.add(nose);

    
    const conduit = introPaint(new THREE.BoxGeometry(0.1, 4.4, 0.14).toNonIndexed(), 0x6f7377);
    conduit.position.set(-0.02, 3.1, -0.9); g.add(conduit);
    const mast = introPaint(new THREE.CylinderGeometry(0.022, 0.022, 1.1, 6).toNonIndexed(), 0x8a9096);
    mast.position.set(0.55, 6.9, 0.15); g.add(mast);

    
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * Math.PI * 2;
      const leg = introPaint(new THREE.BoxGeometry(0.14, 1.7, 0.14).toNonIndexed(), 0x565a5e);
      leg.position.set(Math.cos(a) * 1.2, 0.75, Math.sin(a) * 1.2);
      leg.rotation.z = Math.cos(a) * 0.35; leg.rotation.x = -Math.sin(a) * 0.35;
      g.add(leg);
      const fin = introPaint(new THREE.BoxGeometry(0.07, 1.9, 0.85).toNonIndexed(), 0xd9dde0);
      fin.position.set(Math.cos(a) * 1.05, 1.35, Math.sin(a) * 1.05);
      fin.rotation.y = -a;
      g.add(fin);
      const tip = introPaint(new THREE.BoxGeometry(0.075, 0.5, 0.85).toNonIndexed(), 0xb04a3a);
      tip.position.set(Math.cos(a) * 1.05, 2.55, Math.sin(a) * 1.05);
      tip.rotation.y = -a;
      g.add(tip);
    }

    
    
    
    for (const off of [-0.2, 0.2]) {
      const pane = glow(0.34, 0.42, dead ? 0x16211f : 0x6fd8e8);
      pane.position.set(off, 6.0, 0.58);
      pane.rotation.x = -0.18; pane.rotation.y = off * 0.9;
      bits.screens.push(pane);
    }
    
    
    const hatch = glow(0.55, 0.95, 0x181c1e);
    hatch.position.set(0.905, 1.75, 0); hatch.rotation.y = Math.PI / 2;
    for (const [sy, sw] of [[0.55, 0.6], [0.25, 0.75]]) {
      const stepB = introPaint(new THREE.BoxGeometry(0.3, 0.09, sw).toNonIndexed(), 0x565a5e);
      stepB.position.set(1.05, sy, 0); g.add(stepB);
    }
    
    
    const term = glow(0.22, 0.15, dead ? 0x14201c : 0x6ff0d8);
    term.position.set(0.93, 2.45, 0.42); term.rotation.y = Math.PI / 2 + 0.35;
    bits.screens.push(term);
    
    
    [0x74e08a, 0x74e08a, 0xe0b674].forEach((hex, i) => {
      const lamp2 = basic(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.07),
        new THREE.MeshBasicMaterial({ color: dead ? (i === 2 ? 0xe0b674 : 0x1c1f1c) : hex })));
      lamp2.position.set(0.9, 2.9 + i * 0.16, -0.25);
      g.add(lamp2);
      if (dead && i === 2) bits.survivor = lamp2;
    });
    
    
    for (const [bx2, by2, bz2] of [[0, 7.95, 0], [0.55, 7.5, 0.15]]) {
      const bcn = basic(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08),
        new THREE.MeshBasicMaterial({ color: dead ? 0x2a1512 : 0xff5040 })));
      bcn.position.set(bx2, by2, bz2);
      g.add(bcn);
      if (!dead) bits.beacons.push(bcn);
    }
    return { group: g, bits };
  }

  function buildIntroStage() {
    const stage = new THREE.Group();
    const basics = [];
    const basic = (m) => { basics.push(m); return m; };
    const refs = { basics };

    
    const moon = new THREE.Group();
    moon.position.set(INTRO_SET.moonFarm.x, 0, INTRO_SET.moonFarm.z);
    
    
    const ground = introPaintVaried(groundGeometry(90), 0xa9ac9f, 0.05);
    moon.add(ground);
    
    const lit = ({ geo, hex, at, turn }) => { const m = basic(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: hex, side: THREE.DoubleSide }))); m.position.set(...at); m.rotation.set(...turn); return m; };
    { const s = moonScenery(mat); moon.add(s.mesh, ...s.glows.map(lit)); }
    
    
    
    
    const earthTex = introPlanetTexture(64, 48, (g, w, h) => {
      g.fillStyle = '#3f6ea8'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#4e7a45';
      for (const [bx, by, bw2, bh3] of [[6, 14, 16, 10], [30, 20, 14, 12], [46, 8, 12, 8], [18, 30, 10, 8], [50, 30, 9, 9]]) {
        g.beginPath(); g.ellipse(bx, by, bw2 / 2, bh3 / 2, 0.4, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = '#e8eef2';
      g.fillRect(0, 0, w, 5); g.fillRect(0, h - 4, w, 4);
      g.globalAlpha = 0.35; g.fillStyle = '#dfe7ec';
      for (const [sx, sy] of [[10, 22], [38, 12], [26, 38], [54, 22]]) g.fillRect(sx, sy, 12, 3);
    });
    const earth = basic(new THREE.Mesh(new THREE.SphereGeometry(4.2, 36, 24),
      new THREE.MeshBasicMaterial({ map: earthTex })));
    earth.rotation.y = 2.2;
    earth.position.set(16, 15, -30); moon.add(earth);
    refs.earth = earth;
    
    for (let i = 0; i < 4; i += 1) {
      for (let j = 0; j < 2; j += 1) {
        const post = introPaint(new THREE.BoxGeometry(0.1, 0.9, 0.1).toNonIndexed(), 0xa89a7e);
        post.position.set(1.4 + i * 1.0, 0.45, j === 0 ? 0.2 : 2.2);
        moon.add(post);
      }
    }
    for (const rz of [0.2, 2.2]) {
      const rail = introPaint(new THREE.BoxGeometry(3.2, 0.07, 0.07).toNonIndexed(), 0xa89a7e);
      rail.position.set(2.9, 0.72, rz); moon.add(rail);
    }
    const trough = introPaint(new THREE.BoxGeometry(1.2, 0.28, 0.4).toNonIndexed(), 0x8a9083);
    trough.position.set(2.6, 0.14, 1.2); moon.add(trough);
    
    const hab = introPaint(new THREE.SphereGeometry(2.4, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed(), 0xb4b8bf);
    hab.position.set(-6.5, 0, -4.5); moon.add(hab);
    
    
    const habWin = basic(new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.36),
      new THREE.MeshBasicMaterial({ color: 0xffd9a0 })));
    habWin.position.set(-5.05, 1.1, -2.9); habWin.rotation.y = 0.95;
    moon.add(habWin);
    
    const habPool = basic(new THREE.Mesh(softDisc(1.5), softMat(0xffd9a0, 0.22)));
    habPool.rotation.x = -Math.PI / 2; habPool.position.set(-4.5, 0.045, -2.4);
    moon.add(habPool);
    const lampPost = introPaint(new THREE.BoxGeometry(0.09, 1.9, 0.09).toNonIndexed(), 0x6f7377);
    lampPost.position.set(4.7, 0.95, -0.3); moon.add(lampPost);
    const penLamp = basic(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.2),
      new THREE.MeshBasicMaterial({ color: 0xffcf8e })));
    penLamp.position.set(4.7, 1.92, -0.3); moon.add(penLamp);
    
    const radio = introPaint(new THREE.BoxGeometry(0.34, 1.5, 0.3).toNonIndexed(), 0xa3ab98);
    radio.position.set(1.6, 0.75, 3.4); moon.add(radio);
    
    {
      const at = (m, x, y, z) => { m.position.set(1.6 + x, y, 3.4 + z); moon.add(m); };
      for (const side of [-1, 1]) {
        at(introPaint(new THREE.BoxGeometry(0.02, 0.34, 0.2).toNonIndexed(), 0x2c312c), side * 0.175, 1.02, 0);
        for (let i = 0; i < 4; i += 1) at(introPaint(new THREE.BoxGeometry(0.022, 0.025, 0.18).toNonIndexed(), 0x8d9483), side * 0.18, 0.92 + i * 0.07, 0);
        at(basic(new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.1, 0.2), new THREE.MeshBasicMaterial({ color: 0xe0b674 }))), side * 0.176, 1.32, 0);
      }
      at(introPaint(new THREE.BoxGeometry(0.42, 0.06, 0.38).toNonIndexed(), 0xb04a3a), 0, 1.5, 0);
      at(introPaint(new THREE.CylinderGeometry(0.012, 0.018, 1.1, 5).toNonIndexed(), 0xc8ccd0), -0.1, 2.05, 0.1);
    }
    const lampM = new THREE.MeshBasicMaterial({ color: 0x5f9482, vertexColors: true });
    
    
    const lamp = basic(new THREE.Mesh(radioLampGlass(), lampM));
    lamp.position.set(1.6, 1.565, 3.4); moon.add(lamp);
    const collar = basic(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.045, 12).toNonIndexed(), new THREE.MeshBasicMaterial({ color: 0x555b58 })));
    collar.position.set(1.6, 1.545, 3.4); moon.add(collar);
    refs.lamp = lamp;
    
    const radioPool = basic(new THREE.Mesh(softDisc(1.25), softMat(0x9df5d9, 0.05)));
    radioPool.rotation.x = -Math.PI / 2; radioPool.position.set(1.6, 0.05, 3.4);
    moon.add(radioPool);
    refs.radioPool = radioPool;
    
    for (const [fx2, fz2] of [[-1.3, -0.9], [-4.9, -4.4]]) {
      const pole = introPaint(new THREE.BoxGeometry(0.08, 2.6, 0.08).toNonIndexed(), 0x565a5e);
      pole.position.set(fx2, 1.3, fz2); moon.add(pole);
      const head = basic(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.14),
        new THREE.MeshBasicMaterial({ color: 0xffe9c0 })));
      head.position.set(fx2, 2.62, fz2); moon.add(head);
      const pool = basic(new THREE.Mesh(softDisc(1.3), softMat(0xffe9c0, 0.18)));
      pool.rotation.x = -Math.PI / 2; pool.position.set(fx2 - 0.5, 0.05, fz2 - 0.5);
      moon.add(pool);
    }
    
    
    
    const pad = introPaintVaried(new THREE.CircleGeometry(2.3, 18).toNonIndexed(), 0x6e716b, 0.12);
    pad.rotation.x = -Math.PI / 2; pad.position.set(-3.2, 0.025, -2.6);
    moon.add(pad);
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      const clamp2 = introPaint(new THREE.BoxGeometry(0.3, 0.5, 0.5).toNonIndexed(), 0x5a5e5a);
      clamp2.position.set(-3.2 + Math.cos(a) * 1.7, 0.25, -2.6 + Math.sin(a) * 1.7);
      clamp2.rotation.y = -a;
      moon.add(clamp2);
    }
    const rocketR = introRocket(basic, 'pad');
    const rocket = rocketR.group;
    rocket.position.set(-3.2, 0, -2.6); moon.add(rocket);
    refs.rocket = rocket;
    refs.rocketBits = rocketR.bits;
    refs.exhaust = exhaust(basic); refs.exhaust.group.visible = false; rocket.add(refs.exhaust.group);
    
    
    const padGlow = basic(new THREE.Mesh(softDisc(4.2, 32), softMat(0xffc27a, 0)));
    padGlow.rotation.x = -Math.PI / 2; padGlow.position.set(-3.2, 0.05, -2.6);
    moon.add(padGlow);
    refs.padGlow = padGlow;
    
    
    refs.igSmoke = [];
    for (let i = 0; i < 9; i += 1) {
      const sq = basic(new THREE.Mesh(softDisc(1.1), softMat(0xd0cdbf, 0)));
      sq.position.set(-3.2, 0.5, -2.6);
      sq.rotation.y = 0.9;
      moon.add(sq);
      refs.igSmoke.push({ mesh: sq, dir: i * 2.4 + 0.4, seed: (i % 3) * 0.7 + i * 0.12 });
    }
    
    
    
    const dust = basic(new THREE.Mesh(new THREE.RingGeometry(0.8, 2.0, 18),
      new THREE.MeshBasicMaterial({ color: 0xcfd2c2, transparent: true, opacity: 0 })));
    dust.rotation.x = -Math.PI / 2; dust.position.set(-3.2, 0.06, -2.6);
    moon.add(dust);
    refs.dust = dust;
    stage.add(moon);
    refs.moon = moon;

    
    
    
    refs.stars = new THREE.Group();
    {
      let sd = 91;
      const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
      for (const [n, size, k, down] of [[620, 1, 0.5, 1], [150, 1.6, 0.85, 1], [28, 2.4, 1, 1], [330, 1, 0.5, -1], [80, 1.8, 0.9, -1]]) {
        const pts = []; const col = [];
        for (let i = 0; i < n; i += 1) {
          const a = rnd() * Math.PI * 2; const e = Math.asin(rnd()) * down; const r = 160;
          pts.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r);
          const b = k * (0.45 + 0.55 * rnd()); const warm = rnd();
          col.push(b * (warm > 0.8 ? 1 : 0.86), b * 0.9, b * (warm > 0.8 ? 0.76 : 1));
        }
        const sg = new THREE.BufferGeometry();
        sg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
        sg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        const s = basic(new THREE.Points(sg, new THREE.PointsMaterial({ vertexColors: true, size, sizeAttenuation: false, fog: false, depthWrite: false })));
        s.renderOrder = -9; s.userData.low = down < 0; refs.stars.add(s);
      }
      stage.add(refs.stars);
    }

    
    const transit = new THREE.Group();
    transit.position.set(INTRO_SET.transit.x, 0, INTRO_SET.transit.z);
    const shipR = introRocket(basic, 'transit');
    const shipSmall = shipR.group;
    refs.transitBits = shipR.bits;
    shipSmall.scale.setScalar(0.42);
    
    
    shipSmall.rotation.z = Math.PI / 2;
    shipSmall.position.set(4.6, 0.6, 0);
    transit.add(shipSmall);
    refs.shipSmall = shipSmall;
    const venusTex = introPlanetTexture(48, 32, (g, w, h) => {
      g.fillStyle = '#c8935a'; g.fillRect(0, 0, w, h);
      for (const [by, bh4, cc] of [[4, 4, '#d8a86e'], [11, 3, '#b57f47'], [17, 5, '#d3a061'], [25, 4, '#ba854e']]) {
        g.fillStyle = cc; g.fillRect(0, by, w, bh4);
      }
    });
    const venus = basic(new THREE.Mesh(new THREE.SphereGeometry(4.2, 40, 28),
      new THREE.MeshBasicMaterial({ map: venusTex })));
    venus.position.set(-9, 3.4, -14); transit.add(venus); refs.venus = venus;
    
    refs.tFlame = exhaust(basic); shipSmall.add(refs.tFlame.group);
    
    
    refs.streaks = [];
    {
      let sd2 = 47;
      const rnd2 = () => { sd2 = (sd2 * 16807) % 2147483647; return sd2 / 2147483647; };
      for (let i = 0; i < 26; i += 1) {
        const st2 = basic(new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.02, 0.02),
          new THREE.MeshBasicMaterial({ color: 0xaebac2, transparent: true, opacity: 0.3 + rnd2() * 0.4 })));
        st2.position.set(rnd2() * 16 - 8, rnd2() * 4 - 1.2, rnd2() * -8 - 1);
        transit.add(st2);
        refs.streaks.push(st2);
      }
    }
    stage.add(transit);

    
    const venusSet = new THREE.Group();
    venusSet.position.set(INTRO_SET.crash.x, 0, INTRO_SET.crash.z);
    const vGround = introPaintVaried(groundGeometry(90), 0x94664f, 0.06);
    venusSet.add(vGround);
    venusSet.add(venusScenery(mat).mesh);
    
    refs.stationWin = [];
    for (const [bx, bw, bh] of [[-6, 8, 4], [3, 6, 6], [10, 9, 3]]) {
      const slab = introPaint(new THREE.BoxGeometry(bw, bh, 3).toNonIndexed(), 0x3a2a22);
      slab.position.set(bx, bh / 2, -34); venusSet.add(slab);
      
      
      
      for (let wi = 0; wi < 3; wi += 1) {
        const win = basic(new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.35),
          new THREE.MeshBasicMaterial({ color: 0xd8a050 })));
        win.position.set(bx - bw / 3 + wi * (bw / 3), bh * (0.35 + 0.3 * ((wi + 1) % 2)), -32.45);
        venusSet.add(win);
        refs.stationWin.push(win);
      }
    }
    
    
    
    
    const trench = introPaintVaried(new THREE.PlaneGeometry(11, 1.7).toNonIndexed(), 0x3f2a20, 0.12);
    trench.rotation.x = -Math.PI / 2; trench.rotation.z = 0.5;
    trench.position.set(4.6, 0.03, -3.2);
    venusSet.add(trench);
    refs.landed = [trench];   
    const scorch = introPaintVaried(lumpy(new THREE.CircleGeometry(3.0, 40), 0.07, 63).toNonIndexed(), 0x2e1d15, 0.1);
    scorch.rotation.x = -Math.PI / 2; scorch.position.set(0.9, 0.04, -1.2);
    venusSet.add(scorch); refs.landed.push(scorch);
    const wreckR = introRocket(basic, 'wreck');
    const wreck = wreckR.group;
    refs.wreckBits = wreckR.bits;
    wreck.rotation.z = 1.45; wreck.rotation.y = 0.5;
    wreck.position.set(0.6, 0.9, -1.2);
    venusSet.add(wreck); refs.landed.push(wreck);
    
    {
      const fallR = introRocket(basic, 'transit');
      const fall = fallR.group; fall.visible = false; venusSet.add(fall);
      const burn = exhaust(basic); burn.group.scale.set(1.3, 1.9, 1.3); fall.add(burn.group);
      const puffs = [];
      for (let i = 0; i < 16; i += 1) {
        const p = basic(new THREE.Mesh(softDisc(1.25), softMat(i % 3 ? 0x3a2c26 : 0xe0702a, 0)));
        venusSet.add(p); puffs.push(p);
      }
      refs.fall = { ship: fall, burn, puffs };
    }
    
    for (const [dx2, dz2, ds2, dr2] of [[3.4, -2.6, 0.5, 0.7], [5.8, -3.8, 0.4, 2.1], [2.2, -0.2, 0.3, 1.2], [7.4, -4.6, 0.55, 0.3], [1.4, -2.9, 0.35, 2.8]]) {
      const shard = introPaint(new THREE.BoxGeometry(ds2, ds2 * 0.25, ds2 * 0.7).toNonIndexed(), 0x8a9096);
      shard.position.set(dx2, ds2 * 0.12, dz2); shard.rotation.y = dr2; shard.rotation.z = 0.15;
      venusSet.add(shard); refs.landed.push(shard);
    }
    
    const finShape = new THREE.Shape([[-0.42, -0.5], [0.42, -0.5], [0.42, 0.25], [0.05, 1.05], [-0.16, 1.05]].map(([x, y]) => new THREE.Vector2(x, y)));
    const stuckFin = introPaint(new THREE.ExtrudeGeometry(finShape, { depth: 0.08, bevelEnabled: false }), 0xb04a3a);
    stuckFin.position.set(6.6, 0.45, -2.4); stuckFin.rotation.z = 0.35; stuckFin.rotation.y = 1.1;
    venusSet.add(stuckFin); refs.landed.push(stuckFin);
    
    
    
    refs.smoke = [];
    for (let i = 0; i < 5; i += 1) {
      const sm = basic(new THREE.Mesh(softDisc(0.6 + i * 0.13), softMat(0x2c211b, 0.3)));
      sm.position.set(1.5 + (i % 2) * 0.22, 1.1 + i * 0.4, -0.7);
      sm.rotation.y = 0.7;
      venusSet.add(sm); refs.landed.push(sm);
      refs.smoke.push({ mesh: sm, y0: 1.1, phase: i * 0.9 });
    }
    const ember = basic(new THREE.Mesh(softDisc(0.95), softMat(0xff7a30, 0.5)));
    ember.position.set(1.5, 0.07, -0.65); ember.rotation.x = -Math.PI / 2;
    venusSet.add(ember); refs.landed.push(ember);
    refs.ember = ember;
    
    
    {
      const line = new THREE.CatmullRomCurve3([[1.0, 0.03, 0.3], [0.96, -0.2, 0.31], [0.76, -0.33, 0.33], [0.52, -0.36, 0.34]].map((p) => new THREE.Vector3(...p)));
      refs.cable = basic(new THREE.Mesh(new THREE.TubeGeometry(line, 10, 0.022, 5), new THREE.MeshBasicMaterial({ color: 0x3a2418 })));
      const spark = new THREE.Group(); spark.position.copy(line.getPoint(1)); spark.visible = false; wreck.add(refs.cable, spark);
      const halo = softMat(0x7fc4ff, 0.6); halo.blending = THREE.AdditiveBlending; spark.add(basic(new THREE.Mesh(softDisc(0.17), halo)));
      for (const [turn, long] of [[0.4, 0.13], [1.5, 0.08], [2.5, 0.1]]) {
        const ray = basic(new THREE.Mesh(new THREE.PlaneGeometry(long, 0.012), new THREE.MeshBasicMaterial({ color: 0xe6f6ff, transparent: true, depthWrite: false, side: THREE.DoubleSide })));
        ray.rotation.z = turn; ray.position.z = 0.005; spark.add(ray);
      }
      refs.sparkBit = spark;
    }
    stage.add(venusSet);
    refs.transit = transit; refs.venusSet = venusSet;

    return { stage, refs };
  }
  return { introPaint, introPaintVaried, buildIntroStage };
}
