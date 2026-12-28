

import * as THREE from 'three';
import { RUN_SPEED } from '../sim/constants.js';
import { smooth } from './road.js';

const COLORS = ['top', 'mid', 'low', 'glow', 'sun', 'sky', 'earth'];
const NUMBERS = ['power', 'fill', 'el', 'density', 'rim', 'lamp', 'rain'];


export function createLook({ shift, clock }) {
  const parsed = shift.light.map((k) => {
    const o =  ({ bar: k.bar });
    for (const c of COLORS) o[c] = new THREE.Color( (k)[c]);
    for (const n of NUMBERS) o[n] =  (k)[n];
    return o;
  });
  const now =  ({});
  for (const c of COLORS) now[c] = new THREE.Color();

  
  function lightAt(bar) {
    let i = parsed.length - 2;
    while (i > 0 && parsed[i].bar > bar) i--;
    const [p, q] = [parsed[i], parsed[i + 1]];
    const k = smooth(p.bar, q.bar, bar);
    for (const c of COLORS) now[c].lerpColors(p[c], q[c], k);
    for (const n of NUMBERS) now[n] = p[n] + (q[n] - p[n]) * k;
    return now;
  }

  const grounds = shift.places.map((s) => {
    const g = s.ground;
    const c = ( h) => new THREE.Color(h);
    return {
      id: s.id,
      crossing: s.crossing ?? 'tape',
      block: s.block,
      stone: s.stone,
      x: RUN_SPEED * clock.at(s.bar, 0),
      a: c(g.a),
      b: c(g.b),
      path: c(g.path),
      wall: c(g.wall),
      flora: g.flora.map(c),
    };
  });
  
  const sceneAt = ( x) => {
    let i = grounds.length - 1;
    while (i > 0 && grounds[i].x > x) i--;
    return grounds[i];
  };

  
  function groundColor(role, x, out) {
    const g = sceneAt(x);
    const i = grounds.indexOf(g);
    out.copy(g[role]);
    if (i + 1 < grounds.length) out.lerp(grounds[i + 1][role], 0.5 * smooth(grounds[i + 1].x - 12, grounds[i + 1].x, x));
    if (i > 0) out.lerp(grounds[i - 1][role], 0.5 * (1 - smooth(g.x, g.x + 12, x)));
    return out;
  }
  
  const crew = shift.crew.map((h) => new THREE.Color(h));
  return { lightAt, sceneAt, groundColor, crew };
}
