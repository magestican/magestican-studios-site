




export const NOTE_ART = Object.freeze({ root: 'note-root', iron: 'note-iron', night: 'night-note' });


export const FLIGHT = Object.freeze({ w: 54, rise: 60, riseMs: 1100, holdMs: 1200, flyMs: 900 });

export const noteSrc = (art) => (art === 'night-note' ? `./assets/props/${art}/${art}.webp` : `./assets/notes/${art}/${art}.webp`);


export const newNotes = (before, after) => after.filter((i) => NOTE_ART[i] && !before.includes(i));





export function flightFrames(x, y, bx, by, stageW, stageH) {
  const total = FLIGHT.riseMs + FLIGHT.holdMs + FLIGHT.flyMs;
  const px = (v) => (v / stageW) * 100;
  const py = (v) => (v / stageH) * 100;
  const up = Math.max(y - FLIGHT.rise, FLIGHT.w * 0.6);
  return {
    total,
    frames: [
      { left: `${px(x)}%`, top: `${py(y)}%`, opacity: 0, transform: 'translate(-50%, -50%) scale(0.6)', offset: 0 },
      { left: `${px(x)}%`, top: `${py(up)}%`, opacity: 1, transform: 'translate(-50%, -50%) scale(1)', offset: FLIGHT.riseMs / total },
      { left: `${px(x)}%`, top: `${py(up)}%`, opacity: 1, transform: 'translate(-50%, -50%) scale(1.06)', offset: (FLIGHT.riseMs + FLIGHT.holdMs) / total },
      { left: `${bx}%`, top: `${by}%`, opacity: 0.2, transform: 'translate(-50%, -50%) scale(0.3)', offset: 1 },
    ],
  };
}
