













export const FIND = Object.freeze({ wide: 1.9, mark: 0.55, way: 0.7,
  
  turn: 0.44, leaf: 0.8,
  
  clear: 6, tall: 0.9,
  
  near: 6, aside: 2.6 });

const LEAF = Object.freeze([[-0.45, 0.2, 0.28, 2.2], [0.1, 0.2, 0.28, 2.2]]);


export function findNear(spots, p) {
  let best = null; let far = FIND.near;
  for (const s of spots) {
    const dx = p.x - s.x; const dz = p.z - s.z; const cs = Math.cos(s.yaw); const sn = Math.sin(s.yaw); const d = Math.hypot(dx, dz);
    if (d < far && dx * sn + dz * cs > 0 && (s.hall || Math.abs(dx * cs - dz * sn) < FIND.aside)) { best = s; far = d; }
  }
  return best;
}





export const FINDS = Object.freeze([
  { id: 'find1', deck: 1, name: 'handlerNoArm', solid: [[-0.65, 0.64, 0.24, 0.3], [-0.1, 0.57, 0.24, 0.3], [0.5, 0.5, 0.24, 0.3]] },
  { id: 'find2', deck: 1, name: 'burstCrates', solid: [[-0.35, 0.36, 0.36, 0.6], [0.45, 0.36, 0.36, 1.1]] },
  { id: 'find3', deck: 1, name: 'safetySign', solid: [[0.05, 0.25, 0.26, 0.9], [0.05, 0.62, 0.2, 0.2]] },
  { id: 'find4', deck: 2, name: 'fullTrough', solid: [[-0.55, 0.32, 0.3, 0.5], [0, 0.32, 0.3, 0.5], [0.55, 0.32, 0.3, 0.5]] },
  { id: 'find5', deck: 2, name: 'handlerPecked', solid: [[0.1, 0.42, 0.24, 0.3], [0.6, 0.42, 0.28, 0.9]] },
  { id: 'find6', deck: 2, name: 'drumP9', solid: [[0.15, 0.42, 0.33, 1.0]] },
  { id: 'find7', deck: 3, name: 'muster', solid: [] },
  { id: 'find8', deck: 3, name: 'bentBars', solid: [] },
  { id: 'find9', deck: 3, name: 'boots', solid: [[-0.2, 0.36, 0.34, 0.4], [0.4, 0.36, 0.34, 0.4]] },
  { id: 'find10', deck: 4, name: 'plateNineC', at: 10, solid: [] },
  { id: 'find11', deck: 4, name: 'chalkSmall', at: 60.2, solid: [] },
  { id: 'find12', deck: 5, name: 'coveralls', solid: [] },
  { id: 'find13', deck: 5, name: 'growthChart', solid: [] },
  { id: 'find14', deck: 5, name: 'orderForty', solid: [[-0.35, 0.34, 0.33, 0.9], [0.35, 0.34, 0.33, 0.9]] },
  { id: 'find15', deck: 6, name: 'coldDoorKey', solid: [] },
  { id: 'find16', deck: 6, name: 'frozenPeople', solid: [] },
  { id: 'find17', deck: 6, name: 'intercom', solid: [] },
  { id: 'find18', deck: 6, name: 'elevenNames', solid: [] },
  { id: 'find19', deck: 7, name: 'chalkArrow', solid: [] },
  { id: 'find20', deck: 7, name: 'outgoingDrums', solid: [[-0.5, 0.42, 0.32, 1.0], [0.1, 0.42, 0.32, 1.0], [0.68, 0.42, 0.32, 1.0]] },
  { id: 'find21', deck: 7, name: 'farmDrums', solid: [[-0.55, 0.4, 0.3, 1.0], [0.08, 0.4, 0.3, 1.0], [0.68, 0.4, 0.3, 1.0]] },
  { id: 'find22', deck: 8, name: 'bloodTap', at: 10, solid: [] },
  { id: 'find23', deck: 8, name: 'ninePlates', at: 59.4, solid: [] },
  { id: 'find24', deck: 9, name: 'elevenBags', solid: [[-0.45, 0.36, 0.33, 0.7], [0.2, 0.36, 0.33, 0.7], [0.7, 0.36, 0.3, 0.7]] },
  { id: 'find25', deck: 9, name: 'elevenJobs', solid: [] },
  { id: 'find26', deck: 9, name: 'contractorList', solid: [] },
  { id: 'find27', deck: 10, name: 'chairDoor', solid: [[0, 0.45, 0.3, 1.0]] },
  { id: 'find28', deck: 10, name: 'tally', solid: [] },
  { id: 'find29', deck: 10, name: 'nurseBag', solid: [[0.1, 0.32, 0.3, 0.6]] },
  { id: 'find30', deck: 11, name: 'okafor', solid: [[0.1, 0.3, 0.28, 0.9], [0.1, 0.65, 0.2, 0.25]] },
  { id: 'find31', deck: 11, name: 'deliverySheet', solid: [] },
  { id: 'find32', deck: 11, name: 'drumHome', solid: [[0.1, 0.42, 0.33, 1.0]] },
  { id: 'find33', deck: 12, name: 'oldStall', at: 10, solid: [] },
  { id: 'find34', deck: 12, name: 'letterDesk', at: 60.2, solid: [] },
].map((f) => Object.freeze(f)));

export const findsOf = (deck) => FINDS.filter((f) => f.deck === deck);


export function wallAt(s, u, out) {
  const sn = Math.sin(s.yaw); const cs = Math.cos(s.yaw);
  return { x: s.x + u * cs + out * sn, z: s.z - u * sn + out * cs };
}



export function before(s, q) {
  const sn = Math.sin(s.yaw); const cs = Math.cos(s.yaw); const dx = q.x - s.x; const dz = q.z - s.z;
  const out = dx * sn + dz * cs;
  return out > 0 && out < FIND.clear && Math.abs(dx * cs - dz * sn) < FIND.wide / 2;
}


function bend(deck, i) {
  const a = deck.runs[i]; const b = deck.runs[i + 1]; if (!b) return null;
  const al = Math.hypot(a.x1 - a.x0, a.z1 - a.z0); const bl = Math.hypot(b.x1 - b.x0, b.z1 - b.z0);
  const dx = (a.x1 - a.x0) / al; const dz = (a.z1 - a.z0) / al; const ex = (b.x1 - b.x0) / bl; const ez = (b.z1 - b.z0) / bl;
  if (Math.abs(ex * dx + ez * dz) > 0.7) return null;
  const half = deck.width / 2; const yaw = Math.atan2(-dx, -dz);
  
  const x = a.x1 + dx * half - ex * FIND.mark; const z = a.z1 + dz * half - ez * FIND.mark;
  return { run: i, len: al, x, z, yaw, c: -(ex * Math.cos(yaw) - ez * Math.sin(yaw)) > 0 ? 1 : -1 };
}





export function clearOfFinds(deck, dressing) {
  const walls = deck.runs.map((r, i) => bend(deck, i)).filter((b) => b && b.c > 0);
  return { ...dressing, props: dressing.props.filter((p) => p.place === 'ceiling' || p.name === 'locker' || p.h <= FIND.tall || !walls.some((b) => before(b, p))) };
}





const cost = (f, b, k, n, last) => (b.c > 0 ? 0 : f.solid.length ? 9 : 5) + (b.burns ? 6 : 0) + Math.max(0, 12 - b.len) + Math.abs(b.run / last - (k + 0.5) / n) * 3;


function choose(free, mine) {
  const n = mine.length; const last = Math.max(1, free.at(-1)?.run ?? 1); let row = free.map(() => ({ sum: 0, way: [] }));
  for (let k = 0; k < n; k += 1) {
    let best = null; const next = [];
    free.forEach((b, i) => {
      const before = k ? best : { sum: 0, way: [] };
      next.push(before && { sum: before.sum + cost(mine[k], b, k, n, last), way: [...before.way, b] });
      if (k && row[i] && (!best || row[i].sum < best.sum)) best = row[i];
    });
    row = next;
  }
  return row.filter(Boolean).reduce((x, y) => (!x || y.sum < x.sum ? y : x), null)?.way ?? [];
}





export function findSpots(deck, level, keep = [], fires = []) {
  const mine = findsOf(level); let at;
  if (deck.boss) at = mine.map((f) => ({ run: 0, x: -deck.width / 2 + FIND.leaf * Math.sin(FIND.turn), z: f.at, yaw: Math.PI / 2 + FIND.turn, c: 1 }));
  else {
    const free = deck.runs.map((r, i) => bend(deck, i)).filter((b) => b && !keep.some((k) => Math.hypot(k.x - b.x, k.z - b.z) < k.r + FIND.wide / 2));
    for (const b of free) b.burns = fires.some((h) => before(b, h));
    at = choose(free, mine);
  }
  return at.map((p, i) => {
    const f = mine[i]; const s = { id: f.id, name: f.name, deck: level, run: p.run, x: p.x, z: p.z, yaw: p.yaw, c: p.c, hall: !!deck.boss };
    s.solids = (deck.boss ? LEAF : f.solid).map(([u, out, r, h]) => ({ ...wallAt(s, u * s.c, out), r, h }));
    return s;
  });
}
