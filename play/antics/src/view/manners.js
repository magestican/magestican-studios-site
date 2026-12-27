





import { OUT } from './legs.js';

const wave = (t, k, s, amp) => Math.sin(t * k + s) * amp;
export const HOW = {
  serve: ({ t, s, y, n }) => ({ turn: y * 0.8, nod: n + 0.12 + wave(t, 5, s, 0.05), rear: 0.17, reach: 0.75, grip: 1, narrow: 0.75, dip: [0.1 + wave(t, 9, s, 0.2), 0.1 + wave(t, 8, s + 1, 0.2)] }), 
  eat: ({ t, s }) => ({ turn: wave(t, 1.3, s, 0.12), nod: -0.12 + wave(t, 8, s, 0.09), rear: 0.3, reach: 1, grip: 1, narrow: 0.35, dip: [0.15 + wave(t, 2.3, s, 0.2), 0.15 + wave(t, 2.9, s, 0.2)] }), 
  sip: ({ t, s, y, n }) => ({ turn: y + wave(t, 0.9, s, 0.3), nod: Math.min(n, -0.45) + wave(t, 4, s, 0.04), rear: -0.1, narrow: 0.95, dip: [0.45 + wave(t, 11, s, 0.3), 0.45 - wave(t, 11, s, 0.3)] }), 
  rinse: ({ t, s, y }) => ({ turn: y + wave(t, 1.7, s, 0.45), nod: -0.35 + wave(t, 5, s, 0.22), rear: -0.05, reach: 0.4, grip: 1, narrow: 0.3, dip: [0, 0] }), 
  weed: ({ t, s, done }) => { const pull = Math.max(0, Math.sin(t * 4.2 + s)); return { turn: wave(t, 2.1, s, 0.12), nod: -0.5 + pull * 0.3, rear: -0.12 + pull * 0.24 + done * 0.05, narrow: 0.2, dip: [-0.1, -0.1], quick: 16 }; }, 
  sort: ({ t, s }) => ({ turn: wave(t, 2.6, s, 0.5), nod: -0.05 + wave(t, 5.2, s, 0.14), rear: 0.12, reach: 1, grip: 1, narrow: 0.8, dip: [0.3, 0.3] }), 
  heave: ({ t, s, y, done }) => ({ turn: y, nod: -0.5 + done * 0.4, rear: -0.14 + done * 0.24 + wave(t, 13, s, 0.02), narrow: 0.6, dip: [0.1, 0.1], quick: 12 }), 
  free: ({ t, s }) => { const dig = Math.sin(t * 7 + s); return { turn: wave(t, 2.3, s, 0.35), nod: -0.35 + dig * 0.25, rear: -0.08 + dig * 0.08, reach: 0.8, grip: 0.5 + dig * 0.5, narrow: 0.5, dip: [0, 0], quick: 14 }; }, 
  sniff: ({ t, s }) => ({ turn: wave(t, 1.6, s, 0.4), nod: 0.32, rear: 0.24, narrow: 0, dip: [-0.25 + wave(t, 5, s, 0.4), -0.25 + wave(t, 5, s + 2.4, 0.4)] }), 
};


export const standing = (feet, rear) => { const y = OUT * Math.tan(rear); return [feet[0], feet[1] - y, feet[2], feet[3] + y]; };

export const leftOf = (act) => { const done = 1 - act.t / act.span; return done < 0.2 ? 1 : Math.max(0, 1 - Math.floor(((done - 0.2) / 0.75) * 6) / 6); };
