



export const PROGRESS = 'magestican:progress';
export const KEPT_KEY = 'feh.earned';


export function keepNews(win, store, dead) {
  win.addEventListener(PROGRESS, (e) => {
    if (!dead()) return;
    
    let news = e.detail;
    try { const before = JSON.parse(store.getItem(KEPT_KEY)); if (Array.isArray(before) && Array.isArray(news)) news = [...before, ...news]; } catch {  }
    try { store.setItem(KEPT_KEY, JSON.stringify(news)); } catch { return; }   
    e.stopImmediatePropagation();
  }, true);
}


export function tellNews(doc, store, make = (detail) => new CustomEvent(PROGRESS, { detail })) {
  let kept = null;
  try { kept = JSON.parse(store.getItem(KEPT_KEY)); store.removeItem(KEPT_KEY); } catch {  }
  if (!kept) return false;
  doc.dispatchEvent(make(kept));
  return true;
}
