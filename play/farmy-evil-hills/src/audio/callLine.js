









import { audio } from './unlock.js';
import { makeTakes } from './takes.js';
import { CALL_LINES } from '../../../../web-engine/horror/barks.js';

export const LINE = Object.freeze({
  band: [320, 3400],     
  dirt: 5.8,             
  lead: 0.32,            
  after: 1.15,           
  break: 0.05,           
  still: 0.04,           
  loud: { voice: 0.62, animal: 0.5, gnaw: 0.55, open: 0.5, air: 0.13, dead: 0.6 },
  out: 0.62,             
});

const TAKES = {
  open: ['callOpen_01.m4a'], air: ['callAir_01.m4a'], dead: ['callDeadA_01.m4a', 'callDeadB_01.m4a'],
  gnaw: ['callGnaw_01.m4a', 'callGnaw_02.m4a', 'callGnaw_03.m4a'],
};

const curve = (() => {
  const c = new Float32Array(1025);
  for (let i = 0; i < c.length; i += 1) c[i] = Math.tanh(((i / 512) - 1) * LINE.dirt) / Math.tanh(LINE.dirt);
  return c;
})();


export function lastWord(voice) {
  const data = voice.getChannelData(0); const n = Math.round(voice.sampleRate * 0.02); const loud = [];
  for (let i = 0; i + n <= data.length; i += n) {
    let sum = 0; for (let k = i; k < i + n; k += 1) sum += data[k] * data[k];
    loud.push(Math.sqrt(sum / n));
  }
  const floor = loud.reduce((a, b) => Math.max(a, b), 0) * LINE.still;
  let at = loud.length; while (at > 0 && loud[at - 1] <= floor) at -= 1;
  return at ? (at * n) / voice.sampleRate : voice.duration;
}


export function makeCallLine({ animals, out = audio, get = (url) => fetch(url), takes = makeTakes(TAKES, { out, get }) }) {
  const voices = new Map();
  let failed = null;
  let played = 0;

  
  async function load(deck) {
    const ctx = out.ensure();
    if (!ctx) return false;
    const own = CALL_LINES.filter((l) => l.deck === deck);
    for (const id of [...voices.keys()]) if (!own.some((l) => l.id === id)) voices.delete(id);
    const all = await Promise.all([takes.load(), ...own.map(async ({ id }) => {
      if (voices.has(id)) return true;
      try {
        const r = await get(new URL(`../../assets/sfx/calls/${id}.m4a`, import.meta.url));
        if (!r.ok) throw new Error(`${id}.m4a ${r.status}`);
        const voice = await ctx.decodeAudioData(await r.arrayBuffer());
        voices.set(id, { voice, spoken: lastWord(voice) });
        return true;
      } catch (e) { failed = String(e?.message || e); return false; }
    })]);
    return all.every(Boolean);
  }

  
  function speak(id, gain) {
    const ctx = out.ensure();
    const { voice, spoken } = voices.get(id) || {};
    if (!voice || !ctx || !out.running) return null;
    const call = CALL_LINES.find((l) => l.id === id);

    const line = ctx.createBiquadFilter(); line.type = 'highpass'; [line.frequency.value] = LINE.band;
    const dirt = ctx.createWaveShaper(); dirt.curve = curve;
    const top = ctx.createBiquadFilter(); top.type = 'lowpass'; [, top.frequency.value] = LINE.band;
    const end = ctx.createGain(); const level = ctx.createGain(); level.gain.value = gain * LINE.out;   
    line.connect(dirt); dirt.connect(top); top.connect(end); end.connect(level); level.connect(out.sfxBus);

    const breaks = LINE.lead + spoken;
    const ends = breaks + LINE.after;
    takes.start('open', { dest: line, gain: LINE.loud.open });
    
    for (let at = 0.05; at < ends; at += 5.8) takes.start('air', { dest: line, gain: LINE.loud.air, when: at, duration: Math.min(6, ends - at), fadeOut: 0.03 });

    const src = ctx.createBufferSource(); src.buffer = voice;
    const mouth = ctx.createGain(); mouth.gain.value = LINE.loud.voice;
    src.connect(mouth); mouth.connect(line);
    const t = ctx.currentTime;
    mouth.gain.setValueAtTime(LINE.loud.voice, t + breaks - LINE.break);
    mouth.gain.linearRampToValueAtTime(0, t + breaks);
    src.start(t + LINE.lead);

    for (const [sound, from, loud = 1, rate = 1] of call.with) {
      const how = { dest: line, rate, when: Math.max(LINE.lead * 0.6, breaks + from) };
      if (sound === 'gnaw') takes.start('gnaw', { ...how, gain: loud * LINE.loud.gnaw });
      else animals(sound, { ...how, gain: loud * LINE.loud.animal });
    }
    
    takes.start('dead', { dest: line, gain: LINE.loud.dead, when: ends - 0.45 });
    end.gain.setValueAtTime(1, t + ends + 0.25);
    end.gain.linearRampToValueAtTime(0, t + ends + 0.3);
    played += 1;
    return { seconds: ends + 0.3, gain: level.gain };
  }

  return {
    load,
    speak,
    get ready() { return [...voices.keys()]; },
    get failure() { return failed || takes.failure; },
    get played() { return played; },
  };
}
