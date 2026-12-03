






import { ROCK, TREASURE, CHALK, LIMESTONE, FLINT, SLATE, SHALE, SANDSTONE, REDROCK, OPAL, ICE } from './structure.js';

class Shape {
  constructor(nx, ny, nz) { this.size = [nx, ny, nz]; this.cells = new Set(); this.tones = new Map(); }
  key(x, y, z) { return x + this.size[0] * (y + this.size[1] * z); }
  put(x, y, z, tone = 0) {
    const [nx, ny, nz] = this.size;
    x = Math.round(x); y = Math.round(y); z = Math.round(z);
    if (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz) return this;
    this.cells.add(this.key(x, y, z));
    if (tone) this.tones.set(this.key(x, y, z), tone);
    return this;
  }
  has(x, y, z) { return this.cells.has(this.key(x, y, z)); }
  tone(x, y, z) { return this.tones.get(this.key(x, y, z)) || 0; }
  
  line(a, b) {
    let [x, y, z] = a.map(Math.round);
    const [X, Y, Z] = b.map(Math.round);
    this.put(x, y, z);
    while (x !== X || y !== Y || z !== Z) {
      const dx = X - x, dy = Y - y, dz = Z - z;
      const m = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz));
      if (Math.abs(dx) === m) x += Math.sign(dx);
      else if (Math.abs(dy) === m) y += Math.sign(dy);
      else z += Math.sign(dz);
      this.put(x, y, z);
    }
    return this;
  }
  path(points) { for (let i = 1; i < points.length; i++) this.line(points[i - 1], points[i]); return this; }
  
  curve(fn, steps = 64) {
    const pts = [];
    for (let i = 0; i <= steps; i++) pts.push(fn(i / steps));
    return this.path(pts);
  }
  ball(cx, cy, cz, rx, ry = rx, rz = rx) {
    for (let z = Math.floor(cz - rz); z <= Math.ceil(cz + rz); z++)
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
        for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
          const a = (x - cx) / (rx || 1), b = (y - cy) / (ry || 1), c = (z - cz) / (rz || 1);
          if (a * a + b * b + c * c <= 1.02) this.put(x, y, z);
        }
    return this;
  }
}


function hash(x, y, z, s) {
  let h = Math.imul(x * 374761393 + y * 668265263 + z * 2147483647 + s * 1274126177, 1) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const allChalk = () => CHALK;

const beds = (seed) => (x, y, z) => {
  const b = Math.floor((y + (x + z) * 0.25) / 2);
  return hash(b, 0, 0, seed) > 0.45 ? LIMESTONE : CHALK;
};

const knots = (seed) => (x, y, z) => {
  if (hash(x >> 1, y >> 1, z >> 1, seed) > 0.82) return FLINT;
  return LIMESTONE;
};
const slate = () => SLATE;
const shale = () => SHALE;
const sandstone = () => SANDSTONE;

const courses = (x, y) => (y % 3 === 2 ? LIMESTONE : SANDSTONE);


const vein = (lean, at, seed, base) => (x, y, z) => {
  const d = y + lean * x + (z % 4) * 0.25 - at;
  return Math.abs(d) < 0.6 && hash(x >> 1, seed, z >> 1, seed) > 0.4 ? OPAL : base(x, y, z);
};
const redrock = () => REDROCK;

const boulders = (seed) => (x, y, z) => (hash(x >> 1, y >> 1, z >> 1, seed) > 0.84 ? FLINT : REDROCK);
const ice = () => ICE;

const moraine = (seed) => (x, y, z) => (hash(x >> 1, y >> 1, z >> 1, seed) > 0.88 ? FLINT : ICE);



function cockle() {
  const s = new Shape(5, 5, 5);
  
  for (let a = -3; a <= 3; a++) {
    const t = a / 3;
    s.curve((u) => [2 + t * 2 * u, 0.6 + 3.4 * u * (1 - 0.18 * t * t), 2 - (u * u - u) * 1.8]);
  }
  return s;
}

function ammonite() {
  const s = new Shape(7, 7, 5);
  s.curve((t) => {
    const a = t * Math.PI * 4.6;
    const r = 0.4 + t * 2.7;
    return [3 + Math.cos(a) * r, 3 + Math.sin(a) * r, 2 + Math.sin(t * Math.PI) * 0.9 * (t > 0.5 ? 1 : -1)];
  }, 120);
  return s;
}

function tooth() {
  const s = new Shape(7, 7, 5);
  
  for (let y = 0; y <= 5; y++) {
    const half = Math.round(2.6 * (1 - y / 6));
    const lean = 2 + (y / 6) * (y / 6) * 1.6;
    for (let x = -half; x <= half; x++) s.put(3 + x, y + 0.6, lean);
    if (half >= 1 && y < 3) for (let x = -half + 1; x <= half - 1; x++) s.put(3 + x, y + 0.6, lean + 1);
  }
  s.line([3, 0, 2], [3, 6, 4]);
  return s;
}

function trilobite() {
  const s = new Shape(7, 9, 5);
  s.ball(3, 6.6, 2, 2.8, 1.5, 0.6); 
  for (let y = 1; y <= 5; y++) {
    const half = 2.6 - (5 - y) * 0.28;
    
    if (y % 2 === 0) { s.line([3 - half, y, 2], [3 + half, y, 2]); } else { s.line([3 - half + 1, y, 2], [3 + half - 1, y, 2]); }
    s.put(3, y, 3);
  }
  s.line([3, 0, 2], [3, 7, 2]);
  s.line([3, 1, 3], [3, 7, 3]);
  return s;
}

function seahorse() {
  const s = new Shape(7, 11, 7);
  
  s.curve((t) => [3 + Math.sin(t * Math.PI * 1.8) * 1.7, 9 - t * 8.6, 3 + Math.sin(t * Math.PI * 2.6) * 2.0], 90);
  s.ball(3 + Math.sin(0.1) * 1.7, 8.6, 3.6, 1, 1.2, 1);
  s.line([3, 9, 4], [3, 9, 6]); 
  s.line([3, 10, 3], [3, 8, 3]); 
  
  s.curve((t) => [3 + Math.sin(1.8 * Math.PI) * 1.7 + Math.cos(t * 5) * 1.0 - 1, 0.6 + t * 1.8, 3 + Math.sin(2.6 * Math.PI) * 2 + Math.sin(t * 5) * 1.2], 30);
  return s;
}

function wishbone() {
  const s = new Shape(9, 9, 7);
  s.curve((t) => [4 - t * 3.6, 1 + t * t * 7, 3 + Math.sin(t * 3) * 2.5], 40);
  s.curve((t) => [4 + t * 3.6, 1 + t * t * 7, 3 + Math.sin(t * 3) * 2.5], 40);
  s.line([4, 0, 3], [4, 1, 3]);
  s.ball(4, 0.8, 3, 1, 0.6, 0.6);
  return s;
}

function fern() {
  const s = new Shape(9, 11, 5);
  const stem = (t) => [4 + Math.sin(t * 2.4) * 1.2, 0.2 + t * 10.2, 2 + Math.sin(t * 3.2) * 1.2];
  s.curve(stem, 50);
  
  for (let i = 1; i <= 8; i++) {
    const t = i / 9;
    const [x, y, z] = stem(t);
    const reach = 4 * (1 - t * 0.72);
    const side = i % 2 === 0 ? 1 : -1;
    s.line([x, y, z], [x + side * reach, y + 1.1, z]);
  }
  return s;
}

function dragonfly() {
  const s = new Shape(11, 9, 7);
  s.line([5, 0, 3], [5, 7, 3]);          
  s.ball(5, 7.3, 3, 1.1, 1.1, 1.1);      
  s.ball(5, 5.3, 3, 1, 0.9, 1);          
  for (const side of [-1, 1]) {
    
    s.line([5, 5, 3], [5 + side * 5, 6.6, 4.4]);
    s.line([5 + side * 2, 5.6, 4], [5 + side * 4, 6.4, 3.6]);
    s.line([5, 4, 3], [5 + side * 5, 2.8, 1.6]);
    s.line([5 + side * 2, 3.5, 2], [5 + side * 4, 3.2, 2.4]);
  }
  return s;
}

function crab() {
  const s = new Shape(11, 7, 9);
  s.ball(5, 3, 4, 2.6, 1.4, 1.9);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const z = 2.4 + i * 1.3;
      s.path([[5 + side * 2, 2.6, z], [5 + side * 4, 1.8, z - 0.6], [5 + side * 5, 0, z - 1]]);
    }
    
    s.path([[5 + side * 2, 3.2, 5], [5 + side * 3.8, 4.4, 7], [5 + side * 2.4, 5, 8]]);
    s.ball(5 + side * 2.4, 5.2, 8, 0.8, 0.7, 0.7);
    s.line([5 + side * 1, 4, 5.6], [5 + side * 1, 6, 5.6]); 
  }
  return s;
}

function starfish() {
  const s = new Shape(9, 9, 5);
  s.ball(4, 4, 2, 1.1, 1.1, 0.6);
  for (let i = 0; i < 5; i++) {
    const a = Math.PI / 2 + (i * 2 * Math.PI) / 5;
    s.curve((t) => [4 + Math.cos(a) * t * 4, 4 + Math.sin(a) * t * 4, 2 + Math.sin(t * Math.PI + i) * 1.4], 16);
  }
  return s;
}

function whelk() {
  const s = new Shape(9, 11, 9);
  
  s.curve((t) => {
    const a = t * Math.PI * 7;
    const r = 3.8 * (1 - t) + 0.2;
    return [4 + Math.cos(a) * r, 0.5 + t * 9.8, 4 + Math.sin(a) * r];
  }, 180);
  s.line([4, 0, 4], [4, 10, 4]);
  return s;
}

function serpent() {
  const s = new Shape(11, 11, 11);
  
  const spine = (t) => {
    const a = t * Math.PI * 3.1;
    const r = 3.5 + Math.sin(t * 6) * 0.6;
    return [5 + Math.cos(a) * r, 1 + t * 8.6, 5 + Math.sin(a) * r];
  };
  s.curve(spine, 120);
  for (let i = 2; i <= 18; i++) {
    const t = i / 20;
    const [x, y, z] = spine(t);
    const dx = x - 5, dz = z - 5;
    const len = Math.hypot(dx, dz) || 1;
    const reach = i % 2 ? 1.6 : 1.1;
    s.line([x, y, z], [x + (dx / len) * reach, y - 0.4, z + (dz / len) * reach]);
    s.line([x, y, z], [x - (dx / len) * reach, y - 0.4, z - (dz / len) * reach]);
  }
  const [hx, hy, hz] = spine(1);
  s.ball(hx, hy, hz, 1.3, 1.1, 1.3);
  return s;
}






const TONE = { '#': 0, o: 1, x: 2 };
function picture(size, puff, rows) {
  const s = new Shape(...size);
  const [nx, ny, nz] = size;
  const h = rows.length, w = rows[0].length;
  const ox = Math.floor((nx - w) / 2), oy = Math.floor((ny - h) / 2), cz = Math.floor(nz / 2);
  const filled = (c, r) => r >= 0 && r < h && c >= 0 && c < w && rows[r][c] !== '.';
  const inset = (c, r) => {
    for (let d = 1; ; d++) {
      for (let a = 0; a <= d; a++) {
        const b = d - a;
        if (!filled(c + a, r + b) || !filled(c - a, r + b) || !filled(c + a, r - b) || !filled(c - a, r - b)) return d - 1;
      }
    }
  };
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
    if (!filled(c, r)) continue;
    const half = Math.min(puff, inset(c, r));
    for (let dz = -half; dz <= half; dz++) s.put(ox + c, oy + (h - 1 - r), cz + dz, TONE[rows[r][c]]);
  }
  return s;
}





const heart = () => picture([5, 5, 5], 0, [
  '.#.#.',
  '#####',
  '#####',
  '.###.',
  '..#..',
]);
const duck = () => picture([9, 9, 5], 1, [
  '..###..',
  '..#x#oo',
  '..###..',
  '#.####.',
  '#######',
  '#######',
  '.#####.',
]);
const icecream = () => picture([9, 9, 5], 1, [
  '..###..',
  '.#####.',
  '.#####.',
  '.ooooo.',
  '..ooo..',
  '..ooo..',
  '...o...',
]);
const cat = () => picture([9, 11, 5], 1, [
  '#.....#',
  '##...##',
  '#######',
  '#x###x#',
  '###o###',
  '#######',
  '.#####.',
  '.#####.',
  '.##.##.',
]);
const cupcake = () => picture([11, 11, 5], 1, [
  '....o....',
  '...###...',
  '..#####..',
  '.#######.',
  '#########',
  '.ooooooo.',
  '.ooooooo.',
  '..ooooo..',
  '..ooooo..',
]);
const teddy = () => picture([11, 11, 7], 2, [
  '##.....##',
  '#########',
  '.#x###x#.',
  '.###o###.',
  '..#####..',
  '.#######.',
  '##.###.##',
  '##.###.##',
  '.#######.',
  '.###.###.',
  '.##...##.',
]);
const butterfly = () => picture([11, 11, 5], 1, [
  '##.......##',
  '####...####',
  '##o##x##o##',
  '.####x####.',
  '..###x###..',
  '.####x####.',
  '##o##x##o##',
  '####.x.####',
  '##...x...##',
]);
const flower = () => picture([11, 11, 5], 0, [
  '.##.#.##.',
  '#########',
  '##ooooo##',
  '.##ooo##.',
  '##ooooo##',
  '#########',
  '.##.#.##.',
  '....x....',
  '.xx.x.xx.',
  '..xxxxx..',
  '....x....',
]);
const bunny = () => picture([11, 11, 7], 2, [
  '.##...##.',
  '.##...##.',
  '.##...##.',
  '.##...##.',
  '.#######.',
  '#########',
  '##x###x##',
  '####o####',
  '#########',
  '.#######.',
  '..#####..',
]);
const star = () => picture([11, 11, 5], 1, [
  '....#....',
  '...###...',
  '...###...',
  '#########',
  '.##x#x##.',
  '..#####..',
  '..#####..',
  '.###.###.',
  '.##...##.',
]);
const puppy = () => picture([11, 11, 9], 2, [
  '..#####..',
  '.o#####o.',
  'oo#x#x#oo',
  'oo#####oo',
  'oo##x##oo',
  '.o#####o.',
  '..#####..',
  '.#######.',
  '.#######.',
  '.##.#.##.',
  '.##...##.',
]);
const panda = () => picture([11, 11, 11], 3, [
  '.xx.....xx.',
  'xxx#####xxx',
  'xx#######xx',
  '.#########.',
  '##xx###xx##',
  '##xx###xx##',
  '#####x#####',
  '.#########.',
  '..#######..',
  '.xxxxxxxxx.',
  '.xx#####xx.',
]);


const carp = () => picture([11, 9, 5], 1, [
  '...###...',
  '#.######.',
  '##o##o#x#',
  '#########',
  '##o##o##.',
  '#.#####..',
  '...##....',
]);
const lotus = () => picture([11, 9, 7], 1, [
  '....#....',
  '.#.###.#.',
  '##.###.##',
  '####o####',
  '.##ooo##.',
  '..#####..',
  'xxxxxxxxx',
]);
const earlybird = () => picture([11, 11, 5], 1, [
  '.......##.',
  '......#x#o',
  '#.....###.',
  '##...###..',
  '#########.',
  '.########.',
  '..######..',
  '....##....',
  '....oo....',
  '...oooo...',
]);

const longneck = () => {
  const s = new Shape(11, 11, 7);
  s.ball(4, 4, 3, 2.4, 1.6, 1.4);
  s.path([[6, 5, 3], [8, 6, 3], [9, 8, 3], [8, 9, 3], [6, 9, 3]]);
  s.path([[2, 4, 3], [1, 3, 3], [1, 1, 3], [3, 1, 3]]);
  s.path([[3, 3, 2], [3, 2, 1]]);
  s.path([[5, 3, 4], [5, 2, 5]]);
  return s;
};
const plumed = () => picture([11, 11, 7], 1, [
  '......###.',
  '......#x##',
  'o.....###.',
  'oo...###..',
  '.oo######.',
  '..o######.',
  '...######.',
  '...##.#...',
  '...#..#...',
  '..##.##...',
]);

const dragon = () => picture([11, 11, 9], 1, [
  '..####.',
  '.######',
  '##..x##',
  '##...oo',
  '##.....',
  '###..##',
  '.#####.',
]);


const scarab = () => picture([11, 9, 5], 1, [
  '.o.....o.',
  '.o#####o.',
  '..##x##..',
  'o###x###o',
  '.o##x##o.',
  'o###x###o',
  '.o.###.o.',
]);
const ankh = () => picture([7, 11, 5], 0, [
  '.###.',
  '.#.#.',
  '.#.#.',
  '.###.',
  'ooooo',
  '..#..',
  '..#..',
  '..#..',
]);
const sphinx = () => picture([11, 11, 7], 1, [
  '.#..#.....',
  '.####.....',
  'o#x##o....',
  'o####o....',
  'oo##oo....',
  '.######.o.',
  '.#######oo',
  '.########o',
  '##########',
  '####.#####',
]);

const walkingwhale = () => picture([11, 9, 7], 1, [
  '..........#',
  '...#####.##',
  '.#x########',
  '##########.',
  '.#oo#####..',
  '...#..#.#..',
  '..##.##.##.',
]);
const seacow = () => picture([11, 9, 7], 2, [
  '...####....',
  '.########..',
  '#x########.',
  '###########',
  '.oo#####.##',
  '..oo..o....',
]);

const crocodile = () => picture([11, 9, 7], 1, [
  '..o.o.o....',
  '.x#######..',
  '###########',
  'o.o########',
  '###.####.##',
  '...##..##..',
]);


const kangaroo = () => picture([11, 11, 7], 1, [
  '......#.#',
  '......###',
  '......#x#',
  '.....##..',
  '....###oo',
  '...####.o',
  '..#####..',
  '..#####..',
  '#.###.#..',
  '#####.###',
]);
const koala = () => picture([11, 11, 7], 2, [
  'oo.....oo',
  'ooo###ooo',
  'oo#####oo',
  '.#x###x#.',
  '.###x###.',
  '..##x##..',
  '.#######.',
  '##.ooo.##',
  '.#.ooo.#.',
  '.##...##.',
]);

const sealizard = () => picture([11, 9, 7], 1, [
  '.###.......',
  '##x#.......',
  '...##......',
  '....#####..',
  '..oo######.',
  '.oo.#####o#',
  '..o..oo.oo#',
]);
const platypus = () => picture([11, 9, 5], 1, [
  '....###....',
  '..#######..',
  'oo##x####..',
  'ooo########',
  '..#######oo',
  '..o.##.o.oo',
]);
const thornylizard = () => picture([11, 9, 7], 1, [
  '...o.o.o...',
  '.o#######..',
  '##x#o#o####',
  '##########.',
  '..##o#o##oo',
  '..#.....#..',
  '.##....##..',
]);
const wombat = () => picture([11, 9, 7], 2, [
  '.#.######..',
  '.#########.',
  '##x########',
  'o##########',
  '###########',
  '..##o..o##.',
  '..##...##..',
]);


const seal = () => picture([11, 9, 7], 2, [
  '.###...o.',
  '#x##..oo.',
  '#######oo',
  '.#######.',
  '..oo.oo..',
]);
const penguin = () => picture([9, 11, 7], 2, [
  '..###..',
  '.#####.',
  '.#x#x#.',
  '.##o##.',
  '##ooo##',
  '##ooo##',
  '##ooo##',
  '.#ooo#.',
  '.oo.oo.',
]);
const snowflake = () => picture([11, 11, 5], 0, [
  '...###...',
  '.#..#..#.',
  '.##.#.##.',
  '#.##o##.#',
  '####o####',
  '#.##o##.#',
  '.##.#.##.',
  '.#..#..#.',
  '...###...',
]);

const tongueleaf = () => picture([9, 11, 5], 1, [
  '...#...',
  '..#o#..',
  '.##o##.',
  '.##o##.',
  '.##o##.',
  '.##o##.',
  '..#o#..',
  '...o...',
  '..oo...',
]);
const newt = () => picture([11, 9, 7], 1, [
  '.###....#',
  '#x##...##',
  '#########',
  '########.',
  '.oo..oo..',
  '.o....o..',
]);

const combdino = () => picture([11, 11, 7], 1, [
  '.oo......',
  '.ooo.....',
  '###x.....',
  '####....#',
  '..##...##',
  '..######.',
  '..o####..',
  '...#.##..',
  '..##.##..',
]);



const EYE = '#2b1c10';
const PINK = '#ec6f9c';
const YELLOW = '#f2bd1d';
const TABBY = '#e8912d';
const TEDDY = '#b67a3c';
const LILAC = '#a585e0';
const PUPPY = '#e0ae72';
const PANDA = '#f6f0dd';
const LEAF = '#3f9a3c';
const VERMILION = '#d8381f';
const COBALT = '#1f55c2';
const VERDIGRIS = '#118a76';
const MADDER = '#b81f58';
const OCHRE = '#d98a0b';
const VIOLET = '#6a35b5';
const JADE = '#1f8f5f';
const RUST = '#b4541f';
const LAPIS = '#1c4fa8';
const FAIENCE = '#12949c';
const GOLD = '#d9a017';
const NILE = '#4d7d34';



export const DRAWERS = Object.freeze([
  Object.freeze({
    id: 'chalk',
    levels: Object.freeze([
      { id: 'heart', shape: heart, mat: allChalk, pigment: VERMILION, mallet: false, pad: 0 },
      { id: 'duck', shape: duck, mat: allChalk, pigment: YELLOW, accent: '#e8641a', eye: EYE, mallet: false, pad: 0 },
      { id: 'icecream', shape: icecream, mat: allChalk, pigment: PINK, accent: '#d99a3e', mallet: false, pad: 0 },
    ]),
  }),
  Object.freeze({
    id: 'limestone',
    levels: Object.freeze([
      { id: 'cat', shape: cat, mat: beds(11), pigment: TABBY, accent: PINK, eye: EYE, mallet: true, pad: 0 },
      { id: 'cupcake', shape: cupcake, mat: beds(23), pigment: PINK, accent: VERMILION, mallet: true, pad: 0 },
      { id: 'teddy', shape: teddy, mat: knots(5), pigment: TEDDY, accent: EYE, eye: EYE, mallet: true, pad: 0 },
    ]),
  }),
  Object.freeze({
    id: 'slate',
    levels: Object.freeze([
      { id: 'butterfly', shape: butterfly, mat: slate, pigment: COBALT, accent: YELLOW, eye: EYE, mallet: true, seams: { axis: 1, every: 3 }, pad: 0 },
      { id: 'flower', shape: flower, mat: slate, pigment: PINK, accent: YELLOW, eye: LEAF, mallet: true, seams: { axis: 2, every: 2 }, pad: 0 },
      { id: 'bunny', shape: bunny, mat: slate, pigment: LILAC, accent: PINK, eye: EYE, mallet: true, seams: { axis: 0, every: 3 }, pad: 0 },
    ]),
  }),
  Object.freeze({
    id: 'survey',
    levels: Object.freeze([
      { id: 'star', shape: star, mat: allChalk, pigment: YELLOW, eye: EYE, mallet: true, survey: true, pad: 0 },
      { id: 'puppy', shape: puppy, mat: beds(41), pigment: PUPPY, accent: '#7a4a22', eye: EYE, mallet: true, survey: true, pad: 0 },
      { id: 'panda', shape: panda, mat: knots(77), pigment: PANDA, eye: EYE, mallet: true, survey: true, pad: 0 },
    ]),
  }),
]);



const FOSSIL_DRAWERS = Object.freeze([
  Object.freeze({
    id: 'chalk',
    levels: Object.freeze([
      { id: 'cockle', shape: cockle, mat: allChalk, pigment: VERMILION, mallet: false, pad: 0 },
      { id: 'ammonite', shape: ammonite, mat: allChalk, pigment: COBALT, mallet: false, pad: 0 },
      { id: 'tooth', shape: tooth, mat: allChalk, pigment: OCHRE, mallet: false, pad: 0 },
    ]),
  }),
  Object.freeze({
    id: 'limestone',
    levels: Object.freeze([
      { id: 'trilobite', shape: trilobite, mat: beds(11), pigment: VERDIGRIS, mallet: true, pad: 0 },
      { id: 'seahorse', shape: seahorse, mat: beds(23), pigment: MADDER, mallet: true, pad: 0 },
      { id: 'wishbone', shape: wishbone, mat: knots(5), pigment: VERMILION, mallet: true, pad: 0 },
    ]),
  }),
  Object.freeze({
    id: 'slate',
    levels: Object.freeze([
      { id: 'fern', shape: fern, mat: slate, pigment: VERDIGRIS, mallet: true, seams: { axis: 1, every: 3 }, pad: 0 },
      { id: 'dragonfly', shape: dragonfly, mat: slate, pigment: COBALT, mallet: true, seams: { axis: 2, every: 2 }, pad: 0 },
      { id: 'crab', shape: crab, mat: slate, pigment: VERMILION, mallet: true, seams: { axis: 0, every: 3 }, pad: 0 },
    ]),
  }),
  Object.freeze({
    id: 'survey',
    levels: Object.freeze([
      { id: 'starfish', shape: starfish, mat: allChalk, pigment: OCHRE, mallet: true, survey: true, pad: 0 },
      { id: 'whelk', shape: whelk, mat: beds(41), pigment: MADDER, mallet: true, survey: true, pad: 0 },
      { id: 'serpent', shape: serpent, mat: knots(77), pigment: VIOLET, mallet: true, survey: true, pad: 0 },
    ]),
  }),
]);



const CHINA_SHEETS = Object.freeze({ axis: 1, every: 1 });
const CHINA_DRAWERS = Object.freeze([
  Object.freeze({
    id: 'shale',
    levels: Object.freeze([
      { id: 'carp', shape: carp, mat: shale, pigment: VERMILION, accent: YELLOW, eye: EYE, mallet: true, seams: CHINA_SHEETS, pad: 0 },
      { id: 'lotus', shape: lotus, mat: shale, pigment: PINK, accent: YELLOW, eye: LEAF, mallet: true, seams: CHINA_SHEETS, pad: 0 },
      { id: 'earlybird', shape: earlybird, mat: shale, pigment: COBALT, accent: OCHRE, eye: EYE, mallet: true, seams: CHINA_SHEETS, pad: 0 },
    ]),
  }),
  Object.freeze({
    id: 'deep',
    levels: Object.freeze([
      { id: 'longneck', shape: longneck, mat: shale, pigment: VERDIGRIS, mallet: true, seams: CHINA_SHEETS, pad: 0 },
      { id: 'plumed', shape: plumed, mat: shale, pigment: RUST, accent: YELLOW, eye: EYE, mallet: true, seams: CHINA_SHEETS, pad: 0 },
      { id: 'dragon', shape: dragon, mat: shale, shell: FLINT, pigment: JADE, accent: YELLOW, eye: EYE, mallet: true, seams: CHINA_SHEETS, pad: 0 },
    ]),
  }),
]);



const EGYPT_DRAWERS = Object.freeze([
  Object.freeze({
    id: 'sand',
    levels: Object.freeze([
      { id: 'ankh', shape: ankh, mat: sandstone, pigment: LAPIS, accent: GOLD, mallet: true, pad: 0 },
      { id: 'scarab', shape: scarab, mat: sandstone, pigment: FAIENCE, accent: LAPIS, eye: GOLD, mallet: true, pad: 0 },
      { id: 'walkingwhale', shape: walkingwhale, mat: sandstone, pigment: COBALT, accent: PANDA, eye: EYE, mallet: true, pad: 0 },
    ]),
  }),
  Object.freeze({
    id: 'tomb',
    levels: Object.freeze([
      { id: 'seacow', shape: seacow, mat: courses, pigment: MADDER, accent: LILAC, eye: EYE, mallet: true, pad: 0 },
      { id: 'sphinx', shape: sphinx, mat: courses, pigment: GOLD, accent: LAPIS, eye: EYE, mallet: true, pad: 0 },
      { id: 'crocodile', shape: crocodile, mat: courses, pigment: NILE, accent: YELLOW, eye: EYE, mallet: true, pad: 0 },
    ]),
  }),
]);



const AUSTRALIA_DRAWERS = Object.freeze([
  Object.freeze({
    id: 'opal',
    levels: Object.freeze([
      { id: 'koala', shape: koala, mat: vein(0.4, 5, 3, redrock), pigment: '#7f93a8', accent: PANDA, eye: EYE, mallet: true, pad: 0 },
      { id: 'kangaroo', shape: kangaroo, mat: vein(-0.5, 5, 7, redrock), pigment: OCHRE, accent: PANDA, eye: EYE, mallet: true, pad: 0 },
      { id: 'sealizard', shape: sealizard, mat: vein(0.3, 5, 12, redrock), pigment: COBALT, accent: FAIENCE, eye: EYE, mallet: true, pad: 0 },
    ]),
  }),
  Object.freeze({
    id: 'boulder',
    levels: Object.freeze([
      { id: 'platypus', shape: platypus, mat: vein(0.5, 6, 18, boulders(19)), pigment: VIOLET, accent: YELLOW, eye: EYE, mallet: true, pad: 0 },
      { id: 'thornylizard', shape: thornylizard, mat: vein(-0.4, 4, 21, boulders(29)), pigment: NILE, accent: YELLOW, eye: EYE, mallet: true, pad: 0 },
      { id: 'wombat', shape: wombat, mat: vein(0.4, 5, 33, boulders(37)), pigment: LAPIS, accent: PINK, eye: YELLOW, mallet: true, pad: 0 },
    ]),
  }),
]);



const ANTARCTICA_DRAWERS = Object.freeze([
  Object.freeze({
    id: 'ice',
    levels: Object.freeze([
      { id: 'seal', shape: seal, mat: ice, pigment: '#7f93a8', accent: LAPIS, eye: EYE, mallet: true, pad: 0 },
      { id: 'penguin', shape: penguin, mat: ice, pigment: LAPIS, accent: YELLOW, eye: PANDA, mallet: true, pad: 0 },
      { id: 'snowflake', shape: snowflake, mat: ice, pigment: COBALT, accent: PINK, mallet: true, pad: 0 },
    ]),
  }),
  Object.freeze({
    id: 'moraine',
    levels: Object.freeze([
      { id: 'tongueleaf', shape: tongueleaf, mat: moraine(13), pigment: LEAF, accent: OCHRE, mallet: true, pad: 0 },
      { id: 'newt', shape: newt, mat: moraine(27), pigment: VERMILION, accent: YELLOW, eye: EYE, mallet: true, pad: 0 },
      { id: 'combdino', shape: combdino, mat: moraine(41), pigment: VIOLET, accent: VERMILION, eye: YELLOW, mallet: true, pad: 0 },
    ]),
  }),
]);

export const COLLECTIONS = Object.freeze([
  Object.freeze({ id: 'favourites', drawers: DRAWERS }),
  Object.freeze({ id: 'fossils', drawers: FOSSIL_DRAWERS }),
]);


export const ABROAD = Object.freeze([
  Object.freeze({ id: 'china', drawers: CHINA_DRAWERS }),
  Object.freeze({ id: 'egypt', drawers: EGYPT_DRAWERS }),
  Object.freeze({ id: 'australia', drawers: AUSTRALIA_DRAWERS }),
  Object.freeze({ id: 'antarctica', drawers: ANTARCTICA_DRAWERS }),
]);

export const LEVELS = Object.freeze([...COLLECTIONS, ...ABROAD].flatMap((c) => c.drawers.flatMap((d) => d.levels.map((l) => Object.freeze({ ...l, drawer: d.id, collection: c.id })))));


export const levelsOf = (collection) => LEVELS.filter((l) => l.collection === collection);


export function buildSpec(level) {
  const shape = level.shape();
  const [nx, ny, nz] = shape.size;
  const beside = (x, y, z) => [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].some(([a, b, c]) => {
    const X = x + a, Y = y + b, Z = z + c;
    return X >= 0 && Y >= 0 && Z >= 0 && X < nx && Y < ny && Z < nz && shape.has(X, Y, Z);
  });
  const cells = (x, y, z) => (shape.has(x, y, z) ? { kind: TREASURE, tone: shape.tone(x, y, z) } : { kind: ROCK, mat: level.shell !== undefined && beside(x, y, z) ? level.shell : level.mat(x, y, z) });

  
  let sx = 0, sy = 0, sz = 0, count = 0;
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    if (shape.has(x, y, z)) { sx += x; sy += y; sz += z; count++; }
  }
  const my = sy / count, mz = sz / count;
  let best = null;
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) {
    let lo = -1, hi = -1;
    for (let x = 0; x < nx; x++) if (shape.has(x, y, z)) { if (lo < 0) lo = x; hi = x; }
    if (lo < 0) continue;
    const d = (y - my) ** 2 + (z - mz) ** 2 - (hi - lo) * 0.1;
    if (!best || d < best.d) best = { d, y, z, lo, hi };
  }
  const pins = [[best.lo, best.y, best.z], [best.hi, best.y, best.z]];

  const seams = [];
  if (level.seams) {
    const lim = shape.size[level.seams.axis];
    for (let at = level.seams.every - 1; at < lim - 1; at += level.seams.every) seams.push({ axis: level.seams.axis, at });
  }
  return { size: shape.size, cells, pins, seams, count };
}

export { hash, Shape };
export const LEVEL_KINDS = { ROCK, TREASURE };
