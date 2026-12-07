




export const MOTTO = Object.freeze({
  note: 'read-motto',
  src: './assets/props/shield-band/preview.webp',
  
  lines: Object.freeze(['Until the bell', 'rings']),
  
  
  band: Object.freeze([0.17, 0.39, 0.66, 0.21]),
  ms: 7000,
});


export const readsMotto = (before, after) => !(before ?? []).includes(MOTTO.note) && (after ?? []).includes(MOTTO.note);


export function mottoCard(doc, close) {
  const card = doc.createElement('div');
  card.className = 'mb-motto';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', `The shield's motto: ${MOTTO.lines.join(' ')}`);
  const shield = doc.createElement('div');
  shield.className = 'mb-motto-shield';
  const img = doc.createElement('img');
  img.alt = '';
  img.src = MOTTO.src;
  const text = doc.createElement('div');
  text.className = 'mb-motto-text';
  const [l, t, w, h] = MOTTO.band;
  Object.assign(text.style, { left: `${l * 100}%`, top: `${t * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` });
  for (const line of MOTTO.lines) {
    const span = doc.createElement('span');
    span.textContent = line;
    text.append(span);
  }
  shield.append(img, text);
  card.append(shield);
  let done = false;
  const end = () => {
    if (done) return;
    done = true;
    card.remove();
    close?.();
  };
  card.addEventListener('click', end);
  return { card, end };
}
