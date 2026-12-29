



import { CHASSIS, WEAPONS } from './sim/data.js';
import * as war from './campaign.js';


const DOES = {
  trooper: 'Holds beacons and fights from cover.', prowler: 'Reaches a beacon before anyone else.', bastion: 'Thick armour and a gun that breaks tanks.',
  longbow: 'Shells them from far behind. Helpless up close.', kestrel: 'Flies over everything. Cannot take a beacon.', mauler: 'Runs in and tears machines apart.',
};
const GUN_DOES = {
  carbine: 'Light, and good against small machines.', repeater: 'Pins small machines down and hits aircraft.', cannon: 'Breaks tanks. Cannot hit aircraft.',
  lance: 'A slow rocket for tanks and aircraft.', mortar: 'Shells a whole group from far away.', claws: 'Tears apart whatever it reaches.',
};
const FOES = [['frame', 'trooper', 'Against small machines'], ['hull', 'bastion', 'Against tanks'], ['air', 'kestrel', 'Against aircraft']];


function bar(now, was = now) {
  const w = (v) => `${(v * 100).toFixed(1)}%`;
  const change = now === was ? '' : `<i class="${now > was ? 'more' : 'less'}" style="left:${w(Math.min(now, was))};width:${w(Math.abs(now - was))}"></i>`;
  return `<span class="bar"><i style="width:${w(Math.min(now, was))}"></i>${change}</span>`;
}

export function createHangar({ camp, faces, sound, save, $, show, keep }) {
  let bay = 0; 
  let tab = 'machines'; 
  let look = null; 
  let note = ''; let sure = false; let landed = false;

  const pic = (chassis, cls = 'pic') => `<img class="${cls}" src="${faces[chassis]}" alt="" draggable="false">`;
  const rank = (m) => `${CHASSIS[m.chassis].name}, level ${war.levelOf(m.xp)}`;
  const act = (what, text, cls = '') => `<button class="act plate ${cls}" data-act="${what}">${text}</button>`;
  const fresh = (chassis) => ({ chassis, weapon: war.FIRST_GUN[chassis], plate: 0 });

  
  function shown() {
    const m = camp.squad[bay];
    if (look?.frame) return { m: fresh(look.frame), title: CHASSIS[look.frame].name, sub: DOES[look.frame] };
    if (look && 'spare' in look) { const s = camp.reserve[look.spare]; return { m: s, title: s.name, sub: `${rank(s)}. ${DOES[s.chassis]}` }; }
    if (look?.gun) return { m: { ...m, weapon: look.gun }, title: WEAPONS[look.gun].name, sub: GUN_DOES[look.gun] };
    return { m, title: m.name, sub: tab === 'guns' ? `${WEAPONS[m.weapon].name}. ${GUN_DOES[m.weapon]}` : `${rank(m)}. ${DOES[m.chassis]}` };
  }
  function facts(m) {
    const f = war.facts(m); const was = war.facts(camp.squad[bay]);
    return `<div id="facts"><div><b>Machine</b>${[['Armour', 'armour'], ['Speed', 'speed'], ['Reach', 'reach']].map(([word, k]) => `<span>${word}</span>${bar(f[k], was[k])}`).join('')}</div>
      <div><b>Damage to</b>${FOES.map(([k, face, says]) => `<img class="pic" src="${faces[face]}" alt="${says}" title="${says}">${bar(f.vs[k], was.vs[k])}`).join('')}</div></div>`;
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
      const fit = have || camp.salvage >= price ? act('gun', have ? `Fit to ${m.name}` : `Buy for ${price}`, 'go') : `<p class="no">${price - camp.salvage} salvage short.</p>`;
      return fit + (have ? act('sellgun', `Sell one for ${war.gunWorth(look.gun)}`) : '');
    }
    if (tab !== 'guns') return `<p>Choose a machine to take ${m.name}'s place.</p>`;
    return `<div class="row" id="plates"><button class="act plate" data-act="unplate" aria-label="Take a plate off" ${m.plate ? '' : 'disabled'}>-</button><span>${m.plate} armour plate${m.plate === 1 ? '' : 's'}</span>${act('plate', `Add for ${war.PLATE_PRICE}`)}</div>`;
  }
  function tile(data, picture, name, price, { on = false, dim = false, label = '' } = {}) {
    return `<button class="card plate ${on ? 'on' : ''} ${dim ? 'dim' : ''}" ${data} ${label ? `aria-label="${label}"` : ''}>${picture}<b>${name}</b><small>${price}</small></button>`;
  }
  function shelf() {
    const m = camp.squad[bay];
    if (tab === 'guns') {
      return `<div class="shelf guns">${war.MOUNTS[m.chassis].map((w) => {
        const f = war.facts({ ...m, weapon: w }); const have = camp.guns[w] || 0; const mine = w === m.weapon;
        const picture = `<span class="mini">${FOES.map(([k, face]) => pic(face) + bar(f.vs[k])).join('')}</span>`;
        return tile(`data-gun="${w}"`, picture, WEAPONS[w].name, mine ? 'Fitted' : have ? `${have} in store` : war.GUN_PRICE[w], { on: look ? look.gun === w : mine, dim: !mine && !have && camp.salvage < war.GUN_PRICE[w] });
      }).join('')}</div>`;
    }
    const frames = Object.keys(CHASSIS).map((c) => {
      const shut = war.levelOf(camp.xp) < war.OPENS[c];
      return tile(`data-frame="${c}"`, pic(c), CHASSIS[c].name, shut ? `Level ${war.OPENS[c]}` : war.PRICE[c], { on: look?.frame === c, dim: shut || camp.salvage < war.PRICE[c] });
    }).join('');
    const spare = camp.reserve.map((s, i) => tile(`data-spare="${i}"`, pic(s.chassis), s.name, `Level ${war.levelOf(s.xp)}`, { on: look?.spare === i })).join('');
    return `<div class="shelf">${frames}</div>${spare ? `<h3>In reserve</h3><div class="shelf">${spare}</div>` : ''}`;
  }

  function draw() {
    $('#purse2').textContent = `${camp.salvage} salvage`;
    $('#bays').innerHTML = camp.squad.map((s, i) => `<button class="card plate ${i === bay ? 'on' : ''}" data-bay="${i}" aria-label="${s.name}, ${CHASSIS[s.chassis].name}">${pic(s.chassis)}<b>${s.name}</b></button>`).join('');
    const { m, title, sub } = shown();
    const own = camp.squad[bay]; const heavy = war.load(m); const most = look?.frame || (look && 'spare' in look) ? war.carry({ xp: 0, ...m }) : war.carry(own);
    $('#bench').innerHTML = `<div class="tabs row">${[['machines', 'Machines'], ['guns', 'Guns and armour']].map(([k, word]) => `<button class="act plate ${tab === k ? 'on' : ''}" data-tab="${k}" aria-pressed="${tab === k}">${word}</button>`).join('')}</div>
      <div id="stage"><div class="stand">${pic(m.chassis, `big ${landed ? 'landed' : ''}`)}</div><div class="says"><h2>${title}</h2><p>${sub}</p></div>${facts(m)}</div>
      ${tab === 'guns' ? `<div id="weight"><span>Weight ${heavy} of ${most}</span><span class="bar ${heavy > most ? 'over' : ''}"><i style="width:${Math.min(100, (heavy / most) * 100)}%"></i></span></div>` : ''}
      <div id="deal" class="row" role="status">${deal()}</div>${shelf()}`;
    note = ''; landed = false;
    show();
  }

  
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
    plate: () => war.addPlate(camp, bay, 1),
    unplate: () => war.addPlate(camp, bay, -1),
  };
  $('#hangar').addEventListener('click', (e) => {
    const d = e.target.closest('button')?.dataset;
    if (!d) return;
    if (d.act) {
      const no = DO[d.act]() || '';
      if (no === 'ask') sound.menu('slide'); else { sure = false; if (no) { note = no; sound.menu('refuse'); } else { landed = d.act !== 'sell'; sound.menu('fit'); save(); } }
    } else {
      if (d.bay) { bay = Number(d.bay); look = null; } else if (d.tab) { tab = d.tab; look = null; }
      else if (d.frame) look = { frame: d.frame }; else if (d.spare) look = { spare: Number(d.spare) };
      else if (d.gun) look = d.gun === camp.squad[bay].weapon ? null : { gun: d.gun };
      else return;
      sure = false; sound.menu('slide');
    }
    keep(draw);
    if (d.spare || d.frame || d.gun) $('#stage').scrollIntoView({ block: 'nearest' }); 
  });
  return { draw, reset() { look = null; tab = 'machines'; sure = false; draw(); } };
}
