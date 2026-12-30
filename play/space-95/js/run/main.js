


import { createAudio } from '../audio/audio.js';
import { readCheats } from '../cheats.js';
import { readProgress, saveVariant } from '../game/progress.js';
import { numberOf, shiftName } from '../game/roster.js';
import { currentVariant } from '../render/joSheets.js';
import { STEP } from '../sim/constants.js';
import { site } from '../site/adapter.js';
import { SLIDERS } from '../ui/menu/machine.js';
import { readSettings } from '../ui/menu/settingsStore.js';
import { compileRun, heldAt } from './beatmap.js';
import { groundLoaded } from './haze.js';
import { heroesLoaded, idleStrips, loadJo } from './hero.js';
import { createPick, WHO } from './pick.js';
import { DARK, fileRun, mapPage } from './shift.js';
import { createRunSim, EARLY, restartBar } from './sim.js';
import { PAINTED, skinsLoaded } from './skins.js';
import { createRunSounds, FLOAT, ON_BEAT, PICK, RAIN, STAND_INS, soundsOf, TUNNEL } from './sounds.js';
import { createRunView } from './view.js';


const LINGER = 2;

const READ = 0.8;
const ART = 'assets/art/brand/';


export async function startRun(shift, key) {
  const { song } = shift;
  const q = new URLSearchParams(location.search);
  const bot = ['1', 'gold'].includes(q.get('bot') ?? '');
  const silent = q.get('mute') === '1';
  const firstBar = Math.min(song.bars - 1, Math.max(0, Number(q.get('bar')) || 0));
  document.body.replaceChildren( (document.getElementById('stage')));
  document.body.classList.add('is-run');
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = 'css/menu-run.css';
  document.head.append(css);
  const ui = document.createElement('div');
  ui.className = 'run-ui';
  ui.innerHTML = `
    <div class="run-hud" data-el="hud" hidden>
      <img src="${ART}timecard.webp" alt=""><img data-el="punched" src="${ART}timecard-full.webp" alt="">
      <b data-el="clock"></b><b data-el="samples">0 samples</b>
    </div>
    <button class="run-pause" type="button" aria-label="Pause" hidden><img src="${ART}note-pause.webp" alt=""></button>
    <div class="run-hint" data-el="hint" hidden></div>
    <div class="run-shade" data-el="shade"></div>
    <div class="run-title" data-el="title">
      <h1><picture><source media="(max-aspect-ratio: 1/1)" srcset="${ART}title-tall.webp"><img src="${ART}title.webp" alt="Space 95"></picture></h1>
      <div class="run-start">
        <div class="run-who" data-el="who" role="radiogroup" aria-label="Who clocks in">${WHO.map(
          (who) =>
            `<button class="run-pass" type="button" role="radio" data-who="${who}" aria-label="Jo (${who})"><img src="${ART}pass.webp" alt=""><img class="run-picked" src="${ART}pass-picked.webp" alt=""><canvas></canvas></button>`,
        ).join('')}</div>
        <button class="run-slip" type="button" data-el="go" disabled>Clock in</button><p data-el="line">Loading</p>
      </div>
    </div>
    <div class="run-card" data-el="card" hidden>
      <img class="run-board" src="${ART}clipboard.webp" alt="" decoding="sync"><img class="run-clip" src="${ART}clip.webp" alt="" decoding="sync"><h2 data-el="head"></h2><p data-el="score"></p>
      <button class="run-slip" type="button" data-el="back"></button>
    </div>
    <button class="run-slip is-small run-again" type="button" data-el="again" hidden>Again</button>
    <button class="run-slip is-small run-leave" type="button" data-el="leave">All shifts</button>`;
  document.body.append(ui);
  
  const pictures = ['timecard', 'timecard-full', 'note-pause', 'clip', 'clipboard', 'job-sheet', 'pass', 'pass-picked'].map((n) => {
    const im = new Image();
    im.src = `${ART}${n}.webp`;
    return im.decode().catch(() => {});
  });
  const el =  ({});
  for (const n of ui.querySelectorAll('[data-el]')) el[ (n).dataset.el ?? ''] = n;
  const pauseBtn =  (ui.querySelector('.run-pause'));

  const map = compileRun(shift);
  const { clock } = map;
  const hands = q.get('bot') === 'gold' ? map.gold : map.presses;
  
  const lastHour = clock.at(song.bars - 1, 0);
  const settings = readSettings(); 
  const sim = createRunSim(map, { easy: readCheats(location.search).easy ?? settings.mode === 'easy' });
  const calm = settings.reduceMotion ?? matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas =  (document.getElementById('stage'));
  const view = createRunView(canvas, map, { calm });
  const fit = () => view.resize(innerWidth, innerHeight);
  addEventListener('resize', fit);
  fit();

  const audio = createAudio('assets/audio/', { sounds: soundsOf(map).map((n) => STAND_INS[n]?.[0] ?? n) });
  for (const k of SLIDERS) if (k in settings) audio.setLevel(k, settings[k]);
  const sounds = createRunSounds(map);
  const rain = audio.loop(RAIN);
  const tunnel = map.soft.length ? audio.loop(TUNNEL) : null;
  
  let fold;
  const track = silent || !song.id ? null : audio.track(song.id);

  const pick = createPick(el.who, {
    now: currentVariant(),
    onPick(who) {
      saveVariant(who); 
      document.documentElement.dataset.variant = who; 
      if (!silent) audio.play(PICK);
    },
  });

  
  let over = [];
  const lay = [el.title.querySelector('h1 img'), el.who, el.go, el.line];
  const measure = () => {
    if (el.title.hidden) return;
    over = lay.map((m) => {
      const [x, y] = [m.offsetLeft / innerWidth, m.offsetTop / innerHeight];
      return [x, y, x + m.offsetWidth / innerWidth, y + m.offsetHeight / innerHeight];
    });
  };
  const sizes = new ResizeObserver(measure);
  for (const m of [el.title, ...lay]) sizes.observe(m);

  let down = false;
  let state = 'card'; 
  let after = 0; 
  let from = firstBar; 
  let lost = 0; 
  
  let filed = null;
  let zero = 0; 
  const ALL = map.things.filter((th) => th.kind === 'sample').length;
  const samples = () => sim.count((th) => th.kind === 'sample');
  const counted = ( n) => `${n} ${n === 1 ? 'sample' : 'samples'}`;
  const wall = () => performance.now() / 1000;
  const seekTo = ( bar) => {
    const t = bar ? clock.at(bar, 0) + 0.02 : 0.01; 
    sim.seek(t);
    sounds.seek(t);
    zero = wall() - t;
    track?.play(t);
  };
  
  function songTime() {
    const heard = track?.time();
    if (heard != null) {
      const off = heard - (wall() - zero);
      if (Math.abs(off) > 0.12) zero -= off;
      else zero -= off * 0.06;
    }
    return wall() - zero;
  }
  const card = ( title,  line,  go) => {
    el.head.textContent = title;
    el.score.textContent = line;
    el.back.textContent = go;
    el.card.classList.toggle('is-end', state === 'done');
    el.card.hidden = false;
    el.again.hidden = state !== 'done' || !filed;
    el.leave.hidden = false;
    pauseBtn.hidden = el.hud.hidden = true;
  };
  const open = ( page) => {
    location.search = page;
  };
  
  function go() {
    if (el.go.disabled) return;
    if (state === 'card' || state === 'pause') play();
    else if (state === 'done' && !el.card.hidden) filed ? open(filed.next) : play();
  }
  function play() {
    if (state === 'pause') {
      audio.resume();
      zero = wall() - sim.t;
    } else {
      from = state === 'done' ? 0 : firstBar;
      lost = 0;
      filed = null;
      seekTo(from);
    }
    state = 'play';
    after = 0;
    down = false;
    el.card.hidden = el.title.hidden = el.leave.hidden = el.again.hidden = true;
    pauseBtn.hidden = el.hud.hidden = false;
    ui.classList.remove('is-dark');
  }
  
  function press() {
    if (state === 'play') down = true;
    else if (state !== 'done' || after > LINGER + READ) go();
  }
  let padDown = false;
  function pad() {
    const now = [...(navigator.getGamepads?.() ?? [])].some((p) => p?.buttons[0]?.pressed || p?.buttons[1]?.pressed);
    if (now && !padDown) press();
    if (!now && padDown) down = false;
    padDown = now;
  }
  function pause() {
    if (state !== 'play') return;
    state = 'pause';
    rain.stop();
    tunnel?.stop();
    audio.suspend();
    card('Break', `${counted(samples())} so far`, 'Back to work');
  }
  function fall() {
    state = 'fall';
    ui.classList.add('is-dark');
    const bar = restartBar(map.safeBars, Math.floor(clock.barAt(sim.t)));
    const fell = sim.t;
    setTimeout(() => {
      seekTo(bar);
      lost += fell - sim.t + DARK;
      state = 'play';
      ui.classList.remove('is-dark');
    }, DARK * 1000);
  }
  el.go.addEventListener('click', go);
  el.back.addEventListener('click', go);
  el.again.addEventListener('click', play);
  el.leave.addEventListener('click', () => open(mapPage(readProgress())));
  pauseBtn.addEventListener('click', pause);
  document.addEventListener('visibilitychange', () => document.hidden && pause());
  addEventListener('keydown', (e) => {
    if (e.code === 'Escape' || e.code === 'KeyP') pause();
    if (e.code === 'KeyM' && !e.repeat) audio.toggleMute();
    if (state === 'card' && pick.key(e.code)) return;
    if (!['Space', 'ArrowUp', 'KeyJ', 'KeyZ'].includes(e.code)) return;
    if (e.target === el.again || e.target === el.leave) return; 
    e.preventDefault();
    if (e.repeat) return;
    press();
  });
  addEventListener('keyup', () => {
    down = false;
  });
  canvas.addEventListener('pointerdown', () => {
    down = true;
  });
  for (const ev of ['pointerup', 'pointercancel', 'blur']) addEventListener(ev, () => (down = false));

  
  function step(now) {
    sim.step(bot ? heldAt(hands, sim.t) : down);
    for (const e of sim.events) view.on(e, sim.t);
    const said = sounds.step(sim);
    if (silent) return;
    if (!sim.floating) {
      fold?.();
      fold = undefined;
    }
    
    const beat = sim.events.find((e) => e.thing && (e.type in EARLY || e.type === 'gold'))?.thing.t ?? now;
    for (const name of said) {
      const [file, volume] = STAND_INS[name] ?? [name, 1];
      const end = audio.play(file, { volume, heardIn: ON_BEAT.has(name) ? beat - now : 0 });
      if (name === FLOAT) fold = end;
    }
  }
  
  const mouse = matchMedia('(pointer: fine)').matches;
  const hints = shift.hints.map((h) => ({
    a: clock.at(h.from, 0),
    b: clock.at(h.to, 0),
    words: mouse ? h.words.replace('Tap', 'Click') : h.words,
  }));
  const [clockIn, hours] = [shift.hours[0], shift.hours[1] - shift.hours[0]];
  function hud() {
    const k = state === 'done' ? 1 : Math.min(1, sim.t / lastHour);
    const min = Math.floor((clockIn + hours * k) * 60);
    el.clock.textContent = `${((Math.floor(min / 60) + 11) % 12) + 1}:${String(Math.floor((min % 60) / 5) * 5).padStart(2, '0')}`;
    
    el.punched.style.clipPath = `inset(0 ${(97 - 11.83 * Math.floor(k * hours + 1e-6)).toFixed(1)}% 0 0)`;
    el.samples.textContent = counted(samples());
    const hint = hints.find(({ a, b }) => sim.t > a && sim.t < b)?.words ?? '';
    el.hint.hidden = !hint || state !== 'play';
    if (hint) el.hint.textContent = hint;
  }

  
  function show(dt) {
    const [from, to] = shift.show.map((b) => clock.at(0, b * 8));
    if (sim.t < from || sim.t >= to) sim.seek(from);
    ui.classList.toggle('is-dark', sim.t > to - 0.3);
    if (calm) return;
    const t = sim.t + dt;
    while (sim.t < t) {
      sim.step(heldAt(map.presses, sim.t));
      for (const e of sim.events) view.on(e, sim.t);
    }
  }

  let last = wall();
  function frame() {
    requestAnimationFrame(frame);
    if (filming) return;
    pad();
    const now = wall();
    const dt = Math.min(0.1, now - last);
    last = now;
    if (state === 'play') {
      const t = Math.min(map.end, songTime());
      while (sim.t < t && !sim.lost) step(t);
      if (sim.lost) fall();
      else if (sim.t >= map.end - STEP) {
        state = 'done';
        if (!bot) filed = fileRun(map, key, { samples: samples(), all: ALL, lost, partial: from > 0, finds: sim.found() }, site);
        pauseBtn.hidden = el.hud.hidden = true;
        
        el.card.classList.add('is-end');
        el.card.hidden = false;
        const top = el.card.offsetTop + el.card.querySelector('.run-clip').offsetTop;
        el.card.hidden = true;
        view.clockOut(top / innerHeight);
      }
    } else if (state === 'done') {
      after += dt;
      if (after >= LINGER && el.card.hidden) {
        const worked = `${samples()} of ${ALL} samples collected`;
        card('Clocked out', filed ? `${worked}\n${filed.line}` : worked, filed ? 'Next shift' : 'Again');
      }
    }
    if (state === 'card') {
      show(dt);
      if (!calm) pick.tick(now);
    }
    view.draw(sim, dt, {
      running: state === 'play' || state === 'fall' || (state === 'card' && !calm),
      after,
      over: state === 'card' ? over : null,
    });
    if (!silent) {
      rain.set(state === 'play' ? view.rain() : 0);
      tunnel?.set(state === 'play' && sim.under ? 1 : 0);
    }
    hud();
  }

  let filming = false;
  
  async function film(bars, w, h, cols, guide = '') {
    filming = true;
    view.resize(w, h, 1);
    const sheet = document.createElement('canvas');
    sheet.width = w * cols;
    sheet.height = h * Math.ceil(bars.length / cols);
    const g =  (sheet.getContext('2d'));
    bars.forEach((bar, i) => {
      
      sim.seek(0.01);
      const t = clock.at(0, bar * 8);
      let n = 0;
      while (sim.t < t) {
        sim.step(heldAt(hands, sim.t));
        if (sim.t < t - 1.5) continue;
        for (const e of sim.events) view.on(e, sim.t);
        if (n++ % 45 === 0) view.draw(sim, 45 * STEP);
      }
      view.draw(sim, STEP);
      if (guide) view.place(guide === 'depth');
      g.drawImage(canvas, (i % cols) * w, Math.floor(i / cols) * h, w, h);
    });
    filming = false;
    fit();
    return guide ? sheet.toDataURL('image/png') : sheet.toDataURL('image/jpeg', 0.9);
  }
  Object.assign(window, { __run: { sim, map, film, view, state: () => state } });

  requestAnimationFrame(frame);
  show(0);
  view.draw(sim, STEP, { running: false });
  view.warm();
  idleStrips().then(
    ([heroes, images]) => pick.show(heroes, images),
    () => {}, 
  );
  await Promise.race([
    Promise.all([track?.ready, heroesLoaded(), skinsLoaded(), groundLoaded(), ...pictures]),
    new Promise((r) => setTimeout(r, 20000)),
  ]);
  if (PAINTED.size) view.warm(); 
  
  el.line.textContent = key === 1 ? 'One button. Bolt goes first.' : `Shift ${numberOf(key)}: ${shiftName(key)}`;
  el.go.disabled = false;
  for (const who of WHO) loadJo(who); 
  if (silent && bot) go();
}
