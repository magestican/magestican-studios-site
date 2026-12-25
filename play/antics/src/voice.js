






const FADE = 0.12; 



export function createVoice({ context, load, duck, first, has = () => true }) {
  let ctx = null, awake = false, wanted = null, state = 'off', on = null, kept = null; 
  const fetched = (id) => {
    if (kept?.id === id) return kept.sound;
    const mine = kept = { id, sound: load(id).then((b) => ctx.decodeAudioData(b)) };
    mine.sound.catch(() => { if (kept === mine) kept = null; }); 
    return mine.sound;
  };
  
  function hush(atOnce) {
    if (!on) return false;
    const { src, gain } = on;
    on = null; duck(false);
    if (atOnce) gain.disconnect(); 
    else gain.gain.setTargetAtTime(0, ctx.currentTime, FADE / 4);
    src.stop(ctx.currentTime + FADE);
    return true;
  }
  return {
    wake() {
      awake = true;
      if (!ctx && (ctx = context()) && first && has(first)) fetched(first);
    },
    rest() { awake = false; wanted = null; state = 'off'; hush(true); },
    
    async say(id) {
      const me = wanted = id && awake && ctx && has(id) ? { id } : null, cut = hush(false);
      state = me ? 'loading' : 'off';
      if (!me) return;
      let buffer = null;
      try { buffer = await fetched(id); } catch {  }
      if (wanted !== me) return;
      if (!buffer || ctx.state === 'interrupted') { state = 'off'; return; } 
      const src = ctx.createBufferSource(), gain = ctx.createGain(), mine = on = { src, gain };
      src.buffer = buffer; src.connect(gain); gain.connect(ctx.destination);
      src.onended = () => { if (on === mine) { on = null; state = 'done'; duck(false); } };
      src.start(ctx.currentTime + (cut ? FADE : 0));
      state = 'on'; duck(true);
    },
    
    state: () => state,
  };
}
