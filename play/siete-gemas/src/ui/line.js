
import { UI } from './text.js';
export function line(text, css = '') { const e = document.createElement('p'); e.className = 'says'; e.style.cssText = css; e.innerHTML = `<b>${UI.guide}</b> ${text}`; return e; }
