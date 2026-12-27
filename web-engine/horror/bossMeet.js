







export const MEET = Object.freeze({
  z: 27.3,      
  near: 13,     
  wait: 8,      
  rise: 1.3,    
  rake: 0.7,    
  again: 0.5,   
});


export const MEET_PHASES = Object.freeze(['', 'wait', 'rise', 'rake']);


export const MEET_FOG = Object.freeze({ near: 14, far: 46 });


export const newMeet = (again = false) => ({ phase: 'wait', t: again ? MEET.wait : 0, again: !!again });





export function stepMeet(m, dt, { dist = 99, ammo } = {}) {
  if (!m) return { meet: null, event: null };
  const n = { ...m, t: m.t + dt, ammo };
  if (m.phase === 'wait') {
    const shot = ammo < m.ammo;
    return shot || dist <= MEET.near || n.t >= MEET.wait ? { meet: { ...n, phase: 'rise', t: 0 }, event: 'rise' } : { meet: n, event: null };
  }
  if (n.t < MEET[m.phase] * (m.again ? MEET.again : 1)) return { meet: n, event: null };
  return { meet: m.phase === 'rise' ? { ...n, phase: 'rake', t: 0 } : null, event: null };
}


export const meetMood = (phase) => (phase === 'rise' ? 'back' : 'gather');


export const meetKey = (m) => (m.phase === 'wait' ? 0.3 : m.phase === 'rake' ? 1 : Math.min(1, 0.3 + (m.t ?? 1) * 3));

export const meetSeen = (m) => !!m && m.phase !== 'wait';


export function hoofFalls(from, to, beats) {
  const far = (((to - from) % 1) + 1) % 1;
  if (!far || far > 0.5) return [];   
  return Object.keys(beats).filter((k) => { const d = (((beats[k] - from) % 1) + 1) % 1; return d > 0 && d <= far; });
}
