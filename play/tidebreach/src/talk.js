



import { hostile, sideOf } from './radio.js';

const FACE = '<canvas class="face" width="240" height="240"></canvas>';


export function createTalk(root, { called, officer, mission, machine = () => '' }) {
  root.innerHTML = '<span class="ours" aria-hidden="true"></span><b></b><span class="theirs" aria-hidden="true"></span><span class="words"><span></span><i class="more"></i></span>';
  const $ = (s) => root.querySelector(s); const plates = {}; let shown = null;
  function cast(people, id, who) {
    for (const p of Object.keys(plates)) if (!people.includes(p)) { plates[p].remove(); delete plates[p]; }
    for (const p of people) {
      if (!plates[p]) { const at = $(sideOf(p, id) ? '.theirs' : '.ours'); at.insertAdjacentHTML('beforeend', p === 'HELEN' ? FACE : '<i class="house"></i>'); plates[p] = at.lastElementChild; plates[p].dataset.who = p;
        if (sideOf(p, id)) plates[p].style.backgroundImage = `url("${machine(p === 'GRANT' ? 'bastion' : 'trooper')}")`; }
      if (p === 'HELEN' && p !== who) plates[p].width = 240; 
      plates[p].classList.toggle('on', p === who);
    }
    root.classList.toggle('alone', people.length === 1);
  }
  return (l, people, text = '', more = true) => {
    const id = mission(); root.hidden = !people.length;
    if (!l) { shown = null; root.classList.remove('rust'); if (!people.length) cast([], id, ''); officer.stop(); return; } 
    cast(people, id, l[0]); const words = $('.words').firstChild; words.textContent = text; $('.more').hidden = !more;
    if (l === shown) return; 
    shown = l; const name = $('b'); name.textContent = called(l, id); const foe = hostile(l, id); name.dataset.side = Number(foe); root.classList.toggle('rust', foe);
    if (l[2]) { words.dataset.voice = l[2]; words.dataset.text = l[1]; } else delete words.dataset.voice;
    officer.tell(root); 
  };
}
