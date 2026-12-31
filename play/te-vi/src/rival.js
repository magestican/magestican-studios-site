












export const GLASS_MS = [3200, 4600]; 
export const FIRST_GLASS_MS = 5200;
export const RISE_MS = 420; 
export const YOU_MS = [1300, 2200]; 
export const MATE_MS = 3400; 
export const NOTICE_MS = 120; 

const between = ([a, b], roll) => a + (b - a) * roll;





export function createLooks(start, random = Math.random) {
  const looks = [{ at: 'you', from: start, to: start + YOU_MS[0] }];
  let glasses = 0;
  let mate = false;
  const grow = (until) => {
    while (looks[looks.length - 1].to <= until) {
      const { at, to } = looks[looks.length - 1];
      if (at === 'you' || at === 'mate') {
        looks.push({ at: 'glass', from: to, to: to + (glasses === 0 ? FIRST_GLASS_MS : between(GLASS_MS, random())) });
        glasses += 1;
      } else if (at === 'glass') looks.push({ at: 'rise', from: to, to: to + RISE_MS });
      else if (mate) { mate = false; looks.push({ at: 'mate', from: to, to: to + MATE_MS }); }
      else looks.push({ at: 'you', from: to, to: to + between(YOU_MS, random()) });
    }
  };
  return {
    at(ms) {
      grow(ms);
      return looks.find((l) => ms >= l.from && ms < l.to) ?? looks[0];
    },
    
    until(ms) { grow(ms); return looks.filter((l) => l.from <= ms); },
    
    signNext() { mate = true; },
  };
}


export function sawIt(looks, { from, to }) {
  const inSight = looks
    .filter((l) => l.at === 'you')
    .reduce((ms, l) => ms + Math.max(0, Math.min(l.to, to) - Math.max(l.from, from)), 0);
  return inSight >= NOTICE_MS;
}
