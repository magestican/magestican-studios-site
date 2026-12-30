











import { isFinalDeck } from './acts.js';

export const ENDING = Object.freeze({
  music: 'endingCue.m4a',   
  paAfter: 3,               
  pa: 'pa15',               
  ride: 3.6,                
  rideFade: 0.9,            
  black: 1.5,               
  skipBlack: 0.25,          
  stare: 0.12,              
});


export const ENDING_WALK = Object.freeze({ from: [-1.55, -2.45], to: [0.9, 1.5], speed: 1.05 });   

export const ENDING_SHOTS = Object.freeze([
  {
    id: 'leave', as: 'transit',
    dur: 9.4, fadeIn: 1.2,
    cam: { from: [1.8, 0.7, 7.6], to: [0, 0.4, 10], look: [-0.6, 0.8, 0], fov: 55, wide: 58 },
    cues: [
      { at: 0.0, kind: 'sfx', effect: 'cabin', gain: 0.4 },
      { at: 0.8, kind: 'caption', text: 'THE LAST SHUTTLE OUT OF HESPER-4' },
      { at: 3.6, kind: 'sfx', effect: 'lineOpen', gain: 0.3 },
      { at: 3.8, kind: 'agency', voxId: 'agency1', dur: 2.91, text: 'Agency dispatch calling Luna-9.' },
      { at: 7.4, kind: 'xander', voxId: 'xi3', dur: 1.25, text: "It's my day off." },
      { at: 8.75, kind: 'sfx', effect: 'lineDrop', gain: 0.7 },
    ],
  },
  {
    id: 'home', as: 'title',
    dur: 5.6,
    cam: { from: [1.2, 2.3, 13.5], to: [0.9, 2.1, 12.2], look: [0.2, 2.9, 0], fov: 50 },
    cues: [
      { at: 0.0, kind: 'sfx', effect: 'farmBed', gain: 0.34 },
      { at: 0.5, kind: 'caption', text: 'LUNA-9 SMALLHOLDING - THE MOON' },
    ],
  },
  {
    id: 'pen', as: 'moonFarm',
    dur: 9.4,
    cam: { from: [5.5, 0.95, 1.75], to: [4.7, 1.0, 1.65], look: [1.2, 0.95, 1.35], fov: 50 },
    cues: [
      { at: 0.1, kind: 'sfx', effect: 'hens', gain: 0.6 },
      { at: 1.5, kind: 'xander', voxId: 'xi1', dur: 2.55, text: 'Morning, ladies. Eggs by nine.' },
      { at: 5.6, kind: 'act', act: 'stare' },   
    ],
  },
  {
    id: 'after', as: 'moonFarm', dark: true,
    dur: 7,
    cam: { from: [4.7, 1.0, 1.65], to: [4.7, 1.0, 1.65], look: [1.2, 0.95, 1.35], fov: 50 },
    cues: [
      { at: 1.3, kind: 'sfx', effect: 'lineOpen', gain: 0.3 },
      { at: 1.5, kind: 'agency', voxId: 'agency3', dur: 4.5, text: 'Agency dispatch calling all farms. Your new feed is on its way.' },
      { at: 6.1, kind: 'act', act: 'hangUp' },
      { at: 6.1, kind: 'sfx', effect: 'lineDrop', gain: 0.7 },
    ],
  },
]);


export const endingStart = (id) => {
  const i = ENDING_SHOTS.findIndex((s) => s.id === id);
  return ENDING_SHOTS.slice(0, i).reduce((t, s) => t + s.dur, 0);
};


export const goesHome = (level, fight) => isFinalDeck(level) && !!(fight && fight.dead);


export const ridesHome = (level, to) => isFinalDeck(level) && to === level;


export const createRideHome = () => ({ t: ENDING.ride, dark: 0, over: false });
export function stepRideHome(r, dt) {
  const t = Math.max(0, r.t - dt);
  return { t, dark: Math.min(1, Math.max(0, 1 - t / ENDING.rideFade)), over: t <= 0 };
}


export function walkHome(t) {
  const { from, to, speed } = ENDING_WALK;
  const far = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const u = Math.min(1, Math.max(0, (t * speed) / far));
  return { x: from[0] + (to[0] - from[0]) * u, z: from[1] + (to[1] - from[1]) * u };
}


export function stareAt(t) {
  const { at } = ENDING_SHOTS.find((s) => s.id === 'pen').cues.find((c) => c.act === 'stare');
  return Math.min(1, Math.max(0, (t - at) / ENDING.stare));
}



const LEAVES = ['Escape', 'Enter', 'NumpadEnter'];
export const leavesEnding = (code) => LEAVES.includes(code);
