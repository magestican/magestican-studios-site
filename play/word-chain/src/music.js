







export const MUSIC_NAMES = Object.freeze({
  all: { main: { ja: 'ジャズ', ko: '재즈', default: 'Jazz' }, local: { ja: 'ボレロ', ko: '볼레로', default: 'Bolero' } },
  ko: { main: '재즈', local: '첫차', snow: '눈 오는 역' },
});


export function musicFor(lang) {
  return lang === 'ko'
    ? { manifest: 'music-ko.json', homeLang: 'ko', names: MUSIC_NAMES.ko, tracks: ['local', 'snow', 'main'] }
    : { manifest: 'music.json', homeLang: 'vi', names: MUSIC_NAMES.all, tracks: ['main', 'local'] };
}






export function startWithFirstPress(music, { lang, saved = null, events = globalThis, isSwitch = () => false, after = () => {} }) {
  if (lang !== 'ko' || saved === 'off') return;
  const types = ['click', 'touchend', 'keydown']; 
  const go = (ev) => {
    for (const t of types) events.removeEventListener(t, go, true);
    if (isSwitch(ev) || music.isOn()) return;
    music.setOn(true);
    after();
  };
  for (const t of types) events.addEventListener(t, go, true);
}


export function trackAt({ lang, place, track }) {
  if (lang !== 'ko' || track === 'main') return track;
  return place === 'seungbu' ? 'snow' : 'local';
}
