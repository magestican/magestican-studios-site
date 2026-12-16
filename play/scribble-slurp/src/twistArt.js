












export const TWIST_WORDS = { giant: 'Giant Slurpies!', zippy: 'Zippy Slurpies!', sticky: 'Sticky paint!', quick: 'Quick draw!' };


export const TWIST_ART = {
  giant: [{ src: 'slurpy_mint.webp', h: 1 }, { src: 'slurpy_red.webp', h: 0.45 }],
  zippy: [{ src: 'slurpy_sky.webp', h: 0.55, motion: 'zip' }],
  sticky: [{ paint: '#e8443a', h: 0.7 }],
  quick: [{ src: 'bristle_pip.webp', h: 1, motion: 'rush' }],
};


export function twistFigures(id) {
  return TWIST_ART[id] || [];
}
