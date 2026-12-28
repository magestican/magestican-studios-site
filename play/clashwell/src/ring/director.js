





import { POSES, SPECIAL_POSE, blend, hitOf, numbersOf } from './fighters.js';
import { reachBack } from './figures.js';
import { GAP } from './layout.js';
import { SPECIAL, blowOf } from '../../../../web-engine/clashwell/duel/match.js';
import { topOf } from '../../../../web-engine/clashwell/duel/well.js';

export const SWEAT_AT = 8;
export const WOBBLE_AT = 10;

export const CLASH_TICKS = 66;
export const FLIGHT_TICKS = 26;
const STRIKE_TICKS = 26;

const FACE_X = 0.22;
const KO_WORD_TICKS = 170;

const KO_LANDS = 4;

export const CAP_TICKS = 100;

const MOVES = ['jab', 'cross', 'kick', 'launcher'];

const ANSWERS = { jab: 'hitHigh', cross: 'hitHigh', kick: 'hitLow', launcher: 'thrown', special: 'thrown' };

export const moveFor = (blow) => (blow >= SPECIAL ? 'special' : MOVES[Math.max(0, blow - 1)]);

const roughly = (now) => 0.38 + Math.abs(Math.sin(now.rot)) * 0.32 + Math.max(0, -now.lean) * 0.6;
const attacks = (name) => !!POSES[name].hit;



const newBody = () => ({ now: numbersOf('guard'), face: 'keen', sweat: false, pose: 'guard', aim: 'guard', shown: 'guard', left: 0, since: 99, share: 0.2, stepIn: 0, plan: [], until: 0 });




export function createDirector({ reduced = false, fighters = () => ['rosie', 'marlo'] } = {}) {
  const state = {
    t: 0, bodies: [newBody(), newBody()], bursts: [], flights: [], word: null, chains: [null, null], clash: null, ko: null, drops: [0, 0],
    
    slide: 0, half: 1.2,
  };

  
  function act(seat, list, hold) {
    const b = state.bodies[seat];
    b.plan = list.map(([after, pose, share]) => ({ at: state.t + after, pose, share }));
    b.until = state.t + hold;
  }

  
  const behind = (b, seat) => {
    const back = reachBack(fighters()[seat], b.shown);
    return back === null ? roughly(b.now) : back + POSES[b.shown].x;
  };

  const busy = () => state.clash !== null || state.ko !== null;
  const striking = (seat) => attacks(state.bodies[seat].pose) && state.t < state.bodies[seat].until - STRIKE_TICKS / 2;

  function say(text, side, big = false, ticks = 44) {
    if (text) state.word = { text, side, big, t: 0, ticks };
  }

  function strike(from, step, blow) {
    
    const flying = state.bodies[1 - from].shown === 'thrown';
    const move = flying && blow < SPECIAL ? 'launcher' : moveFor(blow);
    const name = move === 'special' ? SPECIAL_POSE[fighters()[from]] ?? 'ringTheBell' : move;
    const special = move === 'special';
    act(from, [[0, name, special ? 0.3 : 0.42]], STRIKE_TICKS + (special ? 14 : 0));
    
    
    const answer = special && -hitOf(name)[1] < 0.85 ? [[4, 'hitHigh', 0.34], [34, 'sit', 0.16]] : [[4, ANSWERS[move], 0.34]];
    if (!striking(1 - from)) act(1 - from, answer, special ? 60 : (move === 'launcher' ? 44 : 28));
    state.bursts.push({ from, move: name, step, blow, t: -4, special });
  }

  return {
    state,
    reset() {
      Object.assign(state, { bodies: [newBody(), newBody()], bursts: [], flights: [], word: null, chains: [null, null], clash: null, ko: null, drops: [0, 0], slide: 0 });
    },

    
    on(e, words) {
      if (e.type === 'start') { this.reset(); return; }
      if (state.ko) return;
      switch (e.type) {
        case 'light':
          if (!busy() && !striking(e.player)) act(e.player, [[0, 'ready', 0.16]], 44);
          break;
        case 'pop': {
          const blow = blowOf(e.step, e.cells.length);
          state.chains[e.player] = { n: e.step, t: 0 };
          if (busy()) break;
          strike(e.player, e.step, blow);
          say(words.hit(blow, e.player), e.player, blow === SPECIAL, blow === SPECIAL ? 80 : 40);
          break;
        }
        case 'block':
          if (!busy()) act(e.player, [[0, 'block', 0.4]], 34);
          state.bursts.push({ from: e.player, move: 'block', step: 1, blow: 1, t: 0, block: true });
          break;
        case 'clash':
          state.clash = { t: 0, winner: e.winner, stones: e.stones, leftover: e.leftover };
          
          state.bursts = [];
          act(0, [[0, 'push', 0.3]], CLASH_TICKS + 30);
          act(1, [[0, 'push', 0.3]], CLASH_TICKS + 30);
          say(words.clash, null, true, CLASH_TICKS);
          break;
        case 'send':
          state.flights.push({ from: e.from, stones: e.stones, t: state.clash ? -CLASH_TICKS : 0 });
          break;
        case 'land':
          state.drops[e.to] = 20;
          if (!busy() && !striking(e.to)) act(e.to, [[0, 'duck', 0.3]], 34);
          break;
        case 'round': {
          state.clash = null;
          state.ko = { t: 0, winner: e.winner };
          if (e.winner === null) {
            say(words.even, null, true, KO_WORD_TICKS);
            for (const s of [0, 1]) act(s, [[0, 'hitLow', 0.12], [50, 'guard', 0.08]], 9999);
            break;
          }
          say(words.ko, null, true, KO_WORD_TICKS);
          
          
          const slow = reduced ? 1 : 0.5;
          state.bursts.push({ from: e.winner, move: 'launcher', step: 1, blow: 5, t: -KO_LANDS * slow, special: true, slow });
          act(e.winner, [[0, 'launcher', 0.42], [KO_LANDS, 'launcher', 0.3 * slow], [62, 'win', 0.1]], 9999);
          act(1 - e.winner, [[KO_LANDS - 1, 'thrown', 0.34], [KO_LANDS + 2, 'thrown', 0.22 * slow], [62, 'sit', 0.14]], 9999);
          break;
        }
        default:
      }
    },

    
    tick(view) {
      state.t += 1;
      const { t } = state;
      if (state.clash) {
        state.clash.t += 1;
        if (state.clash.t >= CLASH_TICKS) {
          const { winner } = state.clash;
          state.clash = null;
          if (winner === null) for (const s of [0, 1]) act(s, [[0, 'hitLow', 0.25]], 26);
          else {
            
            act(winner, [[0, 'launcher', 0.35]], 28);
            act(1 - winner, [[3, 'thrown', 0.28]], 54);
            state.bursts.push({ from: winner, move: 'launcher', step: 1, blow: 4, t: -3 });
          }
        }
      }
      if (state.ko) state.ko.t += 1;
      for (const seat of [0, 1]) {
        const b = state.bodies[seat];
        const top = view?.players?.[seat] ? topOf(view.players[seat].well) : 0;
        b.sweat = !state.ko && top > SWEAT_AT;
        while (b.plan.length && b.plan[0].at <= t) { const next = b.plan.shift(); b.pose = next.pose; b.share = next.share; }
        if (t >= b.until && !b.plan.length) {
          b.pose = top > WOBBLE_AT ? 'wobble' : (top > SWEAT_AT ? 'sweat' : 'guard');
          b.share = 0.13;
        }
        b.face = POSES[b.pose].face;
        if (b.aim !== b.pose) { b.aim = b.pose; b.left = 1; }
        b.left *= 1 - b.share;
        b.since += 1;
        if (b.shown !== b.pose && b.left <= 0.5) { b.shown = b.pose; b.since = 0; }
      }
      for (const seat of [0, 1]) {
        const b = state.bodies[seat];
        const other = state.bodies[1 - seat];
        
        const hit = POSES[b.pose].hit;
        let stepIn = 0;
        if (hit && b.pose === 'push') stepIn = GAP - hit[0];
        else if (hit) stepIn = GAP * 2 - FACE_X - hit[0] + Math.min(0.2, Math.max(0, -other.now.x));
        b.now = blend(b.now, b.pose, b.share, reduced ? stepIn * 0.5 : stepIn);
      }
      
      const out = state.bodies.map((b, seat) => Math.max(0, GAP - b.now.x + behind(b, seat) - state.half));
      state.slide += (out[0] - out[1] - state.slide) * 0.25;
      for (const list of [state.bursts, state.flights]) {
        for (const x of list) x.t += x.slow ?? 1;
      }
      state.bursts = state.bursts.filter((x) => x.t < (x.special ? 40 : 22));
      state.flights = state.flights.filter((x) => x.t < FLIGHT_TICKS);
      if (state.word) { state.word.t += 1; if (state.word.t >= state.word.ticks) state.word = null; }
      state.chains = state.chains.map((c, i) => {
        if (!c || c.t >= 56) return null;
        
        return { n: c.n, t: view?.players?.[i]?.piece ? Math.max(46, c.t + 1) : c.t + 1 };
      });
      state.drops = state.drops.map((n) => Math.max(0, n - 1));
    },

    
    trayShown(seat, coming) {
      if (state.clash) {
        const q = Math.min(1, state.clash.t / (CLASH_TICKS - 12));
        
        const start = state.clash.stones[1 - seat];
        const end = state.clash.winner === 1 - seat ? state.clash.leftover : 0;
        return Math.ceil(start + (end - start) * q);
      }
      const flying = state.flights.reduce((n, f) => (f.from === seat ? n : n + f.stones), 0);
      return Math.max(0, coming - flying);
    },
  };
}
