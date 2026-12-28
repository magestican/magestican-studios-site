

export const TALLY_KEY = 'feh.tally';

export const newTally = () => ({ secs: 0, down: 0, deaths: 0 });
const whole = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);

export function readTally(raw) {
  try {
    const t = JSON.parse(raw) || {};
    return { secs: whole(t.secs), down: whole(t.down), deaths: whole(t.deaths) };
  } catch { return newTally(); }
}

export function loadTally() {
  try { return readTally(localStorage.getItem(TALLY_KEY)); } catch { return newTally(); }
}

export function saveTally(t) {
  try { localStorage.setItem(TALLY_KEY, JSON.stringify({ secs: whole(t.secs), down: whole(t.down), deaths: whole(t.deaths) })); } catch {  }
}


export function tallyRows(t) {
  const s = whole(t.secs); const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60);
  const two = (n) => String(n).padStart(2, '0');
  return [
    ['Time on station', h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`],
    ['Livestock put down', String(whole(t.down))],
    ['Deaths', String(whole(t.deaths))],
  ];
}
