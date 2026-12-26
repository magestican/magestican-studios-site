















export const SFX_TAKES = Object.freeze({
  paint: 3, rub: 2, bell: 1, slurp: 3, gurgle: 2, hiccup: 1, out: 1, win: 1,
  smudgieAppear: 1, blot: 2, smudgiePop: 2, page: 1, whoosh: 2,
});


export const MENU_CUES = Object.freeze(['tap', 'start', 'back', 'toggle']);


export const MUSIC_TRACKS = Object.freeze(['menu', 'draw', 'slurp']);





export const CUE_GAP_MS = Object.freeze({
  paint: 150, rub: 150, slurp: 240, gurgle: 500, hiccup: 300, out: 250, blot: 300, smudgieAppear: 400,
});



export function trackFor({ mode = 'title', phase = null, results = false } = {}) {
  if (results || mode === 'title' || mode === 'results') return 'menu';
  if (mode === 'quiet' || mode === 'tug') return 'draw';
  if (phase === 'draw') return 'draw';
  return 'slurp';
}






export function cueFor(e, me = 0) {
  switch (e?.type) {
    case 'stroke': return e.seat === me ? 'paint' : null;
    case 'rub': return e.seat === me ? 'rub' : null;
    case 'bell': return 'bell';
    case 'slurp': return e.seat === me && e.total > 0 ? 'slurp' : null;
    
    
    
    case 'gulp': return null;
    case 'hiccup': return e.seat === me ? 'hiccup' : 'gurgle';
    case 'out': return 'out';
    case 'done': return 'win';
    
    case 'spawn': return e.seat === undefined || e.seat === me ? 'smudgieAppear' : null;
    case 'blot': return e.seat === undefined || e.seat === me ? 'blot' : null;
    
    case 'smpop': return e.seat === undefined || e.seat === me ? (e.fly ? 'whoosh' : 'smudgiePop') : null;
    default: return null;
  }
}


const TUG_CUES = Object.freeze({ ink: 'paint', gulp: 'slurp', hiccup: 'hiccup', slip: 'whoosh', poke: 'gurgle', creep: 'smudgieAppear',
  queasy: 'gurgle', calm: 'blot', letter: 'smudgiePop' }); 
export function tugCue(e) {
  return TUG_CUES[e?.type] ?? null;
}





export const CUE_FILE = Object.freeze({ gulp: 'slurp' });


export function createCueGate(gaps = CUE_GAP_MS) {
  const last = new Map();
  return function gate(cue, now) {
    if (!cue) return false;
    const gap = gaps[cue] ?? 0;
    const t = last.get(cue);
    if (t !== undefined && now - t < gap) return false;
    last.set(cue, now);
    return true;
  };
}


export function followSound(music, soundOn) {
  if (!music) return false;
  if (music.isOn() !== !!soundOn) music.setOn(!!soundOn);
  return music.isOn();
}
