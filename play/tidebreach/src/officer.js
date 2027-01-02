


import { loudness, loudnessOf, mouthPath } from './mouth.js';

const DIR = './assets/officer/';
const FPS = 25;
const BLINK = [2400, 5200]; 
const BETWEEN = 450;        

export const isGrave = (id) => /^war-(dark|down|fire|danger|closing|left|ember)\b|^(brightwater|kelpstair|farlantern)-won-/.test(id);

export const waitFor = (id) => (/^war-(taken|ember|dark|down|closing|danger)\b/.test(id) ? 600 : 150);

export function createOfficer({ sound, still = false, now = () => performance.now() }) {
  let acts = null; let loading = null; let queue = []; let on = null; let held = 0; let turning = false;

  function load() {
    return loading ??= fetch(`${DIR}acts.json`).then((r) => r.json()).then(async (all) => {
      const mine = all.people.tull;
      await Promise.all(Object.values(mine).map(async (a) => { const im = new Image(); im.src = DIR + a.file; await im.decode(); a.image = im; }));
      acts = { ...mine, size: all.size };
      if (on) begin(on);
    }).catch(() => { loading = null; }); 
  }
  function draw(name, frame) {
    const a = acts[name]; const g = on.canvas.getContext('2d'); const s = acts.size;
    if (on.shown === `${name} ${frame}`) return; on.shown = `${name} ${frame}`;
    g.drawImage(a.image, (frame % a.cols) * s, Math.floor(frame / a.cols) * s, s, s, 0, 0, on.canvas.width, on.canvas.height);
  }
  
  function begin(line) {
    if (!acts) return;
    line.act = isGrave(line.id) ? 'talk-grave' : 'talk';
    line.path = mouthPath(line.loud, acts[line.act].open);
    if (line === on) draw(line.act, 0);
  }
  function next() {
    const part = queue.shift(); if (!part) return;
    const { canvas, id, text } = part;
    const line = { canvas, id, at: now() + waitFor(id), loud: loudnessOf(text, FPS), blink: 0 };
    line.ends = line.at + (line.loud.length / FPS) * 1000;
    on = line; begin(line); load();
    sound.speak(id, waitFor(id) / 1000, (b, wait) => { 
      line.loud = loudness(b.getChannelData(0), b.sampleRate, FPS); line.at = now() + wait * 1000; line.ends = line.at + b.duration * 1000; begin(line);
    });
    if (!turning) { turning = true; requestAnimationFrame(turn); }
  }
  function turn() {
    if (!on) { turning = false; return; }
    requestAnimationFrame(turn);
    if (held) return;
    const t = now();
    if (t > on.ends + BETWEEN && queue.length) { next(); return; }
    if (!acts || still) return;
    const i = Math.floor(((t - on.at) / 1000) * FPS);
    if (i >= 0 && i < on.path.length) { draw(on.act, on.path[i]); on.blink = 0; return; }
    if (on.act !== 'talk') { draw(on.act, 0); return; } 
    on.blink ||= t + BLINK[0] + Math.random() * (BLINK[1] - BLINK[0]);
    const b = Math.floor(((t - on.blink) / 1000) * FPS);
    if (b < 0) draw(on.act, 0); else if (b < acts.blink.n) draw('blink', b); else on.blink = 0;
  }
  return {
    load,
    
    tell(root) {
      sound.hush(); held = 0; on = null; const canvas = root.querySelector('canvas.face');
      queue = !canvas ? [] : [...root.querySelectorAll('[data-voice]')].map((e) => ({ canvas, id: e.dataset.voice, text: e.dataset.text })); next();
    },
    stop() { sound.hush(); queue = []; on = null; held = 0; },
    
    hold() { if (on && !held) { held = now(); sound.holdVoice(); } },
    go() { if (!held) return; const gone = now() - held; held = 0; on.at += gone; on.ends += gone; if (on.blink) on.blink += gone; sound.goVoice(); },
    
    get share() { return on ? Math.min(1, ((held || now()) - on.at) / (on.ends - on.at)) : 1; },
    get speaking() { return !!on && (!!held || now() < on.ends); },
    report: () => ({ id: on?.id || '', act: on?.act || '', shown: on?.shown || '', drawn: !!acts, queue: queue.length }),
  };
}
