

export const TICKS = 20;
export const sec = (s) => Math.round(s * TICKS);

export const FIELD_W = 420000;
export const FIELD_H = 640000;

export const BATTLE_TICKS = sec(8 * 60);
export const LANDING_CLOSES = BATTLE_TICKS - sec(90); 
export const LANDING_R = 42000;
export const FORWARD_DROP = 135000; 
export const DAMAGE_PERCENT = 36; 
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


export const CLASSES = ['frame', 'hull', 'air'];


export const CHASSIS = {
  trooper: { name: 'Trooper', family: 'infantry', cls: 'frame', hp: 460, speed: 560, r: 3600, sight: 105000, carry: 40, usesCover: true },
  prowler: { name: 'Prowler', family: 'mobile', cls: 'hull', hp: 580, speed: 1150, r: 5000, sight: 135000, carry: 55 },
  bastion: { name: 'Bastion', family: 'mobile', cls: 'hull', hp: 1500, speed: 520, r: 7200, sight: 105000, carry: 110 },
  longbow: { name: 'Longbow', family: 'mobile', cls: 'hull', hp: 620, speed: 430, r: 6400, sight: 95000, carry: 95 },
  kestrel: { name: 'Kestrel', family: 'aviation', cls: 'air', hp: 430, speed: 1500, r: 5400, sight: 140000, carry: 50, flies: true },
  mauler: { name: 'Mauler', family: 'organic', cls: 'frame', hp: 1080, speed: 980, r: 5600, sight: 95000, carry: 45 },
};


export const WEAPONS = {
  carbine: { name: 'Carbine', dmg: 13, every: 9, range: 68000, vs: { frame: 100, hull: 35, air: 90 }, suppress: 35, weight: 12 },
  repeater: { name: 'Repeater', dmg: 10, every: 4, range: 76000, vs: { frame: 110, hull: 30, air: 120 }, suppress: 75, weight: 30 },
  cannon: { name: 'Cannon', dmg: 95, every: 44, range: 88000, vs: { frame: 60, hull: 125, air: 0 }, suppress: 180, splash: 9000, weight: 60 },
  lance: { name: 'Lance rocket', dmg: 66, every: 56, range: 92000, vs: { frame: 35, hull: 150, air: 130 }, suppress: 60, weight: 32 },
  mortar: { name: 'Siege mortar', dmg: 105, every: 96, range: 165000, minRange: 45000, vs: { frame: 130, hull: 75, air: 0 }, suppress: 420, splash: 17000, weight: 70 },
  claws: { name: 'Claws', dmg: 62, every: 16, range: 11000, vs: { frame: 130, hull: 80, air: 0 }, suppress: 120, weight: 0 },
};

export const FITTED = { trooper: 'carbine', prowler: 'repeater', bastion: 'cannon', longbow: 'mortar', kestrel: 'lance', mauler: 'claws' };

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
