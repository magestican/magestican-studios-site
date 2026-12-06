

const TEAL = '#2fe0d0';
const GOLD = '#ffd34d';
const SUIT = '#ff8a3d';
const INK = '#14183a';
const D = 0.14; 

export function mountShiftMap(canvas, m, { calm }) {
  const all = m.rooms.flatMap((r) => r.profile);
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const big = Math.max(x1 - x0, y1 - y0, 1);
  
  const sx = Math.max(2 / big, x1 > x0 ? 0.5 / (x1 - x0) : 0);
  const sy = Math.max(2 / big, y1 > y0 ? 0.5 / (y1 - y0) : 0);
  const P = (x, y) => [(x - (x0 + x1) / 2) * sx, (y - (y0 + y1) / 2) * sy];
  const floor = (y0 - (y0 + y1) / 2) * sy - 0.06;
  let yaw = -0.5;
  let pitch = 0.55;
  let zoom = 1;
  let touched = calm;
  let t = 0;
  let raf = 0;
  let prev = 0;
  const ctx = canvas.getContext('2d');
  
  const proj = (X, Y, Z, k, cx, cy) => {
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
    const rz = -X * s + Z * c;
    return [cx + (X * c + Z * s) * k, cy - (Y * Math.cos(pitch) - rz * Math.sin(pitch)) * k];
  };
  const line = (pts) => {
    ctx.beginPath();
    for (const [i, [a, b]] of pts.entries()) i ? ctx.lineTo(a, b) : ctx.moveTo(a, b);
    ctx.stroke();
  };
  const label = (x, y, s, fill, ink, round) => {
    ctx.font = '800 12px system-ui, sans-serif';
    const w = ctx.measureText(s).width;
    ctx.fillStyle = fill;
    ctx.beginPath();
    if (round) ctx.arc(x, y, Math.max(10, w / 2 + 5), 0, 7);
    else ctx.roundRect(x - w / 2 - 6, y - 10, w + 12, 20, 6);
    ctx.fill();
    if (round) {
      ctx.strokeStyle = fill === INK ? TEAL : INK;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y + 0.5);
  };

  const draw = () => {
    const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    if (canvas.width !== Math.round(w * dpr)) canvas.width = Math.round(w * dpr);
    if (canvas.height !== Math.round(h * dpr)) canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, w, h);
    
    let [l, r, tp, bt] = [1e9, -1e9, 1e9, -1e9];
    for (const [x, y] of all)
      for (const Z of [-D, D])
        for (const Y of [P(x, y)[1] + 0.18, floor]) {
          const [a, b] = proj(P(x, y)[0], Y, Z, 1, 0, 0);
          [l, r, tp, bt] = [Math.min(l, a), Math.max(r, a), Math.min(tp, b), Math.max(bt, b)];
        }
    const k = Math.min((w - 56) / (r - l || 1), (h - 56) / (bt - tp || 1)) * zoom;
    const [ox, oy] = [w / 2 - ((l + r) / 2) * k, h / 2 - ((tp + bt) / 2) * k];
    const at = (x, y, Z = 0, lift = 0) => {
      const [X, Y] = P(x, y);
      return proj(X, Y + lift, Z, k, ox, oy);
    };
    ctx.lineJoin = 'round';
    for (const rm of m.rooms) {
      const ahead = rm.state === 'ahead';
      ctx.strokeStyle = rm.state === 'here' ? GOLD : TEAL;
      ctx.globalAlpha = ahead ? 0.3 : 1;
      ctx.lineWidth = rm.state === 'here' ? 2.5 : 1.5;
      ctx.setLineDash(ahead ? [4, 4] : []);
      const front = rm.profile.map(([x, y]) => at(x, y, D));
      const back = rm.profile.map(([x, y]) => at(x, y, -D));
      const base = rm.profile.map(([x]) => at(x, y0, D, -0.06));
      line(front);
      line(back);
      line(base);
      for (let i = 0; i < front.length; i++) if (i % 2 === 0 || i === front.length - 1) line([back[i], front[i], base[i]]);
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    
    for (const rm of m.rooms)
      if (rm.secrets) {
        const [x, y] = rm.profile[rm.profile.length >> 1];
        label(...at(x, y, 0, 0.22), w < 520 ? String(rm.secrets) : `${rm.secrets} left`, SUIT, INK);
      }
    for (const b of m.beacons) {
      const top = at(b.x, b.y, 0, 0.16);
      ctx.strokeStyle = b.lit ? GOLD : TEAL;
      ctx.lineWidth = 2;
      line([at(b.x, b.y), top]);
      label(...top, 'S', b.lit ? GOLD : INK, b.lit ? INK : TEAL, 1);
    }
    label(...at(m.finish.x, m.finish.y, 0, 0.16), 'OUT', TEAL, INK, 1);
    const [jx, jy] = at(m.jo.x, m.jo.y, 0, 0.04);
    label(jx, jy, '', SUIT, INK, 1);
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('Jo', jx, jy - 16 - (calm ? 0 : Math.sin(t * 5) * 2));
  };

  const turn = (dy, dp) => {
    touched = true;
    yaw += dy;
    pitch = Math.max(0.1, Math.min(1.35, pitch + dp));
  };
  const zoomBy = (f) => {
    touched = true;
    zoom = Math.max(0.6, Math.min(4, zoom * f));
  };
  const frame = (now) => {
    t += prev ? Math.min(0.1, (now - prev) / 1000) : 0;
    prev = now;
    if (!touched) yaw = -0.5 + Math.sin(t * 0.35) * 0.45; 
    draw();
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  
  const pts = new Map();
  let pinch = 0;
  const spread = () => {
    const [a, b] = [...pts.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) pinch = spread();
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    if (pts.size === 1) turn((e.clientX - p.x) * 0.01, (e.clientY - p.y) * 0.006);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) {
      const d = spread();
      if (pinch) zoomBy(d / pinch);
      pinch = d;
    }
  });
  const up = (e) => {
    pts.delete(e.pointerId);
    pinch = 0;
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      zoomBy(Math.exp(-e.deltaY * 0.0015));
    },
    { passive: false },
  );

  const big1 = (a, b) => (Math.abs(a) > Math.abs(b ?? 0) ? a : (b ?? 0));
  return {
    
    nudge: (dir) => turn({ left: -0.2, right: 0.2 }[dir] ?? 0, { up: -0.12, down: 0.12 }[dir] ?? 0),
    
    pad: (axes, lt, rt, dt) => {
      const [ax, ay] = [big1(axes[0], axes[2]), big1(axes[1], axes[3])];
      if (Math.abs(ax) > 0.2 || Math.abs(ay) > 0.2) turn(ax * 2 * dt, ay * 1.2 * dt);
      if (rt > 0.1 || lt > 0.1) zoomBy(Math.exp((rt - lt) * 1.5 * dt));
    },
    stop: () => cancelAnimationFrame(raf),
  };
}
