

export const LIMIT = 1500;

export function mouth({ load, play, under, lag = () => 0, later = setTimeout }) {
  let now = null; 
  function finish(me, whole) { if (now !== me) return; now = null; me.words(); if (me.cut) { if (!whole) me.cut(); under(false); } me.end(whole); }
  return {
    
    speak(id, show = () => {}) {
      if (now) finish(now, false);
      return new Promise(end => {
        let up = false; const words = () => { if (!up) { up = true; show(); } }, me = now = { id, cut: null, end, words };
        later(words, LIMIT);
        load(id).then(tape => { if (now !== me) return; if (!tape) return finish(me, false); under(true); me.cut = play(tape, id, () => finish(me, true)); const ms = lag(); if (ms > 0) later(words, ms); else words(); });
      });
    },
    still() { if (now) finish(now, false); },
    busy: () => !!now,
  };
}

export function lead(data, rate, from = .01) { const i = data.findIndex(v => Math.abs(v) > from); return Math.max(0, i / rate - .015); }
