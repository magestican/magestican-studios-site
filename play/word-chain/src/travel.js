






import { placesIn } from './places.js';


export const CROSSING_MS = 84000;

export const PLACE_EVERY = Object.freeze({ ride: 5, words: 10 });

export const PULL = Object.freeze({
  ride: [[2.5, 140], [5, 420], [3, 200], [1.8, 200]],
  words: [[4, 160], [10, 560], [5, 220], [2, 260]],
});
export const TUNNEL_MS = 1900;


export const FAR_PACE = 0.25;


export const nextPlace = (id, line) => { const to = line[(line.indexOf(id) + 1) % line.length]; return to === id ? null : to; };

export const stretchOf = (carriages, every) => Math.floor(Math.max(0, carriages) / every);






export function createTravel({ stage, w = globalThis, line = () => placesIn(new Date().getMonth() + 1), hear = () => {}, onTunnel = () => {} }) {
  const doc = w.document;
  const calm = () => !!w.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let kind = null;       
  let place = null;
  let stretch = 0;
  let slack = 0;
  let moving = [];       
  let timers = [];
  let run = 0;           
  let asked = null;      
  let last = 'ride';     

  const later = (ms, fn) => timers.push(w.setTimeout(fn, ms));
  const rest = () => { timers.forEach((t) => w.clearTimeout(t)); timers = []; };
  const pace = (rate) => { for (const a of moving) a.updatePlaybackRate(rate); hear(rate); };
  const cruise = () => (kind === 'ride' ? 1 : 0);

  
  function slide(px, from = null) {
    const at = from ?? moving[0]?.currentTime ?? 0;
    const rate = moving[0]?.playbackRate ?? cruise();
    for (const a of moving) a.cancel();
    slack = px;
    const time = { duration: CROSSING_MS, fill: 'both' };
    moving = [
      stage.placeEl.animate({ translate: ['0px', `${px}px`] }, time),
      stage.afarEl.animate({ translate: ['0px', `${-(1 - FAR_PACE) * px}px`] }, time), 
    ];
    for (const line of doc.querySelectorAll('#daily .rw-line, #game .rw-line, #dead .rw-line')) {
      moving.push(line.animate({ backgroundPositionX: ['0px', `${px}px`] }, { ...time, pseudoElement: '::before' }));
    }
    for (const a of moving) { a.currentTime = at; a.updatePlaybackRate(rate); }
  }
  stage.onRoom((px) => { if (kind && Math.abs(px - slack) > 1) slide(px); });

  
  function start(what, from) {
    if (kind === what) return Promise.resolve();
    place ??= from;
    last = what;
    if (calm()) return Promise.resolve();
    if (asked?.what === what) return asked.done;
    const mine = ++run;
    const done = (async () => {
      const there = await stage.fetchRide(place);
      if (mine !== run) return;
      asked = null;
      if (!there) return;
      if (kind) stretch = 0; 
      kind = what;
      stage.ride(true);
      slide(stage.room(), 0);
      pace(cruise());
    })();
    asked = { what, done };
    return done;
  }

  
  function couple(carriages) {
    const now = stretchOf(carriages, PLACE_EVERY[kind ?? last]);
    const to = place && nextPlace(place, line());
    const on = !!to && now > stretch;
    stretch = Math.max(stretch, now); 
    if (on) place = to;
    if (!kind) { if (on) stage.goTo(place); return; }
    rest();
    let t = 0;
    for (const [rate, ms] of PULL[kind]) { later(t, () => pace(rate)); t += ms; }
    later(t, () => pace(cruise()));
    if (on) tunnel(place);
    else if (to && carriages % PLACE_EVERY[kind] === PLACE_EVERY[kind] - 2) stage.fetchRide(to); 
  }

  async function tunnel(to) {
    const mine = run;
    if (!(await stage.fetchRide(to)) || mine !== run) return;
    const el = doc.getElementById('tunnel');
    el.hidden = false;
    onTunnel();
    const through = el.animate({ transform: ['translateX(-100%)', 'translateX(100vw)'] }, { duration: TUNNEL_MS, easing: 'linear' });
    w.setTimeout(() => { if (mine === run) { stage.setPlace(to); slide(slack, 0); } }, TUNNEL_MS / 2);
    await through.finished.catch(() => {});
    el.hidden = true;
  }

  
  function brake() {
    if (!kind) return;
    rest();
    [[0.7, 0], [0.4, 260], [0.2, 520], [0, 800]].forEach(([rate, ms]) => later(ms, () => pace(rate)));
  }

  
  function leave() {
    run += 1;
    asked = null;
    rest();
    const was = kind;
    [kind, place, stretch] = [null, null, 0];
    if (!was) return;
    hear(null);
    stage.ride(false, () => { for (const a of moving) a.cancel(); moving = []; });
  }
  return { start, couple, brake, leave, view: () => ({ kind, place, stretch, at: moving[0]?.currentTime ?? 0, pace: moving[0]?.playbackRate ?? 0, slack }) };
}
