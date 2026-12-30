








import * as THREE from 'three';


const SOFT = new Set(['hair']);





export function seatNormals(g, ranges) {
  const seat = ranges.find((r) => r.name === 'pelvis'); const trunk = ranges.find((r) => r.name === 'torso'); if (!seat || !trunk) return;
  const P = g.attributes.position; const N = g.attributes.normal; const near = new Map(); let hip = -Infinity;
  for (let i = seat.start; i < seat.start + seat.count; i += 1) hip = Math.max(hip, P.getZ(i));
  const at = (i) => `${P.getX(i).toFixed(4)},${P.getY(i).toFixed(4)},${P.getZ(i).toFixed(4)}`;
  const mine = [];
  for (const r of [seat, trunk]) for (let i = r.start; i < r.start + r.count; i += 1) if (r === seat || P.getZ(i) < hip + 1e-3) mine.push(i);
  for (const i of mine) {
    const flat = Math.hypot(N.getX(i), N.getY(i)); if (flat < 0.2) continue;   
    const s = near.get(at(i)) || [0, 0]; s[0] += N.getX(i) / flat; s[1] += N.getY(i) / flat; near.set(at(i), s);
  }
  for (const i of mine) {
    const s = near.get(at(i)); if (!s) continue;
    const k = Math.hypot(...s) || 1; N.setXYZ(i, s[0] / k, s[1] / k, 0);
  }
}

export function softNormals(g, r) {
  const P = g.attributes.position; const N = g.attributes.normal; const at = new Map();
  const key = (i) => `${P.getX(i).toFixed(4)},${P.getY(i).toFixed(4)},${P.getZ(i).toFixed(4)}`;
  for (let i = r.start; i < r.start + r.count; i += 1) {
    const s = at.get(key(i)) || [0, 0, 0]; s[0] += N.getX(i); s[1] += N.getY(i); s[2] += N.getZ(i); at.set(key(i), s);
  }
  for (let i = r.start; i < r.start + r.count; i += 1) { const s = at.get(key(i)); const m = Math.hypot(...s) || 1; N.setXYZ(i, s[0] / m, s[1] / m, s[2] / m); }
}









export function partsToGeometry(parts, colourOf, targetHeight, measureAgainst, keepUv) {
  let lo = Infinity; let hi = -Infinity;
  
  
  
  
  for (const p of (measureAgainst || parts)) {
    for (let i = 2; i < p.mesh.positions.length; i += 3) {
      if (p.mesh.positions[i] < lo) lo = p.mesh.positions[i];
      if (p.mesh.positions[i] > hi) hi = p.mesh.positions[i];
    }
  }
  const s = (hi - lo) > 1e-6 ? targetHeight / (hi - lo) : 1;

  const pos = []; const col = []; const idx = [];
  
  
  
  const seen = new Map();
  const colourAt = (hex) => {
    let c = seen.get(hex);
    if (!c) { c = new THREE.Color(hex); seen.set(hex, c); }
    return c;
  };
  
  
  
  
  
  
  const ranges = [];
  for (const p of parts) {
    const base = pos.length / 3;
    ranges.push({ name: p.name, start: base, count: p.mesh.positions.length / 3 });
    
    
    
    
    
    
    
    
    
    
    const per = colourOf(p.name);
    const fn = typeof per === 'function' ? per : null;
    const flat = fn ? null : colourAt(per);
    for (let i = 0; i < p.mesh.positions.length; i += 3) {
      const bx = p.mesh.positions[i];
      const by = p.mesh.positions[i + 1];
      const bz = (p.mesh.positions[i + 2] - lo) / ((hi - lo) || 1);
      pos.push(
        bx * s,
        by * s,
        (p.mesh.positions[i + 2] - lo) * s,   
      );
      const c = fn ? colourAt(fn(bx, by, bz)) : flat;
      col.push(c.r, c.g, c.b);
    }
    for (const i of p.mesh.indices) idx.push(base + i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3));
  
  
  if (keepUv) {
    const uvs = [];
    for (const p of parts) {
      const src = p.mesh.uvs || [];
      for (let i = 0; i < (p.mesh.positions.length / 3) * 2; i += 1) uvs.push(src[i] ?? 0);
    }
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  } else {
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
  }
  g.setIndex(idx);
  g.computeVertexNormals();
  for (const r of ranges) if (SOFT.has(r.name)) softNormals(g, r);
  seatNormals(g, ranges);
  g.userData.parts = ranges;
  
  g.userData.unit = { scale: s, lo };
  return g;
}
