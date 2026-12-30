














import { emptyPose, layLeftArm, layUpper, mixPose, sampleClip, spotAt } from './xanderPose.js';

const GAITS = Object.freeze(['walk', 'run', 'back', 'hurt', 'limp']);

const landsAt = (clip, i) => (i === 0 ? 0 : clip.right ?? 0.5);
const dutyOf = (clip, i) => (i === 0 ? clip.duty : clip.dutyRight ?? clip.duty);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = (p) => ((p % 1) + 1) % 1;
const turnTo = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const ease = (u) => { const t = clamp(u, 0, 1); return t * t * (3 - 2 * t); };

export const MOVER = Object.freeze({
  blend: 0.16,        
  lower: 0.6,         
  letGo: 0.28,        
  letGoTurn: 0.9,     
  stepTime: 0.24,     
  stepArc: 0.05,      
  drop: 2.4,          
  nearby: 0.04,       
  nearbyTurn: 0.26,   
  mostTurn: 1.0,      
  hurting: 0.5,       
  toWall: 0.3,        
  toSay: 0.2, unsaid: 0.45,   
});






export function createMover({ clips, scale, anklesOf }) {
  const P = emptyPose(); const A = emptyPose(); const W = emptyPose(); const H = emptyPose();
  const weight = Object.fromEntries(GAITS.map((g) => [g, 0]));
  const stride = Object.fromEntries(GAITS.map((g) => [g, Math.abs(clips[g].speed) * clips[g].seconds * scale]));
  const speedOf = Object.fromEntries(GAITS.map((g) => [g, Math.abs(clips[g].speed) * scale]));
  const feet = [0, 1].map(() => ({
    down: true, held: false, x: 0, z: 0, turn: 0, slip: 0, air: 0, off: [0, 0, 0], offTurn: 0, shown: null,
  }));
  let phase = 0; let time = 0; let amp = 1; let going = false; let step = null; let last = null; let lastFoot = 1; let raised = 0; let shooting = 0; let aim = 0;
  let wound = 0; let grave = 0; let wall = 0; let reach = 0; let saying = 0; let said = 0;   

  
  function gaitPose(out, ph) {
    let sum = 0;
    for (const g of GAITS) {
      if (weight[g] <= 0) continue;
      sum += weight[g];
      if (sum === weight[g]) sampleClip(clips[g], ph, out);
      else mixPose(out, out, sampleClip(clips[g], ph, W), weight[g] / sum);
    }
    return sum;
  }
  const mixed = (table) => {
    let sum = 0; let v = 0;
    for (const g of GAITS) { sum += weight[g]; v += weight[g] * table(g); }
    return sum > 0 ? v / sum : 0;
  };
  
  function placed(pose) {
    const at = anklesOf(pose); const hx = pose[spotAt.hips] * scale;
    for (const a of at) a[0] = hx + (a[0] - hx) * amp;
    return at;
  }

  const api = {
    get phase() { return phase; }, get weight() { return weight; }, get feet() { return feet; }, get stepping() { return step; },
    reset() {
      for (const g of GAITS) weight[g] = 0;
      going = false; step = null; last = null; phase = 0;
      for (const f of feet) { f.held = false; f.down = true; f.off = [0, 0, 0]; f.offTurn = 0; f.slip = 0; f.air = 0; }
    },
    update(dt, o) {
      const events = [];
      const s = Math.sin(o.yaw); const c = Math.cos(o.yaw); const head = -o.yaw;
      const toWorld = (a) => [o.x - s * a[0] + c * a[1], o.z + c * a[0] + s * a[1]];
      const toBody = (x, z) => [-s * (x - o.x) + c * (z - o.z), c * (x - o.x) + s * (z - o.z)];
      if (last && Math.hypot(o.x - last.x, o.z - last.z) > 1.2) api.reset();
      const fresh = !last; last = { x: o.x, z: o.z };
      time += dt;

      
      const bad = o.wound || 0;   
      const want = o.moving ? (o.backing ? 'back' : (o.running ? 'run' : (['walk', 'hurt', 'limp'][bad]))) : null;
      const starting = !!want && !going; going = !!want;
      const by = fresh ? 1 : dt / MOVER.blend;
      const slow = fresh ? 1 : dt / MOVER.hurting;
      wound = clamp(wound + clamp((bad ? 1 : 0) - wound, -slow, slow), 0, 1);
      grave = clamp(grave + clamp((bad > 1 ? 1 : 0) - grave, -slow, slow), 0, 1);
      const moved = GAITS.reduce((a, g) => a + weight[g], 0);
      for (const g of GAITS) weight[g] = clamp(weight[g] + clamp((g === want ? 1 : 0) - weight[g], -by, by), 0, 1);
      if (want) {
        
        const r = clamp((o.speed || 0) / (mixed((g) => speedOf[g]) || 1), 0.2, 1);
        const to = Math.sqrt(r); amp = starting ? to : amp + (to - amp) * Math.min(1, dt * 8);
      }

      
      const before = phase; const ground = Math.abs(o.ground || 0);
      if (starting && moved < 0.35) {
        const now = feet.map((f) => (f.held ? toBody(f.x, f.z)[0] : 0));
        const carry = (now[0] >= now[1]) === (want !== 'back') ? 0 : 1;
        const clip = clips[want]; let best = 1e9;
        for (let k = 0; k <= 16; k += 1) {
          const p = (k / 16) * dutyOf(clip, carry) * 0.7 + landsAt(clip, carry);
          const d = Math.abs(placed(sampleClip(clip, p, W))[carry][0] - now[carry]);
          if (d < best) { best = d; phase = wrap(p); }
        }
        step = null;
        for (let i = 0; i < 2; i += 1) feet[i].down = i === carry;
      } else if (want) phase = wrap(phase + ground / ((mixed((g) => stride[g]) || 1) * amp));

      
      sampleClip(clips.idle, time / clips.idle.seconds, P);
      if (wound > 0) {
        sampleClip(clips.hurt_idle, time / clips.hurt_idle.seconds, H);
        if (grave > 0) mixPose(H, H, sampleClip(clips.limp_idle, time / clips.limp_idle.seconds, W), ease(grave));
        mixPose(P, P, H, ease(wound));
      }
      const share = clamp(gaitPose(A, phase), 0, 1);
      if (share > 0) mixPose(P, P, A, ease(share));
      
      if (wound > 0 && weight.back > 0) layUpper(P, H, ease(wound) * ease(weight.back));
      
      raised = clamp(raised + clamp((o.shot ? 1 : o.aim || 0) - raised, -by, o.shot ? by * 3 : by), 0, 1);
      shooting = clamp(shooting + clamp((o.shot ? 1 : 0) - shooting, -by, by * 3), 0, 1);
      
      
      aim = Math.max(raised * (1 - weight.run * (1 - shooting)), fresh ? 0 : aim - by * MOVER.lower);
      
      const near = wound > 0 && want !== 'run' ? o.wall || 0 : 0; const go = fresh ? 1 : dt / MOVER.toWall;
      
      if (near > 0) reach = wall > 0 ? reach + clamp(near - reach, -go, go) : near;
      wall = clamp(wall + (near > 0 ? go : -go), 0, 1);
      if (wall > 0) layLeftArm(P, sampleClip(clips.wall, time / clips.wall.seconds, W), ease(wall) * reach);
      
      
      const free = wound === 0 && want !== 'run' && !(o.aim > 0) && !o.shot && o.say >= 0 && o.say < clips.talk.seconds;
      if (free) said = o.say / clips.talk.seconds;
      saying = clamp(saying + (free ? dt / MOVER.toSay : -dt / MOVER.unsaid), 0, 1);
      if (saying > 0) layLeftArm(P, sampleClip(clips.talk, said, W), ease(saying));
      if (aim > 0) layUpper(P, sampleClip(clips.aim, time / clips.aim.seconds, W), ease(aim));

      
      const at = placed(P); const footTurn = [0, 0];
      const hold = (f, a, turn) => { [f.x, f.z] = toWorld(a); f.turn = turn; f.held = true; f.slip = 0; };
      if (want) {
        step = null; feet[0].air = 0; feet[1].air = 0;
        if (starting) {
          for (let i = 0; i < 2; i += 1) {
            const f = feet[i];
            if (!f.down && f.shown) f.off = f.shown.map((v, k) => v - at[i][k]);
          }
        }
        let roll = null;
        for (let i = 0; i < 2; i += 1) {
          const f = feet[i]; const p = wrap(phase - mixed((g) => landsAt(clips[g], i))); const duty = mixed((g) => dutyOf(clips[g], i));
          
          const down = p < duty || (f.down && p > 0.93);
          if (down && !f.down) {
            
            hold(f, [at[i][0] + f.off[0], at[i][1] + f.off[1]], head + f.offTurn);
            events.push({ foot: i, x: f.x, z: f.z, soft: false }); lastFoot = i;
          } else if (down && !f.held && fresh) hold(f, at[i], head);
          if (down && f.held && !starting) {
            
            if (!roll) {
              gaitPose(A, before); const was = placed(A); gaitPose(A, phase);
              roll = placed(A).map((a, j) => a[0] - was[j][0] + (o.backing ? -ground : ground));
            }
            f.slip += roll[i];
          }
          if (down && f.held) {
            const b = toBody(f.x, f.z); const turn = turnTo(f.turn - head);
            f.off = [b[0] + f.slip - at[i][0], b[1] - at[i][1], 0]; f.offTurn = turn;
            if (Math.hypot(f.off[0], f.off[1]) > MOVER.letGo || Math.abs(turn) > MOVER.letGoTurn) f.held = false;
          } else {
            
            if (!down) f.held = false;
            const left = down ? 0.09 : Math.max(0.03, ((1 - p) / (1 - duty)) * 0.16);
            const k = Math.exp(-dt / left);
            f.off = f.off.map((v) => v * k); f.offTurn *= k;
          }
          f.down = down;
          at[i][0] += f.off[0]; at[i][1] += f.off[1]; at[i][2] += f.off[2]; footTurn[i] = f.offTurn;
        }
      } else {
        const miss = (i) => {
          const f = feet[i]; const b = toBody(f.x, f.z);
          return Math.hypot(b[0] + f.slip - at[i][0], b[1] - at[i][1]) / MOVER.nearby + Math.abs(turnTo(f.turn - head)) / MOVER.nearbyTurn;
        };
        
        for (let i = 0; i < 2; i += 1) if (fresh) hold(feet[i], (o.from && o.from[i]) || at[i], head);
        if (!step) {
          
          const up = feet.findIndex((f) => !f.held || !f.down);
          const m = [miss(0), miss(1)];
          let i = up;
          if (up === 0 && !feet[1].held && feet[1].shown && feet[0].shown) {
            
            const front = feet[0].shown[0] > feet[1].shown[0] ? 0 : 1; const f = feet[front]; const was = f.shown;
            i = 1 - front; f.air = Math.max(0, was[2] - at[front][2]);
            hold(f, was, head + f.offTurn); f.down = true;
          }
          if (i < 0 && Math.max(...m) > 1) i = Math.abs(m[0] - m[1]) < 0.3 ? 1 - lastFoot : (m[0] > m[1] ? 0 : 1);
          if (i >= 0) {
            const f = feet[i]; const here = f.shown || [at[i][0], at[i][1], at[i][2]];
            const caught = up >= 0;
            const [x, z] = caught ? toWorld(here) : toWorld([toBody(f.x, f.z)[0] + f.slip, toBody(f.x, f.z)[1]]);
            step = { i, t: 0, x, z, turn: caught ? head + f.offTurn : f.turn, lift: caught ? Math.max(0, here[2] - at[i][2]) : 0, caught };
          }
        }
        if (step) {
          const f = feet[step.i]; step.t += dt / MOVER.stepTime; const u = Math.min(1, step.t); const k = ease(u);
          const home = toWorld(at[step.i]);
          f.x = step.x + (home[0] - step.x) * k; f.z = step.z + (home[1] - step.z) * k; f.slip = 0;
          f.turn = step.turn + turnTo(head - step.turn) * k; f.held = true; f.down = true;
          f.off[2] = step.lift * (1 - k) + MOVER.stepArc * Math.sin(Math.PI * u) * (step.lift > 0.05 ? 0.3 : 1);
          
          const w = Math.sin(Math.PI * u); P[spotAt.hips + 1] += (step.i === 0 ? -1 : 1) * 0.022 * w; P[spotAt.hips + 2] -= 0.008 * w;
          if (u >= 1) {
            f.off[2] = 0; events.push({ foot: step.i, x: f.x, z: f.z, soft: !step.caught }); lastFoot = step.i; step = null;
          }
        }
        for (let i = 0; i < 2; i += 1) {
          const f = feet[i]; let turn = turnTo(f.turn - head);
          if (f.air > 0) {
            f.off[2] = f.air; f.air = Math.max(0, f.air - MOVER.drop * dt);
            if (f.air === 0) events.push({ foot: i, x: f.x, z: f.z, soft: false });
          } else if (!(step && step.i === i)) f.off[2] = 0;
          if (Math.abs(turn) > MOVER.mostTurn) { turn = Math.sign(turn) * MOVER.mostTurn; f.turn = head + turn; }
          const b = toBody(f.x, f.z);
          at[i][0] = b[0] + f.slip; at[i][1] = b[1]; at[i][2] += f.off[2]; footTurn[i] = turn;
          f.offTurn = turn; f.off[0] = 0; f.off[1] = 0;
          f.slip *= Math.exp(-dt / 0.1);
        }
      }
      for (let i = 0; i < 2; i += 1) feet[i].shown = [...at[i]];
      return { pose: P, aim: ease(aim), saying: ease(saying), ankles: at, footTurn, events, down: feet.map((f, i) => f.down && f.held && !(step && step.i === i)) };
    },
  };
  return api;
}
