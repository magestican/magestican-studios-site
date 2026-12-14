















import { COPY } from './copy.js';

export const DOORS = Object.freeze({
  wordle: '/play/guesswise/',
  bee: '/play/combword/',
  connections: '/play/groupseek/',
  strands: '/play/gridseek/',
});


export const DOOR_NAMES = Object.freeze({
  wordle: 'Guesswise',
  bee: 'Combword',
  connections: 'Groupseek',
  strands: 'Gridseek',
});


export const DOOR_SLUGS = Object.freeze(Object.fromEntries(
  Object.entries(DOORS).map(([kind, path]) => [kind, path.split('/').filter(Boolean).pop()]),
));






export function onlyGame(attr) {
  if (typeof attr !== 'string') return null;
  const hit = Object.entries(DOOR_SLUGS).find(([, slug]) => slug === attr);
  return hit ? hit[0] : null;
}


export function shellName(only, fallback) {
  return DOOR_NAMES[only] ?? fallback;
}






export function doorRedirect({ only = null, linkGame = null, search = '' } = {}) {
  if (!linkGame || !Object.hasOwn(DOORS, linkGame)) return null;
  if (only === linkGame) return null;
  return DOORS[linkGame] + (search || '');
}


export function frontDoorHtml(shellHtml, kind, { description, image = null, page = null }) {
  const name = DOOR_NAMES[kind];
  const url = `https://magesticanstudios.com${DOORS[kind]}`;
  if (!name) throw new Error(`no front door for ${kind}`);
  const title = `${name} - free word game, no timer | Magestican Studios`;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  
  
  const ld = (block) => {
    const data = JSON.parse(block);
    Object.assign(data, { name, url, description }, image ? { image } : {});
    return `<script type="application/ld+json">\n${JSON.stringify(data, null, 2)}\n  </script>`;
  };
  const swaps = [
    [/<html lang="en">/, `<html lang="en" data-only="${DOOR_SLUGS[kind]}">`],
    [/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`],
    [/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(description)}">`],
    [/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`],
    [/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(title)}">`],
    [/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(description)}">`],
    [/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${url}">`],
    [/<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${esc(title)}">`],
    [/<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${esc(description)}">`],
    [/<script type="application\/ld\+json">([\s\S]*?)<\/script>/, (_, block) => ld(block)],
    
    
    [/<p class="title-name">Wordburrow<\/p>/, `<p class="title-name">${name}</p>\n      <p class="title-line">${esc(COPY[kind].line)}</p>`],
    [/aria-label="Wordburrow\. Four word games\./, `aria-label="${name}. A word game.`],
    [/<noscript>[\s\S]*?<\/noscript>/, `<noscript>\n    <p>${name} needs JavaScript, and there is nothing else to download.\n    ${esc(description)}\n    <a href="../../${page || 'farmy-crosswords.html'}">Read about the game</a>.</p>\n  </noscript>`],
  ];
  if (image) {
    swaps.push([/<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${image}">`]);
    swaps.push([/<meta name="twitter:image" content="[^"]*">/, `<meta name="twitter:image" content="${image}">`]);
  }
  let out = shellHtml;
  for (const [re, to] of swaps) {
    if (!re.test(out)) throw new Error(`front door ${kind}: the shell's index.html no longer has ${re}`);
    out = out.replace(re, to);
  }
  
  out = out.replaceAll('"./src/', '"../farmy-crosswords/src/');
  out = out.replace(/<meta name="keywords" content="[^"]*">\s*/, '');
  return out;
}
