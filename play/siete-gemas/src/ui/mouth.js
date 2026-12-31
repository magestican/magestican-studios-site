

export function mouth({ load, play, under }) {
  let now = null; 
  function finish(me, whole) { if (now !== me) return; now = null; if (me.cut) { if (!whole) me.cut(); under(false); } me.end(whole); }
  return {
    
    speak(id) {
      if (now) finish(now, false);
      return new Promise(end => {
        const me = now = { id, cut: null, end };
        load(id).then(tape => { if (now !== me) return; if (!tape) return finish(me, false); under(true); me.cut = play(tape, id, () => finish(me, true)); });
      });
    },
    still() { if (now) finish(now, false); },
    busy: () => !!now,
  };
}
