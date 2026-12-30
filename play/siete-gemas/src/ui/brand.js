
export const brand = name => `assets/brand/c/${name}.webp`;

export const border = (type, gold) => (type === 'unit' ? 'champion' : 'spell') + (gold ? '-gold' : '');

if (globalThis.document) {
  document.body.dataset.brand = 'c';
  for (const n of ['back', 'button', 'shrine', 'pack', 'title', 'panel', 'window-pack']) document.body.style.setProperty(`--${n}`, `url(${new URL(brand(n), document.baseURI)})`);
}
