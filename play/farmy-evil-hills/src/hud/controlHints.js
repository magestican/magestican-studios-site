













export function emptyTrigger(w) {
  if (!w || !w.spec) return null;
  if (w.spec.ammoPerShot === 0 || w.ammo === Infinity) return null;
  if (w.reloading > 0) return null;
  if (w.ammo >= w.spec.ammoPerShot) return null;
  return w.reserve > 0 ? 'reload' : 'dry';
}


export function wantsReload(w) {
  return emptyTrigger(w) === 'reload';
}

const KEY_HINT = '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> move &nbsp;&middot;&nbsp; '
  + '<kbd>SHIFT</kbd> run &nbsp;&middot;&nbsp; <b>click</b> fire &nbsp;&middot;&nbsp; '
  + '<kbd>R</kbd> reload &nbsp;&middot;&nbsp; '
  + '<kbd>Q</kbd> aim low &nbsp;&middot;&nbsp; <kbd>E</kbd> use &nbsp;&middot;&nbsp; <kbd>ESC</kbd> menu';

const PAD_HINT = '<kbd>L</kbd> move &nbsp;&middot;&nbsp; <kbd>B</kbd> run &nbsp;&middot;&nbsp; '
  + '<kbd>RT</kbd> fire &nbsp;&middot;&nbsp; <kbd>X</kbd> reload &nbsp;&middot;&nbsp; '
  + '<kbd>LT</kbd> aim low &nbsp;&middot;&nbsp; <kbd>A</kbd> use &nbsp;&middot;&nbsp; <kbd>START</kbd> menu';


export function hintFor(device) {
  if (device === 'pad') return PAD_HINT;
  if (device === 'touch') return '';
  return KEY_HINT;
}


export function reloadCall(device) {
  if (device === 'pad') return '<kbd>X</kbd> reload &nbsp;&middot;&nbsp; or pull <kbd>RT</kbd>';
  if (device === 'touch') return 'tap RELOAD';
  return '<kbd>R</kbd> reload &nbsp;&middot;&nbsp; or click';
}


export function lowCall(device) {
  if (device === 'pad') return '<kbd>LT</kbd> aim low';
  if (device === 'touch') return '';
  return '<kbd>Q</kbd> aim low';
}










export function fireLabel(w, { struggling = false } = {}) {
  if (struggling && !w?.spec?.breaksGrapple) return 'MASH';
  if (w?.reloading > 0) return 'LOADING';   
  return { reload: 'RELOAD', dry: 'HIT' }[emptyTrigger(w)] || 'FIRE';   
}


export function lockerHint(device, hidden) {
  const k = device === 'pad' ? '<kbd>A</kbd>' : (device === 'touch' ? '<b>USE</b>' : '<kbd>E</kbd>');
  return `${k} ${hidden ? 'come out' : 'hide'}`;
}
