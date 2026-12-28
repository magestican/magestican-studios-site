

export const WHO =  (['woman', 'man']);

const [W, H] = [128, 320];
const FEET = [64, H - 4];
const BREATH = 3; 





export function createPick(host, { now, onPick }) {
  const cards = [...host.querySelectorAll('[data-who]')];
  
  let book = null;
  
  let strips = {};
  let chosen = now;
  const mark = () => {
    for (const c of cards) {
      c.setAttribute('aria-checked', String(c.dataset.who === chosen));
      c.tabIndex = c.dataset.who === chosen ? 0 : -1;
    }
  };
  const draw = ( card,  at) => {
    const strip = strips[card.dataset.who];
    if (!strip) return;
    const frames = book[`jo-${card.dataset.who}`].clips.idle;
    const [x, y, w, h, ox, oy] = frames[Math.floor(at * frames.length) % frames.length];
    const g = card.querySelector('canvas').getContext('2d');
    g.clearRect(0, 0, W, H);
    g.drawImage(strip, x, y, w, h, FEET[0] + ox, FEET[1] - oy - h, w, h);
  };
  const choose = ( who) => {
    if (who === chosen) return;
    chosen = who;
    mark();
    onPick(who);
  };
  for (const c of cards) {
    Object.assign(c.querySelector('canvas'), { width: W, height: H });
    c.addEventListener('click', () => choose(c.dataset.who));
  }
  mark();
  return {
    
    show(heroes, images) {
      book = heroes;
      strips = images;
      for (const c of cards) draw(c, 0);
    },
    
    tick(t) {
      for (const c of cards) if (c.dataset.who === chosen) draw(c, (t % BREATH) / BREATH);
    },
    
    key(code) {
      const i = ['ArrowLeft', 'ArrowRight'].indexOf(code);
      if (i < 0) return false;
      const had = cards.some((c) => c === globalThis.document?.activeElement);
      choose(WHO[i]);
      if (had) cards[i].focus();
      return true;
    },
  };
}
