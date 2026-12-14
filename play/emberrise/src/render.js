





import { EMBER_R, BLAZE } from './sim.js';
import { layout, toScreen, heatRgb, rgb, emberBehindLedge, PLATE_H } from './view.js';
import { farSilhouettes, FAR_SHAPES, farParts, farTint, WALL_ALPHA } from './art.js';
import { createAmbience, stepAmbience, glowAt } from './ambience.js';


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
  flues: { top: '#1d1210', bottom: '#3a1f14', brick: 'rgba(255,170,90,0.06)', seam: '#ff9a3c', wall: [255, 154, 60] },
  bells: { top: '#0c1426', bottom: '#1e2c44', brick: 'rgba(160,190,255,0.06)', seam: '#e8b860', wall: [160, 190, 255] },
  spire: { top: '#2a0e18', bottom: '#5a2026', brick: 'rgba(255,140,120,0.07)', seam: '#ff7a5a', wall: [255, 122, 90] },
  summit: { top: '#2b1d52', bottom: '#f0a65a', brick: 'rgba(255,255,255,0.12)', open: true, seam: '#ffe08a', wall: [250, 226, 240] }, 
};

const MAX_PARTS = 160; 

export function createRenderer(canvas, { reducedMotion = false } = {}) {
  const ctx = canvas.getContext('2d');
  let L = layout(1, 1);
  let dpr = 1;
  const parts = [];
  const trail = [];
  let squash = 0;
  let shake = 0;
  let air = null; 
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

  
  function onEvents(s) {
    for (const ev of s.events) {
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
  }

  function reset() {
    parts.length = 0;
    trail.length = 0;
    squash = 0;
    shake = 0;
  }

  function draw(s, { veil = 0, time = 0, flare = null } = {}) {
    const sky = SKY[s.climb.id] || SKY.flues;
    const camY = s.camY;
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
      
      ctx.strokeStyle = 'rgba(255,170,90,0.05)';
      ctx.lineWidth = 1;
      const c2 = 28 * L.scale;
      const off = (camY * L.scale) % c2;
      for (let y = L.h + off; y > -c2; y -= c2) {
        ctx.beginPath();
        ctx.moveTo(0, y); ctx.lineTo(L.offX, y);
        ctx.moveTo(L.offX + L.fieldW, y); ctx.lineTo(L.w, y);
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
    const shape = FAR_SHAPES[s.climb.id];
    if (shape) {
      
      
      ctx.globalAlpha = WALL_ALPHA * glowAt(s.climb.id, time, reducedMotion);
      ctx.fillStyle = rgb(farTint(sky.wall));
      for (const o of farSilhouettes(camY, L.scale, L.fieldW, L.h, shape.aspect, 1)) {
        drawFarShape(ctx, farParts(shape, !o.left), L.offX + o.x, o.y, o.w, o.h);
      }
      ctx.globalAlpha = 1;
    }
    
    if (!air || air.climbId !== s.climb.id || air.w !== L.fieldW || air.h !== L.h) air = createAmbience(s.climb.id, L.fieldW, L.h);
    for (const m of air.list) {
      ctx.fillStyle = rgb(m.color, m.alpha);
      ctx.beginPath();
      const r = m.size * L.scale;
      if (m.kind === 'smoke' || m.kind === 'wisp') ctx.ellipse(L.offX + m.x, m.y, r, r * 0.55, 0, 0, Math.PI * 2);
      else ctx.arc(L.offX + m.x, m.y, Math.max(1, r * 0.5), 0, Math.PI * 2);
      ctx.fill();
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
      ctx.beginPath();
      ctx.moveTo(L.offX, y);
      ctx.lineTo(L.offX + L.fieldW, y);
      ctx.stroke();
      const row = Math.round((y - par) / course);
      for (let x = (row % 2) * 30 * L.scale; x < L.fieldW; x += 60 * L.scale) {
        ctx.beginPath();
        ctx.moveTo(L.offX + x, y);
        ctx.lineTo(L.offX + x, y - course);
        ctx.stroke();
      }
    }

    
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
        ctx.beginPath();
        ctx.arc(p.x + w / 2, p.y + lh, 14 * L.scale, 0, Math.PI);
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
      ctx.arc(tp.x, tp.y, EMBER_R * L.scale * (0.4 + 0.5 * k), 0, Math.PI * 2);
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
      ctx.save();
      ctx.translate(ep.x, ep.y);
      ctx.scale(1 + squash * 0.25, 1 - squash * 0.2);
      ctx.fillStyle = rgb(col);
      ctx.strokeStyle = '#1a0804';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.arc(-r * 0.3, -r * 0.35, r * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  return { resize, draw, tick, onEvents, reset, get layout() { return L; } };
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
    ctx.font = '400 14px "Bungee", "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FLARE', g.x, g.y + 1);
  } else {
    ctx.lineWidth = band;
    ctx.strokeStyle = 'rgba(40,26,22,0.9)';
    ctx.beginPath();
    ctx.arc(g.x, g.y, g.r - band / 2, 0, Math.PI * 2);
    ctx.stroke();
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
