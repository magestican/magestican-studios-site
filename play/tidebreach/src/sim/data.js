

export const TICKS = 20;
export const sec = (s) => Math.round(s * TICKS);

export const FIELD_W = 420000;
export const FIELD_H = 640000;

export const BATTLE_TICKS = sec(8 * 60);
export const LANDING_CLOSES = BATTLE_TICKS - sec(90); 
export const LANDING_R = 42000;
export const FORWARD_DROP = 135000; 
export const DAMAGE_PERCENT = 27; 
export const PULL_BACK_AT = 32; 
export const RUN_PERCENT = 180; 
export const BACK_PERCENT = 20; 
export const REDROP_AFTER_RETREAT = sec(16);
export const REDROP_AFTER_LOSS = sec(35);

export const BEACON_R = 24000;
export const BEACON_FULL = 1000;
export const BEACON_RATE = 3; 
export const BEACON_RATE_MAX = 7; 

export const COMMANDERS_PER_SIDE = 5;
export const SQUAD_SIZE = 8;

export const SUPPRESSED = 450;
export const PINNED = 850;


export const CLASSES = ['frame', 'hull', 'beast', 'air'];


export const CHASSIS = {
  trooper: { name: 'Trooper', family: 'infantry', cls: 'frame', hp: 760, speed: 560, r: 3600, sight: 105000, carry: 40, usesCover: true },
  prowler: { name: 'Prowler', family: 'mobile', cls: 'hull', hp: 580, speed: 1150, r: 5000, sight: 135000, carry: 55 },
  bastion: { name: 'Bastion', family: 'mobile', cls: 'hull', hp: 1500, speed: 520, r: 7200, sight: 105000, carry: 110 },
  longbow: { name: 'Longbow', family: 'mobile', cls: 'hull', hp: 400, speed: 430, r: 6400, sight: 95000, carry: 95 },
  kestrel: { name: 'Kestrel', family: 'aviation', cls: 'air', hp: 430, speed: 1500, r: 5400, sight: 140000, carry: 50, flies: true },
  mauler: { name: 'Mauler', family: 'organic', cls: 'beast', hp: 900, speed: 980, r: 5600, sight: 95000, carry: 45 },
};



export const FAST = 900;
export const WEAPONS = {
  carbine: { name: 'Carbine', dmg: 13, every: 9, range: 68000, vs: { frame: 120, hull: 35, beast: 340, air: 90 }, suppress: 35, weight: 12 },
  repeater: { name: 'Repeater', dmg: 10, every: 4, range: 76000, vs: { frame: 110, hull: 60, beast: 110, air: 120 }, suppress: 75, weight: 30 },
  cannon: { name: 'Cannon', dmg: 95, every: 44, range: 88000, vs: { frame: 60, hull: 125, beast: 60, air: 0 }, suppress: 180, splash: 9000, weight: 60 },
  lance: { name: 'Lance rocket', dmg: 66, every: 56, range: 92000, vs: { frame: 30, hull: 300, beast: 30, air: 130 }, suppress: 60, weight: 32 },
  mortar: { name: 'Siege mortar', dmg: 190, every: 96, range: 190000, minRange: 72000, runs: 25, vs: { frame: 90, hull: 100, beast: 90, air: 0 }, suppress: 420, splash: 17000, weight: 70 },
  claws: { name: 'Claws', dmg: 62, every: 16, range: 11000, vs: { frame: 130, hull: 80, beast: 130, air: 0 }, suppress: 120, weight: 0 },
};

export const FITTED = { trooper: 'carbine', prowler: 'repeater', bastion: 'cannon', longbow: 'mortar', kestrel: 'lance', mauler: 'claws' };


const only = (table, more) => { for (const [k, value] of Object.entries(more)) Object.defineProperty(table, k, { value }); };
only(CHASSIS, {
  cart: { name: 'Cart', cls: 'frame', hp: 900, speed: 135, r: 4200, sight: 40000 },
  nest: { name: 'Dug-in gun', cls: 'hull', hp: 1000, speed: 0, r: 7000, sight: 100000 },
  wall: { name: 'Sea wall', cls: 'hull', hp: 5200, speed: 0, r: 13000, sight: 20000 },
  leg: { name: 'Leg of the walking gun', cls: 'hull', hp: 5000, speed: 0, r: 6500, sight: 120000 },
});
only(WEAPONS, { none: { name: 'None', dmg: 0, every: 1000, range: 1000, vs: { frame: 0, hull: 0, beast: 0, air: 0 }, suppress: 0, weight: 0 } });
only(FITTED, { cart: 'none', nest: 'cannon', wall: 'none', leg: 'mortar' });


export const SKILLS = {
  trooper: { name: 'Brace', lasts: sec(10), wait: sec(30), holds: 2 }, 
  prowler: { name: 'Mark', lasts: sec(8), wait: sec(30), reach: 100000, percent: 120 }, 
  bastion: { name: 'Shelter', lasts: sec(8), wait: sec(35), reach: 22000, through: 40, taken: 30 }, 
  longbow: { name: 'Plant', lasts: sec(3), wait: sec(20), range: 130, every: 67 }, 
  kestrel: { name: 'Lift', lasts: sec(1), wait: sec(40), reach: 90000, away: REDROP_AFTER_RETREAT / 2 }, 
  mauler: { name: 'Stalk', lasts: sec(12), wait: sec(30), seenAt: 14000, percent: 250 }, 
};





export const WAYS = {
  trooper: [{ name: 'Keeper', hp: 115, skill: { lasts: sec(15), holds: 3 } }, { name: 'Gunner', skill: { every: 60 } }],
  prowler: [{ name: 'Pathfinder', speed: 120, skill: { lasts: sec(12), reach: 130000 } }, { name: 'Hunter', skill: { percent: 140 } }],
  bastion: [{ name: 'Gatekeeper', skill: { lasts: sec(11), reach: 32000 } }, { name: 'Breacher', skill: { every: 50, reach: 14000 } }],
  longbow: [{ name: 'Pile driver', skill: { lasts: sec(1), wait: sec(8), taken: 65 } }, { name: 'Siege gun', skill: { range: 160 } }],
  kestrel: [{ name: 'Rescuer', skill: { wait: sec(25), reach: 140000, away: REDROP_AFTER_RETREAT / 4 } }, { name: 'Raider', power: 125, skill: { wait: sec(55) } }],
  mauler: [{ name: 'Deep hunter', skill: { lasts: sec(18), seenAt: 9000 } }, { name: 'Ripper', hp: 115, skill: { percent: 350 } }],
};
const WAY_SKILL = Object.fromEntries(Object.entries(WAYS).map(([c, ways]) => [c, [SKILLS[c], ...ways.map((w) => ({ ...SKILLS[c], ...w.skill }))]]));

export const skillOf = (u) => WAY_SKILL[u.chassis][u.branch || 0];



export const PARTS = {
  engine: { name: 'Second engine', speed: 115, weight: 10 }, barrel: { name: 'Long barrel', reach: 112, weight: 12 }, loader: { name: 'Fast loader', pace: 88, weight: 14 },
  welder: { name: 'Welding arm', mend: 1, weight: 10 }, cells: { name: 'Spare cells', calm: 75, weight: 8 }, guard: { name: 'Back plate', guard: 1, weight: 12 },
  claws: { name: 'Iron claws', power: 115, weight: 10 }, hide: { name: 'Thick hide', hp: 115, weight: 12 },
};
const SHARED = ['engine', 'barrel', 'loader', 'welder', 'cells'];
export const FITS = { trooper: SHARED, prowler: [...SHARED, 'guard'], bastion: [...SHARED, 'guard'], longbow: [...SHARED, 'guard'], kestrel: SHARED, mauler: ['claws', 'hide', 'cells'] };
export const PART_SLOTS = 2;


export const PLAIN = { branch: 0, speed: 100, reach: 100, power: 100, pace: 100, calm: 100, mend: 0, guard: 0 };

export function build({ chassis, plate = 0, way = 0, parts = [] }) {
  const u = { ...PLAIN, branch: way }; let { hp } = CHASSIS[chassis];
  for (const k of [way ? WAYS[chassis][way - 1] : {}, ...parts.map((p) => PARTS[p])]) {
    for (const n of ['speed', 'reach', 'power', 'pace', 'calm']) if (k[n]) u[n] = Math.trunc((u[n] * k[n]) / 100);
    if (k.hp) hp = Math.trunc((hp * k.hp) / 100);
    u.mend += k.mend || 0; u.guard = u.guard || k.guard || 0;
  }
  return { ...u, maxHp: hp + plate };
}

export const COVER_REACH = 11000; 
export const COVER_PERCENT = 45; 
export const FRONT_PERCENT = 70;
export const REAR_PERCENT = 170;

export const START_SQUAD = ['trooper', 'trooper', 'trooper', 'prowler', 'prowler', 'bastion', 'longbow', 'kestrel'];

export const ALLY_SQUADS = [
  ['trooper', 'trooper', 'trooper', 'trooper', 'prowler', 'prowler', 'bastion', 'longbow'],
  ['bastion', 'bastion', 'trooper', 'trooper', 'trooper', 'prowler', 'longbow', 'kestrel'],
  ['mauler', 'mauler', 'mauler', 'trooper', 'trooper', 'prowler', 'kestrel', 'bastion'],
  ['kestrel', 'kestrel', 'prowler', 'prowler', 'prowler', 'trooper', 'trooper', 'mauler'],
];
