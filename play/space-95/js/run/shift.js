

import { sheetNews } from '../game/goals.js';
import { PARS } from '../game/pars.js';
import { readProgress, recordShift } from '../game/progress.js';
import { nextOf, nextShift } from '../game/roster.js';
import { secretIndex } from '../sim/intel.js';


export const DARK = 0.42;


export const INTEL = [0.4, 0.5, 0.6, 0.7, 0.8, 0.9];




export const intelFor = (shift, minutes, all) => shift.intel.filter((_, i) => minutes >= INTEL[i] * all - 1e-9);


export const mapPage = (save) => `?level=${nextShift(save)}&menu=map`;








export function fileRun({ shift, end }, key, { minutes, all, lost, partial }, site) {
  const time = end + lost;
  const found = intelFor(shift, minutes, all);
  const before = readProgress();
  let save = before;
  for (const slot of shift.slots) {
    const entities = shift.intel.filter((e) => e.slot === slot);
    save = recordShift({ id: slot, entities }, { cleared: true, time, found: new Set(found.map((e) => e.id)), partial });
  }
  for (const e of found) if (e.specimen) site.seen('specimens', e.id);
  for (const id of shift.met ?? []) site.seen('miniBosses', id);
  const [level] = shift.slots;
  const underPar = !partial && time <= PARS[level - 1];
  site.shiftEnd({ save, level, slots: shift.slots, cleared: true, seconds: time, underPar, coop: false });
  const own = shift.intel.map((e) => save.secrets[secretIndex(e.slot, e.specimen ? 'specimen' : e.secret)]);
  const intel = own.filter(Boolean).length;
  
  const lacks = own.indexOf(false);
  const won = sheetNews(before, save, level).prizes.map((p) => p.name);
  const filed = intel === own.length ? `All ${own.length} Intel filed` : `Next Intel: ${Math.ceil(INTEL[lacks] * all)} minutes`;
  return {
    intel,
    
    line: won.length > 1 ? `${won.length} new prizes` : won.length ? `Prize: ${won[0]}` : filed,
    prizes: won,
    next: `?level=${nextOf(key)}&menu=clockin`,
  };
}
