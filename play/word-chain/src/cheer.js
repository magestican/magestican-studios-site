





export const BITS = 64;
const COLOURS = ['var(--coral)', '#f6ecd2', 'var(--sea)', '#f2c14e'];


export function bits(n = BITS) {
  return Array.from({ length: n }, (_, k) => {
    const at = (k * 0.618034) % 1; 
    return {
      x: Math.round(at * 1000) / 10,
      size: 8 + (k * 5) % 7,
      wait: (k * 137) % 1700,
      fall: 2600 + (k * 211) % 1300,
      sway: ((k * 53) % 60) - 30,
      colour: COLOURS[k % COLOURS.length],
    };
  });
}


export function cheer(screen, train, w = window) {
  const d = screen.ownerDocument;
  screen.querySelector(':scope > .rw-bits')?.remove();
  if (w.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return null;
  const layer = d.createElement('i');
  layer.className = 'rw-bits';
  layer.setAttribute('aria-hidden', 'true');
  for (const b of bits()) {
    const bit = d.createElement('b');
    bit.style.cssText = `--x:${b.x}%;--s:${b.size}px;--w:${b.wait}ms;--f:${b.fall}ms;--y:${b.sway}px;--c:${b.colour}`;
    layer.append(bit);
  }
  screen.prepend(layer);
  train?.classList.add('is-cheering');
  w.setTimeout(() => { layer.remove(); train?.classList.remove('is-cheering'); }, 5700);
  return layer;
}
