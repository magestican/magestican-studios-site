








export const createKeeper = () => ({ man: null, place: null, times: 0, first: null });

function note(keep, what, more) {
  keep.times += 1;
  if (!keep.first) { keep.first = { what, ...more }; console.warn(`LL-221 bad number: ${what}`); }
}


export function keepMan(keep, player) {
  const bad = ['x', 'z', 'yaw'].filter((k) => !Number.isFinite(player[k]));
  if (!bad.length) { keep.man = { x: player.x, z: player.z, yaw: player.yaw }; return true; }
  note(keep, `man ${bad.join(' ')}`, { man: keep.man });
  if (keep.man) {
    
    if (bad.includes('x') || bad.includes('z')) { player.x = keep.man.x; player.z = keep.man.z; }
    if (bad.includes('yaw')) player.yaw = keep.man.yaw;
  }
  return false;
}

const copy = (p) => ({ ...p, eye: { ...p.eye }, target: { ...p.target } });
const badIn = (p) => [
  ...['x', 'y', 'z'].filter((k) => !Number.isFinite(p.eye[k])).map((k) => `eye.${k}`),
  ...['x', 'y', 'z'].filter((k) => !Number.isFinite(p.target[k])).map((k) => `target.${k}`),
  ...['fov', 'shift'].filter((k) => !Number.isFinite(p[k] ?? 0)),
];





export function keepLens(keep, state, renew, shoot) {
  let st = state || renew();
  let place = shoot(st); const bad = badIn(place);
  if (bad.length) {
    note(keep, `lens ${bad.join(' ')}`, { mode: place.mode, last: keep.place });
    st = renew(); place = shoot(st);
    if (badIn(place).length) return { place: keep.place ? copy(keep.place) : place, state: null };
  }
  keep.place = copy(place);
  return { place, state: st };
}
