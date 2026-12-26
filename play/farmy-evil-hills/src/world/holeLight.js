









import { HALL_H } from '../constants.js';
import { RIM } from '../../../../web-engine/horror/lookShader.mjs';
import { DARK } from '../../../../web-engine/horror/prelightDeck.mjs';


const COLOURS = Object.freeze({
  sodium: Object.freeze([0.62, 0.86, 1]),
  fluorescent: Object.freeze([1, 0.5, 0.17]),
  emergency: Object.freeze([1, 0.93, 0.76]),
});

export const HOLE_LIGHT = Object.freeze({
  rise: 0.06,        
  hold: 5.5,         
  fade: 1.5,
  dips: Object.freeze([[0.30, 0.42], [0.95, 1.05]]),   
  dim: 0.35,
  dark: 0x050807,    
});


export function holeLevel(t, calm = false) {
  const L = HOLE_LIGHT;
  if (!(t >= 0) || t >= L.hold + L.fade) return 0;
  const up = Math.min(1, t / (calm ? 0.5 : L.rise));
  const down = t > L.hold ? 1 - (t - L.hold) / L.fade : 1;
  const dip = !calm && L.dips.some(([a, b]) => t >= a && t < b) ? L.dim : 1;
  return up * down * dip;
}


export function holeFixture(gate, lamps) {
  const drop = gate.kind === 'drop';
  const out = drop ? 0 : 0.8;
  return {
    x: gate.x + (drop ? 0 : gate.nx * out), z: gate.z + (drop ? 0 : gate.nz * out),
    y: drop ? HALL_H - 0.8 : (gate.kind === 'duct' ? 0.75 : 1.3),
    colour: COLOURS[lamps] || COLOURS.sodium, kind: 'hole', gate, own: true, level: 0,
    
    radius: 2, intensity: 3.2, cutoff: 2.1,
  };
}


function paintMouth(gm, colour, k) {
  if (!gm.mouth) return;
  const c = gm.mouth.material.color;
  c.setHex(HOLE_LIGHT.dark);
  const s = k * (gm.gate.kind === 'duct' ? 0.7 : 0.42);
  c.setRGB(c.r + colour[0] * s, c.g + colour[1] * s, c.b + colour[2] * s);
}


export function lightHole(ctx, gm) {
  const i = ctx.look ? ctx.look.fixtures.findIndex((f) => f.gate === gm.gate) : -1;
  gm.light = { t: 0, i, k: 0, colour: i < 0 ? COLOURS.sodium : ctx.look.fixtures[i].colour };
}






export function glowOf(gm, dark = 0) {
  const l = gm && gm.light;
  if (l && (l.k > 0 || !dark)) return { colour: l.colour, k: l.k };
  return dark > 0 ? { colour: RIM, k: DARK.edge * dark } : null;   
}


export function stepHoleLights(ctx, dt, { calm = false } = {}) {
  const { look } = ctx;
  
  if (!look || ctx.player?.away) return;
  for (const gm of ctx.gateMeshes) {
    if (!gm.light) continue;
    const { i } = gm.light;
    gm.light.t += dt;
    gm.light.k = holeLevel(gm.light.t, true);
    const over = i < 0 || gm.light.t >= HOLE_LIGHT.hold + HOLE_LIGHT.fade;
    if (i >= 0) {
      const k = holeLevel(gm.light.t, calm);
      look.override(i, k);
      paintMouth(gm, look.fixtures[i].colour, k);
    }
    if (over) gm.light = null;
  }
}
