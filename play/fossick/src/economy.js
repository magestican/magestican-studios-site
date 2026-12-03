






export const GRADES = Object.freeze(['mint', 'fine', 'worn']);
export const LAYER_BASE = Object.freeze({ chalk: 20, limestone: 35, slate: 55, survey: 80, shale: 60, deep: 100, sand: 90, tomb: 140, opal: 160, boulder: 220, ice: 240, moraine: 320 });
export const GRADE_FACTOR = Object.freeze({ worn: 1, fine: 1.5, mint: 2.5 });



export const PRICE_STEP = 0.15;
export const PRICE_FLOOR = 0.4;


export const TOOLS = Object.freeze([
  Object.freeze({ id: 'chisel', price: 60 }),
  Object.freeze({ id: 'saw', price: 140 }),
  Object.freeze({ id: 'drill', price: 220 }),
  Object.freeze({ id: 'hammer', price: 400 }),
]);

export const CHIP_COINS = 2;
export const STICK_PRICE = 25;
export const MAX_STICKS = 5;


export const PLACES = Object.freeze([
  Object.freeze({ id: 'home', ticket: 0 }),
  Object.freeze({ id: 'china', ticket: 150 }),
  Object.freeze({ id: 'egypt', ticket: 300 }),
  Object.freeze({ id: 'australia', ticket: 500 }),
  Object.freeze({ id: 'antarctica', ticket: 800 }),
]);

const num = (v, fallback = 0) => (Number.isFinite(v) ? v : fallback);
const whole = (v) => Math.max(0, Math.floor(num(v)));


export function purseOf(save) {
  const p = save.purse;
  if (!p || typeof p !== 'object') {
    const finds = {};
    for (const [id, grade] of Object.entries(save.best || {})) if (GRADES.includes(grade)) finds[id] = { mint: 0, fine: 0, worn: 0, [grade]: 1 };
    return { coins: 0, finds, fall: {}, tools: [], sticks: 0, tickets: [] };
  }
  const finds = {};
  for (const [id, f] of Object.entries(p.finds || {})) {
    const row = { mint: whole(f?.mint), fine: whole(f?.fine), worn: whole(f?.worn) };
    if (row.mint + row.fine + row.worn) finds[id] = row;
  }
  const fall = {};
  for (const [id, v] of Object.entries(p.fall || {})) { const f = Math.min(1 - PRICE_FLOOR, Math.max(0, num(v))); if (f > 0) fall[id] = f; }
  return {
    coins: whole(p.coins), finds, fall,
    tools: TOOLS.map((t) => t.id).filter((id) => Array.isArray(p.tools) && p.tools.includes(id)),
    sticks: Math.min(MAX_STICKS, whole(p.sticks)),
    tickets: PLACES.filter((x) => x.ticket && Array.isArray(p.tickets) && p.tickets.includes(x.id)).map((x) => x.id),
  };
}


export const held = (purse, id) => { const f = purse.finds[id]; return f ? f.mint + f.fine + f.worn : 0; };


export function addFind(purse, id, grade) {
  if (!GRADES.includes(grade)) return purse;
  const row = { mint: 0, fine: 0, worn: 0, ...purse.finds[id] };
  row[grade]++;
  return { ...purse, finds: { ...purse.finds, [id]: row } };
}


export const addChips = (purse, n) => (whole(n) ? { ...purse, coins: purse.coins + whole(n) * CHIP_COINS } : purse);


export function priceOf(purse, level, grade) {
  const full = (LAYER_BASE[level.drawer] || LAYER_BASE.chalk) * (GRADE_FACTOR[grade] || 1);
  return Math.max(1, Math.round(full * (1 - (purse.fall[level.id] || 0))));
}


export function sell(purse, level, grade) {
  if (!purse.finds[level.id]?.[grade]) return null;
  const coins = purse.coins + priceOf(purse, level, grade);
  const finds = { ...purse.finds, [level.id]: { ...purse.finds[level.id], [grade]: purse.finds[level.id][grade] - 1 } };
  if (!held({ finds }, level.id)) delete finds[level.id];
  const fall = {};
  for (const [id, v] of Object.entries(purse.fall)) {
    const back = id === level.id ? v : Math.round((v - PRICE_STEP) * 100) / 100;
    if (back > 0) fall[id] = back;
  }
  fall[level.id] = Math.min(1 - PRICE_FLOOR, Math.round(((fall[level.id] || 0) + PRICE_STEP) * 100) / 100);
  return { ...purse, coins, finds, fall };
}


export function buyTool(purse, id) {
  const t = TOOLS.find((x) => x.id === id);
  if (!t || purse.tools.includes(id) || purse.coins < t.price) return null;
  return { ...purse, coins: purse.coins - t.price, tools: [...purse.tools, id] };
}


export const canDig = (purse, setId) => !PLACES.some((x) => x.id === setId && x.ticket) || purse.tickets.includes(setId);


export function buyTicket(purse, id) {
  const place = PLACES.find((x) => x.id === id && x.ticket);
  if (!place || canDig(purse, id) || purse.coins < place.ticket) return null;
  return { ...purse, coins: purse.coins - place.ticket, tickets: [...purse.tickets, id] };
}


export function buyStick(purse) {
  if (purse.sticks >= MAX_STICKS || purse.coins < STICK_PRICE) return null;
  return { ...purse, coins: purse.coins - STICK_PRICE, sticks: purse.sticks + 1 };
}


export const useStick = (purse) => (purse.sticks > 0 ? { ...purse, sticks: purse.sticks - 1 } : null);
