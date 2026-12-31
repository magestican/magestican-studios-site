





























import { BY_ID, TIER_LABEL } from '../account/achievements.js';
import { trophyName } from './snapshot.js';
import { PROFILE_GAME_NAMES } from './gameIds.js';
import { toastWords } from './toastWords.js';
import { fillSlots } from '../i18n/tr.js';

export const MAX_BADGE_TOASTS = 4;

const isObj = (e) => e !== null && typeof e === 'object';
const gameNameOf = (id) => (Object.hasOwn(PROFILE_GAME_NAMES, String(id)) ? PROFILE_GAME_NAMES[id] : String(id ?? 'Game'));
const posInt = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.round(Number(v)) : 0);
const xpSub = (xp) => (posInt(xp) > 0 ? `+${posInt(xp)} XP` : null);










export const shareTextFor = (item) => (isObj(item) && typeof item.share === 'string' ? item.share : null);


function trophyNameIn(w, id) {
  const m = /^(level|elo|season)-(\d+)$/.exec(String(id));
  if (w.season && m) return fillSlots({ level: w.level, elo: w.rated, season: w.season }[m[1]], { n: m[2] });
  return { 'grand-tour': w.grandTour, 'first-rated-win': w.firstRated }[id] ?? trophyName(id);
}


function badgeNameIn(w, id, row) {
  const own = w.badges && Object.hasOwn(w.badges, id) ? w.badges[id] : null;
  if (own || !row) return own ?? id;
  const line = { [`${row.game}-first-win`]: w.firstWin, [`${row.game}-ten-wins`]: w.tenWins, [`${row.game}-master`]: w.mastered }[id];
  return line ? fillSlots(line, { game: gameNameOf(row.game) }) : row.name;
}






export function queueFrom(events, lang) {
  if (!Array.isArray(events)) return [];
  const list = events.filter(isObj);
  const w = toastWords(lang);

  const out = [];

  const levels = list.filter((e) => e.type === 'level' && posInt(e.level) > 0);
  if (levels.length) {
    const top = levels.reduce((a, b) => (posInt(b.level) > posInt(a.level) ? b : a));
    const title = fillSlots(w.level, { n: posInt(top.level) });
    out.push({ kind: 'level', title, sub: top.title ? w.ranks?.[top.title] ?? String(top.title) : null, art: 'level', sound: 'levelUp', share: fillSlots(w.shareLevel, { name: title }) });
  }

  for (const e of list.filter((x) => x.type === 'trophy')) {
    const name = trophyNameIn(w, e.id);
    out.push({ kind: 'trophy', title: fillSlots(w.trophy, { name }), sub: xpSub(e.xp), art: 'trophy', sound: 'trophy', share: fillSlots(w.shareTrophy, { name }) });
  }

  const badges = list.filter((x) => x.type === 'badge');
  for (const e of badges.slice(0, MAX_BADGE_TOASTS)) {
    const row = Object.hasOwn(BY_ID, String(e.id)) ? BY_ID[e.id] : null;
    const tier = row?.tier ?? e.tier ?? 'common';
    const sub = [w.tiers?.[tier] ?? TIER_LABEL[tier] ?? null, xpSub(e.xp)].filter(Boolean).join(' · ') || null;
    const name = badgeNameIn(w, String(e.id), row);
    out.push({ kind: 'badge', title: fillSlots(w.badge, { name }), sub, art: 'badge', tier, sound: 'badge', share: fillSlots(w.shareBadge, { name }) });
  }
  if (badges.length > MAX_BADGE_TOASTS) {
    out.push({ kind: 'badge', title: fillSlots(w.more, { n: badges.length - MAX_BADGE_TOASTS }), sub: w.seeAll, art: 'badge', tier: 'common', sound: null });
  }

  for (const e of list.filter((x) => x.type === 'rating' && Number.isFinite(Number(x.r)))) {
    const d = Math.round(Number(e.delta) || 0);
    out.push({ kind: 'rating', title: fillSlots(w.rating, { game: gameNameOf(e.game), r: Math.round(Number(e.r)) }), sub: d > 0 ? `+${d}` : String(d), art: 'rating', sound: 'xp' });
  }

  const xp = list.filter((x) => x.type === 'xp').reduce((sum, x) => sum + posInt(x.gained), 0);
  if (xp > 0) out.push({ kind: 'xp', title: `+${xp} XP`, sub: null, art: 'xp', sound: 'xp' });

  return out;
}
