




export const ITEM_ART = {
  spectacles: 'assets/items/spectacles/preview.webp',
  scissors: 'assets/items/scissors/preview.webp',
  pie: 'assets/items/pie/preview.webp',
  spur: 'assets/items/spur/preview.webp',
  oil: 'assets/items/oil/preview.webp',
  glowcap: 'assets/items/glowcap/preview.webp',
  button: 'assets/items/button/preview.webp', 
  root: 'assets/items/root/preview.webp',
  iron: 'assets/items/iron/preview.webp',
  night: 'assets/items/night/preview.webp',
  name: 'assets/items/name/preview.webp',
};


export const MEMORY_ART = {
  pie: 'assets/memories/memory-pie.webp',
  laugh: 'assets/memories/memory-laugh.webp',
  snow: 'assets/memories/memory-snow.webp',
  hat: 'assets/memories/hat/memory-hat.webp',
  lullaby: 'assets/memories/lullaby/candidate_3.webp',
  name: 'assets/memories/memory-name.webp',
};

export const memoryArtUrl = (id) => (MEMORY_ART[id] ? `./${MEMORY_ART[id]}` : null);
export const itemArtUrl = (id) => (ITEM_ART[id] ? `./${ITEM_ART[id]}` : null);
