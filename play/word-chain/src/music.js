







export const MUSIC_NAMES = Object.freeze({
  all: { main: { ja: 'ジャズ', ko: '재즈', default: 'Jazz' }, local: { ja: 'ボレロ', ko: '볼레로', default: 'Bolero' } },
  ko: { main: '재즈', local: '첫차', snow: '눈 오는 역' },
});


export function musicFor(lang) {
  return lang === 'ko'
    ? { manifest: 'music-ko.json', homeLang: 'ko', names: MUSIC_NAMES.ko, tracks: ['local', 'snow', 'main'] }
    : { manifest: 'music.json', homeLang: 'vi', names: MUSIC_NAMES.all, tracks: ['main', 'local'] };
}


export function trackAt({ lang, place, track }) {
  if (lang !== 'ko' || track === 'main') return track;
  return place === 'seungbu' ? 'snow' : 'local';
}
