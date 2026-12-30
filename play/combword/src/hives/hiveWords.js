


export function keyOf(word) {
  return String(word).toUpperCase().normalize('NFD').replace(/N\u0303/g, 'Ñ').replace(/[\u0300-\u036f]/g, '');
}


export function packWords(sorted) {
  let last = ''; let out = '';
  for (const w of sorted) {
    let n = 0;
    while (n < last.length && n < w.length && last[n] === w[n]) n += 1;
    out += n.toString(36) + w.slice(n);
    last = w;
  }
  return out;
}


export function unpackWords(packed) {
  const out = new Set(); let last = '';
  for (const [, n, rest] of packed.matchAll(/([0-9a-z])([A-ZÑ]*)/g)) {
    last = last.slice(0, parseInt(n, 36)) + rest;
    out.add(last);
  }
  return out;
}
