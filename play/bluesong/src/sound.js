

import { AUDIO } from './audioFiles.js';

const FADE = 1;          
const BEDS = { sea: { gain: .5 }, music: { gain: .28 } };   
const LOW = .35;         
const PATIENCE = 4000;   

const curve = (up) => Float32Array.from({ length: 33 }, (_, i) => Math.sin((up ? i : 32 - i) / 32 * Math.PI / 2));


export class Takes {
  constructor(of, roll = Math.random) { this.of = of; this.roll = roll; this.last = null; }
  next() { const left = this.of.filter((t) => t !== this.last); return this.last = left[Math.floor(this.roll() * left.length)]; }
}

export class Sound {
  constructor(on = true, files = AUDIO) {
    this.on = on; this.files = files; this.ready = new Map(); this.coming = new Map(); this.line = []; this.saying = null; this.beds = new Set();
    for (const n of Object.keys(files)) this.coming.set(n, this.load(n));
  }
  
  async load(name) {
    try {
      const a = await (await fetch(new URL(`../assets/${this.files[name]}`, import.meta.url))).arrayBuffer();
      this.opener ||= new (globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext)(1, 1, 44100);
      this.ready.set(name, await this.opener.decodeAudioData(a));
      if (this.ctx && BEDS[name]) this.bed(name);
    } catch {  }
  }
  
  wake() {
    if (!Object.keys(this.files).length) return null;
    if (!this.ctx) {
      const c = this.ctx = new (globalThis.AudioContext || globalThis.webkitAudioContext)();
      this.out = c.createGain(); this.out.gain.value = this.on ? 1 : 0; this.out.connect(c.destination);
      this.under = c.createGain(); this.under.connect(this.out);
      for (const n of Object.keys(BEDS)) this.bed(n);
    }
    if (this.ctx.state !== 'running') this.ctx.resume();
    return this.ctx;
  }
  
  sleep() { this.ctx?.suspend(); }
  turn(on) { this.on = on; if (this.ctx) this.out.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, .05); }
  source(buffer, gain, to) { const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = buffer; g.gain.value = gain; s.connect(g).connect(to); return { s, g }; }
  play(name, { gain = 1, after } = {}) {
    const b = this.ctx && this.ready.get(name); if (!b) { after?.(); return null; }
    const { s } = this.source(b, gain, this.out); s.onended = () => after?.(); s.start(); return s;
  }
  
  bed(name) {
    const b = this.ready.get(name); if (!b || this.beds.has(name)) return; this.beds.add(name);
    const { gain } = BEDS[name], step = b.duration - FADE;
    const pass = (at) => {
      const late = this.ctx.currentTime - at; if (late > 0) at += Math.ceil(late / (2 * step)) * 2 * step;      
      const { s, g } = this.source(b, 0, this.under), up = curve(true).map((v) => v * gain), down = curve(false).map((v) => v * gain);
      g.gain.setValueCurveAtTime(up, at, FADE); g.gain.setValueCurveAtTime(down, at + step, FADE);
      s.start(at); s.onended = () => pass(at + 2 * step);
    };
    const now = this.ctx.currentTime + .05; pass(now); pass(now + step);
  }
  
  say(...names) { this.line = names.filter((n) => this.files[n]); this.next(); }
  hush() { this.line = []; }
  duck(down) { this.under?.gain.setTargetAtTime(down ? LOW : 1, this.ctx.currentTime, down ? .08 : .5); }
  next() {
    if (this.saying) return;
    if (!this.line.length || !this.ctx) { this.duck(false); return; }
    const n = this.saying = this.line.shift(), done = () => { this.saying = null; this.next(); };
    this.duck(true);
    if (this.ready.has(n)) this.play(n, { after: done });
    else Promise.race([this.coming.get(n), new Promise((r) => setTimeout(r, PATIENCE))]).then(() => this.play(n, { after: done }));
  }
}
