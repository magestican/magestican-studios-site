



const EN = {
  pitch: 'Fill a row to throw a punch.',
  howLines: [
    'Fill a row and it pops.',
    'Pieces of the same colour that touch the row pop with it.',
    'Join 4 of one colour and they wake up, ready for a chain.',
    'Every step of a chain is one more hit from your fighter.',
    'Hit hard to drop grey blocks into the other well.',
    'Fire back before the grey blocks land, and you stop them.',
    'Stack past the top and the round ends.',
    'Win 2 rounds to win the match.',
  ],
  about: {
    rosie: 'Rosie runs the strength bell at the fair.',
    marlo: 'Marlo works on a tugboat in the harbour.',
    wick: 'Wick keeps the lamps lit in the forest.',
    juno: 'Juno skates races on the town square.',
    pip: 'Pip grows giant flowers above the clouds.',
  },
  goals: {
    jab: 'For a prize, fill a row.',
    combo: 'For a prize, make a chain of 2.',
    chain3: 'For a prize, make a chain of 3.',
    clash: 'For a prize, fire back in time and win a Clash.',
  },
  tipClash: 'Fire back while grey blocks still hang over your fighter.',
  tipCombo: 'Join 4 of one colour, then fill a row beside them.',
  tipLow: 'Keep your stack low. Fill a row before it gets high.',
  nextRival: 'Next rival: {name}',
};

const JA = {
  pitch: '横一列をそろえてパンチを放とう。',
  howLines: [
    '横一列をそろえると、はじけて消える。',
    'その列にふれている同じ色のピースも、いっしょに消える。',
    '同じ色を4つつなげると目をさまし、連鎖の準備ができる。',
    '連鎖が1つ続くたびに、戦士の攻撃が1発ふえる。',
    '強く攻撃すると、相手のフィールドに灰色のブロックが落ちる。',
    '灰色のブロックが落ちる前に打ち返せば、止められる。',
    '一番上より高く積むと、そのラウンドは終わり。',
    '2ラウンド先取で試合に勝利。',
  ],
  about: {
    rosie: 'ロージーは、遊園地の力だめしの鐘の係。',
    marlo: 'マーロは、港のタグボートで働いている。',
    wick: 'ウィックは、森のランプの火を守っている。',
    juno: 'ジュノは、町の広場でスケートのレースに出る。',
    pip: 'ピップは、雲の上で大きな花を育てている。',
  },
  goals: {
    jab: '賞をめざそう。横一列をそろえよう。',
    combo: '賞をめざそう。2連鎖を決めよう。',
    chain3: '賞をめざそう。3連鎖を決めよう。',
    clash: '賞をめざそう。タイミングよく打ち返して激突に勝とう。',
  },
  tipClash: '灰色のブロックが戦士の頭の上にあるうちに打ち返そう。',
  tipCombo: '同じ色を4つつなげてから、となりの列をそろえよう。',
  tipLow: '低く積もう。高くなる前に列をそろえよう。',
  nextRival: '次のライバル：{name}',
};

export const RING_WORDS = Object.freeze({ en: EN, ja: JA });


export function wordsFor(lang, base) {
  const w = RING_WORDS[lang] ?? EN;
  return Object.freeze({ ...base, ...w, goals: { ...base.goals, ...w.goals } });
}
