




























import { playFile, preloadFiles, claimUiSounds } from '../../../web-engine/brand/uiSound.js';







const UI_FOLDER = /\/assets\/ui\/(?:[a-z0-9-]+\/)?$/;


export function takeFiles(name, count = 1) {
  return Array.from({ length: Math.max(1, count) }, (_, i) => (i ? `${name}_${i + 1}.wav` : `${name}.wav`));
}









export function createGameSfx(baseUrl, names, takes = {}, random = Math.random, gains = {}) {
  const urls = Object.freeze(Object.fromEntries(names.map((n) => [n,
    Object.freeze(takeFiles(n, takes[n]).map((f) => new URL(f, baseUrl).href))])));
  preloadFiles(Object.values(urls).flat());
  const last = {};
  const gainOf = (name) => {
    const g = Object.prototype.hasOwnProperty.call(gains, name) ? Number(gains[name]) : 1;
    return Number.isFinite(g) && g >= 0 ? g : 1;
  };
  const kit = {
    names: Object.freeze([...names]),
    urls,
    
    play(name, rate = 1) {
      if (!Object.prototype.hasOwnProperty.call(urls, name)) return false;
      const list = urls[name];
      let i = Math.floor(random() * list.length) % list.length;
      if (list.length > 1 && i === last[name]) i = (i + 1) % list.length;
      last[name] = i;
      return playFile(list[i], gainOf(name), rate);
    },
    
    gainOf,
    
    lastTake(name) {
      return last[name];
    },
  };
  if (UI_FOLDER.test(new URL('.', new URL('x', baseUrl)).pathname)) claimUiSounds((name) => { kit.play(name); });
  return kit;
}
