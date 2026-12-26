





const RISE = 5.5, SET = 20, TWILIGHT = 1.5; 

export const dark = (hour) => 1 - Math.max(0, Math.min(1, (hour - RISE) / TWILIGHT, (SET - hour) / TWILIGHT));

export const nightOf = (c) => (c.hour === undefined ? 0 : dark(c.hour));

export const walkersOf = (c) => Math.floor(nightOf(c) * Math.min(14, c.ants.length * 0.2));
