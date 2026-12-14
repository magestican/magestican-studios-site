




import { ROOMS_LAYOUT, NPCS, npcSrc, paintingOf } from './rooms.js';
import { PROPS, propSrc } from './props.js';

export const roomSrc = (room) => `./assets/rooms/${paintingOf(room)}.webp`;


export const neighbours = (room) => Object.keys(ROOMS_LAYOUT[room]?.exits ?? {}).filter((r) => r in ROOMS_LAYOUT);


export function roomUrls(room) {
  const urls = [roomSrc(room)];
  for (const n of NPCS[room] ?? []) urls.push(npcSrc(n.art));
  for (const p of PROPS[room] ?? []) if (p.art) urls.push(propSrc(p.art, p.file));
  return [...new Set(urls)];
}


export class Warmer {
  constructor(make) {
    this.make = make;
    this.kept = new Map();
  }

  warm(urls) {
    for (const url of urls) {
      if (this.kept.has(url)) continue;
      const im = this.make();
      im.decoding = 'async';
      im.src = url;
      this.kept.set(url, im);
      im.decode?.().catch(() => {}); 
    }
  }

  
  enter(room) {
    this.warm(roomUrls(room));
    for (const r of neighbours(room)) this.warm(roomUrls(r));
  }

  
  all() {
    this.warm(Object.keys(ROOMS_LAYOUT).map(roomSrc));
  }
}
