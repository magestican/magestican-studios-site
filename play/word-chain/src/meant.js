




export const QUIET_MS = 280;

export const READ_MS = 500;


export function createMeant({ now = () => performance.now(), quiet = QUIET_MS } = {}) {
  let last = -Infinity;
  return () => {
    const t = now();
    const good = t - last >= quiet;
    last = t;
    return good;
  };
}


export const asked = (word, lang) => (lang === 'es' ? `¿${word}?` : lang === 'ja' ? `${word}？` : `${word}?`);





export function createAsk({ now, risks }) {
  let meant = null;
  return {
    asking: () => meant !== null,
    
    press() {
      if (!risks()) { meant = null; return true; }
      if (!meant) { meant = createMeant({ now, quiet: READ_MS }); meant(); return false; }
      if (!meant()) return false;
      meant = null;
      return true;
    },
    forget() { meant = null; },
  };
}
