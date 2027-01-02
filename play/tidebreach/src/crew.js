

export function createCrew() {
  let box = null; let low = 0; let left = -8;
  return {
    draw(dt, time, now) { ({ box, low, left } = now); },
    
    welds: (v) => (box ? v.set((left + box.min.x) / 2 + 0.6, low + Math.min(6.6, box.max.y * 0.7), 1.5) : v.set(-6, 6, 0)),
  };
}
