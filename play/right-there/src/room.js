




















import { isHit } from './hit.js';
import { ROUNDS, scoreRound, standings, worthOf } from './scoring.js';


export const HOST_KEY = 'host';
export const MAX_SEATS = 15;
export const NOTICE_MS = 5000;
export const NOTICE_MAX_MS = 10000;
export const HUNT_MS = 90000;

export const HUNT_GRACE_MS = 1200;
export const REVEAL_MS = 8000;

export const ALL_FOUND_MS = 1500;
export const CLOCK_SLACK_MS = 4000;
export const LOCK_MS = 2000;

export const LOCK_JITTER_MS = 350;
const MISSES_KEPT = 12;

export const MSG = Object.freeze({
  HELLO: 'lst-hello', 
  NAME: 'lst-name', 
  READY: 'lst-ready', 
  TAP: 'lst-tap', 
  VIEW: 'lst-view', 
  PART: 'lst-part', 
  TAPPED: 'lst-tapped', 
  FULL: 'lst-full',
  END: 'lst-end',
  TAKEN: 'lst-taken', 
  HEIR: 'lst-heir', 
  MOVED: 'lst-moved', 
  LOOK: 'lst-look', 
  LOOKS: 'lst-looks', 
  SAY: 'lst-say', 
  SAID: 'lst-said', 
});

export const MISSED = -1;






export function createRoom({ pictures, dealer, from = null, now: startAt = 0 }) {
  const pics = new Map(pictures.map((p) => [p.id, p]));
  
  const people = new Map();
  let phase = 'lobby';
  let since = 0;
  let round = -1;
  let plan = 'mixed';
  let dealt = [];
  
  const rounds = () => dealt.length || ROUNDS;
  let held = false;
  
  let runs = new Map();
  let allFoundAt = null;
  let rows = [];

  const list = () => [...people.values()].sort((a, b) => a.seat - b.seat);
  const here = () => list().filter((p) => !p.away);
  const picture = () => (round >= 0 ? pics.get(dealt[round]) : null);
  const go = (to, now) => { phase = to; since = now; };
  const freshRun = () => ({ loaded: false, ms: null, missedAt: -Infinity, misses: [] });
  const late = (key) => { if (phase === 'hunt' && !runs.has(key)) runs.set(key, { ...freshRun(), late: true }); };

  function openNotice(now) {
    round += 1;
    runs = new Map();
    rows = [];
    allFoundAt = null;
    held = false;
    go('notice', now);
  }

  function openHunt(now) {
    const next = new Map();
    for (const p of here()) next.set(p.key, runs.get(p.key) ?? freshRun());
    runs = next;
    go('hunt', now);
  }

  function closeHunt(now) {
    const inRound = [...runs].map(([key, r]) => ({ seat: people.get(key)?.seat, key, ms: r.ms })).filter((r) => r.seat !== undefined);
    rows = scoreRound(inRound, worthOf(round, rounds()));
    for (const row of rows) {
      const p = list().find((q) => q.seat === row.seat);
      p.score += row.points;
      if (row.ms !== null && (p.best === null || row.ms < p.best.ms)) p.best = { ms: row.ms, pic: dealt[round] };
    }
    go('reveal', now);
  }

  function lowestSeat() {
    const taken = new Set(list().map((p) => p.seat));
    for (let s = 0; s < MAX_SEATS; s++) if (!taken.has(s)) return s;
    
    const gone = list().filter((p) => p.away).sort((a, b) => a.awayAt - b.awayAt)[0];
    if (!gone) return -1;
    people.delete(gone.key);
    runs.delete(gone.key);
    return gone.seat;
  }

  const phaseLeft = (now) => {
    const t = now - since;
    if (phase === 'notice') return NOTICE_MS - t;
    if (phase === 'hunt') return HUNT_MS - t;
    if (phase === 'reveal') return held ? null : REVEAL_MS - t;
    return null;
  };

  if (from) {
    for (const p of from.people) people.set(p.key, { ...p, awayAt: startAt });
    ({ phase, round, plan, dealt, held, rows } = from);
    since = startAt - from.elapsed;
    runs = new Map(from.runs.map(([key, run]) => [key, { ...freshRun(), ...run }]));
  }

  return {
    get phase() { return phase; },
    get round() { return round; },
    get dealt() { return [...dealt]; },
    get plan() { return plan; },

    
    join(key, name, now) {
      const known = people.get(key);
      if (known) {
        known.away = false;
        if (name) known.name = name;
        late(key);
        return known.seat;
      }
      const seat = lowestSeat();
      if (seat < 0) return -1;
      people.set(key, { key, seat, name: name || `Player ${seat + 1}`, score: 0, away: false, awayAt: 0, best: null });
      late(key);
      return seat;
    },
    rename(key, name) { const p = people.get(key); if (p && name) p.name = name; },

    
    away(key, now) { const p = people.get(key); if (p) { p.away = true; p.awayAt = now; } },
    
    rekey(old, key) {
      const p = people.get(old);
      if (!p) return;
      people.delete(old);
      people.set(key, { ...p, key });
      if (runs.has(old)) { runs.set(key, runs.get(old)); runs.delete(old); }
    },
    save: (now) => ({
      phase, round, plan, dealt, held, rows,
      elapsed: Math.round(now - since),
      people: list().map(({ awayAt, ...p }) => p),
      runs: [...runs].map(([key, { missedAt, ...run }]) => [key, run]),
    }),
    
    finders: () => (phase === 'hunt' ? here().filter((p) => runs.get(p.key)?.ms != null).map((p) => p.key) : []),
    seatOf: (key) => people.get(key)?.seat ?? -1,

    
    leave(key, now) {
      const p = people.get(key);
      if (!p) return;
      if (phase === 'lobby') { people.delete(key); return; }
      p.away = true;
      p.awayAt = now;
    },

    setPlan(next) { if (phase === 'lobby' || phase === 'final') plan = next; },

    
    start(now, seen = []) {
      if (phase !== 'lobby' && phase !== 'final') return false;
      dealt = dealer({ plan, seen });
      for (const p of list()) {
        if (p.away) { people.delete(p.key); continue; }
        p.score = 0;
        p.best = null;
      }
      round = -1;
      openNotice(now);
      return true;
    },

    
    toLobby(now) {
      for (const p of list()) if (p.away) people.delete(p.key);
      round = -1;
      dealt = [];
      rows = [];
      runs = new Map();
      go('lobby', now);
    },

    loaded(key, r) {
      if (r !== round || !people.has(key) || (phase !== 'notice' && phase !== 'hunt')) return;
      const run = runs.get(key);
      if (run) run.loaded = true;
      else if (phase === 'notice') runs.set(key, { ...freshRun(), loaded: true });
    },

    




    tap(key, { round: r, x, y, margin, ms }, now) {
      if (phase !== 'hunt' || r !== round) return null;
      const run = runs.get(key);
      if (!run || run.ms !== null) return null;
      if (now - run.missedAt < LOCK_MS - LOCK_JITTER_MS) return null;
      const elapsed = now - since;
      const said = Number.isFinite(ms) ? ms : elapsed;
      const own = run.late ? elapsed : Math.max(0, elapsed - CLOCK_SLACK_MS, Math.min(elapsed, said));
      if (own > HUNT_MS) return null;
      if (isHit(picture().outline, x, y, margin)) {
        run.ms = own;
        return { hit: true, ms: own };
      }
      run.missedAt = now;
      if (run.misses.length < MISSES_KEPT && Number.isFinite(x) && Number.isFinite(y)) run.misses.push([x, y]);
      return { hit: false, lock: LOCK_MS };
    },

    
    hold(on, now) {
      if (phase !== 'reveal' || held === !!on) return;
      held = !!on;
      if (!held) since = now - REVEAL_MS;
    },

    
    tick(now) {
      const t = now - since;
      if (phase === 'notice') {
        const waiting = here().some((p) => !runs.get(p.key)?.loaded);
        if (t >= NOTICE_MAX_MS || (t >= NOTICE_MS && !waiting)) { openHunt(now); return true; }
      } else if (phase === 'hunt') {
        const looking = [...runs].some(([key, r]) => r.ms === null && people.get(key) && !people.get(key).away);
        const finds = [...runs.values()].some((r) => r.ms !== null);
        if (looking || !finds) allFoundAt = null;
        else allFoundAt ??= now;
        if (t >= HUNT_MS + HUNT_GRACE_MS || (allFoundAt !== null && now - allFoundAt >= ALL_FOUND_MS)) { closeHunt(now); return true; }
      } else if (phase === 'reveal' && !held && t >= REVEAL_MS) {
        if (round + 1 < rounds()) openNotice(now);
        else go('final', now);
        return true;
      }
      return false;
    },

    
    view(key, now) {
      const me = people.get(key);
      const over = phase === 'reveal' || phase === 'final';
      const seats = list().map((p) => {
        const run = runs.get(p.key);
        return {
          seat: p.seat,
          name: p.name,
          score: p.score,
          away: p.away,
          playing: phase === 'hunt' || over ? !!run : !p.away,
          found: run?.ms ?? null,
        };
      });
      const v = {
        t: MSG.VIEW,
        phase,
        round,
        rounds: rounds(),
        plan,
        pic: round >= 0 ? dealt[round] : null,
        worth: round >= 0 ? worthOf(round, rounds()) : 1,
        you: me ? me.seat : -1,
        host: people.get(HOST_KEY)?.seat ?? 0,
        watch: phase === 'hunt' && here().some((p) => p.key !== key && runs.get(p.key)?.ms != null),
        left: phaseLeft(now),
        elapsed: now - since,
        seats,
        mine: runs.has(key) ? { ms: runs.get(key).ms, loaded: runs.get(key).loaded, late: !!runs.get(key).late } : null,
      };
      if (over) {
        v.rows = rows;
        v.held = held;
        v.order = standings(list());
        v.misses = Object.fromEntries([...runs].filter(([k]) => people.has(k)).map(([k, r]) => [people.get(k).seat, r.misses]));
        v.next = phase === 'reveal' && round + 1 < rounds() ? dealt[round + 1] : null;
      }
      if (phase === 'final') v.best = Object.fromEntries(list().map((p) => [p.seat, p.best]));
      return v;
    },
  };
}
