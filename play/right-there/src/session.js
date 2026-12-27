








import { MSG, createRoom } from './room.js';
import { HOST_KEY, createGuestLink, createHostLink } from './net.js';
import { deal, remember } from './deal.js';
import { cleanName } from '../../../web-engine/words/coop.js';

export const TICK_MS = 100;

export const REFRESH_MS = 2000;

const clock = () => performance.now();

function createLocal({ pictures, online, name, onView, onTapped, onCode, seenStore, now = clock, makeLink = createHostLink, every = setInterval, stopEvery = clearInterval }) {
  const room = createRoom({ pictures, dealer: ({ plan, seen }) => deal(pictures, { plan, seen }) });
  room.join(HOST_KEY, name, now());
  let link = null;
  let sentAt = 0;
  const self = { view: null, viewAt: 0, host: true, online };

  function show() {
    const t = now();
    sentAt = t;
    self.view = room.view(HOST_KEY, t);
    self.viewAt = t;
    onView(self.view);
    if (link) for (const key of link.keys()) link.send(key, room.view(key, now()));
  }

  function onMessage(key, m) {
    if (m.t === MSG.READY) room.loaded(key, m.round);
    else if (m.t === MSG.NAME) room.rename(key, cleanName(m.name));
    else if (m.t === MSG.TAP) {
      const r = room.tap(key, m, now());
      if (r) link.send(key, { t: MSG.TAPPED, round: m.round, x: m.x, y: m.y, ...r });
      if (!r?.hit) return;
    }
    show();
  }

  if (online) {
    link = makeLink({
      onCode,
      onJoin: (key, who) => room.join(key, who, now()) >= 0,
      onMessage,
      onLeft: (key) => { room.leave(key, now()); show(); },
    });
    link.host();
  }

  const timer = every(() => {
    if (room.tick(now()) || now() - sentAt > REFRESH_MS) show();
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
      if (r?.hit) show();
    },
    leave() { stopEvery(timer); link?.leave(); link = null; },
    show,
  });
}

export const createSolo = (o) => createLocal({ ...o, online: false });
export const createHost = (o) => createLocal({ ...o, online: true });

export function createGuest(code, { name, onView, onTapped, onState, now = clock, makeLink = createGuestLink }) {
  const self = { view: null, viewAt: 0, host: false, online: true };
  const link = makeLink(code, {
    name,
    onState,
    onMessage(m) {
      if (m.t === MSG.VIEW) { self.view = m; self.viewAt = now(); onView(m); }
      else if (m.t === MSG.TAPPED) onTapped(m);
    },
  });
  return Object.assign(self, {
    rename: (who) => link.rename(who),
    ready: (round) => link.send({ t: MSG.READY, round }),
    tap: (m) => link.send({ t: MSG.TAP, ...m }),
    leave: () => link.leave(),
  });
}
