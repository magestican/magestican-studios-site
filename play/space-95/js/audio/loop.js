

const GLIDE = 0.12; 
const FADE = 0.05; 





export function createLoop(ctx, out, takes) {
  
  let voice = null;
  let starts = 0;
  function stop() {
    if (!voice) return;
    const { src, g } = voice;
    voice = null;
    g.gain.cancelScheduledValues(ctx.currentTime);
    g.gain.setTargetAtTime(0, ctx.currentTime, FADE);
    src.stop(ctx.currentTime + FADE * 6);
  }
  return {
    
    set(gain) {
      if (!(gain > 0)) return stop();
      if (!voice) {
        const list = takes();
        if (!list?.length || ctx.state !== 'running') return;
        const src = ctx.createBufferSource();
        src.buffer = list[starts++ % list.length];
        src.loop = true;
        const g = ctx.createGain();
        g.gain.value = 0;
        src.connect(g).connect(out);
        src.start();
        voice = { src, g, at: 0 };
      }
      if (Math.abs(gain - voice.at) < 0.005) return;
      voice.at = gain;
      voice.g.gain.setTargetAtTime(gain, ctx.currentTime, GLIDE);
    },
    stop,
  };
}
