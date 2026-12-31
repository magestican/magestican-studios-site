









export const MUSIC_TRACKS = Object.freeze(['main', 'local', 'snow']);
export const MUSIC_NAMES = Object.freeze({
  main: { en: 'Pass it on', ko: '이어받기', zh: '传下去', ja: '次の音', vi: 'Nối nhịp', es: 'Pásala', pt: 'Passa a vez', id: 'Teruskan', tl: 'Ipasa mo', default: 'Pass it on' },
  local: { en: 'Next stop', ko: '다음 역', zh: '下一站', ja: '次の駅', vi: 'Ga kế tiếp', es: 'Próxima parada', pt: 'Próxima parada', id: 'Stasiun depan', tl: 'Susunod na hinto', default: 'Next stop' },
  snow: { en: 'Night snow', ko: '밤눈', zh: '夜雪', ja: '夜の雪', vi: 'Tuyết đêm', es: 'Nieve de noche', pt: 'Neve à noite', id: 'Salju malam', tl: 'Niyebe sa gabi', default: 'Night snow' },
});
const SNOWY = Object.freeze(['seungbu', 'chujeon']);


export const homeTrack = (lang) => (lang === 'ko' ? 'local' : 'main');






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
  const home = homeTrack(lang);
  if (track !== home && track !== 'snow') return track;
  return SNOWY.includes(place) ? 'snow' : home;
}
