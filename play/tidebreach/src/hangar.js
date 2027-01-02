



import { CHASSIS, WEAPONS, SKILLS, WAYS, PARTS, FITS, TICKS } from './sim/data.js';
import { DOES as ONLY } from './ability.js';
import * as war from './campaign.js';
import { planOf, compare } from './trial.js';


const DOES = {
  trooper: 'Holds beacons and fights from cover.', prowler: 'Reaches a beacon before anyone else.', bastion: 'Thick armour and a gun that breaks tanks.',
  longbow: 'Shells them from far behind. Helpless up close.', kestrel: 'Flies over everything. Cannot take a beacon.', mauler: 'Runs in and tears machines apart.',
};
const GUN_DOES = {
  carbine: 'Light. Good against small machines, and best of all against Maulers.', repeater: 'Pins small machines down and hits aircraft.', cannon: 'Breaks tanks. Cannot hit aircraft.',
  lance: 'A slow rocket for tanks and aircraft.', mortar: 'Shells a whole group from far away. Fast machines outrun its shells.', claws: 'Tears apart whatever it reaches.',
};

const WAY_DOES = {
  trooper: ['Braces for longer and holds a beacon like three machines.', 'Fires much faster while it braces.'],
  prowler: ['Drives faster and marks from further away.', 'An enemy it marks takes even more damage.'],
  bastion: ['Shelters friends further away, and for longer.', 'Fires twice as fast while it shelters, over less ground.'],
  longbow: ['Sets its feet at once and takes less damage there.', 'Shoots much further once its feet are set.'],
  kestrel: ['Lifts friends from further away, and more often.', 'Its rockets hit harder. It lifts less often.'],
  mauler: ['Stays unseen for longer, and closer to the enemy.', 'More armour, and a far harder first strike.'],
};
const PART_DOES = {
  engine: 'The machine moves faster.', barrel: 'Its gun shoots further.', loader: 'Its gun fires faster.', welder: 'Mends its own armour in the battle.',
  cells: 'Its ability is ready again sooner.', guard: 'Its back is as strong as its sides.', claws: 'Every strike hits harder.', hide: 'It takes more damage before it falls.',
};
const TABS = { machines: 'Machines', guns: 'Guns', upgrades: 'Upgrades', paint: 'Paint' };

const TRIED = {
  run: () => 'Seconds for 100 metres', hit: (p) => `Seconds to beat a ${CHASSIS[p.foe].name}`, stand: () => 'Seconds it stands against three', reach: () => 'Reach in metres',
  mend: () => 'Armour mended in 20 seconds', again: (p, m) => `Seconds until ${SKILLS[m.chassis].name} is ready again`, lasts: (p, m) => `Seconds ${SKILLS[m.chassis].name} lasts`, sets: () => 'Seconds to set its feet',
};

export const FOES = [['frame', 'trooper', 'small machines'], ['hull', 'bastion', 'tanks'], ['beast', 'mauler', 'Maulers'], ['air', 'kestrel', 'aircraft']];

const against = (faces, vs, was = vs) => FOES.map(([k, face, who]) => {
  const word = vs[k] ? `Against ${who}` : `Cannot hit ${who}`;
  return `<span class="kind ${vs[k] ? '' : 'none'}"><img class="pic" src="${faces[face]}" alt="${word}" title="${word}" draggable="false"></span>${bar(vs[k], was[k])}`;
}).join('');


function bar(now, was = now) {
  const w = (v) => `${(v * 100).toFixed(1)}%`;
  const change = now === was ? '' : `<i class="${now > was ? 'more' : 'less'}" style="left:${w(Math.min(now, was))};width:${w(Math.abs(now - was))}"></i>`;
  return `<span class="bar"><i style="width:${w(Math.min(now, was))}"></i>${change}</span>`;
}


export function createHangar({ camp, ahead = () => '', faces, view, bay: yard, sound, save, $, show, keep }) {
  let bay = 0; 
  let tab = 'machines'; 
  let look = null; 
  let note = ''; let sure = false; let landed = false; let tried = false; 

  const img = (src, cls = 'pic') => `<img class="${cls}" src="${src}" alt="" draggable="false">`;
  const pic = (chassis) => img(faces[chassis]);
  const wayOf = (m) => (m.way ? WAYS[m.chassis][m.way - 1].name : '');
  const rank = (m) => `${CHASSIS[m.chassis].name}${m.way ? ` ${wayOf(m)}` : ''}, level ${war.levelOf(m.xp)}`;
  const act = (what, text, cls = '') => `<button class="act plate ${cls}" data-act="${what}">${text}</button>`;
  const fresh = (chassis) => ({ chassis, weapon: war.FIRST_GUN[chassis], plate: 0, way: 0, parts: [], paint: 0 });

  
  function shown() {
    const m = camp.squad[bay];
    if (look?.frame) return { m: fresh(look.frame), title: CHASSIS[look.frame].name, sub: DOES[look.frame] };
    if (look && 'spare' in look) { const s = camp.reserve[look.spare]; return { m: s, title: s.name, sub: `${rank(s)}. ${DOES[s.chassis]}` }; }
    if (look?.gun) return { m: { ...m, weapon: look.gun }, title: WEAPONS[look.gun].name, sub: GUN_DOES[look.gun] };
    if (look?.way) return { m: { ...m, way: look.way }, title: WAYS[m.chassis][look.way - 1].name, sub: WAY_DOES[m.chassis][look.way - 1] };
    if (look?.part) return { m: m.parts.includes(look.part) ? m : { ...m, parts: [...m.parts, look.part] }, title: PARTS[look.part].name, sub: PART_DOES[look.part] };
    if (look && 'paint' in look) return { m: { ...m, paint: look.paint }, title: war.PAINTS[look.paint].name, sub: rank(m) };
    const now = tab === 'guns' ? `${WEAPONS[m.weapon].name}. ${GUN_DOES[m.weapon]}` : tab === 'upgrades' && m.way ? `${rank(m)}. ${WAY_DOES[m.chassis][m.way - 1]}` : tab === 'paint' ? `${rank(m)}. ${war.PAINTS[m.paint].name}.` : `${rank(m)}. ${DOES[m.chassis]}`;
    return { m, title: m.name, sub: now };
  }
  function facts(m) {
    const f = war.facts(m); const was = war.facts(camp.squad[bay]);
    const heavy = war.load(m); const most = look?.frame || (look && 'spare' in look) ? war.carry({ xp: 0, ...m }) : war.carry(camp.squad[bay]);
    return `<div id="facts"><div>${[['Armour', 'armour'], ['Speed', 'speed'], ['Reach', 'reach']].map(([word, k]) => `<span>${word}</span>${bar(f[k], was[k])}`).join('')}
      <span>Weight ${heavy}/${most}</span><span class="bar ${heavy > most ? 'over' : ''}"><i style="width:${Math.min(100, (heavy / most) * 100)}%"></i></span></div>
      <div class="foes"><b>Damage to</b>${against(faces, f.vs, was.vs)}</div></div>`;
  }
  
  function deal() {
    if (note) return `<p>${note}</p>`;
    const m = camp.squad[bay];
    if (look?.frame) {
      const no = war.locked(camp, look.frame);
      return no ? `<p class="no">${no}</p>` : act('buy', `Buy for ${war.PRICE[look.frame]}`, 'go') + `<span>Takes ${m.name}'s place.</span>`;
    }
    if (look && 'spare' in look) return act('field', 'Swap in', 'go') + act('sell', sure ? 'Press again to sell' : `Sell for ${war.worth(camp.reserve[look.spare])}`);
    if (look?.gun) {
      const have = camp.guns[look.gun] || 0; const price = war.GUN_PRICE[look.gun];
      const fit = have || camp.credits >= price ? act('gun', have ? `Fit to ${m.name}` : `Buy for ${price}`, 'go') : `<p class="no">${price - camp.credits} credits short.</p>`;
      return fit + (have ? act('sellgun', `Sell one for ${war.gunWorth(look.gun)}`) : '');
    }
    if (look?.way) {
      const short = war.WAY_AGAIN - camp.credits;
      if (m.way === look.way) return `<p>${m.name} went this way.</p>`;
      if (war.levelOf(m.xp) < war.WAY_LEVEL) return `<p class="no">Opens when ${m.name} reaches level ${war.WAY_LEVEL}.</p>`;
      return m.way && short > 0 ? `<p class="no">${short} credits short.</p>` : act('way', m.way ? `Change for ${war.WAY_AGAIN}` : 'Go this way, free', 'go');
    }
    if (look?.part) {
      if (m.parts.includes(look.part)) return act('drop', 'Take it off') + '<span>It goes into the store.</span>';
      const no = war.unfit(camp, bay, look.part);
      return no ? `<p class="no">${no}</p>` : act('part', camp.parts[look.part] ? `Fit to ${m.name}` : `Buy for ${war.PART_PRICE[look.part]}`, 'go');
    }
    if (look && 'paint' in look) {
      const { price, won } = war.PAINTS[look.paint]; const have = war.hasPaint(camp, look.paint);
      if (!have && (won || camp.credits < price)) return `<p class="no">${won ? 'Won by taking the far gate.' : `${price - camp.credits} credits short.`}</p>`;
      return act('paint', have ? `Paint ${m.name}` : `Buy for ${price}`, 'go') + (have ? '' : '<span>Enough for every machine.</span>');
    }
    if (tab === 'upgrades') return `<p>${war.waiting(m) ? `Choose one of two ways for ${m.name}.` : `Choose a way or a part for ${m.name}.`}</p>`;
    if (tab === 'paint') return `<p>Choose a paint for ${m.name}.</p>`;
    if (tab === 'machines') return `<p>Choose a machine to take ${m.name}'s place.</p>`;
    return `<div class="row" id="plates"><button class="act plate" data-act="unplate" aria-label="Take a plate off" ${m.plate ? '' : 'disabled'}>-</button><span>${m.plate} armour plate${m.plate === 1 ? '' : 's'}</span>${act('plate', `Add for ${war.PLATE_PRICE}`)}</div>`;
  }
  function tile(data, picture, name, price, { on = false, dim = false, way = false, label = '' } = {}) {
    return `<button class="card plate ${on ? 'on' : ''} ${dim ? 'dim' : ''} ${way ? 'way' : ''}" ${data} ${label ? `aria-label="${label}"` : ''}>${picture}<b>${name}</b><small>${price}</small></button>`;
  }
  function shelf() {
    const m = camp.squad[bay];
    if (tab === 'guns') {
      return `<div class="shelf guns">${war.MOUNTS[m.chassis].map((w) => {
        const f = war.facts({ ...m, weapon: w }); const have = camp.guns[w] || 0; const mine = w === m.weapon;
        const picture = `<span class="mini">${against(faces, f.vs)}</span>`;
        return tile(`data-gun="${w}"`, picture, WEAPONS[w].name, mine ? 'Fitted' : have ? `${have} in store` : war.GUN_PRICE[w], { on: look ? look.gun === w : mine, dim: !mine && !have && camp.credits < war.GUN_PRICE[w] });
      }).join('')}</div>`;
    }
    if (tab === 'upgrades') {
      const free = war.levelOf(m.xp) >= war.WAY_LEVEL;
      const ways = WAYS[m.chassis].map((w, i) => {
        const mine = m.way === i + 1; const price = mine ? 'Chosen' : !free ? `Level ${war.WAY_LEVEL}` : m.way ? war.WAY_AGAIN : 'Free';
        return tile(`data-way="${i + 1}"`, img(view.face({ ...m, way: i + 1 })), w.name, price, { way: true, on: look ? look.way === i + 1 : mine, dim: !mine && (!free || (m.way > 0 && camp.credits < war.WAY_AGAIN)) });
      }).join('');
      const parts = FITS[m.chassis].map((p) => {
        const mine = m.parts.includes(p); const have = camp.parts[p] || 0;
        return tile(`data-part="${p}"`, img(view.partFace(m.chassis, p)), PARTS[p].name, mine ? 'Fitted' : have ? `${have} in store` : war.PART_PRICE[p], { on: look ? look.part === p : mine, dim: !mine && !!war.unfit(camp, bay, p) });
      }).join('');
      return `<div class="shelf upgrades">${ways}${parts}</div>`;
    }
    if (tab === 'paint') {
      return `<div class="shelf paints">${war.PAINTS.map((p, i) => {
        const have = war.hasPaint(camp, i); const mine = m.paint === i;
        return tile(`data-paint="${i}"`, img(view.face({ ...m, paint: i })), p.name, mine ? 'Worn' : have ? 'Yours' : p.won ? 'Win the war' : p.price, { on: look && 'paint' in look ? look.paint === i : mine, dim: !have && (p.won || camp.credits < p.price) });
      }).join('')}</div>`;
    }
    const frames = Object.keys(CHASSIS).map((c) => {
      const shut = war.levelOf(camp.xp) < war.OPENS[c];
      return tile(`data-frame="${c}"`, pic(c), CHASSIS[c].name, shut ? `Level ${war.OPENS[c]}` : war.PRICE[c], { on: look?.frame === c, dim: shut || camp.credits < war.PRICE[c] });
    }).join('');
    const spare = camp.reserve.map((s, i) => tile(`data-spare="${i}"`, img(view.face(s)), s.name, `Level ${war.levelOf(s.xp)}`, { on: look?.spare === i })).join('');
    return `<div class="shelf">${frames}</div>${spare ? `<h3>In reserve</h3><div class="shelf">${spare}</div>` : ''}`;
  }

  function draw() {
    $('#purse2').textContent = `${camp.credits} credits`;
    $('#bays').innerHTML = camp.squad.map((s, i) => `<button class="card plate ${i === bay ? 'on' : ''}" data-bay="${i}" aria-label="${s.name}, ${CHASSIS[s.chassis].name}${war.waiting(s) ? ', has a way to choose' : ''}">${img(view.face(s))}<b>${s.name}</b>${war.waiting(s) ? '<i class="wait"></i>' : ''}</button>`).join('');
    const next = ahead(); $('#ahead').hidden = !next; $('#ahead').innerHTML = next;
    const { m, title, sub } = shown();
    yard().show(m); if (landed) yard().fitted(); tried = false;
    $('#says').innerHTML = `<div><h3>${title}</h3><p>${sub}</p></div>${planOf(camp.squad[bay], m, look) ? act('try', 'Try it') : ''}`;
    $('#bench').innerHTML = `<div class="tabs row">${Object.entries(TABS).map(([k, word]) => `<button class="act plate ${tab === k ? 'on' : ''}" data-tab="${k}" aria-pressed="${tab === k}">${word}</button>`).join('')}</div>
      ${facts(m)}${tab === 'machines' ? `<p class="does"><b>${SKILLS[m.chassis].name}</b> ${ONLY[m.chassis]}</p>` : ''}
      <div id="deal" class="row" role="status">${deal()}</div>${shelf()}`;
    note = ''; landed = false;
    show();
  }

  
  function attempt() {
    const own = camp.squad[bay]; const { m, title } = shown(); const plan = planOf(own, m, look); if (!plan) return;
    const came = compare(own, m, plan); const most = Math.max(...came.ticks.map((t, i) => (plan.kind === 'reach' || plan.kind === 'mend' ? came.values[i] : t / TICKS)).filter((v, i) => came.values[i] !== Infinity), 0.1);
    const lane = (name) => `<span>${name}</span><span class="bar"><i></i></span><b></b>`; const box = $('#says > div');
    box.id = 'lanes'; box.innerHTML = `<p>${TRIED[plan.kind](plan, m)}</p>${lane('Now')}${lane(title)}<p class="unseen" role="status"></p>`; tried = true; $('#says [data-act="try"]')?.setAttribute('disabled', '');
    const bars = [...box.querySelectorAll('.bar i')]; const words = [...box.querySelectorAll('b')]; const whole = plan.kind === 'reach' || plan.kind === 'mend';
    const put = (i, v, done) => { const never = done && v === Infinity; bars[i].style.width = `${Math.min(100, (never ? 1 : v / most) * 100).toFixed(1)}%`; words[i].textContent = never ? 'Never' : whole ? Math.round(v) : v.toFixed(1); if (done && i) for (const e of [bars[i], words[i]]) e.className = came.better > 0 ? 'more' : came.better < 0 ? 'less' : ''; };
    yard().trial(own, m, came, {
      tell(i, run, seconds) { if (i === 1) put(0, came.values[0], true); put(i, run.done || (whole && plan.kind === 'reach') ? came.values[i] : plan.kind === 'mend' ? run.share * 100 : Math.min(seconds, run.b.tick / TICKS), run.done); },
      over() { [0, 1].forEach((i) => put(i, came.values[i], true)); box.lastChild.textContent = `Now ${words[0].textContent}, ${title} ${words[1].textContent}`; $('#says [data-act="try"]')?.removeAttribute('disabled'); },
    });
  }
  
  function frame(dt) {
    const b = $('#bay').getBoundingClientRect(); const foot = $('#says').getBoundingClientRect().top;
    yard().lay({ left: b.left, right: b.right, top: b.top + Math.min(64, b.height * 0.03), bottom: Math.max(foot + 44, b.top + b.height * 0.6) }); yard().draw(dt);
  }
  let held = null; 
  $('#bay').addEventListener('pointerdown', (e) => { if (!e.target.closest('button')) { held = e.clientX; $('#bay').setPointerCapture(e.pointerId); } });
  $('#bay').addEventListener('pointermove', (e) => { if (held !== null) { yard().turn((e.clientX - held) / $('#bay').clientWidth * 2.4); held = e.clientX; } });
  for (const n of ['pointerup', 'pointercancel']) $('#bay').addEventListener(n, () => { held = null; });

  
  const DO = {
    buy() {
      const old = camp.squad[bay].name; const no = war.buyMachine(camp, bay, look.frame);
      if (!no) { look = null; note = `${camp.squad[bay].name} fights in the next battle. ${old} waits in reserve.`; }
      return no;
    },
    field() { const old = camp.squad[bay].name; war.field(camp, bay, look.spare); look = null; note = `${camp.squad[bay].name} fights in the next battle. ${old} waits in reserve.`; },
    sell() {
      if (!sure) { sure = true; return 'ask'; }
      const s = camp.reserve[look.spare]; const pays = war.worth(s); war.sellMachine(camp, look.spare); look = null; note = `${s.name} sold for ${pays}.`;
      return '';
    },
    gun() { const no = war.fitWeapon(camp, bay, look.gun); if (!no) look = null; return no; },
    sellgun() { return war.sellGun(camp, look.gun); },
    way() { const no = war.chooseWay(camp, bay, look.way); if (!no) { note = `${camp.squad[bay].name} is a ${wayOf(camp.squad[bay])} from now on.`; look = null; } return no; },
    part() { const no = war.fitPart(camp, bay, look.part); if (!no) look = null; return no; },
    drop() { const no = war.dropPart(camp, bay, look.part); if (!no) look = null; return no; },
    paint() { const no = war.paint(camp, bay, look.paint); if (!no) look = null; return no; },
    plate: () => war.addPlate(camp, bay, 1),
    unplate: () => war.addPlate(camp, bay, -1),
  };
  $('#hangar').addEventListener('click', (e) => {
    const d = e.target.closest('button')?.dataset;
    if (!d) return;
    if (d.act === 'try') { sound.menu('slide'); attempt(); return; }
    if (d.act) {
      const no = DO[d.act]() || '';
      if (no === 'ask') sound.menu('slide'); else { sure = false; if (no) { note = no; sound.menu('refuse'); } else { landed = d.act !== 'sell'; sound.menu('fit'); save(); } }
    } else {
      if (d.bay) { bay = Number(d.bay); look = null; } else if (d.tab) { tab = d.tab; look = null; }
      else if (d.frame) look = { frame: d.frame }; else if (d.spare) look = { spare: Number(d.spare) };
      else if (d.gun) look = d.gun === camp.squad[bay].weapon ? null : { gun: d.gun };
      else if (d.way) look = Number(d.way) === camp.squad[bay].way ? null : { way: Number(d.way) }; else if (d.part) look = { part: d.part };
      else if (d.paint) look = Number(d.paint) === camp.squad[bay].paint ? null : { paint: Number(d.paint) };
      else return;
      sure = false; sound.menu('slide');
    }
    keep(draw);
  });
  return { draw, frame, get tried() { return tried; }, reset() { 
    const first = camp.squad.findIndex(war.waiting);
    look = null; sure = false; tab = first < 0 ? 'machines' : 'upgrades'; if (first >= 0) bay = first;
    draw();
  } };
}
