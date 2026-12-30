








import { audio } from './unlock.js';
import { XANDER_LINES } from '../../../../web-engine/horror/barks.js';
import { INTRO_SHOTS } from '../../../../web-engine/horror/intro.js';


export const FILM_LINES = Object.freeze(INTRO_SHOTS.flatMap((s) => s.cues).filter((c) => c.kind === 'xander').map((c) => c.voxId));

const AT_ONCE = 4;       
const RATE = 24_000;     
const FIRST = ['firstSight', 'sight', 'firstShot', 'kill', 'hurt', 'lowHealth', 'lowAmmo', 'empty'];


export function soonest() {
  const place = (l) => { const i = FIRST.indexOf(l.trigger); return i < 0 ? FIRST.length : i; };
  return XANDER_LINES.filter((l) => !l.deck).sort((a, b) => place(a) - place(b));
}

const deckOf = new Map(XANDER_LINES.filter((l) => l.deck).map((l) => [`x_${l.id}`, l.deck]));

export function makeXanderVoice({
  out = audio, get = (url) => fetch(url), Offline = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext,
} = {}) {
  const lines = new Map();      
  const coming = new Map();     
  const failed = new Map();     
  let deckNow = null;
  let small = null;             
  let filling = false;

  async function decode(ctx, bytes) {
    if (small === null) { try { small = new Offline(1, 1, RATE); } catch { small = false; } }
    if (small) {
      try {
        const buf = await small.decodeAudioData(bytes.slice(0));   
        if (buf) return buf;
      } catch {  }
    }
    return ctx.decodeAudioData(bytes);
  }

  
  function bring(ctx, id) {
    if (lines.has(id)) return true;
    if (!coming.has(id)) {
      const file = `${id.replaceAll('_', '-')}.m4a`;   
      coming.set(id, (async () => {
        try {
          const r = await get(new URL(`../../assets/sfx/xander/${file}`, import.meta.url));
          if (!r.ok) throw new Error(`${file} ${r.status}`);
          const buf = await decode(ctx, await r.arrayBuffer());
          if (!deckOf.has(id) || deckOf.get(id) === deckNow) lines.set(id, buf);   
          failed.delete(id);
          return true;
        } catch (e) { failed.set(id, String(e?.message || e)); return false; } finally { coming.delete(id); }
      })());
    }
    return coming.get(id);
  }

  async function all(ids) {
    const ctx = out.ensure();
    if (!ctx) return false;
    return (await Promise.all(ids.map((id) => bring(ctx, id)))).every(Boolean);
  }

  async function fill() {
    if (filling) return;
    filling = true;
    const queue = soonest().map((l) => `x_${l.id}`);
    await Promise.all(Array.from({ length: AT_ONCE }, async () => { while (queue.length) await all([queue.shift()]); }));
    filling = false;
  }

  return {
    loadFilm: () => all(FILM_LINES),

    
    async loadDeck(deck) {
      deckNow = deck;
      for (const id of [...lines.keys()]) if (deckOf.has(id) && deckOf.get(id) !== deck) lines.delete(id);
      const here = await all([...deckOf.keys()].filter((id) => deckOf.get(id) === deck));
      if (out.ensure()) fill();
      return here;
    },

    get: (id) => lines.get(id),
    get ready() { return lines.size; },
    get failure() { return [...failed.values()][0] || null; },
  };
}
