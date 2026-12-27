






export const ROUNDS = 10;
export const worthOf = (round, rounds = ROUNDS) => (round === rounds - 1 ? 2 : 1);


export const hundredths = (ms) => Math.round(ms / 10);






export function scoreRound(runs, worth = 1) {
  const n = runs.length;
  const found = runs.filter((r) => Number.isFinite(r.ms)).sort((a, b) => hundredths(a.ms) - hundredths(b.ms) || a.seat - b.seat);
  const out = [];
  let place = 0;
  found.forEach((r, i) => {
    
    if (i === 0 || hundredths(r.ms) !== hundredths(found[i - 1].ms)) place = i + 1;
    out.push({ seat: r.seat, ms: r.ms, place, points: (n - place + 1) * worth });
  });
  for (const r of runs) if (!Number.isFinite(r.ms)) out.push({ seat: r.seat, ms: null, place: null, points: 0 });
  return out;
}


export function standings(people) {
  const rows = [...people].sort((a, b) => b.score - a.score || a.seat - b.seat);
  let place = 0;
  return rows.map((p, i) => {
    if (i === 0 || p.score !== rows[i - 1].score) place = i + 1;
    return { seat: p.seat, score: p.score, place };
  });
}
