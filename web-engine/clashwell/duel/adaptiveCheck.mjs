



import { PHASE, createMatch, step } from './match.js';
import { afterRound, cpuKeys, createCpu } from './cpu.js';

const CAP = 60 * 60 * 20;
function play(human, cpu, seed) {
  const match = createMatch({ seed });
  while (match.phase !== PHASE.OVER && match.tick < CAP) {
    for (const e of step(match, [cpuKeys(human, match, 0), cpuKeys(cpu, match, 1)])) {
      if (e.type === 'round' && e.winner !== null) afterRound(cpu, e.winner === 0);
    }
  }
  return match;
}


export function winsAgainstAdaptive(skill, matches) {
  const cpu = createCpu({ seed: 5 });
  let wins = 0;
  for (let i = 0; i < matches; i += 1) if (play(createCpu({ skill, seed: 1000 + i }), cpu, 40 + i).winner === 0) wins += 1;
  return wins;
}
