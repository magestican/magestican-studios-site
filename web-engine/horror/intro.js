











































export const INTRO = Object.freeze({
  
  
  
  
  wide: 46,        
  skipFade: 0.45,  
  
  maxSeconds: 40,
});






export const FEED_THROWS = Object.freeze([0.98, 4.76, 8.7]);
export const INTRO_ACTING = Object.freeze({ callAt: 1.0, riseAt: 0.35 });

export const callClock = (t) => (t < 2 * INTRO_ACTING.callAt ? (t * t) / (4 * INTRO_ACTING.callAt) : t - INTRO_ACTING.callAt);
const TITLE_SECONDS = 2.4;
const at2 = (film) => +(film - TITLE_SECONDS).toFixed(2);   










export const INTRO_SHOTS = Object.freeze([
  {
    id: 'title',
    dur: TITLE_SECONDS, fadeIn: 0.9,
    
    cam: { from: [1.2, 2.3, 13.5], to: [0.9, 2.1, 12.2], look: [0.2, 2.9, 0], fov: 50 },
    cues: [
      { at: 0.3, kind: 'sfx', effect: 'farmBed', gain: 0.34 },   
      { at: 0.45, kind: 'caption', text: 'LUNA-9 SMALLHOLDING - THE MOON' },
      { at: FEED_THROWS[0], kind: 'sfx', effect: 'feed', gain: 0.3 },   
    ],
  },
  {
    id: 'moonFarm',
    dur: 6.8,
    
    
    cam: { from: [5.5, 0.95, 1.75], to: [4.7, 1.0, 1.65], look: [1.2, 0.95, 1.35], fov: 50 },
    cues: [
      { at: 0.1, kind: 'sfx', effect: 'hens', gain: 0.6 },
      { at: 0.25, kind: 'xander', voxId: 'xi1', dur: 2.55, text: 'Morning, ladies. Eggs by nine.' },
      
      
      { at: at2(FEED_THROWS[1]), kind: 'sfx', effect: 'feed', gain: 0.5 },
      { at: 2.75, kind: 'sfx', effect: 'hensAgain', gain: 0.6 },   
      { at: 3.25, kind: 'xander', voxId: 'xi2', dur: 3.23, text: "You can't smell Earth from here. That's why I like it." },
      { at: at2(FEED_THROWS[2]), kind: 'sfx', effect: 'feed', gain: 0.45 },
      { at: 6.35, kind: 'sfx', effect: 'phone', gain: 0.8 },   
    ],
  },
  {
    id: 'call',
    dur: 13.1,
    
    
    
    cam: { from: [3.95, 1.5, 3.5], to: [3.35, 1.5, 3.35], look: [1.4, 1.08, 2.95], fov: 50, wide: 43 },   
    cues: [
      { at: 0.55, kind: 'sfx', effect: 'lineOpen', gain: 0.3 },   
      { at: 0.7, kind: 'agency', voxId: 'agency1', dur: 2.91, text: 'Agency dispatch calling Luna-9.' },
      { at: 4.1, kind: 'xander', voxId: 'xi3', dur: 1.25, text: "It's my day off." },
      { at: 5.75, kind: 'agency', voxId: 'agency2', dur: 4.61, text: 'Hesper-4 has stopped reporting. It is a one man job.' },
      { at: 10.45, kind: 'sfx', effect: 'lineDrop', gain: 0.7 },
      { at: 10.8, kind: 'xander', voxId: 'xi4', dur: 1.98, text: "It's always a one man job." },
    ],
  },
  {
    id: 'ship',
    dur: 3.4,
    
    cam: { from: [1.4, 0.9, 6.2], to: [2.2, 1.0, 7.6], look: [-2.9, 2.3, -2.6], lookTo: [-3.0, 7.0, -2.6], fov: 60 },
    cues: [
      { at: 0.0, kind: 'act', act: 'walk' },        
      { at: 0.85, kind: 'act', act: 'board' },
      { at: 0.85, kind: 'sfx', effect: 'liftoff', gain: 0.9 },   
      { at: 1.1, kind: 'act', act: 'ignite' },
    ],
  },
  {
    id: 'transit',
    dur: 6.5,
    cam: { from: [0, 0.4, 10], to: [1.8, 0.7, 7.6], look: [-0.6, 0.8, 0], fov: 55, wide: 58 },
    cues: [
      { at: 0.0, kind: 'sfx', effect: 'cabin', gain: 0.4 },
      { at: 0.25, kind: 'sfx', effect: 'hail', gain: 0.6 },
      { at: 0.5, kind: 'xander', voxId: 'xi5', dur: 3.43, text: 'Hesper-4, this is Xander. Open up.' },
      { at: 3.8, kind: 'sfx', effect: 'deadAir', gain: 0.6 },
      { at: 4.05, kind: 'sfx', effect: 'hail', gain: 0.6 },
      
      { at: 4.35, kind: 'xander', voxId: 'xi6', dur: 1.05, text: 'Is anybody there?' },
      { at: 5.45, kind: 'sfx', effect: 'deadAir', gain: 0.75 },
      
    ],
  },
  {
    id: 'crash',
    dur: 3.2, fadeOut: 0.09,
    
    
    cam: { from: [-3.4, 1.5, 11], to: [-2.6, 1.4, 10], look: [11, 11, -8], lookTo: [1, 1, -1.2], fov: 48 },
    cues: [
      { at: 0.0, kind: 'sfx', effect: 'fall', gain: 0.8 },   
      { at: 0.6, kind: 'act', act: 'shake' },
      { at: 2.7, kind: 'act', act: 'impact' },      
      { at: 2.7, kind: 'sfx', effect: 'impact', gain: 1.1 },   
    ],
  },
  {
    id: 'wreck',
    dur: 4.5, fadeIn: 0.9, fadeOut: 0.8,
    cam: { from: [4.9, 1.7, 6.6], to: [3.9, 1.45, 5.2], look: [1.5, 0.85, 0.2], fov: 54 },
    cues: [
      { at: 0.0, kind: 'sfx', effect: 'wreck', gain: 0.8 },   
      
      { at: 0.0, kind: 'caption', text: 'HESPER-4 STOCK STATION - VENUS' },
      { at: 1.1, kind: 'xander', voxId: 'xi7', dur: 2.91, text: "I'm back on Venus. I've parked worse." },
    ],
  },
]);

export function introLength() {
  return INTRO_SHOTS.reduce((a, s) => a + s.dur, 0);
}



const filmOf = (state) => state.shots || INTRO_SHOTS;

export const shotOf = (state) => filmOf(state)[Math.min(state.shot, filmOf(state).length - 1)];

export function createIntro(shots = null) {
  return {
    ...(shots ? { shots } : {}),
    shot: 0,       
    tShot: 0,      
    t: 0,          
    fired: 0,      
    leaving: -1,   
    
    
    
    
    
    fadeAtSkip: 0,
    done: false,
  };
}






export function stepIntro(state, dt, skipPressed = false) {
  if (state.done) return { state, events: [] };
  const n = { ...state };
  const events = [];

  if (skipPressed && n.leaving < 0) { n.fadeAtSkip = introFade(state); n.leaving = 0; }
  if (n.leaving >= 0) {
    n.leaving += dt;
    if (n.leaving >= INTRO.skipFade) n.done = true;
    return { state: n, events };
  }

  n.t += dt;
  n.tShot += dt;
  const film = filmOf(n); const shot = film[n.shot];
  while (n.fired < shot.cues.length && shot.cues[n.fired].at <= n.tShot) {
    events.push({ ...shot.cues[n.fired], shotId: shot.id });
    n.fired += 1;
  }
  if (n.tShot >= shot.dur) {
    if (n.shot + 1 >= film.length) n.done = true;
    else {
      n.shot += 1;
      
      
      n.tShot -= shot.dur;
      n.fired = 0;
      events.push({ kind: 'shotStart', shotId: film[n.shot].id });
    }
  }
  return { state: n, events };
}






export function introFade(state) {
  if (state.done) return 1;
  if (state.leaving >= 0) return Math.max(state.fadeAtSkip || 0, Math.min(1, state.leaving / INTRO.skipFade));
  const shot = shotOf(state);
  if (shot.dark) return 1;   
  const in_ = shot.fadeIn ? Math.min(1, state.tShot / shot.fadeIn) : 1;
  const out = shot.fadeOut ? Math.min(1, (shot.dur - state.tShot) / shot.fadeOut) : 1;
  return 1 - Math.max(0, Math.min(in_, out));
}


export function introFov(fov, aspect, wide = INTRO.wide) {
  const need = 2 * Math.atan(Math.tan((wide * Math.PI) / 360) / Math.max(0.2, aspect)) * (180 / Math.PI);
  return Math.min(100, Math.max(fov, need));
}


export function introCam(state) {
  const shot = shotOf(state);
  const k = Math.min(1, shot.dur > 0 ? state.tShot / shot.dur : 1);
  
  const e = k * k * (3 - 2 * k);
  const lerp3 = (a, b) => a.map((v, i) => v + (b[i] - v) * e);
  return {
    eye: lerp3(shot.cam.from, shot.cam.to),
    look: shot.cam.lookTo ? lerp3(shot.cam.look, shot.cam.lookTo) : shot.cam.look.slice(),
    fov: shot.cam.fov,
    wide: shot.cam.wide || INTRO.wide,
    shotId: shot.id,
  };
}
