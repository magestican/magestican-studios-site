

import { animal } from './shapes.js';
import { open, place } from './scenery.js';


export const make = ([kind, which]) => (kind === 'animal' ? { lights: animal(which) } : kind === 'open' ? open() : place(which));

if (typeof document === 'undefined') globalThis.onmessage = (e) => { for (const what of e.data) { const made = make(what); postMessage({ what, made }, Object.values(made).filter((v) => v.buffer).map((v) => v.buffer)); } };
