
















import { t } from '../../../web-engine/i18n/tr.js';
import { newCodeWords } from '../../../web-engine/net/stickyRoomCode.js';
import { COLORS, SIZES } from '../../../web-engine/words/style.js';
import { grid, rectAt } from '../../../web-engine/words/layout.js';
import { progress, lift, sink, DURATION } from '../../../web-engine/words/motion.js';
import {
  CODE_ALPHABET, normaliseCode, spokenCode, SAYINGS,
} from '../../../web-engine/words/coop.js';
import * as paint from './paint.js';


function card(app, {
  title,
  lines = () => [],
  buttons = () => [],
  columns = 1,
  onKey = () => false,
  describe = () => ({ status: '', lines: [] }),
  id = 'panel',
}) {
  let box = { x: 0, y: 0, w: 0, h: 0 };
  let rects = [];
  let hover = -1;
  let hoverAt = 0;
  let press = -1;
  let pressAt = 0;
  
  let body = [];
  let scroll = 0;

  function layout() {
    const current = buttons();
    const gridItems = current.filter((b) => !b.wide);
    const wideItems = current.filter((b) => b.wide);
    const width = Math.min(560, app.width - 32);
    const rows = Math.ceil(gridItems.length / columns);
    
    
    
    
    body = [];
    for (const line of lines()) {
      for (const wrapped of app.wrap(line, width - 32, { size: SIZES.small, weight: 400 })) {
        body.push(wrapped);
      }
      body.push('');
    }
    if (body.length) body.pop();
    const bodyHeight = body.reduce((n, l) => n + (l ? 26 : 10), 0);
    const buttonsHeight = rows * SIZES.target + (rows - 1) * 8
      + wideItems.length * (SIZES.target + 8);
    const height = Math.min(app.height - 24, 70 + bodyHeight + buttonsHeight + 20);
    box = {
      x: Math.round((app.width - width) / 2),
      y: Math.round((app.height - height) / 2),
      w: width,
      h: height,
    };
    const gridHeight = rows * SIZES.target + (rows - 1) * 8;
    const gridTop = box.y + box.h - buttonsHeight - 16;
    const laid = grid({
      box: { x: box.x + 16, y: gridTop, width: box.w - 32, height: gridHeight },
      cols: columns,
      rows,
      gap: 8,
      min: SIZES.target,
      maxCell: columns > 3 ? 64 : 999,
    });
    rects = laid.rects.slice(0, gridItems.length).map((r, i) => ({ ...r, ...gridItems[i] }));
    if (columns === 1) {
      rects = rects.map((r) => ({ ...r, x: box.x + 16, w: box.w - 32 }));
    }
    let y = gridTop + gridHeight + (rows ? 8 : 0);
    for (const item of wideItems) {
      rects.push({ x: box.x + 16, y, w: box.w - 32, h: SIZES.target, ...item });
      y += SIZES.target + 8;
    }
    
    
    
    
    const room = Math.max(0, (rects.length ? rects[0].y - 8 : box.y + box.h - 12) - (box.y + 56));
    const need = body.reduce((n, l) => n + (l ? 26 : 10), 0);
    scroll = Math.max(0, need - room);
  }

  return {
    id,
    layout,
    draw(g, now) {
      paint.scrim(g, app.width, app.height);
      paint.surface(g, box, { fill: COLORS.card });
      paint.text(g, title(), { x: box.x + 16, y: box.y + 12, w: box.w - 32, h: 40 }, {
        size: SIZES.h2, colour: COLORS.ink, fit: true, maxWidth: box.w - 32,
      });
      let y = box.y + 56 - scroll;
      const bottom = rects.length ? rects[0].y - 8 : box.y + box.h - 12;
      for (const wrapped of body) {
        if (!wrapped) { y += 10; continue; }
        if (y + 24 > bottom) break;
        if (y >= box.y + 52) {
          paint.text(g, wrapped, { x: box.x + 16, y, w: box.w - 32, h: 24 }, {
            size: SIZES.small, weight: 400, colour: COLORS.ink, align: 'left',
          });
        }
        y += 26;
      }
      rects.forEach((r, i) => {
        paint.button(g, r, {
          label: r.label,
          tone: r.tone ?? null,
          disabled: !!r.disabled,
          size: columns > 3 ? SIZES.base : SIZES.min,
          hover: i === hover ? lift(progress(now, hoverAt, DURATION.hover, app.motion), app.motion) : 0,
          press: i === press ? sink(progress(now, pressAt, DURATION.press, app.motion), app.motion) : 0,
        });
        
        
        if (i === hover && app.keyboardMode && !r.disabled) paint.focusRing(g, r);
      });
    },
    pointerMove(pt) {
      const i = rectAt(rects, pt.x, pt.y);
      if (i !== hover) { hover = i; hoverAt = app.now(); app.invalidate(); }
    },
    pointerDown(pt) {
      press = rectAt(rects, pt.x, pt.y);
      pressAt = app.now();
      app.invalidate();
    },
    pointerUp(pt) {
      const i = rectAt(rects, pt.x, pt.y);
      const was = press;
      press = -1;
      app.invalidate();
      if (i >= 0 && i === was && !rects[i].disabled) { app.cue?.(rects[i].id); rects[i].run?.(); }
    },
    




    focusOn(id) {
      let i = rects.findIndex((r) => r.id === id && !r.disabled);
      if (i < 0) i = rects.findIndex((r) => !r.disabled);
      hover = i;
      hoverAt = app.now();
      app.invalidate();
    },
    pointerLeave() { hover = -1; press = -1; app.invalidate(); },
    key(action) {
      if (onKey(action)) { layout(); app.invalidate(); return true; }
      
      
      if (action.type === 'move') {
        const usable = rects.filter((r) => !r.disabled);
        if (!usable.length) return true;
        const at = usable.indexOf(rects[hover]);
        const next = Math.max(0, Math.min(usable.length - 1, (at < 0 ? 0 : at) + (action.dy || action.dx || 0)));
        const was = hover;
        hover = rects.indexOf(usable[next]);
        if (hover !== was) app.focusMoved?.();
        hoverAt = app.now();
        app.invalidate();
        return true;
      }
      if (action.type === 'submit') {
        const chosen = hover >= 0 && !rects[hover]?.disabled ? rects[hover] : rects.find((r) => !r.disabled);
        if (chosen) app.cue?.(chosen.id);
        chosen?.run?.();
        return true;
      }
      return false;
    },
    rects: () => rects.map((r) => ({ id: `panel:${r.id}`, x: r.x, y: r.y, w: r.w, h: r.h })),
    describe: () => {
      const d = describe();
      return {
        title: title(),
        status: d.status ?? '',
        lines: [...lines(), ...(d.lines ?? []), ...rects.map((r) => t('Button: {label}', { label: r.label }))],
      };
    },
    animating: (now) => app.motion && (now - hoverAt < DURATION.hover || now - pressAt < DURATION.press),
    
    refresh: layout,
  };
}


export function help(app, { lines, keys, onClose }) {
  return card(app, {
    id: 'help',
    title: () => t('How to play Jumpwise'),
    lines: () => [...lines, keys],
    buttons: () => [{ id: 'close', label: t('Close'), tone: 'blue', run: onClose }],
    describe: () => ({ status: t('How to play.') }),
  });
}









export function moves(app, { state, onUndo, onClose }) {
  return card(app, {
    id: 'moves',
    title: () => t('The moves so far'),
    lines: () => (state.list().length
      ? state.list()
      : [t('Nothing yet. The sheep move first.')]),
    buttons: () => [
      { id: 'undo', label: t('Take back the last move'), disabled: !state.canUndo(), run: onUndo },
      { id: 'close', label: t('Back to the board'), tone: 'blue', run: onClose },
    ],
    describe: () => ({ status: `${state.list().length} moves played.` }),
  });
}









export function bot(app, { state, onPlay, onStop, onClose }) {
  return card(app, {
    id: 'bot',
    title: () => (state.active() ? t('You are playing a bot') : t('Play a bot')),
    lines: () => (state.active()
      ? [
        state.describe(),
        t('It always says it is a bot, here and in the spoken description. Nobody in this game is ever pretending to be a person.'),
        t('It plays at about the level you are at, and never better - see How to play.'),
      ]
      : [
        t('Take one side and the computer takes the other. The sheep move first.'),
        t('There is one bot and it is not trying to beat you at all costs: it plays at roughly the level you have reached and never above it.'),
        t('Starting a bot game clears the board.'),
      ]),
    buttons: () => (state.active()
      ? [
        { id: 'swap', label: t('Start again, and swap sides'), run: () => onPlay(state.otherSeat()) },
        { id: 'stop', label: t('Stop playing the bot'), run: onStop },
        { id: 'close', label: t('Back to the board'), tone: 'blue', run: onClose },
      ]
      : [
        { id: 'sheep', label: t('I\'ll take the sheep and move first'), tone: 'green', run: () => onPlay(0) },
        { id: 'cows', label: t('I\'ll take the cows and move second'), tone: 'blue', run: () => onPlay(1) },
        { id: 'close', label: t('Not now'), run: onClose },
      ]),
    describe: () => ({ status: state.active() ? state.describe() : t('Choose a side and play a bot.') }),
  });
}










export function room(app, {
  state, onHost, onJoin, onLeave, onCopy, onNewCode = () => {}, onClose, onStart,
}) {
  let typed = '';
  const typeChar = (ch) => {
    if (ch === '' || !CODE_ALPHABET.includes(ch)) {
      
      
      
      app.announce(t('{ch} is never in a code.', { ch }));
      return true;
    }
    typed = (typed + ch).slice(0, 6);
    return true;
  };
  return card(app, {
    id: 'room',
    title: () => (state.active ? t('Playing together') : t('Play with somebody')),
    lines: () => {
      if (!state.active) {
        return [
          t('Open a room and send the link, or read the six-character code down the telephone.'),
          t('Two people take turns on one board. Nothing is timed, and nothing is sent to a server - the browsers talk to each other.'),
        ];
      }
      const code = spokenCode(state.code);
      return [
        code ? t('Your code is {code}', { code: code.split('').join(' ') }) : t('Opening a room...'),
        state.summary,
        state.status,
        ...(typed ? [t('Joining: {code}', { code: typed })] : [t('Type a code to join somebody else instead.')]),
        ...state.who.map((w) => (w.you ? t('You play the {side}', { side: w.side }) : t('{name} plays the {side}', { name: w.name, side: w.side }))),
      ].filter(Boolean);
    },
    buttons: () => (state.active
      ? [
        { id: 'copy', label: state.copied ? t('Link copied') : t('Invite'), tone: 'blue', run: onCopy },
        
        ...(state.hosting ? [{ id: 'newcode', label: newCodeWords(globalThis.document?.documentElement?.lang).label, run: onNewCode }] : []),
        ...(state.canStart ? [{ id: 'start', label: t('Start a new game together'), tone: 'green', run: onStart }] : []),
        ...(typed.length === 6 ? [{ id: 'join', label: t('Join {code}', { code: typed }), run: () => onJoin(normaliseCode(typed)) }] : []),
        { id: 'leave', label: t('Leave the room'), run: onLeave },
        { id: 'close', label: t('Back to the board'), run: onClose },
      ]
      : [
        { id: 'host', label: t('Open a room'), tone: 'green', run: onHost },
        ...(typed.length === 6 ? [{ id: 'join', label: t('Join {code}', { code: typed }), tone: 'blue', run: () => onJoin(normaliseCode(typed)) }] : []),
        { id: 'close', label: t('Not now'), run: onClose },
      ]),
    onKey: (action) => {
      if (action.type === 'letter' || action.type === 'choose') return typeChar(String(action.value).toUpperCase());
      if (action.type === 'delete') { typed = typed.slice(0, -1); return true; }
      return false;
    },
    describe: () => ({
      status: state.active
        ? t('Room open. The code is {code}.', { code: spokenCode(state.code).split('').join(' ') })
        : t('Open a room, or type a code to join one.'),
    }),
  });
}


export function say(app, { onSay, onClose }) {
  return card(app, {
    id: 'say',
    title: () => t('Say something'),
    lines: () => [t('One tap. There is no typing and nothing to spell.')],
    buttons: () => [
      ...SAYINGS.map((s) => ({ id: `say:${s.id}`, label: s.text, run: () => onSay(s.id) })),
      { id: 'close', label: t('Close'), run: onClose },
    ],
    describe: () => ({ status: t('Say something to the room.') }),
  });
}


export function results(app, { state, onAgain, onClose }) {
  return card(app, {
    id: 'results',
    title: () => t('That is the game'),
    lines: () => [state.summary(), ...state.rows(), ...(state.more?.() ?? [])],
    buttons: () => [
      { id: 'again', label: t('Play again'), tone: 'green', run: onAgain },
      { id: 'close', label: t('Look at the board'), run: onClose },
    ],
    describe: () => ({ status: state.summary() }),
  });
}


export function prizes(app, { state, onClose }) {
  return card(app, {
    id: 'prizes',
    title: () => state.title(),
    lines: () => state.lines(),
    buttons: () => [{ id: 'close', label: t('Close'), tone: 'blue', run: onClose }],
    describe: () => ({ status: state.title() }),
  });
}


export function menu(app, { items }) {
  return card(app, {
    id: 'menu',
    title: () => 'Jumpwise',
    lines: () => [],
    buttons: () => items,
    describe: () => ({ status: t('The menu.') }),
  });
}
