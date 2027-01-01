

export const HOME = 'https://magesticanstudios.com/play/abc-jam/bear/';
export const WORDS = Object.freeze({
  hant: {
    tag: 'zh-Hant', name: '繁', title: '你畫的熊', draw: '畫一個 B', bigger: '再畫大一點', film: '存影片', post: '發到 Threads', yours: '你的 B 呢？',
    filming: '正在錄，先別離開這一頁。', broke: '錄到一半斷了，再試一次。', cannot: '這個瀏覽器存不了影片。用手機錄螢幕，或換 Safari、Chrome 打開。',
    inApp: '存不了？點右上角，用瀏覽器打開這一頁。', done: '好了。', share: '分享', save: '儲存', back: '返回',
    says: '我畫了一個 B。牠站起來，走了幾步，倒了。你的 B 會怎麼走？',
  },
  hans: {
    tag: 'zh-Hans', name: '简', title: '你画的熊', draw: '画一个 B', bigger: '再画大一点', film: '存视频', post: '发到 Threads', yours: '你的 B 呢？',
    filming: '正在录，先别离开这一页。', broke: '录到一半断了，再试一次。', cannot: '这个浏览器存不了视频。用手机录屏，或换 Safari、Chrome 打开。',
    inApp: '存不了？点右上角，用浏览器打开这一页。', done: '好了。', share: '分享', save: '保存', back: '返回',
    says: '我画了一个 B。它站起来，走了几步，倒了。你的 B 会怎么走？',
  },
  en: {
    tag: 'en', name: 'EN', title: 'The bear you drew', draw: 'Draw a B', bigger: 'A bit bigger', film: 'Save the film', post: 'Post on Threads', yours: 'And your B?',
    filming: 'Recording. Stay on this page.', broke: 'The film broke off half way. Try once more.',
    cannot: 'This browser cannot save a film. Record your screen, or open the page in Safari or Chrome.',
    inApp: 'Not saving? Open this page in your browser.', done: 'Done.', share: 'Share', save: 'Save', back: 'Back',
    says: 'I drew a B. It got up, took a few steps and fell over. How does yours walk?',
  },
});


export function pickWords(search = '', spoken = []) {
  const asked = new URLSearchParams(search).get('lang')?.toLowerCase();
  if (WORDS[asked]) return asked;
  for (const l of asked ? [asked, ...spoken] : spoken) {
    if (/^zh\b.*(hant|tw|hk|mo)/i.test(l)) return 'hant';
    if (/^(zh|cmn|yue)/i.test(l)) return 'hans';
    if (/^en/i.test(l)) return 'en';
  }
  return 'en';
}


export const signature = (lang, page, before = '') => (lang === 'hans' ? 'ABC Jam' : `${before}${page.replace(/^https:\/\/|\/$/g, '')}`);


export const PLACES = Object.freeze(['yt', 'th', 'ig', '4388', 'list', 'jam', 'site']);
export const cameFrom = (search = '', before = '') => {
  const f = new URLSearchParams(search).get('from');
  if (f) return PLACES.includes(f) ? f : 'other';
  return before.startsWith(new URL('/', HOME).href) ? 'site' : 'none';
};


export function threadsPost(w) {
  const q = new URLSearchParams({ text: w.says, url: `${HOME}?from=th`, tag: '網頁小遊戲' });
  return `https://www.threads.com/intent/post?${q}`;
}
