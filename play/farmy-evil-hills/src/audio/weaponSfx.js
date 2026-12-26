












import { audio } from './unlock.js';
import { makeTakes } from './takes.js';

const cuts = (name, letters) => [...letters].map((l) => `${name}${l}_01.m4a`);


export const WEAPON_SOUNDS = Object.freeze({
  boltDriver: {
    shot: cuts('driverShot', 'ABCD'), empty: ['driverEmpty_01.m4a'], reload: ['driverReload_01.m4a'],
    flesh: cuts('boltFlesh', 'ABC'), metal: cuts('boltMetal', 'ABC'),
  },
  cattleProd: { shot: cuts('prodShot', 'ABC'), flesh: cuts('prodFlesh', 'AB'), metal: ['prodMetal_01.m4a'] },
  flareGun: {
    shot: cuts('flareShot', 'AB'), empty: ['flareEmpty_01.m4a'], reload: ['flareReload_01.m4a'],
    flesh: ['flareFlesh_01.m4a'], metal: ['flareMetal_01.m4a'],
  },
  grainAuger: {
    start: ['augerStart_01.m4a'], loop: ['augerLoop_01.m4a'], stop: ['augerStop_01.m4a'],
    empty: ['augerEmpty_01.m4a'], reload: ['augerReload_01.m4a'],
    flesh: cuts('augerFlesh', 'ABCD'), metal: cuts('augerMetal', 'AB'),
  },
  
  toolBlow: { shot: cuts('blowSwing', 'AB'), flesh: cuts('blowFlesh', 'AB') },
});

export const WEAPON_TAKES = Object.freeze(Object.fromEntries(Object.entries(WEAPON_SOUNDS)
  .flatMap(([id, moments]) => Object.entries(moments).map(([moment, files]) => [`${id}.${moment}`, files]))));


const TRY = { boltDriver: 'empty', cattleProd: 'shot', flareGun: 'empty', grainAuger: 'start' };

const EMPTY_GAP = { grainAuger: 0.6 };

const HIT_GAP = 0.1;

const MIN_RUN = 0.22;

const DEAD_MAN = 0.4;

export function makeWeaponSfx(rig = {}) {
  const out = rig.out || audio;
  const later = rig.later || ((fn, ms) => setTimeout(fn, ms));
  const t = makeTakes(WEAPON_TAKES, rig);
  const now = () => (out.ctx ? out.ctx.currentTime : 0);
  let motor = null;      
  let loading = null;    
  let emptyAt = -9;
  const hitAt = {};

  function stopMotor(rundown = true) {
    if (!motor) return;
    motor.start?.stop(0.06);
    motor.loop.stop(0.09);
    motor = null;
    if (rundown) t.play('grainAuger.stop', { gain: 0.9 });
  }
  function watch() {
    if (!motor) return;
    if (now() - motor.told > DEAD_MAN) stopMotor(false);
    else later(watch, 250);
  }

  return {
    load: t.load,

    
    shot(id) {
      if (WEAPON_SOUNDS[id]?.loop) return t.ready;
      return t.play(`${id}.shot`, { gain: 1 });
    },

    
    running(id, on) {
      const at = now();
      if (on && WEAPON_SOUNDS[id]?.loop) {
        if (!motor) {
          const loop = t.ready && t.start(`${id}.loop`, { gain: 0.9, loop: true, fadeIn: 0.32 });
          if (!loop) return false;
          motor = { loop, start: t.start(`${id}.start`, { gain: 0.9 }), since: at, told: at };
          later(watch, 250);
        }
        motor.told = at;
        return true;
      }
      if (motor) {
        if (at - motor.since < MIN_RUN) motor.told = at;
        else stopMotor();
      }
      return false;
    },

    empty(id) {
      const gap = EMPTY_GAP[id] || 0;
      if (gap && t.ready && now() - emptyAt < gap) return true;
      if (!t.play(`${id}.empty`, { gain: 0.95 })) return false;
      emptyAt = now();
      return true;
    },

    
    reload(id) {
      const sound = t.start(`${id}.reload`, { gain: 0.95 });
      loading = sound ? { id, sound } : null;
      return !!sound;
    },
    
    reloaded(id) {
      const ours = !!loading && loading.id === id;
      loading = null;
      return ours;
    },
    
    dropReload() {
      if (!loading) return;
      loading.sound.stop(0.05);
      loading = null;
    },

    take(id) {
      return t.play(`${id}.${TRY[id]}`, { gain: 0.6 });
    },

    
    hit(kind, id, x, z) {
      if (!t.ready || !WEAPON_SOUNDS[id]?.[kind]) return false;
      if (now() - (hitAt[kind] ?? -9) < HIT_GAP && WEAPON_SOUNDS[id].loop) return true;
      const dest = out.at(x, z);
      if (!dest) return true;
      hitAt[kind] = now();
      return t.play(`${id}.${kind}`, { gain: 1, dest });
    },

    
    quiet() {
      stopMotor(false);
      this.dropReload();
    },

    get ready() { return t.ready; },
    get failure() { return t.failure; },
    get byEffect() { return t.byEffect; },
    get motor() { return !!motor; },
  };
}

export const weaponSfx = makeWeaponSfx();
