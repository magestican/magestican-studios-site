








































import {
  loadProfile, saveProfile, recordPlay, profileSummary, clearProfile, normaliseProfile, stampUnlocks,
} from './profile.js';
import { applyMatch } from '../progress/reportModel.js';
import { updateLibrary, loadLibrary } from '../library/libraryStore.js';
import { recordMatch, mergeLibraries, LIBRARY_KEY } from '../library/libraryModel.js';
import { fromLibraryDto, toLibraryDto } from '../library/libraryDto.js';
import { resolveGameId } from '../library/libraryIds.js';
import { isFleet } from '../progress/fleet.js';
import { localDayNumber } from './dayKey.js';
import { toCloudDto } from './profileDto.js';
import { checkPassword, checkEmail } from './passwordPolicy.js';

import {
  normaliseBudget, shouldPull, shouldPush, notePull, notePush, digestOf,
} from './syncBudget.js';
import {
  isSyncEnabled, pullProfile, pushProfile, linkGoogle, adoptCredential,
  linkEmailPassword, signInWithEmail, sendPasswordReset, accountMethods,
  deleteCloudProfile, accountUid,
} from './firebaseAccount.js';
import {
  SAVE_SYNC_ENABLED, kartRecordsFrom, applyKartRecords,
  fromSaveDto, toSaveDto, isSyncableSave, saveDigestFields,
} from './gameSave.js';
import {
  reconcileAll, resolveConflict, makeSnapshot, pushBackup, normaliseBackups,
  restoreInto, backupLines, classifyConflict, BACKUP_KEY,
} from './saveConflict.js';
import { statsFor, evaluate, tally, rulesLandedIn, settleBadgeXp } from './achievements.js';
import { trophyRows } from '../progress/trophies.js';
import { PROFILE_GAME_IDS } from '../progress/gameIds.js';
import {
  shouldOffer, noteAsk, noteNever, normalisePromptState, PROMPT_KEY,
} from './signupMoment.js';
import { loadProgress, saveProgress, STORE_KEY as KART_KEY } from '../kart/raceStats.js';


export const BUDGET_KEY = 'arbelo.account.sync.v1';


export const SEEN_KEY = 'arbelo.account.badges.v1';











let pinnedStore;
function store() {
  try {
    const s = pinnedStore !== undefined ? pinnedStore : globalThis.localStorage;
    s.setItem('arbelo.account.probe', '1');
    s.removeItem('arbelo.account.probe');
    return s;
  } catch {
    return null;
  }
}

const now = () => Date.now();
const dayOf = (nowMs) => localDayNumber(nowMs);

function readJson(key, fallback) {
  try {
    const raw = store()?.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try { store()?.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}

function loadBudget() {
  return normaliseBudget(readJson(BUDGET_KEY, null));
}

const saveBudget = (b) => writeJson(BUDGET_KEY, b);


export function currentProfile() {
  return loadProfile(store());
}













export function currentRecords() {
  try { return kartRecordsFrom(loadProgress(store())); } catch { return null; }
}

function writeRecords(records) {
  try {
    const before = loadProgress(store());
    const after = applyKartRecords(before, records);
    
    
    
    if (after !== before) saveProgress(store(), after);
    return after !== before;
  } catch { return false; }
}


export function accountSummary(nowMs = now()) {
  try {
    return profileSummary(currentProfile(), nowMs);
  } catch {
    return profileSummary(null, nowMs);
  }
}





















export const RULES_LANDED = Object.freeze([]);









export function achievementRows(nowMs = now()) {
  try {
    const profile = currentProfile();
    const summary = profileSummary(profile, nowMs);
    const stats = statsFor(profile, { today: dayOf(nowMs), kartRecords: currentRecords() });
    return evaluate(stats, {
      synced: !!summary.linked,
      saveSync: SAVE_SYNC_ENABLED,
      rulesLanded: RULES_LANDED,
      seen: readJson(SEEN_KEY, {}) ?? {},
    });
  } catch {
    return [];
  }
}


export function achievementTally(nowMs = now()) {
  return tally(achievementRows(nowMs));
}







function noteSeen(rows, day) {
  if (!Number.isInteger(day)) return;
  const seen = readJson(SEEN_KEY, {}) ?? {};
  let changed = false;
  for (const r of rows) {
    if (r.unlocked && !Number.isInteger(seen[r.id])) { seen[r.id] = day; changed = true; }
  }
  if (changed) writeJson(SEEN_KEY, seen);
}



















export function recordSession(args = {}) {
  
  
  const pin = args && Object.prototype.hasOwnProperty.call(args, 'storage');
  if (pin) pinnedStore = args.storage;
  try {
    
    
    
    
    
    const a = args ?? {};
    if (isFleet(a.location, a.session)) return nothingHappened(a.nowMs, 'fleet');
    return recordSessionIn(a);
  } finally {
    if (pin) pinnedStore = undefined;
  }
}


function nothingHappened(clock, blocked) {
  const nowMs = Number.isInteger(clock) && clock > 0 ? clock : now();
  let profile = null;
  try { profile = currentProfile(); } catch {  }
  return {
    events: [], summary: accountSummary(nowMs), profile,
    rows: [], justUnlocked: [], offer: { offer: false, reason: null, blocked },
    before: null, records: null,
  };
}




function recordSessionIn({
  gameId, metrics = {}, won = false, name, online = false, humans = 0, seconds,
  
  
  
  appGameIds = PROFILE_GAME_IDS,
  
  
  
  
  
  match, nowMs: clock, tzOffsetMinutes,
} = {}) {
  const nowMs = Number.isInteger(clock) && clock > 0 ? clock : now();
  const day = localDayNumber(nowMs, tzOffsetMinutes);
  try {
    const before = currentProfile();
    const records = currentRecords();
    
    
    const statsBefore = statsFor(before, { today: day, kartRecords: records });
    const rowsBefore = evaluate(
      statsBefore,
      { synced: !!before.linked, saveSync: SAVE_SYNC_ENABLED, rulesLanded: RULES_LANDED },
    );
    
    const trophiesBefore = trophyRows(statsBefore, { appGameIds });
    
    
    const played = match
      ? applyMatch(before, match, nowMs, tzOffsetMinutes)
      : recordPlay(before, { gameId, nowMs, metrics, won, name, online, humans, seconds });
    const events = played.events;

    
    
    
    const after = currentRecords();
    const seen = readJson(SEEN_KEY, {}) ?? {};
    const rowsFor = (p) => evaluate(
      statsFor(p, { today: day, kartRecords: after }),
      { synced: !!p.linked, saveSync: SAVE_SYNC_ENABLED, rulesLanded: RULES_LANDED, seen },
    );
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    const trophiesFor = (p) => trophyRows(statsFor(p, { today: day, kartRecords: after }), { appGameIds });
    const settled = settleBadgeXp(played.profile, rowsBefore, rowsFor, 6, { trophiesBefore, trophiesFor });
    
    
    
    const profile = played.changed ? stampUnlocks(settled.profile, settled.events, nowMs) : settled.profile;
    events.push(...settled.events);
    
    
    
    
    
    
    
    
    try {
      const pid = match?.game ?? gameId;
      const libId = resolveGameId(pid, globalThis.location?.search ?? '', globalThis.location?.pathname ?? '');
      if (libId) {
        const libWon = (played.profile.games?.[pid]?.wins ?? 0) > (before.games?.[pid]?.wins ?? 0);
        updateLibrary(store(), (l) => recordMatch(l, libId, { day, won: libWon }), null);
      }
    } catch {  }
    if (played.changed || profile.xp !== played.profile.xp) saveProfile(store(), profile);

    const summary = profileSummary(profile, nowMs);
    const rowsAfter = settled.rows;
    const justUnlocked = settled.justUnlocked;
    noteSeen(rowsAfter, day);

    maybePush(profile, after, nowMs);

    const offer = shouldOffer({
      summary,
      events,
      justUnlocked,
      state: promptState(),
      today: day,
      at: 'results',
      syncEnabled: isSyncEnabled(),
    });

    
    
    
    return { events, summary, profile, rows: rowsAfter, justUnlocked, offer, before, records: after };
  } catch (_) {
    
    return {
      events: [], summary: accountSummary(nowMs), profile: currentProfile(),
      rows: [], justUnlocked: [], offer: { offer: false, reason: null, blocked: 'error' },
      before: null, records: null,
    };
  }
}





export function promptState() {
  return normalisePromptState(readJson(PROMPT_KEY, null));
}


export function notePromptShown(reason, nowMs = now()) {
  const next = noteAsk(promptState(), { today: dayOf(nowMs), reason });
  writeJson(PROMPT_KEY, next);
  return next;
}


export function notePromptNever() {
  const next = noteNever(promptState());
  writeJson(PROMPT_KEY, next);
  return next;
}





















export async function syncFromCloud() {
  if (!isSyncEnabled()) return null;
  
  
  
  
  
  
  
  
  
  
  const known = currentProfile();
  if (!known.uid) return null;
  const nowMs = now();
  const day = dayOf(nowMs);
  try {
    const local = currentProfile();
    const hasLocal = Object.keys(local.games).length > 0;
    const budget = loadBudget();
    if (!shouldPull(budget, { nowMs, today: day, hasLocal })) return null;
    saveBudget(notePull(budget, { nowMs, today: day }));
    const doc = await pullRaw();
    const uid = await accountUid();
    if (!doc || !doc.profile) {
      
      
      if (uid && local.uid !== uid) saveProfile(store(), { ...local, uid });
      return null;
    }
    const localRecords = currentRecords();
    if (classifyConflict(local, doc.profile) !== 'none') {
      keepAside(local, localRecords, day, 'first-sync');
    }
    const merged = reconcileAll({ ...local, uid: uid ?? local.uid }, doc.profile, {
      localRecords, cloudRecords: doc.records,
    });
    saveProfile(store(), merged.profile);
    writeRecords(merged.records);
    
    
    
    if (doc.library) updateLibrary(store(), (l) => mergeLibraries(l, doc.library, { today: day }), null);
    return profileSummary(merged.profile, nowMs);
  } catch (_) {
    return null;
  }
}









async function pullRaw() {
  const got = await pullProfile();
  if (!got) return null;
  return {
    profile: got.profile ?? got,
    records: SAVE_SYNC_ENABLED ? fromSaveDto(got.raw ?? null)?.records ?? null : null,
    
    library: fromLibraryDto(got.library ?? null),
  };
}







































export async function linkPassword(email, password) {
  if (!isSyncEnabled()) return { ok: false, reason: 'unavailable', message: '', conflict: null };

  
  
  
  
  const mail = checkEmail(email);
  if (!mail.ok) return { ok: false, reason: 'invalid-email', message: mail.message, conflict: null };
  const pass = checkPassword(password, { email });
  if (!pass.ok) return { ok: false, reason: pass.reason, message: pass.message, conflict: null };

  const nowMs = now();
  try {
    const result = await linkEmailPassword(String(email).trim(), password);
    if (result.ok) {
      const p = { ...currentProfile(), linked: true, uid: (await accountUid()) ?? null };
      saveProfile(store(), normaliseProfile(p));
      maybePush(p, currentRecords(), nowMs, true);
      return { ok: true, reason: null, message: '', conflict: null };
    }
    if (result.mergeNeeded && result.credential) {
      
      
      const adopted = await adoptCredential(result.credential);
      if (!adopted) return { ok: false, reason: 'no-match', message: '', conflict: null };
      return await afterAdopting(nowMs, 'adopted');
    }
    return { ok: false, reason: result.reason, message: '', conflict: null };
  } catch (_) {
    return { ok: false, reason: 'failed', message: '', conflict: null };
  }
}









export async function signInPassword(email, password) {
  if (!isSyncEnabled()) return { ok: false, reason: 'unavailable', message: '', conflict: null };
  const mail = checkEmail(email);
  if (!mail.ok) return { ok: false, reason: 'invalid-email', message: mail.message, conflict: null };
  const nowMs = now();
  try {
    const res = await signInWithEmail(String(email).trim(), String(password ?? ''));
    if (!res.ok) return { ok: false, reason: res.reason, message: '', conflict: null };
    return await afterAdopting(nowMs, null);
  } catch (_) {
    return { ok: false, reason: 'failed', message: '', conflict: null };
  }
}









async function afterAdopting(nowMs, okReason) {
  const doc = await pullRaw();
  const local = currentProfile();
  if (!doc || !doc.profile) {
    
    
    const p = { ...local, linked: true, uid: (await accountUid()) ?? null };
    saveProfile(store(), normaliseProfile(p));
    maybePush(p, currentRecords(), nowMs, true);
    return { ok: true, reason: okReason, message: '', conflict: null };
  }
  return {
    ok: false,
    reason: 'conflict',
    message: '',
    conflict: {
      local,
      cloud: doc.profile,
      localRecords: currentRecords(),
      cloudRecords: doc.records,
    },
  };
}









export async function resetPassword(email) {
  if (!isSyncEnabled()) return { ok: false, reason: 'unavailable', message: '' };
  const mail = checkEmail(email);
  if (!mail.ok) return { ok: false, reason: 'invalid-email', message: mail.message };
  try {
    return await sendPasswordReset(String(email).trim());
  } catch (_) {
    return { ok: false, reason: 'failed', message: '' };
  }
}


export async function signInMethods() {
  if (!isSyncEnabled()) return { anonymous: false, google: false, password: false };
  try {
    return await accountMethods();
  } catch (_) {
    return { anonymous: false, google: false, password: false };
  }
}

export async function linkAccount() {
  if (!isSyncEnabled()) return { ok: false, reason: 'unavailable', conflict: null };
  const nowMs = now();
  try {
    const result = await linkGoogle();
    if (result.ok) {
      const p = { ...currentProfile(), linked: true, uid: (await accountUid()) ?? null };
      saveProfile(store(), normaliseProfile(p));
      maybePush(p, currentRecords(), nowMs, true);
      return { ok: true, reason: null, conflict: null };
    }
    if (result.mergeNeeded && result.credential) {
      const adopted = await adoptCredential(result.credential);
      if (!adopted) return { ok: false, reason: 'failed', conflict: null };
      const doc = await pullRaw();
      const local = currentProfile();
      if (!doc || !doc.profile) {
        
        
        const p = { ...local, linked: true, uid: (await accountUid()) ?? null };
        saveProfile(store(), normaliseProfile(p));
        maybePush(p, currentRecords(), nowMs, true);
        return { ok: true, reason: 'adopted', conflict: null };
      }
      return {
        ok: false,
        reason: 'conflict',
        conflict: {
          local,
          cloud: doc.profile,
          localRecords: currentRecords(),
          cloudRecords: doc.records,
        },
      };
    }
    return { ok: false, reason: result.reason, conflict: null };
  } catch (_) {
    return { ok: false, reason: 'failed', conflict: null };
  }
}









export function resolveSaveConflict(conflict, resolution, nowMs = now()) {
  const day = dayOf(nowMs);
  try {
    const out = resolveConflict(conflict?.local, conflict?.cloud, resolution, {
      localRecords: conflict?.localRecords,
      cloudRecords: conflict?.cloudRecords,
    });
    if (out.discarded) {
      keepAside(out.discarded.profile, out.discarded.records, day, out.discarded.side);
    }
    const profile = normaliseProfile({ ...out.profile, linked: true });
    saveProfile(store(), profile);
    writeRecords(out.records);
    maybePush(profile, out.records, nowMs, true);
    return { ok: true, summary: profileSummary(profile, nowMs) };
  } catch (_) {
    return { ok: false, summary: accountSummary(nowMs) };
  }
}

function keepAside(profile, records, day, reason) {
  try {
    const list = pushBackup(
      normaliseBackups(readJson(BACKUP_KEY, [])),
      makeSnapshot(profile, records, { day, reason }),
    );
    writeJson(BACKUP_KEY, list);
  } catch (_) {  }
}


export function listBackups() {
  return backupLines(normaliseBackups(readJson(BACKUP_KEY, [])));
}









export function restoreBackup(index, nowMs = now()) {
  try {
    const list = normaliseBackups(readJson(BACKUP_KEY, []));
    const snap = list[index];
    if (!snap) return { ok: false, summary: accountSummary(nowMs) };
    const out = restoreInto(currentProfile(), snap, { currentRecords: currentRecords() });
    saveProfile(store(), out.profile);
    writeRecords(out.records);
    maybePush(out.profile, out.records, nowMs, true);
    return { ok: true, summary: profileSummary(out.profile, nowMs) };
  } catch (_) {
    return { ok: false, summary: accountSummary(nowMs) };
  }
}















export async function forgetMe() {
  clearProfile(store());
  
  
  for (const key of [BUDGET_KEY, PROMPT_KEY, SEEN_KEY, BACKUP_KEY, LIBRARY_KEY]) {
    try { store()?.removeItem(key); } catch {  }
  }
  if (!isSyncEnabled()) return true;
  try { return await deleteCloudProfile(); } catch { return false; }
}





















export async function syncNow() {
  if (!isSyncEnabled()) return { ok: false, status: 'off' };
  try {
    const uid = await accountUid();
    if (!uid) return { ok: false, status: 'signed-out' };

    
    
    await syncFromCloud();

    const nowMs = now();
    const profile = currentProfile();
    const records = currentRecords();
    const dto = toCloudDto(profile);
    if (!dto) return { ok: false, status: 'nothing-to-save' };

    const day = dayOf(nowMs);
    const budget = loadBudget();
    
    const digest = syncDigest(profile, records, loadLibrary(store()));
    if (digest === forDayDigest(budget, day)) return { ok: true, status: 'already-saved' };
    if (!shouldPush(budget, { nowMs, today: day, digest, force: true })) {
      return { ok: false, status: 'daily-limit' };
    }
    saveBudget(notePush(budget, { nowMs, today: day, digest }));
    const sent = await pushProfile(profile, records, loadLibrary(store()));
    return sent ? { ok: true, status: 'saved' } : { ok: false, status: 'refused' };
  } catch (_) {
    return { ok: false, status: 'failed' };
  }
}




function forDayDigest(budget, today) {
  const b = normaliseBudget(budget);
  return b.day === today ? b.lastDigest : null;
}









export function syncDigest(profile, records, library) {
  const dto = toCloudDto(profile);
  if (!dto) return null;
  let full = dto;
  if (SAVE_SYNC_ENABLED) {
    const save = toSaveDto(profile, records);
    if (isSyncableSave(save)) full = { ...dto, ...saveDigestFields(profile, records) };
  }
  return digestOf({ ...full, libraryBlob: toLibraryDto(library)?.blob ?? '' });
}

let librarySyncTimer = null;






export function syncLibrarySoon() {
  try {
    if (!currentProfile().uid) return false;
    if (librarySyncTimer) clearTimeout(librarySyncTimer);
    librarySyncTimer = setTimeout(() => {
      librarySyncTimer = null;
      try { maybePush(currentProfile(), currentRecords(), now()); } catch (_) {  }
    }, 10000);
    return true;
  } catch (_) {
    return false;
  }
}



function maybePush(profile, records, nowMs, force = false) {
  if (!isSyncEnabled()) return;
  try {
    const dto = toCloudDto(profile);
    if (!dto) return;
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    const digest = syncDigest(profile, records, loadLibrary(store()));
    const day = dayOf(nowMs);
    const budget = loadBudget();
    if (!shouldPush(budget, { nowMs, today: day, digest, force })) return;
    
    
    
    
    saveBudget(notePush(budget, { nowMs, today: day, digest }));
    Promise.resolve(pushProfile(profile, records, loadLibrary(store()))).catch(() => {});
  } catch (_) {
    
  }
}


export { rulesLandedIn, KART_KEY, BACKUP_KEY, PROMPT_KEY };
