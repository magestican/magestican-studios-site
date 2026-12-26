




import { trackEvent } from '/web-engine/visits/visits.js';
import { announceShare, shareInvite } from '/web-engine/share/shareInvite.js';

const tabs = [...document.querySelectorAll('[data-band-tab]')];
function mark() {
  const band = document.documentElement.getAttribute('data-band');
  for (const t of tabs) {
    if (t.dataset.bandTab === band) t.setAttribute('aria-current', 'true');
    else t.removeAttribute('aria-current');
  }
}
mark();
addEventListener('hashchange', mark);

const share = document.getElementById('kids-share');
if (share) {
  const label = share.textContent;
  share.closest('.kids-share').hidden = false;
  share.addEventListener('click', async () => {
    const url = document.querySelector('link[rel="canonical"]').href + location.hash;
    
    const res = await shareInvite({ url, title: document.title });
    if (res.via === 'clipboard') {
      
      share.textContent = share.dataset.done;
      setTimeout(() => { share.textContent = label; }, 2500);
    } else announceShare(res, { button: share });
    if (res.via !== 'cancelled') trackEvent('kids_share');
  });
}
