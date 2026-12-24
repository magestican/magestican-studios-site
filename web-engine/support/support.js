























export const KOFI_USERNAME = 'magestican';

export const PLACEHOLDER = 'YOUR_KOFI_NAME';

export function isConfigured(username = KOFI_USERNAME) {
  return typeof username === 'string'
    && username.length > 0
    && username !== PLACEHOLDER;
}

export function supportUrl(username = KOFI_USERNAME) {
  return isConfigured(username) ? `https://ko-fi.com/${username}` : null;
}



export const STRINGS = {
  en: { compact: 'Support', full: 'Support Magestican Studios on Ko-fi', newTab: 'opens in a new tab' },
  es: { compact: 'Apoyar', full: 'Apoya a Magestican Studios en Ko-fi', newTab: 'se abre en una pestaña nueva' },
  pt: { compact: 'Apoiar', full: 'Apoie o Magestican Studios no Ko-fi', newTab: 'abre em uma nova aba' },
  tl: { compact: 'Suportahan', full: 'Suportahan ang Magestican Studios sa Ko-fi', newTab: 'magbubukas sa bagong tab' },
  id: { compact: 'Dukung', full: 'Dukung Magestican Studios di Ko-fi', newTab: 'terbuka di tab baru' },
  ja: { compact: '応援する', full: 'Ko-fiでMagestican Studiosを応援', newTab: '新しいタブで開きます' },
  ko: { compact: '후원하기', full: 'Ko-fi에서 Magestican Studios 후원하기', newTab: '새 탭에서 열려요' },
  vi: { compact: 'Ủng hộ', full: 'Ủng hộ Magestican Studios trên Ko-fi', newTab: 'mở trong tab mới' },
  'zh-hant': { compact: '支持', full: '在 Ko-fi 支持 Magestican Studios', newTab: '在新分頁開啟' },
  'zh-hans': { compact: '支持', full: '在 Ko-fi 支持 Magestican Studios', newTab: '在新标签页中打开' },
};


export function stringsFor(lang) {
  const code = String(lang || '').toLowerCase();
  return STRINGS[code] || STRINGS[code.split('-')[0]] || STRINGS.en;
}



export function mountSupportLink(parent, { compact = false, username = KOFI_USERNAME } = {}) {
  const url = supportUrl(username);
  if (!url || !parent) return null;
  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  
  
  a.rel = 'noopener noreferrer';
  a.className = 'support-link';
  const t = stringsFor(document.documentElement?.lang);
  a.textContent = `☕ ${compact ? t.compact : t.full}`;
  a.setAttribute('aria-label', `${t.full} (${t.newTab})`);
  parent.appendChild(a);
  return a;
}
