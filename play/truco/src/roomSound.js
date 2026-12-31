




export const RAIN_S = 45;
export const LEVEL = Object.freeze({ rain: 0.5, bus: 0.5 }); 
export const FILES = Object.freeze({ rain: 'rain.m4a', bus: Object.freeze(['bus.m4a', 'bus_2.wav']) });





export function createRoomSound({ play, stop, preload, on, still = () => false, base, doc = globalThis.document, win = globalThis }) {
  const at = (f) => new URL(f, base).href;
  const rain = at(FILES.rain);
  const buses = FILES.bus.map(at);
  let started = false;
  let raining = false;
  let take = -1;
  const noBus = () => { for (const b of buses) stop(b); };
  
  function settle() {
    const may = started && !doc?.hidden && on();
    if (may && !raining) raining = play(rain, LEVEL.rain, 1, { loop: RAIN_S }) !== false;
    else if (!may && raining) { raining = false; stop(rain); noBus(); }
  }
  doc?.addEventListener?.('visibilitychange', settle);
  for (const e of ['storage', 'pageshow']) win?.addEventListener?.(e, settle); 
  return {
    
    start() {
      if (started) return;
      started = true;
      preload([rain, ...buses]);
      settle();
    },
    
    bus() {
      settle();
      if (!raining || still()) return;
      take = (take + 1) % buses.length;
      play(buses[take], LEVEL.bus);
    },
    
    hush: noBus,
  };
}
