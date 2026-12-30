














const LOOK_MS = 250;
const LOOKS = 24; 
const STILL_LOOKS = 4; 

const quiet = (f) => {
  try {
    f()?.catch?.(() => {});
  } catch {
    
  }
};
const soon = (f, ms) => {
  const id = setTimeout(f, ms);
  id?.unref?.();
  return id;
};







export function createSoundReturn({
  contexts = () => [],
  elements = () => [],
  sleep = false,
  doc = globalThis.document,
  win = globalThis,
  later = soon,
} = {}) {
  const watched = new WeakSet(),
    kicked = new WeakSet();
  let marks = new Map(),
    left = 0,
    waiting = false,
    installed = false;
  const hidden = () => !!doc?.hidden;
  const live = () => contexts().filter((c) => c && c.state !== 'closed');

  
  function watch(ctx) {
    if (!ctx?.addEventListener || watched.has(ctx)) return;
    watched.add(ctx);
    ctx.addEventListener('statechange', () => {
      if (!hidden() && !kicked.has(ctx) && ctx.state !== 'running' && live().includes(ctx)) back();
    });
  }

  
  function sounds(ctx) {
    watch(ctx);
    if (ctx.state !== 'running') {
      marks.set(ctx, { time: ctx.currentTime, still: 0 });
      quiet(() => ctx.resume());
      return false;
    }
    if (typeof ctx.currentTime !== 'number') return true;
    const m = marks.get(ctx);
    if (!m) {
      marks.set(ctx, { time: ctx.currentTime, still: 0 });
      return false;
    }
    if (ctx.currentTime > m.time) return true;
    m.still += 1;
    if (m.still % STILL_LOOKS === 0) {
      kicked.add(ctx);
      const on = () => {
        kicked.delete(ctx);
        quiet(() => ctx.resume());
      };
      try {
        Promise.resolve(ctx.suspend()).then(on, on);
      } catch {
        on();
      }
    }
    return false;
  }

  function look() {
    if (hidden()) return;
    let good = true;
    for (const c of live()) if (!sounds(c)) good = false;
    for (const el of elements())
      if (el?.paused && !el.ended) {
        good = false;
        quiet(() => el.play());
      }
    left -= 1;
    if (good || left <= 0 || waiting) return;
    waiting = true;
    later(() => {
      waiting = false;
      look();
    }, LOOK_MS);
  }

  
  function back() {
    if (hidden()) return;
    marks = new Map();
    left = LOOKS;
    look();
  }

  return {
    back,
    watch,
    
    install() {
      if (installed) return;
      installed = true;
      doc?.addEventListener?.('visibilitychange', () => {
        if (!hidden()) back();
        else if (sleep) for (const c of live()) quiet(() => c.suspend());
      });
      win?.addEventListener?.('pageshow', back);
      win?.addEventListener?.('focus', back);
    },
  };
}
