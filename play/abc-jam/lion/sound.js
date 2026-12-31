

export function heard(samples, rate) {
  const win = Math.max(1, Math.round(rate * 0.01));
  let peak = 0;
  const level = [];
  for (let i = 0; i < samples.length; i += win) {
    let sum = 0;
    const end = Math.min(samples.length, i + win);
    for (let k = i; k < end; k += 1) sum += samples[k] * samples[k];
    const rms = Math.sqrt(sum / (end - i));
    level.push(rms);
    peak = Math.max(peak, rms);
  }
  const floor = peak * 0.03;
  const first = level.findIndex((v) => v > floor);
  if (first < 0) return { from: 0, length: 0.45 };
  const last = level.findLastIndex((v) => v > floor);
  const from = Math.max(0, first * win / rate - 0.02);
  return { from, length: Math.min(samples.length / rate, (last + 1) * win / rate + 0.04) - from };
}
