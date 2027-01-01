




import { SCENE, shapeFor } from './roomLife.js';
import { sitter } from './voices.js';

export const MOST = 0.28;   


export function leanFor(edge, width, height, shape = shapeFor(width, height)) {
  const s = SCENE[shape];
  const at = (lean) => s.table * Math.max(width / s.w, (height * (1 + lean)) / s.h) - height * lean;
  let [lo, hi] = [0, MOST];
  for (let i = 0; i < 24; i += 1) { const mid = (lo + hi) / 2; if (at(mid) > edge) lo = mid; else hi = mid; }
  return lo;
}


export function actsFor(events, seats, you) {
  const out = {};
  for (const e of events || []) {
    const who = e.seat === undefined ? null : sitter(seats, e.seat, you);
    if (!who) continue;
    if (e.kind === 'call') out[who] = 'call';
    else if (e.kind === 'answer') out[who] = e.quiero ? 'yes' : 'no';
    else if (e.kind === 'mazo') out[who] = 'no';
  }
  const points = (events || []).findLast((e) => e.kind === 'points');
  if (points) seats.forEach((_, s) => { const who = sitter(seats, s, you); if (who) out[who] ??= s % 2 === points.team ? 'glad' : 'sour'; });
  return out;
}

const LOOP = { rest: 'idle', cards: 'cards' };



export function createActor(acts, fps) {
  let pose = 'rest', now = null, from = 0, last = 0, blinkAt = null;
  let breath = null, home = null; 
  let queue = []; 
  const ends = (s) => (s.back ? acts[s.name].from : acts[s.name].to);
  const coming = () => { const s = queue.at(-1) ?? now; return s ? ends(s) : pose; };
  const go = (to) => { if (coming() !== to) queue.push({ name: 'down', back: to === 'rest' }); };
  return {
    get act() { return now?.name ?? LOOP[pose]; },
    go,
    play(name) {
      queue = []; 
      go(acts[name].from);
      queue.push({ name, back: false });
    },
    frame(ms) {
      const span = () => (acts[now.name].n / fps / (now.name === 'down' ? 2 : 1)) * 1000;
      if (now && ms - from >= span()) { pose = ends(now); now = null; last = ms; }
      blinkAt ??= ms + 900 + ((ms * 31) % 2000);
      if (!now && !queue.length && pose === 'rest' && ms > blinkAt) {
        queue.push({ name: 'blink', back: false });
        blinkAt = ms + 2400 + ((ms * 7919) % 2600); 
      }
      if (!now && queue.length) {
        if (breath !== null) { 
          home ??= { at: ms, i: breath };
          const { n } = acts[LOOP[pose]], gone = Math.floor((ms - home.at) / 10);
          const i = home.i < n / 2 ? home.i - gone : home.i + gone;
          if (i >= 0 && i < n) return { name: LOOP[pose], i };
        }
        breath = home = null;
        now = queue.shift(); from = ms;
      }
      if (now) {
        const { n } = acts[now.name];
        const i = Math.min(Math.floor(((ms - from) / span()) * n), n - 1);
        return { name: now.name, i: now.back ? n - 1 - i : i };
      }
      const loop = LOOP[pose];
      breath = Math.floor(((ms - last) / 1000) * (fps / 2)) % acts[loop].n;
      return { name: loop, i: breath };
    },
  };
}

const SIDE = 512; 



export function createPeople(doc, baseUrl, { still = () => false, calm = () => false } = {}) {
  const made = new Map();
  let book = null, running = false;

  async function wake(who, box) {
    book ??= fetch(new URL('acts.json', baseUrl)).then((r) => { if (!r.ok) throw new Error(`${r.status} ${r.url}`); return r.json(); });
    const { fps, size, people, stills } = await book;
    const sheets = Object.fromEntries(await Promise.all(Object.entries(people[who]).map(async ([name, a]) => {
      const im = doc.createElement('img');
      im.src = new URL(a.file, baseUrl).href;
      await im.decode();
      return [name, im];
    })));
    const img = box.querySelector('img');
    await img.decode();
    const [left, top, wide] = stills[who].box.map((v) => Math.round(v * SIDE));
    const layer = (w) => { const c = doc.createElement('canvas'); c.width = c.height = w; return c; };
    const shoulders = layer(SIDE), one = layer(size), seen = layer(SIDE); 
    const back = shoulders.getContext('2d');
    back.drawImage(img, 0, 0, SIDE, SIDE);
    back.clearRect(left, top, wide, wide);
    const g = seen.getContext('2d');
    const shade = g.createLinearGradient(0, SIDE * 0.8, 0, SIDE * 0.95); 
    shade.addColorStop(0, '#0000'); shade.addColorStop(1, '#0008');
    const actor = createActor(people[who], fps);
    let drawn = '';
    const draw = (ms) => {
      const f = actor.frame(ms);
      if (drawn === `${f.name} ${f.i}`) return;
      drawn = `${f.name} ${f.i}`;
      const { cols } = people[who][f.name];
      const o = one.getContext('2d');
      o.clearRect(0, 0, size, size);
      o.drawImage(sheets[f.name], (f.i % cols) * size, Math.floor(f.i / cols) * size, size, size, 0, 0, size, size);
      g.globalCompositeOperation = 'source-over';
      g.clearRect(0, 0, SIDE, SIDE);
      g.drawImage(shoulders, 0, 0);
      g.drawImage(one, left, top, wide, wide);
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = shade;
      g.fillRect(0, SIDE * 0.8, SIDE, SIDE * 0.2);
    };
    draw(performance.now());
    box.append(seen);
    box.classList.add('alive');
    made.get(who).face = { actor, draw };
    run();
  }

  function run() {
    if (running) return;
    running = true;
    const tick = (ms) => {
      const here = [...made.values()].filter((m) => m.face && m.box.isConnected);
      if (!here.length) { running = false; return; }
      if (!still() && !calm()) for (const m of here) m.face.draw(ms);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  return {
    face(who) {
      if (!made.has(who)) {
        const box = doc.createElement('div');
        box.className = `tr-face ${who}`;
        const im = doc.createElement('img');
        im.src = new URL(`${who}-still.webp`, baseUrl).href;
        im.alt = '';
        im.width = SIDE; im.height = SIDE;
        im.draggable = false;
        box.append(im);
        made.set(who, { box, face: null });
        if (!calm()) wake(who, box).catch((e) => console.warn('he stays a picture:', e)); 
      }
      if (made.get(who).face) run();
      return made.get(who).box;
    },
    
    look(who, pose) { made.get(who)?.face?.actor.go(pose); },
    
    act(acts) { for (const [who, name] of Object.entries(acts)) made.get(who)?.face?.actor.play(name); },
    
    doing: () => Object.fromEntries([...made].map(([who, m]) => [who, m.face?.actor.act ?? null])),
  };
}
