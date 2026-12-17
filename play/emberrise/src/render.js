





import { EMBER_R, BLAZE } from './sim.js';
import { layout, toScreen, heatRgb, rgb, emberBehindLedge, PLATE_H } from './view.js';
import { farSilhouettes, FAR_SHAPES, farParts, farTint, WALL_ALPHA } from './art.js';
import { createAmbience, stepAmbience, glowAt } from './ambience.js';
import { createLife, stepLife, lifeEvent, windowsIn, wakeWindows, lanternAngle, bellAngle, birdY } from './life.js';


function drawFarShape(ctx, parts, x, y, w, h) {
  ctx.beginPath();
  for (const p of parts) {
    if (p.rect) ctx.rect(x + p.rect[0] * w, y + p.rect[1] * h, p.rect[2] * w, p.rect[3] * h);
    else if (p.poly) {
      p.poly.forEach(([u, v], i) => (i ? ctx.lineTo(x + u * w, y + v * h) : ctx.moveTo(x + u * w, y + v * h)));
      ctx.closePath();
    } else if (p.circle) {
      const [u, v, r] = p.circle;
      ctx.moveTo(x + (u + r) * w, y + v * h);
      ctx.arc(x + u * w, y + v * h, r * w, 0, Math.PI * 2);
    }
  }
  ctx.fill('nonzero');
}



const SKY = {
  flues: { top: '#1d1210', bottom: '#3a1f14', brick: 'rgba(255,170,90,0.12)', seam: '#ff9a3c', wall: [255, 154, 60] },
  bells: { top: '#0c1426', bottom: '#1e2c44', brick: 'rgba(160,190,255,0.11)', seam: '#e8b860', wall: [160, 190, 255] },
  spire: { top: '#2a0e18', bottom: '#5a2026', brick: 'rgba(255,140,120,0.12)', seam: '#ff7a5a', wall: [255, 122, 90] },
  
  night: { top: '#060818', bottom: '#1b1a3c', brick: 'rgba(170,180,255,0.05)', seam: '#c8d4ff', wall: [150, 160, 240] },
  summit: { top: '#2b1d52', bottom: '#f0a65a', brick: 'rgba(255,255,255,0.12)', open: true, seam: '#ffe08a', wall: [250, 226, 240] }, 
};

const MAX_PARTS = 160; 




export const EMBER_SPRITE = { sx: 222, sy: 0, sw: 428, sh: 730, cx: 218, cy: 207, r: 208, fit: 1.2 };

export function createRenderer(canvas, { reducedMotion = false, emberSprite = null } = {}) {
  const ctx = canvas.getContext('2d');
  
  const spriteReady = () => !!emberSprite && emberSprite.complete !== false && (emberSprite.naturalWidth ?? emberSprite.width ?? 0) > 0;
  let L = layout(1, 1);
  let dpr = 1;
  const parts = [];
  const trail = [];
  let squash = 0;
  let shake = 0;
  let frameTime = 0; 
  let air = null; 
  let life = null; 
  let lastEmber = null; 
  const ensureLife = (s) => {
    if (!life || life.id !== s.climb.id) life = createLife(s.climb.id, s.climb.look || s.climb.id);
    return life;
  };
  const fieldV = () => ({ fieldW: L.fieldW, h: L.h, scale: L.scale });
  function resize(cssW, cssH, pixelRatio = 1) {
    dpr = Math.min(pixelRatio, 2);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    L = layout(cssW, cssH);
  }

  function burst(x, y, n, color, speed = 160, life = 0.6) {
    for (let i = 0; i < n && parts.length < MAX_PARTS; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.6);
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, max: life, color });
    }
  }

  
  function onEvents(s, camY = s.camY) {
    const lf = ensureLife(s);
    for (const ev of s.events) {
      if (ev.type === 'bounce') {
        const q = toScreen(L, ev.x, ev.y, camY);
        const fx = q.x - L.offX;
        lifeEvent(lf, { type: 'bounce', x: fx, y: q.y }, lf.clock, reducedMotion);
        if (ev.ledge === 'bell') lifeEvent(lf, { type: 'bell', x: fx, y: q.y + PLATE_H * L.scale, key: ev.y, fieldW: L.fieldW, h: L.h, scale: L.scale }, lf.clock, reducedMotion);
      }
      if (ev.type === 'bounce') { squash = 1; burst(ev.x, ev.y, 4, 'rgba(60,40,30,0.9)', 90, 0.5); }
      else if (ev.type === 'spring') { squash = 1; burst(ev.x, ev.y, 14, '#ffd66b', 240, 0.7); }
      else if (ev.type === 'spark') burst(ev.x, ev.y, 6, '#ffe58a', 120, 0.45);
      else if (ev.type === 'crumble') burst(ev.x, ev.y, 10, '#8a6a52', 130, 0.8);
      else if (ev.type === 'hit') { burst(ev.x, ev.y, 12, '#9aa0c8', 180, 0.6); if (!reducedMotion) shake = 0.3; }
      else if (ev.type === 'blaze') burst(ev.x, ev.y, 12, '#ffffff', 200, 0.5);
      else if (ev.type === 'flare') burst(ev.x, ev.y, 24, '#fff2b0', 300, 0.8);
      else if (ev.type === 'lantern') { if (!reducedMotion) shake = 0.4; }
    }
  }

  function tick(dt) {
    for (const p of parts) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy -= 300 * dt;
    }
    for (let i = parts.length - 1; i >= 0; i--) if (parts[i].life <= 0) parts.splice(i, 1);
    squash = Math.max(0, squash - dt * 6);
    shake = Math.max(0, shake - dt);
    if (air) stepAmbience(air, dt, reducedMotion);
    if (life) stepLife(life, dt, fieldV(), lastEmber, reducedMotion, air);
  }

  function reset() {
    parts.length = 0;
    trail.length = 0;
    squash = 0;
    shake = 0;
    life = null;
    lastEmber = null;
  }

  
  function draw(s, { veil = 0, time = 0, flare = null, camY: camOverride = null } = {}) {
    
    const place = s.climb.look || s.climb.id;
    const sky = SKY[s.climb.id] || SKY[place] || SKY.flues;
    frameTime = time;
    const camY = camOverride ?? s.camY;
    const P = (x, y) => toScreen(L, x, y, camY);
    const drawEmber = () => drawEmberOf(s, P);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    let sx = 0;
    let sy = 0;
    if (shake > 0) { sx = (Math.random() - 0.5) * 10 * shake; sy = (Math.random() - 0.5) * 10 * shake; }
    ctx.translate(sx, sy);

    
    ctx.fillStyle = '#0b0706';
    ctx.fillRect(-20, -20, L.w + 40, L.h + 40);
    if (L.offX > 4) {
      
      
      
      ctx.strokeStyle = rgb(sky.wall, 0.09);
      ctx.lineWidth = 1;
      const c2 = 28 * L.scale;
      const off = (camY * L.scale) % c2;
      for (let y = L.h + off; y > -c2; y -= c2) {
        ctx.beginPath();
        ctx.moveTo(0, y); ctx.lineTo(L.offX, y);
        ctx.moveTo(L.offX + L.fieldW, y); ctx.lineTo(L.w, y);
        const row = Math.round((y - off) / c2);
        for (let x = ((row % 2) + 2) % 2 * 30 * L.scale; x < L.w; x += 60 * L.scale) {
          if (x > L.offX && x < L.offX + L.fieldW) continue;
          ctx.moveTo(x, y); ctx.lineTo(x, y - c2);
        }
        ctx.stroke();
      }
      for (const [x0, dir] of [[L.offX, -1], [L.offX + L.fieldW, 1]]) {
        const sg = ctx.createLinearGradient(x0, 0, x0 + dir * 60, 0);
        sg.addColorStop(0, 'rgba(0,0,0,0.7)');
        sg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sg;
        ctx.fillRect(Math.min(x0, x0 + dir * 60), 0, 60, L.h);
      }
    }

    
    const g = ctx.createLinearGradient(0, 0, 0, L.h);
    g.addColorStop(0, sky.top);
    g.addColorStop(1, sky.bottom);
    ctx.fillStyle = g;
    ctx.fillRect(L.offX, 0, L.fieldW, L.h);
    ctx.save();
    ctx.beginPath();
    ctx.rect(L.offX, 0, L.fieldW, L.h);
    ctx.clip();
    const shape = FAR_SHAPES[place];
    const farBoxes = [];
    if (shape) {
      
      
      ctx.globalAlpha = WALL_ALPHA * glowAt(place, time, reducedMotion);
      ctx.fillStyle = rgb(farTint(sky.wall));
      for (const o of farSilhouettes(camY, L.scale, L.fieldW, L.h, shape.aspect, 1)) {
        farBoxes.push(o);
        drawFarShape(ctx, farParts(shape, !o.left), L.offX + o.x, o.y, o.w, o.h);
      }
      ctx.globalAlpha = 1;
    }
    
    const lf = ensureLife(s);
    const epos = P(s.ember.x, s.ember.y);
    lastEmber = { x: epos.x - L.offX, y: epos.y };
    
    if (!air || air.climbId !== place || air.w !== L.fieldW || air.h !== L.h) air = createAmbience(place, L.fieldW, L.h);
    for (const m of air.list) {
      ctx.fillStyle = rgb(m.color, m.alpha);
      ctx.beginPath();
      const r = m.size * L.scale;
      if (m.kind === 'smoke' || m.kind === 'wisp') {
        
        
        const mx = L.offX + m.x + (m.ox || 0);
        const my = m.y + (m.oy || 0);
        const pg = ctx.createRadialGradient(mx, my, 0, mx, my, r);
        pg.addColorStop(0, rgb(m.color, m.alpha));
        pg.addColorStop(1, rgb(m.color, 0));
        ctx.fillStyle = pg;
        ctx.ellipse(mx, my, r, r * 0.55, 0, 0, Math.PI * 2);
      } else ctx.arc(L.offX + m.x, m.y, Math.max(1, r * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    
    
    
    
    if (!sky.open) {
      const gb = glowAt(place, time, reducedMotion);
      const kg = ctx.createRadialGradient(L.offX + L.fieldW / 2, L.h * 1.05, 0, L.offX + L.fieldW / 2, L.h * 1.05, L.h * 0.95);
      kg.addColorStop(0, rgb(sky.wall, 0.26 * gb));
      kg.addColorStop(0.55, rgb(sky.wall, 0.1 * gb));
      kg.addColorStop(1, rgb(sky.wall, 0));
      ctx.fillStyle = kg;
      ctx.fillRect(L.offX, 0, L.fieldW, L.h);
    }
    ctx.strokeStyle = sky.brick;
    ctx.lineWidth = 1;
    const course = 28 * L.scale;
    const par = (camY * 0.6 * L.scale) % course;
    
    
    if (sky.open) {
      const base = Math.floor((camY * 0.6 * L.scale) / course);
      let k = 0;
      for (let y = L.h + par; y > -course; y -= course, k++) {
        const n = base + k;
        for (let j = 0; j < 2; j++) {
          const h = Math.abs(Math.sin(n * 12.9898 + j * 78.233) * 43758.5453) % 1;
          const x = L.offX + h * (L.fieldW - 60 * L.scale);
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + (24 + 30 * h) * L.scale, y);
          ctx.stroke();
        }
      }
    }
    for (let y = L.h + par; !sky.open && y > -course; y -= course) {
      ctx.strokeStyle = rgb(sky.wall, 0.07 + 0.09 * (y / L.h)); 
      ctx.beginPath();
      ctx.moveTo(L.offX, y + 1.5);
      ctx.lineTo(L.offX + L.fieldW, y + 1.5);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; 
      ctx.beginPath();
      ctx.moveTo(L.offX, y);
      ctx.lineTo(L.offX + L.fieldW, y);
      ctx.stroke();
      ctx.strokeStyle = sky.brick;
      const row = Math.round((y - par) / course);
      for (let x = (row % 2) * 30 * L.scale; x < L.fieldW; x += 60 * L.scale) {
        ctx.beginPath();
        ctx.moveTo(L.offX + x, y);
        ctx.lineTo(L.offX + x, y - course);
        ctx.stroke();
      }
    }

    
    
    drawWindows(lf, camY, time, place, flare, farBoxes);
    drawLifeAir(lf);

    
    const goalY = P(0, s.climb.goal - (s.drop || 0)).y;
    if (goalY > -40) {
      const gg = ctx.createLinearGradient(0, goalY - 80, 0, goalY);
      gg.addColorStop(0, 'rgba(255,236,170,0.55)');
      gg.addColorStop(1, 'rgba(255,236,170,0)');
      ctx.fillStyle = gg;
      ctx.fillRect(L.offX, goalY - 80, L.fieldW, 80);
      ctx.fillStyle = '#fff1c2';
      ctx.fillRect(L.offX, goalY - 3, L.fieldW, 3);
    }

    
    for (const v of s.vents) {
      const a = P(v.x - v.w / 2, v.y + v.h);
      const b = P(v.x + v.w / 2, v.y);
      if (b.y < -10 || a.y > L.h + 10) continue;
      const vg = ctx.createLinearGradient(0, b.y, 0, a.y);
      vg.addColorStop(0, 'rgba(255,200,140,0.22)');
      vg.addColorStop(1, 'rgba(255,200,140,0)');
      ctx.fillStyle = vg;
      ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
      if (!reducedMotion) {
        ctx.strokeStyle = 'rgba(255,220,170,0.35)';
        for (let k = 0; k < 3; k++) {
          const yy = b.y - (((time * 120 + k * 80) % (v.h)) * L.scale);
          ctx.beginPath();
          ctx.moveTo(a.x + (k + 1) * (b.x - a.x) / 4, yy);
          ctx.lineTo(a.x + (k + 1) * (b.x - a.x) / 4, yy - 18 * L.scale);
          ctx.stroke();
        }
      }
    }

    
    
    if (flare) drawFlareGauge(ctx, flare, sx, sy);

    
    const behind = emberBehindLedge(s);
    if (behind) drawEmber();

    
    const lh = PLATE_H * L.scale;
    for (const l of s.ledges) {
      if (l.broken) continue;
      const p = P(l.x - l.w / 2, l.y);
      if (p.y < -30 || p.y > L.h + 30) continue;
      const w = l.w * L.scale;
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#120806';
      if (l.type === 'cloud') {
        ctx.fillStyle = '#fff6ea';
        roundRect(ctx, p.x, p.y - 2, w, lh + 6, lh);
        ctx.fill();
        ctx.stroke();
        continue;
      }
      ctx.fillStyle = l.type === 'joiner' || l.type === 'floor' ? '#4a3a33'
        : l.type === 'crumble' ? '#7a5e4a'
        : l.type === 'bell' ? '#b07a2a'
        : l.type === 'spring' ? '#3e4a2e' : '#3a2e2a';
      roundRect(ctx, p.x, p.y, w, lh, 4);
      ctx.fill();
      ctx.stroke();
      
      ctx.fillStyle = l.type === 'spring' ? '#b8ff6a' : sky.seam;
      ctx.fillRect(p.x + 3, p.y + 1, w - 6, 2.5);
      if (l.type === 'crumble') {
        ctx.strokeStyle = 'rgba(20,10,6,0.8)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(p.x + w * 0.3, p.y);
        ctx.lineTo(p.x + w * 0.36, p.y + lh);
        ctx.moveTo(p.x + w * 0.68, p.y);
        ctx.lineTo(p.x + w * 0.62, p.y + lh);
        ctx.stroke();
      }
      if (l.type === 'spring') {
        
        ctx.strokeStyle = '#d8ff9a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        const cx = p.x + w / 2;
        for (let k = 0; k <= 6; k++) ctx.lineTo(cx + (k % 2 ? 8 : -8) * L.scale, p.y - k * 4 * L.scale);
        ctx.stroke();
      }
      if (l.type === 'bell') {
        
        
        ctx.fillStyle = '#8a5a1c';
        ctx.save();
        ctx.translate(p.x + w / 2, p.y + lh);
        ctx.rotate(bellAngle(lf.rings.get(l.y), lf.clock, reducedMotion));
        ctx.beginPath();
        ctx.arc(0, 0, 14 * L.scale, 0, Math.PI);
        ctx.restore();
        ctx.fill();
        ctx.strokeStyle = '#120806';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    
    for (const sp of s.sparks) {
      if (sp.got) continue;
      const p = P(sp.x, sp.y);
      if (p.y < -20 || p.y > L.h + 20) continue;
      spark(ctx, p.x, p.y, 6 * L.scale, reducedMotion ? 1 : 0.8 + 0.2 * Math.sin(time * 4 + sp.x));
    }
    for (const lo of s.loose) {
      const p = P(lo.x, lo.y);
      if (lo.life < 1 && Math.floor(lo.life * 8) % 2 && !reducedMotion) continue; 
      spark(ctx, p.x, p.y, 5 * L.scale, 1);
    }

    
    for (const m of s.moths) {
      if (m.gone) continue;
      const p = P(m.x, m.yy ?? m.y);
      if (p.y < -30 || p.y > L.h + 30) continue;
      const flap = reducedMotion ? 1 : 0.6 + 0.4 * Math.abs(Math.sin(time * 14 + m.phase));
      ctx.fillStyle = s.ember.heat >= BLAZE ? 'rgba(150,150,190,0.55)' : '#6c6a96';
      ctx.strokeStyle = '#120806';
      ctx.lineWidth = 2;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(p.x + side * 9 * L.scale, p.y, 10 * L.scale * flap, 7 * L.scale, side * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#2a2840';
      ctx.fillRect(p.x - 2, p.y - 7 * L.scale, 4, 14 * L.scale);
    }

    if (!behind) drawEmber();

    
    for (const p of parts) {
      const pp = P(p.x, p.y);
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.fillRect(pp.x - 2, pp.y - 2, 4, 4);
    }
    ctx.globalAlpha = 1;

    
    const dy = P(0, s.duskY).y;
    if (dy < L.h + 10) {
      const top = Math.max(-10, dy);
      const dg = ctx.createLinearGradient(0, top, 0, L.h);
      dg.addColorStop(0, 'rgba(92,40,150,0.92)');
      dg.addColorStop(1, 'rgba(24,8,48,0.98)');
      ctx.fillStyle = dg;
      ctx.fillRect(L.offX, top, L.fieldW, L.h - top + 20);
      ctx.fillStyle = '#c69cff';
      ctx.fillRect(L.offX, top, L.fieldW, 3);
    }
    ctx.restore();

    if (veil > 0) {
      ctx.fillStyle = `rgba(10,6,5,${veil})`;
      ctx.fillRect(-20, -20, L.w + 40, L.h + 40);
    }
  }

  
  
  
  
  function drawWindows(lf, camY, time, place, flare = null, farBoxes = []) {
    const cfg = lf.cfg.windows;
    if (!cfg) return;
    const ws = windowsIn(lf, camY, fieldV());
    if (lastEmber) wakeWindows(lf, ws, lastEmber.y, lf.clock);
    const glow = glowAt(place, time, reducedMotion);
    const ww = 10 * L.scale;
    const wh = 15 * L.scale;
    const m8 = 8 * L.scale;
    const blocked = (wx, wy) => farBoxes.some((o) => wx > o.x - m8 && wx < o.x + o.w + m8 && wy > o.y - m8 && wy < o.y + o.h + m8);
    for (let w of ws) {
      if (w.y < -30 || w.y > L.h + 30) continue;
      
      
      
      
      if (blocked(w.x, w.y)) {
        const mx = L.fieldW - w.x;
        if (blocked(mx, w.y)) continue;
        w = { ...w, x: mx, left: !w.left };
      }
      if (flare && Math.hypot(L.offX + w.x - flare.x, w.y - flare.y) < flare.r + 22 * L.scale) continue;
      const x = L.offX + w.x;
      const y = w.y;
      const at = lf.lit.get(w.id);
      const on = at === undefined ? 0 : reducedMotion ? 1 : Math.min(1, (lf.clock - at) / 0.4);
      if (on > 0) {
        const hg = ctx.createRadialGradient(x, y, 0, x, y, 20 * L.scale);
        hg.addColorStop(0, rgb(cfg.color, 0.24 * on * glow));
        hg.addColorStop(1, rgb(cfg.color, 0));
        ctx.fillStyle = hg;
        ctx.fillRect(x - 20 * L.scale, y - 20 * L.scale, 40 * L.scale, 40 * L.scale);
      }
      
      ctx.fillStyle = on > 0 ? rgb(cfg.color, 0.28 + 0.42 * on * glow) : rgb(cfg.dark, 0.6);
      ctx.beginPath();
      ctx.moveTo(x - ww / 2, y + wh / 2);
      ctx.lineTo(x - ww / 2, y - wh / 2 + ww / 2);
      ctx.arc(x, y - wh / 2 + ww / 2, ww / 2, Math.PI, 0);
      ctx.lineTo(x + ww / 2, y + wh / 2);
      ctx.closePath();
      ctx.fill();
      if (on > 0) {
        ctx.fillStyle = rgb(cfg.dark, 0.5);
        ctx.fillRect(x - 0.5 * L.scale, y - wh / 2 + 2 * L.scale, 1 * L.scale, wh - 2 * L.scale);
      }
      if (!w.lantern) continue;
      
      const side = w.left ? 1 : -1;
      const by = y - wh / 2;
      const bx0 = x + side * (ww / 2 + 1 * L.scale);
      const bx1 = x + side * (ww / 2 + 13 * L.scale);
      ctx.strokeStyle = rgb(cfg.dark, 0.75);
      ctx.lineWidth = 1.2 * L.scale;
      ctx.beginPath();
      ctx.moveTo(bx0, by);
      ctx.lineTo(bx1, by);
      ctx.stroke();
      ctx.save();
      ctx.translate(bx1, by);
      ctx.rotate(lanternAngle(lf.kicks.get(w.id), lf.clock, reducedMotion));
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 6 * L.scale);
      ctx.stroke();
      
      const u = L.scale;
      ctx.fillStyle = rgb(cfg.dark, 0.85);
      ctx.fillRect(-4.5 * u, 6 * u, 9 * u, 2 * u);
      ctx.fillStyle = on > 0 ? rgb(lf.cfg.lanterns.color, 0.35 + 0.35 * on * glow) : rgb(cfg.dark, 0.7);
      ctx.beginPath();
      ctx.moveTo(-4 * u, 8 * u);
      ctx.lineTo(4 * u, 8 * u);
      ctx.lineTo(3 * u, 17 * u);
      ctx.lineTo(-3 * u, 17 * u);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = rgb(cfg.dark, 0.85);
      ctx.fillRect(-4 * u, 17 * u, 8 * u, 2 * u);
      ctx.restore();
    }
  }

  
  function drawLifeAir(lf) {
    const c = lf.cfg;
    if (c.ring) {
      for (const p of lf.dust) {
        ctx.fillStyle = rgb(c.ring.color, 0.42 * (1 - p.age / p.life));
        ctx.beginPath();
        ctx.arc(L.offX + p.x, p.y, p.size * L.scale * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (c.birds) {
      const b = c.birds;
      ctx.strokeStyle = rgb(b.color, 0.8);
      ctx.lineWidth = 2 * L.scale;
      ctx.lineCap = 'round';
      for (const f of lf.flocks) {
        for (const bd of f.birds) {
          const x = L.offX + f.x + bd.dx;
          const y = birdY(lf, f, bd);
          const s = b.size * L.scale;
          const up = reducedMotion ? 0.6 : Math.sin(f.age * b.flap + bd.ph);
          ctx.beginPath();
          ctx.moveTo(x - s, y - s * 0.7 * up);
          ctx.quadraticCurveTo(x - s * 0.4, y - s * 0.2, x, y);
          ctx.quadraticCurveTo(x + s * 0.4, y - s * 0.2, x + s, y - s * 0.7 * up);
          ctx.stroke();
        }
      }
      ctx.lineCap = 'butt';
    }
    if (c.rubble) {
      ctx.fillStyle = rgb(c.rubble.color, 0.5);
      for (const p of lf.rubble) {
        ctx.beginPath();
        p.pts.forEach((k, i) => {
          const a = p.rot + (i / p.pts.length) * Math.PI * 2;
          const px = L.offX + p.x + Math.cos(a) * p.size * k;
          const py = p.y + Math.sin(a) * p.size * k;
          if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
        });
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  function drawEmberOf(s, P) {
    const e = s.ember;
    const ep = P(e.x, e.y);
    trail.push({ x: e.x, y: e.y });
    const trailN = 4 + Math.round(e.heat * 5);
    while (trail.length > trailN) trail.shift();
    const col = heatRgb(e.heat);
    for (let i = 0; i < trail.length - 1; i++) {
      const t = trail[i];
      const tp = P(t.x, t.y);
      const k = (i + 1) / trail.length;
      ctx.fillStyle = rgb(col, 0.35 * k);
      ctx.beginPath();
      
      
      const tr = spriteReady() ? 0.12 + 0.16 * k : 0.4 + 0.5 * k;
      ctx.arc(tp.x, tp.y, EMBER_R * L.scale * tr, 0, Math.PI * 2);
      ctx.fill();
    }
    const blink = s.invuln > 0 && !reducedMotion && Math.floor(s.invuln * 10) % 2 === 0;
    if (!blink) {
      const glowR = EMBER_R * L.scale * (2.2 + e.heat * 0.5);
      const glow = ctx.createRadialGradient(ep.x, ep.y, 0, ep.x, ep.y, glowR);
      glow.addColorStop(0, rgb(col, 0.6));
      glow.addColorStop(1, rgb(col, 0));
      ctx.fillStyle = glow;
      ctx.fillRect(ep.x - glowR, ep.y - glowR, glowR * 2, glowR * 2);
      const r = EMBER_R * L.scale;
      
      
      
      
      const sp = Math.hypot(e.vx, e.vy) || 1;
      
      const ang = Math.atan2(e.vx / sp, e.vy / sp);
      const hot = Math.min(1, e.heat / 4);
      const fast = Math.min(1, sp / 700);
      if (spriteReady()) {
        
        
        
        
        
        
        const S = EMBER_SPRITE;
        const k = (r * S.fit) / S.r;
        const breath = reducedMotion ? 1 : 0.95 + 0.05 * Math.sin(frameTime * 17);
        ctx.save();
        ctx.translate(ep.x, ep.y);
        ctx.scale(1 + squash * 0.25, 1 - squash * 0.2);
        ctx.rotate(ang);
        ctx.scale(k, k * (1 + fast * 0.18) * breath);
        ctx.drawImage(emberSprite, S.sx, S.sy, S.sw, S.sh, -S.cx, -S.cy, S.sw, S.sh);
        ctx.restore();
        if (hot > 0.5) {
          
          const hg = ctx.createRadialGradient(ep.x, ep.y, 0, ep.x, ep.y, r * 1.1);
          hg.addColorStop(0, `rgba(255,255,255,${(0.7 * (hot - 0.5) * 2).toFixed(3)})`);
          hg.addColorStop(1, 'rgba(255,240,200,0)');
          ctx.fillStyle = hg;
          ctx.beginPath();
          ctx.arc(ep.x, ep.y, r * 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
        return;
      }
      const fl = (k) => (reducedMotion ? 1 : 0.82 + 0.18 * Math.sin(frameTime * (15 + k * 6) + k * 2.3));
      const tongue = (x0, w, len, wob, fill) => {
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.moveTo(x0 + w, 0);
        ctx.arc(x0, 0, w, 0, Math.PI, true);
        ctx.quadraticCurveTo(x0 - w * 0.95, len * 0.55, x0 + wob, w + len);
        ctx.quadraticCurveTo(x0 + w * 0.95, len * 0.55, x0 + w, 0);
        ctx.fill();
      };
      ctx.save();
      ctx.translate(ep.x, ep.y);
      ctx.scale(1 + squash * 0.25, 1 - squash * 0.2);
      ctx.rotate(ang);
      const tail = r * (1.3 + fast * 1.2 + hot * 1.2);
      const wob = (k) => (reducedMotion ? 0 : Math.sin(frameTime * (9 + k * 4) + k) * r * 0.35);
      tongue(-r * 0.55, r * 0.55, tail * 0.75 * fl(1), wob(1) - r * 0.2, rgb([230, 70, 20], 0.75));
      tongue(r * 0.55, r * 0.55, tail * 0.7 * fl(2), wob(2) + r * 0.2, rgb([230, 70, 20], 0.75));
      const bg = ctx.createLinearGradient(0, -r, 0, r + tail);
      bg.addColorStop(0, rgb([255, 226, 140]));
      
      bg.addColorStop(0.3, rgb(col));
      bg.addColorStop(0.55, rgb([220, 60, 14], 0.75));
      bg.addColorStop(1, rgb([140, 20, 6], 0));
      tongue(0, r, tail * fl(0), wob(0), bg);
      ctx.strokeStyle = 'rgba(70,10,2,0.9)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI, true);
      ctx.stroke();
      
      const cr = r * (0.48 + hot * 0.2);
      const cg = ctx.createRadialGradient(0, -r * 0.15, 0, 0, -r * 0.15, cr);
      cg.addColorStop(0, '#ffffff');
      cg.addColorStop(0.6, 'rgba(255,248,210,0.95)');
      cg.addColorStop(1, 'rgba(255,214,107,0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(0, -r * 0.15, cr, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  
  
  
  function drawDawn(t, { reduced = reducedMotion, veil = 0, sun = true } = {}) {
    const d = dawnAt(t, reduced);
    const { w, h } = L;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, rgb(mix3(DAWN_NIGHT_TOP, DAWN_ROSE_TOP, DAWN_GOLD_TOP, d.k)));
    sky.addColorStop(1, rgb(mix3(DAWN_NIGHT_LOW, DAWN_ROSE_LOW, DAWN_GOLD_LOW, d.k)));
    ctx.fillStyle = sky;
    ctx.fillRect(-20, -20, w + 40, h + 40);
    const cx = w / 2;
    const sr = d.sunR(w, h);
    const sy = d.sunY(h);
    
    
    if (sun && d.rays > 0) {
      ctx.save();
      ctx.translate(cx, sy);
      ctx.rotate(d.spin);
      ctx.fillStyle = `rgba(255,236,170,${0.22 * d.rays})`;
      for (let i = 0; i < 12; i++) {
        ctx.rotate(Math.PI / 6);
        ctx.beginPath();
        ctx.moveTo(-sr * 0.18, 0);
        ctx.lineTo(sr * 0.18, 0);
        ctx.lineTo(0, -Math.max(w, h));
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    if (sun) {
      const halo = ctx.createRadialGradient(cx, sy, sr * 0.6, cx, sy, sr * 2.6);
      halo.addColorStop(0, `rgba(255,214,120,${0.55 * d.k + 0.2})`);
      halo.addColorStop(1, 'rgba(255,214,120,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(cx - sr * 2.6, sy - sr * 2.6, sr * 5.2, sr * 5.2);
      ctx.fillStyle = '#ffe9a8';
      ctx.strokeStyle = '#7a3a10';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    
    
    const lidY = d.sunY(h, 1);
    if (d.core > 0) {
      const ey = h * 0.62 + (lidY - h * 0.62) * d.ember;
      const er = EMBER_R * L.scale * (1.2 + d.ember * 0.8);
      const g = ctx.createRadialGradient(cx, ey, 0, cx, ey, er * 4);
      g.addColorStop(0, `rgba(255,250,225,${0.9 * d.core})`);
      g.addColorStop(1, 'rgba(255,250,225,0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - er * 4, ey - er * 4, er * 8, er * 8);
      ctx.fillStyle = `rgba(255,255,255,${d.core})`;
      ctx.beginPath();
      ctx.arc(cx, ey, er, 0, Math.PI * 2);
      ctx.fill();
    }
    
    
    const lidH = h * 0.13;
    const pr = lidH * 0.78;
    for (const side of [-1, 1]) {
      const edge = cx + side * (d.gap * w * 0.62 + pr * 0.4);
      const puffs = [];
      for (let n = 0, x = edge; side < 0 ? x > -pr * 2 : x < w + pr * 2; n++, x += side * pr * 1.1) {
        const wob = 0.85 + ((n * 7) % 4) * 0.07;
        puffs.push({ x, y: lidY - lidH * 0.38, r: pr * wob, inner: n === 0 });
        puffs.push({ x: x + side * pr * 0.55, y: lidY + lidH * 0.4, r: pr * (1.02 - (wob - 0.85)), inner: n === 0 });
      }
      
      
      const lit = Math.min(1, d.gap * 3);
      if (lit > 0) {
        ctx.fillStyle = `rgba(255,214,130,${0.85 * lit})`;
        for (const p of puffs) if (p.inner) { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); }
      }
      ctx.fillStyle = rgb(mix3([86, 56, 104], [124, 58, 100], [214, 140, 104], d.k));
      for (const p of puffs) {
        ctx.beginPath();
        ctx.arc(p.x + (p.inner && lit > 0 ? side * 4 : 0), p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    
    ctx.fillStyle = rgb(mixRgb([18, 10, 22], [92, 46, 30], d.k));
    ctx.beginPath();
    ctx.moveTo(-20, h + 20);
    ctx.lineTo(-20, h * 0.8);
    ctx.quadraticCurveTo(w * 0.25, h * 0.72, w * 0.5, h * 0.79);
    ctx.quadraticCurveTo(w * 0.75, h * 0.7, w + 20, h * 0.78);
    ctx.lineTo(w + 20, h + 20);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = rgb(mixRgb([10, 6, 12], [60, 26, 18], d.k));
    const roofW = Math.max(28, w / 11);
    for (let i = 0, x = -6; x < w + roofW; i++, x += roofW) {
      const rh = h * (0.08 + ((i * 37) % 5) * 0.015);
      ctx.beginPath();
      ctx.moveTo(x, h + 20);
      ctx.lineTo(x, h - rh);
      ctx.lineTo(x + roofW / 2, h - rh - roofW * 0.45);
      ctx.lineTo(x + roofW, h - rh);
      ctx.lineTo(x + roofW, h + 20);
      ctx.closePath();
      ctx.fill();
    }
    if (veil > 0) {
      ctx.fillStyle = `rgba(48,18,6,${veil})`; 
      ctx.fillRect(-20, -20, w + 40, h + 40);
    }
  }

  
  
  const setReducedMotion = (v) => { reducedMotion = !!v; };
  return { resize, draw, drawDawn, tick, onEvents, reset, setReducedMotion, get reduced() { return reducedMotion; }, get layout() { return L; } };
}



function drawFlareGauge(ctx, g, sx = 0, sy = 0) {
  const ready = g.fill >= 1;
  const band = 10;
  ctx.save();
  ctx.translate(-sx, -sy);
  ctx.globalAlpha = ready ? 1 : 0.55;
  if (ready) {
    const pg = ctx.createLinearGradient(0, g.y - g.r, 0, g.y + g.r);
    pg.addColorStop(0, '#fff3cf');
    pg.addColorStop(1, '#ff8a2a');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#120806';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#2a0e04';
    ctx.font = '400 14px "Titan One", "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FLARE', g.x, g.y + 1);
  } else {
    
    
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = 'rgba(18,10,8,0.82)';
    ctx.beginPath();
    ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = band;
    ctx.strokeStyle = 'rgba(92,58,40,0.95)';
    ctx.beginPath();
    ctx.arc(g.x, g.y, g.r - band / 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,225,190,0.6)';
    ctx.font = '400 13px "Titan One", "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FLARE', g.x, g.y + 1);
    if (g.fill > 0) {
      ctx.strokeStyle = '#ffd66b';
      ctx.beginPath();
      ctx.arc(g.x, g.y, g.r - band / 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * g.fill);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function spark(ctx, x, y, r, a) {
  ctx.globalAlpha = a;
  const halo = ctx.createRadialGradient(x, y, 0, x, y, r * 2.6);
  halo.addColorStop(0, 'rgba(255,226,120,0.55)');
  halo.addColorStop(1, 'rgba(255,200,80,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(x - r * 2.6, y - r * 2.6, r * 5.2, r * 5.2);
  ctx.fillStyle = '#ffe58a';
  ctx.beginPath();
  ctx.moveTo(x, y - r * 1.5);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x, y + r * 1.5);
  ctx.lineTo(x - r, y);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
}

function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}


export const DAWN_S = 4;
const DAWN_NIGHT_TOP = [28, 16, 48];
const DAWN_NIGHT_LOW = [70, 36, 86];
const DAWN_GOLD_TOP = [244, 170, 92];
const DAWN_GOLD_LOW = [255, 228, 160];
const mixRgb = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));


export const DAWN_ROSE_TOP = [150, 64, 112];
export const DAWN_ROSE_LOW = [240, 128, 122];
export const mix3 = (a, m, b, k) => (k < 0.5 ? mixRgb(a, m, k * 2) : mixRgb(m, b, k * 2 - 1));
const ease = (x) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };



export function dawnAt(t, reduced = false) {
  const x = reduced ? DAWN_S : Math.max(0, t);
  const k = ease(x / DAWN_S);
  return {
    k,
    sun: k,
    ember: ease(x / (DAWN_S * 0.3)),
    core: 1 - ease((x - DAWN_S * 0.7) / (DAWN_S * 0.3)),
    gap: ease((x - 0.9) / (DAWN_S * 0.55)),
    rays: ease((x - DAWN_S * 0.5) / (DAWN_S * 0.5)),
    spin: reduced ? 0 : x * 0.05,
    sunR: (w, h) => Math.min(w, h) * 0.13,
    
    sunY: (h, at = k) => h * 1.05 + (h * 0.36 - h * 1.05) * at,
  };
}
