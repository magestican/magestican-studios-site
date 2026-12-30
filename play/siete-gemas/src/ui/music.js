

export const FADE = 2.4, UNDER = .5;
const SOON = .12, SLOW = .5;

export function jukebox({ ctx, out, songs, deck, url, later = setTimeout, never = clearTimeout }) {
  const bed = ctx.createGain(), left = {}; bed.connect(out);
  const decks = [0, 1].map(() => { const d = deck(), g = ctx.createGain(); g.gain.value = 0; d.loop = true; ctx.createMediaElementSource(d).connect(g); g.connect(bed); return { d, g, name: null, timer: null }; });
  let want = null, now = null, resting = false;
  const to = (g, v, k) => { g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(v, ctx.currentTime, k); };
  const go = k => { k.d.play()?.catch(() => {}); }; 
  const calm = k => { never(k.timer); k.timer = null; };
  const leave = k => { left[k.name] = Math.floor(k.d.currentTime || 0); };
  function sink(k) { calm(k); leave(k); to(k.g, 0, FADE / 4); k.timer = later(() => { k.timer = null; k.d.pause(); }, FADE * 1000); }
  function rise() {
    if (resting || !want) return; const { name, hook } = want, song = songs[name]; if (!song) { if (now) sink(now); now = null; return; }
    if (now?.name === name && !hook) return;
    let k = hook ? null : decks.find(x => x.name === name && x.timer !== null); 
    if (now) sink(now);
    if (k) calm(k);
    else { k = decks.find(x => x !== now); calm(k); k.d.pause(); to(k.g, 0, .01); k.name = name; k.d.src = url(name, hook ? song.hook : left[name] || 0); }
    now = k; want.hook = false; go(k); to(k.g, song.gain, FADE / 4);
  }
  return {
    
    play(name, hook = false) { want = { name, hook: !!hook }; rise(); },
    under(yes) { to(bed, yes ? UNDER : 1, yes ? SOON : SLOW); },
    
    rest(yes) { if (yes === resting) return; resting = yes; if (yes) { for (const k of decks) { calm(k); k.d.pause(); } if (now) leave(now); } else { if (now && now.name === want?.name && !want.hook) go(now); else rise(); } },
    
    touch() { if (!resting && now?.d.paused) go(now); },
    now: () => now && { name: now.name, at: now.d.currentTime, paused: now.d.paused, gain: now.g.gain.value },
  };
}
