


export const STEPS = Object.freeze([
  { id: 'hear', light: 'sing', zh: '点一下，听狮子唱。', en: 'Tap, and he sings.', done: 'singing' },
  { id: 'laugh', light: '', zh: '他只认英文字母，不知道自己唱了什么。', en: 'He only knows letters. He has no idea.', done: 'sung' },
  { id: 'clear', light: 'clear', zh: '换你来。先清空。', en: 'Your turn. Clear it first.', done: 'cleared' },
  { id: 'pick', light: 'tray', zh: '选一个字母。', en: 'Pick a letter.', done: 'added' },
  { id: 'turn', light: 'letters', zh: '点一下字母，它就转。', en: 'Tap the letter to turn it.', done: 'turned' },
  { id: 'more', light: 'tray', zh: '再选几个字母。', en: 'Pick a few more.', done: 'added' },
  { id: 'push', light: 'letters', zh: '拖动字母，拼成汉字。', en: 'Push them into a Chinese character.', done: 'moved' },
  { id: 'sing', light: 'sing', zh: '拼好了吗？让狮子唱。', en: 'Ready? Let him sing it.', done: 'sung' },
  { id: 'save', light: 'film', zh: '存成视频，发给大家看。', en: 'Save the film and show it.', done: 'saved' },
  { id: 'again', light: 'tray', zh: '再拼一句，让他更得意。', en: 'One more. Make him prouder.', done: 'added' },
]);

export function createGuide(on = true, steps = STEPS) {
  let at = 0;
  let live = on;
  return {
    get on() { return live; },
    get step() { return live && at < steps.length ? steps[at] : null; },
    
    did(what) {
      if (at >= steps.length) return;
      if (steps[at].done === what) { at += 1; return; }
      if (!['cleared', 'added', 'saved'].includes(what)) return;
      const ahead = steps.findIndex((s, i) => i > at && s.done === what);
      if (ahead > 0) at = ahead + 1;
    },
    
    toggle(hasLetters) {
      live = !live;
      if (live) at = steps.findIndex((s) => s.id === (hasLetters ? 'hear' : 'pick'));
    },
  };
}
