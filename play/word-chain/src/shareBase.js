


export const CARD_LANGS = Object.freeze(['es', 'pt', 'tl', 'ja', 'ko', 'id', 'vi', 'zh']);


export const trapBase = (href) => `${shareBase(href, 'ko')}trap/`;

export function shareBase(href, lang) {
  const url = new URL(CARD_LANGS.includes(lang) ? `./${lang}/` : '', href);
  url.search = '';
  url.hash = '';
  return url.toString();
}
