







const QUIET = { rest: ['idle', 'watch'], go: ['go'], glass: ['glass'] };
const MEANT = new Set(['nod', 'caught', 'doubt']); 


export function wayTo(acts, from, to) {
  const ways = Object.entries(acts).filter(([n, a]) => a.from !== a.to && !MEANT.has(n));
  const seen = new Set([from]);
  let edge = [{ pose: from, steps: [] }];
  while (edge.length) {
    const next = [];
    for (const { pose, steps } of edge) {
      if (pose === to) return steps;
      for (const [name, a] of ways) {
        for (const [start, end, back] of [[a.from, a.to, false], [a.to, a.from, true]]) {
          if (start === pose && !seen.has(end)) { seen.add(end); next.push({ pose: end, steps: [...steps, { name, back }] }); }
        }
      }
    }
    edge = next;
  }
  return null;
}



export async function loadPeople(base, into = { book: null, pictures: {} }, first = null) {
  const r = await fetch(new URL('acts.json', base));
  if (!r.ok) throw new Error(`${r.status} ${r.url}`);
  const book = await r.json();
  if (first) for (const [who, acts] of Object.entries(book.people)) for (const name of Object.keys(acts)) if (!first.includes(`${who} ${name}`)) delete acts[name];
  await Promise.all(Object.entries(book.people).flatMap(([who, acts]) => Object.entries(acts).map(async ([name, act]) => {
    if (into.pictures[`${who} ${name}`]) return;
    const im = new Image();
    im.src = new URL(act.file, base).href;
    await im.decode();
    into.pictures[`${who} ${name}`] = im;
  })));
  for (const [who, { file }] of Object.entries(book.stills ?? {})) { 
    if (into.pictures[who]) continue;
    const im = new Image();
    im.src = new URL(file, base).href;
    await im.decode();
    into.pictures[who] = im;
  }
  
  if (!into.book) into.book = book;
  else {
    for (const [who, acts] of Object.entries(book.people)) Object.assign(into.book.people[who] ??= {}, acts); 
    into.book.stills = { ...book.stills, ...into.book.stills }; 
  }
  return into;
}


export function createActor(acts, fps, { still = false } = {}) {
  const quiet = (pose) => (QUIET[pose] ?? []).find((n) => acts[n]) ?? null;
  let pose = 'rest';
  let queue = []; 
  let now = null; 
  let from = 0;
  let last = 0; 
  let shown = null; 
  let blinkAt = 2600;
  const ends = ({ name, back }) => (back ? acts[name].from : acts[name].to);
  const seconds = (steps) => steps.reduce((s, { name }) => s + acts[name].n, 0) / fps;
  const waiting = () => [...(now ? [now] : []), ...queue];
  const endPose = () => { const w = waiting(); return w.length ? ends(w.at(-1)) : pose; };

  return {
    get pose() { return pose; },
    get act() { return now?.name ?? quiet(pose); },
    get busy() { return Boolean(now || queue.length); },
    
    play(name) {
      if (!acts[name]) return 0;
      queue.push(...(wayTo(acts, endPose(), acts[name].from) ?? []));
      const lead = seconds(waiting());
      queue.push({ name, back: false });
      return lead;
    },
    
    go(to) { queue.push(...(wayTo(acts, endPose(), to) ?? [])); },
    
    reset() { queue = []; now = null; pose = 'rest'; shown = null; last = 0; },
    
    frame(ms) {
      if (now && ms - from >= (acts[now.name].n / fps) * 1000) {
        pose = ends(now);
        shown = { name: now.name, i: now.back ? 0 : acts[now.name].n - 1 };
        now = null;
        last = ms;
      }
      if (!now && !queue.length && acts.blink && pose === 'rest' && ms > blinkAt && !still) {
        queue.push({ name: 'blink', back: false });
        blinkAt = ms + 2400 + ((ms * 7919) % 2600); 
      }
      if (!now && queue.length) { now = queue.shift(); from = ms; }
      if (now) {
        const { n } = acts[now.name];
        const i = Math.min(Math.floor(((ms - from) / 1000) * fps), n - 1);
        return { name: now.name, i: now.back ? n - 1 - i : i };
      }
      const loop = quiet(pose);
      if (!loop) return shown;
      return { name: loop, i: still ? 0 : Math.floor(((ms - last) / 1000) * (fps / 2)) % acts[loop].n };
    },
  };
}


export function createFace(canvas, who, { book, pictures }, options) {
  const acts = book.people[who];
  const actor = createActor(acts, book.fps, options);
  const s = book.size;
  const one = document.createElement('canvas'); 
  one.width = one.height = s;
  const put = (target, name, i, [x, y, side], at) => {
    const { cols } = acts[name];
    const [left, top, wide] = at;
    const g = target.getContext('2d');
    g.clearRect(left, top, wide, wide); 
    const f = one.getContext('2d');
    f.clearRect(0, 0, s, s);
    f.drawImage(pictures[`${who} ${name}`], (i % cols) * s, Math.floor(i / cols) * s, s, s, 0, 0, s, s);
    g.drawImage(one, x * s, y * s, side * s, side * s, left, top, wide, wide);
  };
  const whole = pictures[who];
  canvas.width = canvas.height = whole.width;
  canvas.getContext('2d').drawImage(whole, 0, 0);
  const square = book.stills[who].box.map((v) => Math.round(v * whole.width)); 
  
  const edge = () => {
    const [x, y, wide] = square;
    const g = canvas.getContext('2d');
    g.globalCompositeOperation = 'destination-over'; 
    for (const r of [[x, y, wide, 2], [x, y + wide - 2, wide, 2], [x, y + 2, 2, wide - 4], [x + wide - 2, y + 2, 2, wide - 4]]) g.drawImage(whole, ...r, ...r);
    g.globalCompositeOperation = 'source-over';
  };
  let drawn = '';
  return {
    get pose() { return actor.pose; },
    get act() { return actor.act; },
    knows: (name) => Boolean(acts[name]),
    play: actor.play,
    go: actor.go,
    reset: actor.reset,
    draw(ms) {
      const f = actor.frame(ms);
      if (!f || drawn === `${f.name} ${f.i}`) return;
      drawn = `${f.name} ${f.i}`;
      put(canvas, f.name, f.i, [0, 0, 1], square);
      edge();
    },
    
    still(name, target, box = [0, 0, 1]) { put(target, name, acts[name].n - 1, box, [0, 0, target.width]); },
  };
}
