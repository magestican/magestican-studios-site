





export const LANG_KEY = 'abcjam-lang';


export function pickLang(stored, languages = []) {
  if (stored === 'zh' || stored === 'en') return stored;
  return /^zh\b/i.test(String(languages[0] || '')) ? 'zh' : 'en';
}


export const ZH = Object.freeze({
  bookLetters: '字母', bookWords: '单词', bookPrizes: '奖品', bookDinos: '恐龙', bookPuzzles: '拼图',
  play: '开始', home: '回首页', sayAgain: '再说一遍', kbToAbc: '字母表', kbToKeys: '电脑键盘',
  resetAsk: '重新开始', resetSure: '清掉所有贴纸', towerAgain: '再搭一次',
  voiceTeacher: '老师', voiceWizard: '巫师', voiceLabel: '声音',
  freeJam: '自由弹', wordBuilder: '拼单词', letterRain: '字母气球', stickerBook: '贴纸本', dinoEggs: '恐龙蛋',
  dinoMatch: '找恐龙', blockTower: '搭积木', abcPuzzles: '字母拼图', letterHunt: '找字母', drawBear: '画小熊',
  kbToAbcSpoken: '按字母顺序排', kbToKeysSpoken: '按电脑键盘排',
  stepShort: '短音', stepPairs: '两个字母一个音', stepMore: '更多组合',
  balloon: '气球 {letter}', letterNotYet: '{letter}，还没拿到', wordNotYet: '还没拿到', progressOf: '{n}，共 {total}',
  prizeAlphabet: '唱完整个字母表', prizeBalloons: '{n} 个气球', prizeBook: '贴纸本贴满了', prizeDinos: '所有恐龙蛋',
  prizeFound: '找到 {n} 只恐龙', prizePuzzles: '五幅拼图', prizePuzzlesAll: '所有拼图', prizeHunt: '整本漫画', prizeWon: '拿到新奖品了',
  towerLevel: '第 {n} 关', towerPoints: '{n} 分', towerBest: '最高 {n}', towerBomb: '炸弹',
  puzzlePiece: '拼图块 {letter}', huntLetter: '字母 {letter}', huntPage: '第 {n} 页，共 {total} 页',
  puzzleNames: Object.freeze({ unicorn: '独角兽', dino: '恐龙', princess: '公主', dino_family: '恐龙一家', party: '生日野餐',
    night: '独角兽和月亮', pond: '恐龙池塘', sea: '公主的船', parade: '恐龙游行', kite: '风筝' }),
});


export const MEANING = Object.freeze({
  apple: '苹果', bear: '熊', cat: '猫', dog: '狗', egg: '鸡蛋', fish: '鱼', grapes: '葡萄', hat: '帽子', 'ice cream': '冰淇淋', juice: '果汁',
  key: '钥匙', lion: '狮子', moon: '月亮', nose: '鼻子', octopus: '章鱼', pig: '猪', queen: '女王', rainbow: '彩虹', sun: '太阳', tiger: '老虎',
  umbrella: '雨伞', violin: '小提琴', whale: '鲸鱼', fox: '狐狸', yarn: '毛线', zebra: '斑马',
  bus: '公共汽车', cup: '杯子', bed: '床', ant: '蚂蚁', map: '地图', duck: '鸭子', sheep: '绵羊', bee: '蜜蜂', tree: '树', clock: '时钟',
  frog: '青蛙', milk: '牛奶', star: '星星', car: '汽车', corn: '玉米', boat: '船', train: '火车', bird: '鸟', owl: '猫头鹰', cow: '奶牛',
  t_rex: '霸王龙', triceratops: '三角龙', stegosaurus: '剑龙', brachiosaurus: '腕龙', ankylosaurus: '甲龙', velociraptor: '迅猛龙',
  spinosaurus: '棘龙', parasaurolophus: '副栉龙',
});


export const SAID = Object.freeze({
  phrase: '{w} 是{m}', find: '找到字母 {l}，点它', party: '太棒了，找到 {l} 了', spell: '拼出 {w}，{m}', sounded: '{w}，就是{m}', word: '{w} 的意思是{m}',
  count: '你有 {n} 张贴纸', dinoFor: '这是{m}', dinoHello: '你好，{m}', dinoWhere: '{m}在哪里？点它', dinoYes: '对，就是{m}', puzzleMade: '拼好了，{m}',
  'tower-start': '按亮着的字母块，先按哪个都行', 'jam-start': '随便按一个字母', 'pick-words': '选一组单词', 'rain-tap': '点气球，把它戳破', 'rain-keys': '按气球上的字母，把它戳破',
  'book-empty': '去玩游戏，把贴纸本贴满', hooray: '太棒了', 'alphabet-done': '你唱完了整个字母表', 'jam-party': '好听的歌',
  'words-done': '单词都拼好了', 'eggs-done': '恐龙都孵出来了', 'match-done': '恐龙都找到了', 'tower-oops': '哎呀，再试一次', 'tower-done': '成功了，继续往上',
});

const fill = (text, vals) => text.replace(/\{(\w+)\}/g, (m, k) => (k in vals ? String(vals[k]) : m));
const KINDS = [['dino-for-', 'dinoFor'], ['dino-hello-', 'dinoHello'], ['dino-where-', 'dinoWhere'], ['dino-yes-', 'dinoYes'],
  ['puzzle-made-', 'puzzleMade'], ['phrase-', 'phrase'], ['find-', 'find'], ['party-', 'party'], ['spell-', 'spell'],
  ['sounded-', 'sounded'], ['word-', 'word'], ['count-', 'count']];


export function subtitle(lineId, wordOf = {}) {
  if (Object.hasOwn(SAID, lineId)) return SAID[lineId];
  const kind = KINDS.find(([p]) => lineId.startsWith(p));
  if (!kind) return '';
  const rest = lineId.slice(kind[0].length);
  const key = rest.replace(/-/g, '_');
  const l = rest.toUpperCase();
  const w = kind[1] === 'phrase' ? wordOf[l] : rest;
  const m = kind[1] === 'puzzleMade' ? ZH.puzzleNames[key] : MEANING[kind[1].startsWith('dino') ? key : w];
  return fill(SAID[kind[1]], { l, w, m, n: rest });
}
