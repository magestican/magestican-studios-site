











export const DOCK_ATTR = 'data-mg-dock';


export function headerTools(doc = globalThis.document) {
  const header = doc?.querySelector?.('.site-header');
  if (!header) return null;
  let tools = header.querySelector('.studio-tools');
  if (!tools) {
    tools = doc.createElement('div');
    tools.className = 'studio-tools';
    tools.setAttribute('data-live', '0');
    header.appendChild(tools);
  }
  tools.setAttribute(DOCK_ATTR, '');
  dockScreenTab(doc, tools);
  return tools;
}





export function dockScreenTab(doc, tools) {
  const screen = doc.querySelector('.mg-screen');
  if (!screen || screen.getAttribute('data-docked') === '1') return false;
  screen.setAttribute('data-docked', '1');
  screen.removeAttribute('style');
  tools.insertBefore(screen, tools.firstChild);
  return true;
}
