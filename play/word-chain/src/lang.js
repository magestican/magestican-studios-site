





import { useLanguage } from '../../../web-engine/i18n/tr.js';
import { gameLang, zhScript } from '../../../web-engine/i18n/gameNames.js';

const KEYS = [
  'Play music', 'Stop the music', 'Music on.', 'Music off.', 'Share {game}', 'Link copied', 'Copy this link:',
  " (I'm level {level})",
  'Join my {game} game{lv} - room {code}. Opens in your browser, no download:',
  'Play {game} with me{lv} - opens in your browser, no download:',
];
const table = (...lines) => Object.freeze(Object.fromEntries(KEYS.map((k, i) => [k, lines[i]])));

export const DICTS = Object.freeze({
  es: table('Poner música', 'Parar la música', 'Música activada.', 'Música apagada.', 'Compartir {game}', 'Enlace copiado', 'Copia este enlace:',
    ' (soy nivel {level})',
    'Únete a mi partida de {game}{lv}: sala {code}. Se abre en el navegador, sin descargas:',
    'Juega a {game} conmigo{lv}. Se abre en el navegador, sin descargas:'),
  pt: table('Tocar música', 'Parar a música', 'Música ligada.', 'Música desligada.', 'Compartilhar {game}', 'Link copiado', 'Copie este link:',
    ' (sou nível {level})',
    'Entre na minha partida de {game}{lv}: sala {code}. Abre no navegador, sem baixar nada:',
    'Jogue {game} comigo{lv}. Abre no navegador, sem baixar nada:'),
  tl: table('Patugtugin ang musika', 'Itigil ang musika', 'May musika na.', 'Wala nang musika.', 'Ibahagi ang {game}', 'Nakopya ang link', 'Kopyahin ang link na ito:',
    ' (level {level} ako)',
    'Sumali sa laro ko sa {game}{lv}: room {code}. Bubukas sa browser, walang ida-download:',
    'Maglaro tayo ng {game}{lv}. Bubukas sa browser, walang ida-download:'),
  ja: table('音楽を流す', '音楽を止める', '音楽オン', '音楽オフ', '{game}をシェア', 'リンクをコピーしました', 'このリンクをコピーしてください：',
    '（レベル{level}です）',
    '{game}でいっしょに遊びませんか{lv}。部屋コードは {code}。ブラウザで開けて、ダウンロードはいりません：',
    '{game}でいっしょに遊びませんか{lv}。ブラウザで開けて、ダウンロードはいりません：'),
  ko: table('음악 켜기', '음악 끄기', '음악을 켰어요.', '음악을 껐어요.', '{game} 공유하기', '링크를 복사했어요', '이 링크를 복사하세요:',
    ' (저는 레벨 {level}이에요)',
    '{game} 같이 해요{lv}. 방 코드는 {code}예요. 다운로드 없이 브라우저에서 바로 열려요:',
    '{game} 같이 해요{lv}. 다운로드 없이 브라우저에서 바로 열려요:'),
  id: table('Putar musik', 'Hentikan musik', 'Musik menyala.', 'Musik mati.', 'Bagikan {game}', 'Tautan disalin', 'Salin tautan ini:',
    ' (aku level {level})',
    'Ikut permainan {game} denganku{lv}: ruang {code}. Terbuka di browser, tanpa unduhan:',
    'Main {game} denganku{lv}. Terbuka di browser, tanpa unduhan:'),
  vi: table('Bật nhạc', 'Tắt nhạc', 'Đã bật nhạc.', 'Đã tắt nhạc.', 'Chia sẻ {game}', 'Đã sao chép liên kết', 'Hãy sao chép liên kết này:',
    ' (tôi ở cấp {level})',
    'Vào ván {game} của tôi nhé{lv}: phòng {code}. Mở ngay trong trình duyệt, không cần tải về:',
    'Chơi {game} với tôi nhé{lv}. Mở ngay trong trình duyệt, không cần tải về:'),
  zh: table('播放音乐', '关闭音乐', '音乐已打开。', '音乐已关闭。', '分享 {game}', '链接已复制', '复制这个链接：',
    '（我是 {level} 级）',
    '来和我一起玩 {game} 吧{lv}。房间号是 {code}，在浏览器里打开，不用下载：',
    '来和我一起玩 {game} 吧{lv}。在浏览器里打开，不用下载：'),
});





export function pageLang(...from) {
  const l = gameLang(from[0] ?? globalThis.location, from[1] ?? globalThis.localStorage, from[2] ?? globalThis.navigator, { zh: true });
  return zhScript(l) ? 'zh' : l;
}


useLanguage(DICTS, pageLang(), null);
