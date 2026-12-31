













import { t } from '../i18n/tr.js';

export async function shareInvite({ url, title, text }, nav = globalThis.navigator) {
  const data = { url, title, text };
  if (nav && typeof nav.share === 'function' && (!nav.canShare || nav.canShare(data))) {
    try {
      await nav.share(data);
      return { via: 'share' };
    } catch (e) {
      if (e && e.name === 'AbortError') return { via: 'cancelled' };
      
      
    }
  }
  if (nav?.clipboard?.writeText) {
    try {
      await nav.clipboard.writeText(`${text ? `${text} ` : ''}${url}`);
      return { via: 'clipboard' };
    } catch {  }
  }
  return { via: 'manual', url };
}

export function inviteText({ gameName, code, level }) {
  const lv = level ? t(" (I'm level {level})", { level }) : '';
  return code
    ? t('Join my {game} game{lv} - room {code}. Opens in your browser, no download:', { game: gameName, lv, code })
    : t('Play {game} with me{lv} - opens in your browser, no download:', { game: gameName, lv });
}

export const PUBLIC_ORIGIN = 'https://magesticanstudios.com';







export function publicUrlFor(locationHref) {
  let u;
  try { u = new URL(String(locationHref)); } catch { return String(locationHref ?? ''); }
  u.searchParams.delete('app');
  u.searchParams.delete('appv');
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(u.hostname);
  if (local && /^https?:$/.test(u.protocol)) {
    return `${PUBLIC_ORIGIN}${u.pathname}${u.search}${u.hash}`;
  }
  return u.toString();
}


export function myLevel(storage = globalThis.localStorage) {
  try {
    const s = JSON.parse(storage?.getItem('magestican.progress.snapshot.v1') || 'null');
    return Number.isInteger(s?.level) && s.level >= 1 ? s.level : null;
  } catch {
    return null;
  }
}


const saying = new WeakMap();







export function announceShare(result, { button = null, field = null, doc = globalThis.document, idle = null, copied = null, ms = 2200 } = {}) {
  try {
    const via = result?.via;
    if (via === 'clipboard' && button) {
      
      const now = saying.get(button);
      clearTimeout(now?.timer);
      const before = idle ?? now?.before ?? button.textContent;
      button.textContent = copied ?? t('Link copied');
      const timer = setTimeout(() => { button.textContent = before; saying.delete(button); }, ms);
      saying.set(button, { before, timer });
    } else if (via === 'manual') {
      let input = field;
      if (!input && doc?.createElement && button?.parentNode) {
        input = button.parentNode.querySelector?.('.mg-share-manual') ?? null;
        if (!input) {
          input = doc.createElement('input');
          input.className = 'mg-share-manual';
          input.readOnly = true;
          input.setAttribute('aria-label', 'Invite link - select and copy');
          input.style.cssText = 'display:block;width:100%;max-width:360px;box-sizing:border-box;margin-top:6px;font:13px system-ui,sans-serif';
          button.parentNode.insertBefore(input, button.nextSibling);
        }
      }
      if (input) {
        input.value = result.url;
        try { input.focus(); input.select(); } catch {  }
      }
    }
  } catch {  }
  return result;
}





export async function shareLink({ link, gameName, code = null, button = null, field = null, title = null, text = null }) {
  const url = publicUrlFor(link);
  const res = await shareInvite({
    url,
    title: title ?? gameName,
    
    
    text: text ?? inviteText({ gameName, code, level: myLevel() }),
  });
  return announceShare(res, { button, field });
}
