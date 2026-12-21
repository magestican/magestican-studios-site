












export const LOCKER_WALL_SHARE = 0.78;

const lumOf = (s) => {
  let t = 0; const n = s.width * s.height;
  for (let i = 0; i < n; i += 1) t += 0.2126 * s.data[i * 4] + 0.7152 * s.data[i * 4 + 1] + 0.0722 * s.data[i * 4 + 2];
  return t / n;
};





export function lockerPaint(arch, kit) {
  const t = arch.palette.trim;
  const c = [(t >> 16) & 255, (t >> 8) & 255, t & 255];
  const mx = Math.max(...c, 1);
  const hue = c.map((v) => v / mx);
  const hueLum = 0.2126 * hue[0] + 0.7152 * hue[1] + 0.0722 * hue[2];
  const k = Math.min(1, (LOCKER_WALL_SHARE * lumOf(kit.wallA)) / (lumOf(kit.steel) * hueLum));
  return hue.map((v) => v * k);
}


export const STEEL_WALL_SHARE = 0.82;







export function steelShade(kit) {
  const k = Math.min(1, (STEEL_WALL_SHARE * lumOf(kit.wallA)) / lumOf(kit.steel));
  return [k, k, k];
}


export function tintSheet(sheet, mul) {
  const data = new Uint8ClampedArray(sheet.data);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = data[i] * mul[0];
    data[i + 1] = data[i + 1] * mul[1];
    data[i + 2] = data[i + 2] * mul[2];
  }
  return { ...sheet, width: sheet.width, height: sheet.height, data };
}





export const LOCKER_DOOR = Object.freeze({
  leaf: { w: 0.66, h: 1.9, d: 0.035 },
  vent: { x: 0, y: 0.6, w: 0.42, h: 0.26 },
  handle: { x: -0.25, y: 0.05, w: 0.04, h: 0.2, d: 0.04 },
});
