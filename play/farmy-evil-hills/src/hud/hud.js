





import { promptFor } from '../../../../web-engine/horror/struggle.js';
import { tape } from '../audio/music.js';
import { countLine, keysAside } from './countLine.js';

export const $ = (id) => document.getElementById(id);




const TEACH_FRAMES = 3000;
let taught = 0;

export const hud = {
  fatal(text) { const b = $('boot'); if (b) { b.style.display = 'flex'; b.classList.remove('waking'); b.innerHTML = `<div style="max-width:46ch">${text}<button class="menuBtn primary" type="button" style="margin-top:20px" onclick="location.reload()">TRY AGAIN</button></div>`; } },
  
  deck(level, ride = false) {
    $('deckName').textContent = ride ? `LIFT — DECK ${level}` : `DECK ${level}`;
  },
  lift(toLevel) {
    
    
    if (toLevel) this.deck(toLevel, true);
    
    
    document.body.classList.toggle('riding', !!toLevel);
  },
  
  
  
  msg(text) { $('msg').textContent = text || ''; },
  
  msgIs(text) { return $('msg').textContent === text; },
  
  readable(on) {
    document.body.classList.toggle('canRead', !!on);
    const use = $('useBtn'); if (use) use.textContent = on ? 'READ' : 'USE';
  },
  
  dead({ room = false, watched = false } = {}) {
    $('overTitle').textContent = 'THE LIVESTOCK HAD OPINIONS';
    $('overBody').textContent = room ? 'Neither man reports back.' : 'Xander does not report back.';
    if (watched) $('again').textContent = 'Back to the menu';
    $('over').style.display = 'flex';
  },
  
  won(rows = []) {
    $('overTitle').textContent = 'HESPER-4 IS QUIET AGAIN';
    $('overBody').textContent = 'The Agency will want the paperwork before the survivors.';
    if (rows.length) {
      const list = document.createElement('dl'); list.id = 'runTally';
      for (const [name, number] of rows) {
        const row = document.createElement('div'); const dt = document.createElement('dt'); const dd = document.createElement('dd');
        dt.textContent = name; dd.textContent = number; row.append(dt, dd); list.append(row);
      }
      $('overBody').append(list);
    }
    
    
    const b = $('again');
    if (b) b.textContent = 'Start again from the top';
    $('over').style.display = 'flex';
  },
  paint(s) {
    const pct = (v, m) => `${Math.max(0, Math.min(100, (v / m) * 100))}%`;
    $('hpFill').style.width = pct(s.health, s.maxHealth);
    $('hpVal').textContent = Math.max(0, Math.round(s.health));
    $('spFill').style.width = pct(s.stamina, 100);
    $('spVal').textContent = Math.max(0, Math.round(s.stamina));
    
    
    
    $('epFill').style.width = pct(s.ep ?? 100, 100);
    $('epVal').textContent = Math.round(s.ep ?? 100);

    
    
    
    
    
    
    
    {
      const frac = s.maxHealth > 0 ? s.health / s.maxHealth : 1;
      const b = document.body;
      b.classList.toggle('lowHp', frac <= 0.34 && s.health > 0);
      b.classList.toggle('dangerHp', frac <= 0.17 && s.health > 0);
    }

    
    
    
    
    
    
    
    
    
    $('wpAmmo').textContent = s.ammo == null ? '--'
      : (s.reloading ? '\u2026'
        : (s.reserve > 0 ? `${s.ammo}/${s.reserve}` : String(s.ammo)));
    $('wpRange').textContent = s.range == null ? '--' : `${s.range} M`;
    $('wpScreen')?.classList.toggle('empty', s.ammo === 0);

    
    
    
    
    
    
    
    $('count').textContent = countLine(s.deckNo, s.remaining, s.inView);
    document.body.classList.toggle('keysAside', keysAside(s.deckNo, s.remaining, s.inView, s.aimD));
    $('flash').style.opacity = s.flash ? '0.30' : '0';

    
    
    
    
    
    
    
    
    
    document.body.classList.toggle('struggling', !!s.struggle && s.alive !== false);
    
    if (s.struggle && s.alive !== false) {
      $('qte').style.display = 'block';
      $('qteFill').style.width = `${Math.min(100, s.struggle.progress * 100)}%`;
      
      
      
      
      
      
      
      
      const how = promptFor(s.struggle.verb ?? 'mash', s.lastInput ?? 'key');
      $('qteHow').textContent = how.text;
      $('qte').dataset.icon = how.icon;
      
      
      
      
      
      $('qteBtn').textContent = how.icon === 'mash' ? 'MASH'
        : (how.icon === 'dial' ? 'CIRCLE' : 'SLASH');
    } else {
      $('qte').style.display = 'none';
    }
    $('tapeMini').classList.toggle('on', tape.audible);

    
    
    
    
    
    
    
    
    
    if (taught < TEACH_FRAMES) {
      taught += 1;
      if (taught === TEACH_FRAMES) document.body.classList.add('taught');
    }

    
    
    
    
    const vox = document.getElementById('vox');
    if (vox) {
      if (s.bark) {
        const pa = s.bark.who === 'pa';
        
        
        vox.textContent = pa ? `[ PA ] ${s.bark.text}` : s.bark.text;
        vox.classList.toggle('pa', pa);
        vox.style.display = 'block';
      } else if (vox.textContent) {
        vox.textContent = '';
        vox.style.display = 'none';
      }
    }
  },
};
