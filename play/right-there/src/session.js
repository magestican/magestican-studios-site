








import { HOST_KEY, MISSED, MSG, createRoom } from './room.js';
import { createGuestLink, createHostLink, myKey } from './net.js';
import { deal, remember } from './deal.js';
import { cleanName } from '../../../web-engine/words/coop.js';

export const TICK_MS = 100;











export function news(old, v) {
  if (!old || old.phase !== v.phase || old.round !== v.round || old.seats.length !== v.seats.length) return v;
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const set = Object.fromEntries(Object.entries(v).filter(([k, x]) => !['t', 'seats', 'left', 'elapsed'].includes(k) && !same(x, old[k])));
  const seats = v.seats.map((s, i) => [i, s]).filter(([i, s]) => !same(s, old.seats[i]));
  if (!seats.length && !Object.keys(set).length) return null;
  return { t: MSG.PART, left: v.left, elapsed: v.elapsed, set, seats };
}

export function patched(view, m) {
  const seats = [...view.seats];
  for (const [i, s] of m.seats ?? []) seats[i] = s;
  return { ...view, ...m.set, seats, left: m.left, elapsed: m.elapsed };
}
export const REFRESH_MS = 10000;
export const LOOK_MS = 1000;
export const SAY_MS = 1200;
export const LINES = 4;

export const RETURN_MS = 15000;

const clock = () => performance.now();

function createLocal({ pictures, online, name, onView, onTapped, onCode, onSaid = () => {}, onLooks = () => {}, onReplaced, code, resume = null, seenStore, now = clock, makeLink = createHostLink, keyIn = myKey, every = setInterval, stopEvery = clearInterval }) {
  const room = createRoom({ pictures, dealer: ({ plan, seen }) => deal(pictures, { plan, seen }), from: resume?.state, now: now() });
  if (resume?.from) { 
    room.rekey(HOST_KEY, resume.from);
    room.away(resume.from, now());
    room.rekey(keyIn(code), HOST_KEY);
  }
  room.join(HOST_KEY, name, now());
  let link = null;
  let sentAt = 0;
  let handed = '';
  let lookedAt = 0;
  
  const told = new Map();
  const looks = new Map();
  const saidAt = new Map();
  const self = { view: null, viewAt: 0, host: true, online };

  function show(all = false) {
    const t = now();
    if (all) sentAt = t;
    self.view = room.view(HOST_KEY, t);
    self.viewAt = t;
    onView(self.view);
    if (!link) return;
    for (const key of link.keys()) {
      const v = room.view(key, t);
      const m = news(told.get(key), v) ?? (all ? { t: MSG.PART, left: v.left, elapsed: v.elapsed } : null);
      told.set(key, v);
      if (m) link.send(key, m);
    }
    const state = room.save(t);
    const heirs = JSON.stringify([link.keys().slice(0, 2), { ...state, elapsed: 0 }]);
    if (heirs !== handed) { handed = heirs; link.share?.({ ...state, from: online && keyIn(code ?? self.code) }); }
  }

  function spread(key, n) {
    const m = { t: MSG.SAID, seat: room.seatOf(key), n };
    if (key !== HOST_KEY) onSaid(m);
    for (const k of link?.keys() ?? []) if (k !== key) link.send(k, m);
  }
  function say(key, n) {
    if (!Number.isInteger(n) || n < 0 || n >= LINES || now() - (saidAt.get(key) ?? -Infinity) < SAY_MS) return false;
    saidAt.set(key, now());
    spread(key, n);
    return true;
  }
  
  function passLooks() {
    lookedAt = now();
    const finders = room.finders();
    const all = [...looks].filter(([key]) => room.seatOf(key) >= 0 && !finders.includes(key)).map(([key, l]) => [room.seatOf(key), ...l]);
    looks.clear();
    if (all.length) for (const key of finders) if (key === HOST_KEY) onLooks(all); else link?.send(key, { t: MSG.LOOKS, all });
  }
  const isLook = (l) => Array.isArray(l) && l.length === 3 && l.every((n) => Number.isInteger(n) && n >= 0 && n <= 400);

  function onMessage(key, m) {
    if (m.t === MSG.READY) room.loaded(key, m.round);
    else if (m.t === MSG.NAME) room.rename(key, cleanName(m.name));
    else if (m.t === MSG.TAP) {
      const r = room.tap(key, m, now());
      if (r) link.send(key, { t: MSG.TAPPED, round: m.round, x: m.x, y: m.y, ...r });
      if (r && !r.hit) spread(key, MISSED);
      if (!r?.hit) return;
    } else if (m.t === MSG.LOOK) { if (isLook(m.at)) looks.set(key, m.at); return; }
    else if (m.t === MSG.SAY) { say(key, m.n); return; }
    else if (m.t === MSG.HELLO) told.delete(key); 
    show();
  }

  if (online) {
    link = makeLink({
      onCode(c, state) { if (c) self.code = c; onCode(c, state); },
      code,
      onReplaced,
      onAway: (key) => { room.away(key, now()); show(); },
      onJoin: (key, who) => room.join(key, who, now()) >= 0,
      onMessage,
      onLeft: (key) => { told.delete(key); room.leave(key, now()); if (link) show(); },
    });
    link.host();
  }
  
  let returning = resume ? now() + RETURN_MS : null;
  function countReturned(t) {
    if (returning === null || t < returning) return;
    returning = null;
    const back = new Set([HOST_KEY, ...(link?.keys() ?? [])]);
    for (const { key } of room.save(t).people) if (!back.has(key)) room.leave(key, t);
    show();
  }

  const timer = every(() => {
    const t = now();
    countReturned(t);
    if (room.tick(t)) { looks.clear(); show(); }
    if (t - sentAt > REFRESH_MS) show(true);
    if (t - lookedAt >= LOOK_MS) passLooks();
  }, TICK_MS);

  function start() {
    const seen = seenStore?.read() ?? [];
    if (!room.start(now(), seen)) return;
    seenStore?.write(remember(pictures, seen, room.dealt));
    show();
  }

  return Object.assign(self, {
    start,
    again: start,
    lobby() { room.toLobby(now()); show(); },
    hold(on) { room.hold(on, now()); room.tick(now()); show(); },
    setPlan(plan) { room.setPlan(plan); show(); },
    rename(who) { room.rename(HOST_KEY, who); show(); },
    newCode() { link?.newCode(); },
    ready(round) { room.loaded(HOST_KEY, round); },
    tap(m) {
      const r = room.tap(HOST_KEY, m, now());
      if (r) onTapped({ round: m.round, x: m.x, y: m.y, ...r });
      if (r && !r.hit) spread(HOST_KEY, MISSED);
      if (r?.hit) show();
    },
    look(at) { if (isLook(at)) looks.set(HOST_KEY, at); },
    say: (n) => say(HOST_KEY, n),
    
    save: () => room.save(now()),
    leave() { stopEvery(timer); const l = link; link = null; l?.leave(); },
    show,
  });
}

export const createSolo = (o) => createLocal({ ...o, online: false });
export const createHost = (o) => createLocal({ ...o, online: true });

export function createGuest(code, { name, onView, onTapped, onState, onSaid = () => {}, onLooks = () => {}, onTakeOver, back = null, now = clock, makeLink = createGuestLink }) {
  const self = { view: null, viewAt: 0, host: false, online: true };
  let saidAt = -Infinity;
  
  
  let unanswered = null;
  let returned = false;
  const link = makeLink(code, {
    name,
    back,
    onState(s) { if (s === 'in') returned = true; onState(s); },
    onTakeOver,
    onMessage(m) {
      if (m.t === MSG.VIEW) {
        self.view = m;
        self.viewAt = now();
        onView(m);
        if (returned && unanswered && m.phase === 'hunt' && m.round === unanswered.round) link.send(unanswered);
        returned = false;
      }
      else if (m.t === MSG.PART) { if (self.view) { self.view = patched(self.view, m); self.viewAt = now(); onView(self.view); } }
      else if (m.t === MSG.TAPPED) { unanswered = null; onTapped(m); }
      else if (m.t === MSG.LOOKS) onLooks(m.all);
      else if (m.t === MSG.SAID) onSaid(m);
    },
  });
  return Object.assign(self, {
    rename: (who) => link.rename(who, { t: MSG.NAME }),
    look: (at) => link.send({ t: MSG.LOOK, at }),
    say(n) {
      if (now() - saidAt < SAY_MS) return false;
      saidAt = now();
      link.send({ t: MSG.SAY, n });
      return true;
    },
    ready: (round) => link.send({ t: MSG.READY, round }),
    tap(m) { unanswered = { t: MSG.TAP, ...m }; link.send(unanswered); },
    leave: () => link.leave(),
  });
}
