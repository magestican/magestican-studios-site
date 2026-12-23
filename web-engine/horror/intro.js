











































export const INTRO = Object.freeze({
  
  
  
  
  wide: 46,        
  skipFade: 0.45,  
  
  maxSeconds: 40,
});










export const INTRO_SHOTS = Object.freeze([
  {
    id: 'title',
    dur: 2.8, fadeIn: 0.9,
    
    cam: { from: [1.2, 2.3, 13.5], to: [0.9, 2.1, 12.2], look: [0.2, 2.9, 0], fov: 50 },
    cues: [
      { at: 0.7, kind: 'caption', text: 'LUNA-9 SMALLHOLDING - THE MOON' },
    ],
  },
  {
    id: 'moonFarm',
    dur: 6.5,
    
    
    cam: { from: [5.5, 0.95, 1.75], to: [4.7, 1.0, 1.65], look: [1.2, 0.95, 1.35], fov: 50 },
    cues: [
      { at: 0.3, kind: 'sfx', effect: 'chickIdle', gain: 0.8 },
      { at: 0.7, kind: 'xander', voxId: 'xi1', dur: 3.14, text: 'Morning, ladies. Eggs by nine.' },
      
      
      { at: 1.4, kind: 'act', act: 'feed' },
      { at: 1.8, kind: 'sfx', effect: 'stepGrain', gain: 0.5, rate: 1.35 },
      { at: 3.6, kind: 'sfx', effect: 'chickIdle', gain: 0.75, rate: 0.96 },
      { at: 4.7, kind: 'xander', voxId: 'xi2', dur: 1.41, text: 'Earth looks good from here.' },
      { at: 5.2, kind: 'act', act: 'feed' },
      { at: 5.6, kind: 'sfx', effect: 'stepGrain', gain: 0.45, rate: 1.28 },
    ],
  },
  {
    id: 'call',
    dur: 12.6,
    
    cam: { from: [3.95, 1.5, 3.5], to: [3.35, 1.5, 3.35], look: [1.4, 1.22, 2.95], fov: 50 },
    cues: [
      { at: 0.2, kind: 'act', act: 'toRadio' },   
      { at: 0.4, kind: 'sfx', effect: 'liftChime', rate: 1.4, gain: 0.8 },
      { at: 1.0, kind: 'sfx', effect: 'liftChime', rate: 1.4, gain: 0.8 },
      { at: 1.2, kind: 'agency', voxId: 'agency1', dur: 2.91, text: 'Agency dispatch calling Luna-9.' },
      { at: 4.6, kind: 'xander', voxId: 'xi3', dur: 1.21, text: 'It is my day off.' },
      { at: 6.25, kind: 'agency', voxId: 'agency2', dur: 4.62, text: 'Hesper-4 has stopped reporting. It is a one man job.' },
      { at: 11.3, kind: 'xander', voxId: 'xi4', dur: 0.98, text: 'Of course it is.' },
    ],
  },
  {
    id: 'ship',
    dur: 4.0,
    
    cam: { from: [1.4, 0.9, 6.2], to: [2.2, 1.0, 7.6], look: [-2.9, 2.3, -2.6], lookTo: [-3.0, 7.0, -2.6], fov: 60 },
    cues: [
      { at: 0.0, kind: 'act', act: 'walk' },        
      { at: 0.85, kind: 'act', act: 'board' },
      { at: 0.9, kind: 'sfx', effect: 'liftLoop', gain: 0.34, rate: 0.6 },
      { at: 1.1, kind: 'act', act: 'ignite' },
      { at: 1.2, kind: 'sfx', effect: 'hiss' },
      { at: 1.3, kind: 'sfx', effect: 'settle', rate: 0.6, gain: 0.6 },
      { at: 2.0, kind: 'sfx', effect: 'liftLoop', gain: 0.3, rate: 0.75 },
    ],
  },
  {
    id: 'transit',
    dur: 6.0,
    cam: { from: [0, 0.4, 10], to: [1.8, 0.7, 7.6], look: [-0.6, 0.8, 0], fov: 55, wide: 58 },
    cues: [
      { at: 0.3, kind: 'sfx', effect: 'blip' },
      { at: 0.6, kind: 'xander', voxId: 'xi5', dur: 2.61, text: 'Hesper-4 control, requesting approach.' },
      { at: 3.5, kind: 'sfx', effect: 'static' },
      { at: 4.0, kind: 'sfx', effect: 'blip' },
      
      { at: 4.2, kind: 'xander', voxId: 'xi6', dur: 0.59, text: 'Anyone.' },
      { at: 5.3, kind: 'sfx', effect: 'static' },
      { at: 5.5, kind: 'caption', text: 'Nobody answered.' },
    ],
  },
  {
    id: 'crash',
    dur: 3.2, fadeOut: 0.5,
    
    
    cam: { from: [-3.4, 1.5, 11], to: [-2.6, 1.4, 10], look: [11, 11, -8], lookTo: [1, 1, -1.2], fov: 48 },
    cues: [
      { at: 0.1, kind: 'sfx', effect: 'liftChime', rate: 2.1, gain: 1.0 },
      { at: 0.5, kind: 'sfx', effect: 'liftChime', rate: 2.1, gain: 1.0 },
      { at: 0.6, kind: 'act', act: 'shake' },
      { at: 0.9, kind: 'sfx', effect: 'liftChime', rate: 2.1, gain: 1.0 },
      { at: 1.2, kind: 'sfx', effect: 'hiss' },
      { at: 1.5, kind: 'sfx', effect: 'liftLoop', rate: 0.45, gain: 0.36 },
      { at: 2.1, kind: 'sfx', effect: 'liftLoop', rate: 0.6, gain: 0.32 },
      { at: 2.7, kind: 'act', act: 'impact' },      
    ],
  },
  {
    id: 'wreck',
    dur: 4.8, fadeIn: 0.9, fadeOut: 0.8,
    cam: { from: [4.9, 1.7, 6.6], to: [3.9, 1.45, 5.2], look: [1.5, 0.85, 0.2], fov: 54 },
    cues: [
      { at: 0.3, kind: 'sfx', effect: 'spark', gain: 0.8 },
      { at: 0.6, kind: 'sfx', effect: 'creak', gain: 0.8, rate: 0.85 },
      { at: 0.8, kind: 'act', act: 'rise' },        
      { at: 1.4, kind: 'xander', voxId: 'xi7', dur: 2.11, text: 'Venus. Wonderful.' },
      { at: 1.8, kind: 'act', act: 'step' },        
      { at: 3.2, kind: 'sfx', effect: 'spark', gain: 0.6 },
      { at: 4.0, kind: 'caption', text: 'HESPER-4 STOCK STATION - VENUS' },
    ],
  },
]);

export function introLength() {
  return INTRO_SHOTS.reduce((a, s) => a + s.dur, 0);
}

export function createIntro() {
  return {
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
  const shot = INTRO_SHOTS[n.shot];
  while (n.fired < shot.cues.length && shot.cues[n.fired].at <= n.tShot) {
    events.push({ ...shot.cues[n.fired], shotId: shot.id });
    n.fired += 1;
  }
  if (n.tShot >= shot.dur) {
    if (n.shot + 1 >= INTRO_SHOTS.length) n.done = true;
    else {
      n.shot += 1;
      
      
      n.tShot -= shot.dur;
      n.fired = 0;
      events.push({ kind: 'shotStart', shotId: INTRO_SHOTS[n.shot].id });
    }
  }
  return { state: n, events };
}






export function introFade(state) {
  if (state.done) return 1;
  if (state.leaving >= 0) return Math.max(state.fadeAtSkip || 0, Math.min(1, state.leaving / INTRO.skipFade));
  const shot = INTRO_SHOTS[state.shot];
  const in_ = shot.fadeIn ? Math.min(1, state.tShot / shot.fadeIn) : 1;
  const out = shot.fadeOut ? Math.min(1, (shot.dur - state.tShot) / shot.fadeOut) : 1;
  return 1 - Math.max(0, Math.min(in_, out));
}


export function introFov(fov, aspect, wide = INTRO.wide) {
  const need = 2 * Math.atan(Math.tan((wide * Math.PI) / 360) / Math.max(0.2, aspect)) * (180 / Math.PI);
  return Math.min(100, Math.max(fov, need));
}


export function introCam(state) {
  const shot = INTRO_SHOTS[Math.min(state.shot, INTRO_SHOTS.length - 1)];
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
