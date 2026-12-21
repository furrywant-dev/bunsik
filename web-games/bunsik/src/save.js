// Saving progress.
//
// Only what survives a day is written: the till, what the shop has bought, how
// it is run, and which day it is. Nothing mid-service is stored, so a save is
// always taken at a clean point and restoring can never drop a player into a
// half-finished order.
//
// Anything read back is treated as untrusted and validated field by field: a
// corrupted or hand-edited save is discarded, never partly applied.

import { dataModule } from './sdk.js';
import { UPGRADE_IDS } from './data/upgrades.js';
import { maxLevel } from './data/upgrades.js';
import {
  ORDER_MODES, PAY_MODES, STAFF, ROBOT, MORALE, REPUTATION, BROKE,
} from './data/operations.js';
import { SHOP_SIZES, DEFAULT_SHOP_SIZE } from './data/shops.js';
import { KITCHEN_ROLES, KITCHEN_ROLE_IDS } from './data/kitchen-crew.js';
import { SHOP_LOOKS, DEFAULT_LOOK } from './data/looks.js';
import { OWNER_CHOICES } from './data/sprites.js';
import { MENU } from './data/menu.js';
import { DAY_EVENTS } from './data/events.js';
import { CUSTOMER_TYPES } from './data/customers.js';
import { GOALS, GOAL_COUNT } from './data/goals.js';
import { REGULARS } from './data/regulars.js';
import { createRegulars } from './sim/regulars.js';
import { createForm, rollGoals } from './sim/goals.js';
import { LANGS, getLang, setLang } from './i18n.js';

export const SAVE_KEY = 'bunsik.save';
export const SAVE_VERSION = 1;

// A store that cannot fail, used when there is neither an SDK nor a browser.
function memoryStore() {
  const map = new Map();
  return {
    kind: 'memory',
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => map.delete(k),
  };
}

// The browser's own storage, or something that behaves like it.
function localStore() {
  try {
    const ls = globalThis.localStorage;
    if (ls) {
      ls.setItem('bunsik.probe', '1');
      ls.removeItem('bunsik.probe');
      return {
        kind: 'local',
        getItem: (k) => ls.getItem(k),
        setItem: (k, v) => ls.setItem(k, v),
        removeItem: (k) => ls.removeItem(k),
      };
    }
  } catch {
    // private browsing, blocked storage: fall through
  }
  return memoryStore();
}

// Where progress is kept. The portal is asked on every call rather than once
// at startup, because initialising the SDK is asynchronous and the store is
// needed before it finishes: deciding once meant the portal's own save was
// never used, and asking a portal that had failed to initialise threw on every
// read. A write goes to both, so a shop started before the portal answered is
// still there afterwards, and a player whose portal save is empty keeps the
// one in the browser.
export function pickStore() {
  const local = localStore();
  const portal = () => { try { return dataModule(); } catch { return null; } };
  return {
    kind: local.kind === 'memory' ? 'memory' : 'both',
    getItem: (k) => {
      const p = portal();
      if (p) {
        try {
          const v = p.getItem(k);
          if (typeof v === 'string' && v.length > 0) return v;
        } catch { /* portal not answering: the browser's copy will do */ }
      }
      return local.getItem(k);
    },
    setItem: (k, v) => {
      const p = portal();
      if (p) { try { p.setItem(k, v); } catch { /* keep the local copy */ } }
      local.setItem(k, v);
    },
    removeItem: (k) => {
      const p = portal();
      if (p) { try { p.removeItem?.(k); } catch { /* nothing to do */ } }
      local.removeItem(k);
    },
  };
}

// --- shaping --------------------------------------------------------------

export function serialize(game) {
  const w = game.wallet;
  const p = game.progress;
  return {
    version: SAVE_VERSION,
    // A day whose books are up is a day that is over, so what gets written is
    // tomorrow. It used to write the day just finished: closing the tab on the
    // settlement screen and opening it again banked the takings, kept whatever
    // they had been spent on, and then sent the same day's customers back
    // through the door to be served and charged a second time. Every action on
    // that screen writes again, so nothing bought at the books is lost by
    // moving the mark forward.
    day: game.day.phase === 'settlement' ? game.day.number + 1 : game.day.number,
    // ...and the books themselves, if that is where the tab was closed, so
    // that coming back puts the player in front of them rather than skipping
    // the one screen a day's money is spent on. `day` above still points at
    // tomorrow, so a build that has never heard of this field, or a set of
    // books that does not survive being read back, lands exactly where it
    // used to: at the start of the next day, with everything already banked.
    // What kind of day is running, or — on the books — what kind tomorrow
    // is. Without it a refresh draws the weather again, and a player who did
    // not like the look of tomorrow could keep reloading until they did.
    event: game.day.phase === 'settlement'
      ? (game.day.nextEvent || null) : (game.day.event || null),
    settling: game.day.phase === 'settlement' && game.day.record
      ? {
        record: { ...game.day.record, met: { ...(game.day.record.met || {}) } },
        // Whether the night's rewarded ad has been offered and taken. Without
        // it, closing the tab and opening it again is a second helping.
        rewardedUsed: !!(game.ad && game.ad.rewardedUsed),
      }
      : null,
    wallet: {
      money: w.money, served: w.served, soothed: w.soothed || 0,
      wentIn: w.wentIn || 0, walkouts: w.walkouts,
      covered: w.covered, unpaid: w.unpaid, wages: w.wages,
    },
    levels: { ...p.levels },
    ops: { ...p.ops },
    morale: p.morale,
    reputation: p.reputation,
    // How many settlements in a row have ended owing money. Without it a
    // reload is a pardon: the shop that was one bad night from closing comes
    // back with a clean slate.
    arrears: p.arrears || 0,
    // The free pair of hands, earned last night and owed tomorrow morning.
    extraHand: p.extraHand || 0,
    // The high scores. Written without moving SAVE_VERSION on purpose: a
    // version bump throws the whole save away, and nobody should lose a shop
    // they have run for a fortnight to gain a line that says how good their
    // best night was. A save from before this existed simply reads zeroes.
    best: {
      net: (p.best && p.best.net) || 0,
      served: (p.best && p.best.served) || 0,
      combo: (p.best && p.best.combo) || 0,
    },
    // This morning's three goals, and what the shop has been managing
    // lately, which is what tomorrow's are set against. Both written for the
    // same reason: a set of goals that could be rolled again by reloading
    // the tab is not a set of goals.
    // `done` goes with them: it is only what has already been shouted
    // about, and without it a tab reloaded at four o'clock announces this
    // morning's goals all over again.
    goals: (game.day.goals || []).map((g) => ({ id: g.id, target: g.target, done: !!g.done })),
    form: game.progress.form
      ? { served: game.progress.form.served, revenue: game.progress.form.revenue }
      : null,
    // The shop's memory of people. Written the same way and for the same
    // reason: a save from before regulars existed reads an empty book, and
    // nobody loses a fortnight's shop to gain one.
    // Who is actually on the floor, and how much of the job each of them has
    // under their belt. Written for the plainest reason of all: a part-timer
    // who forgot a fortnight's work every time the tab was reloaded would not
    // be a part-timer the shop could get attached to. A save from before this
    // existed comes back with green hands, which is the same thing it would
    // have had anyway.
    hands: (p.hands || []).map((h) => ({
      id: h.id, jobs: Math.round(h.jobs || 0), shifts: Math.round(h.shifts || 0),
    })),
    nextHand: p.nextHand || 1,
    kitchenJobs: { ...(p.kitchenJobs || {}) },
    regulars: (game.regulars && game.regulars.list ? game.regulars.list : []).map((r) => ({
      id: r.id, type: r.type, dish: r.dish, seed: r.seed, visits: r.visits,
    })),
    shop: { ...p.shop },
    moved: p.moved || null,
    // What to point at in the shop tomorrow. Bought at the books and shown the
    // morning after, so closing the tab in between is exactly when it is
    // needed: the one thing a returning player does not know is the thing
    // they bought last and have never used.
    focus: game.focus ? { ...game.focus } : null,
    lang: getLang(),
  };
}

const intIn = (v, lo, hi) => (
  Number.isInteger(v) && v >= lo && v <= hi ? v : null
);

const moneyIn = (v) => (Number.isFinite(v) && Math.abs(v) <= 1e12 ? Math.round(v) : null);

// The day's books, read back. They decide what one screen shows and nothing
// else — no money moves on the strength of them, because it moved when they
// were written — so a set that does not read cleanly is simply dropped.
// A list of goals as it was written out. Anything misshapen is dropped
// rather than refused: a goal is a nicety and no part of it is worth
// refusing to open a shop over.
function readGoals(raw) {
  if (!Array.isArray(raw)) return null;
  const out = raw
    .slice(0, GOAL_COUNT)
    .map((g) => (g && typeof g === 'object' && GOALS[g.id] ? {
      id: g.id,
      target: moneyIn(g.target),
      done: !!g.done,
    } : null))
    .filter((g) => g && g.target !== null && g.target >= 0);
  return out.length ? out : null;
}

function readSettling(raw, day) {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw.record;
  if (!r || typeof r !== 'object') return null;
  // The books are last night's, and `day` is tonight's tomorrow.
  if (intIn(r.number, 1, 100000) !== day - 1) return null;
  const record = { number: r.number, met: {} };
  for (const key of ['revenue', 'wages', 'net', 'served', 'walkouts', 'covered', 'unpaid']) {
    const v = moneyIn(r[key]);
    if (v === null) return null;
    record[key] = v;
  }
  // Where the word of mouth stood last night and where the day left it. Both
  // or neither: the books show which way it moved, and half of that is worse
  // than none of it. A save from before the shop had a name to lose simply
  // leaves the box blank, which is what an unknown shop deserves.
  // What the day heard. Optional, so a save from before the shop had anybody
  // to complain simply shows no line rather than being thrown away.
  //
  // Every box on the screen is listed here. It is easy to add a figure to
  // the books and forget this list, and the shop did exactly that twice: a
  // tab closed on the settlement and opened again came back with the people
  // turned away, the best run and the regulars all reading nought, because
  // those three were written out faithfully and then dropped on the way in.
  for (const key of [
    'complaints', 'complaintsFixed', 'comped', 'rentRise',
    'turnedAway', 'bestCombo', 'feverUsed', 'rushBonus',
    'regulars', 'regularsWon', 'regularsLost',
    'goalsMet', 'goalsOf', 'goalPay',
  ]) {
    const v = moneyIn(r[key]);
    if (v !== null && v >= 0) record[key] = v;
  }
  if (r.goalsSweep) record.goalsSweep = true;
  // What went out today, so the books can still name the dish the street
  // came for.
  if (r.dishes && typeof r.dishes === 'object') {
    record.dishes = {};
    for (const [id, n] of Object.entries(r.dishes)) {
      const v = intIn(n, 0, 1e6);
      if (v !== null && MENU[id]) record.dishes[id] = v;
    }
  }
  // Today's three and tomorrow's. A goal naming something this build has
  // never heard of is dropped; the rest of the list stands.
  for (const key of ['goals', 'nextGoals']) {
    const list = readGoals(r[key]);
    if (list) record[key] = list;
  }
  const owed = intIn(r.arrears, 0, 99);
  if (owed !== null && owed > 0) {
    record.arrears = owed;
    if (r.closed) record.closed = true;
  }
  const inRange = (v) => (typeof v === 'number' && v >= 0 && v <= 1);
  if (inRange(r.reputation) && inRange(r.repWas)) {
    record.reputation = r.reputation;
    record.repWas = r.repWas;
  }
  if (r.met && typeof r.met === 'object') {
    for (const [id, n] of Object.entries(r.met)) {
      const v = intIn(n, 0, 1e6);
      if (v !== null) record.met[id] = v;
    }
  }
  return { record, rewardedUsed: !!raw.rewardedUsed };
}

export function deserialize(text) {
  let raw;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!raw || typeof raw !== 'object') return null;
  if (raw.version !== SAVE_VERSION) return null;

  const day = intIn(raw.day, 1, 100000);
  if (day === null) return null;

  const rw = raw.wallet;
  if (!rw || typeof rw !== 'object') return null;
  if (!Number.isFinite(rw.money) || Math.abs(rw.money) > 1e12) return null;
  const wallet = { money: Math.round(rw.money) };
  for (const key of ['served', 'walkouts', 'covered', 'unpaid', 'wages']) {
    const v = intIn(rw[key], 0, 1e12);
    if (v === null) return null;
    wallet[key] = v;
  }
  // Added after the first saves were written, and only the coach reads it, so
  // a save without it is a shop that has simply never answered a raised hand:
  // it gets the lesson once more rather than being thrown away.
  wallet.soothed = intIn(rw.soothed, 0, 1e12) || 0;
  wallet.wentIn = intIn(rw.wentIn, 0, 1e12) || 0;

  const rl = raw.levels;
  if (!rl || typeof rl !== 'object') return null;
  // A track the save has never heard of is simply unbought. That way adding a
  // dish to the game does not throw away everyone's shop.
  const levels = {};
  for (const id of UPGRADE_IDS) {
    if (rl[id] === undefined) { levels[id] = 0; continue; }
    const v = intIn(rl[id], 0, maxLevel(id));
    if (v === null) return null;
    levels[id] = v;
  }

  const ro = raw.ops;
  if (!ro || typeof ro !== 'object') return null;
  if (!PAY_MODES[ro.pay]) return null;
  // A save from when orders could be taken by machine. The machine is gone,
  // and a shop somebody has been running is worth more than the record of
  // which way they used to take an order, so it opens taking them by hand
  // rather than being thrown away.
  const order = ORDER_MODES[ro.order] ? ro.order : 'inperson';
  // A save made before the shop could be chosen simply gets the default one,
  // for the same reason an unknown upgrade track does: an update must not
  // throw away a shop somebody has been running.
  const rs = raw.shop && typeof raw.shop === 'object' ? raw.shop : {};
  const shop = {
    size: SHOP_SIZES[rs.size] ? rs.size : DEFAULT_SHOP_SIZE,
    owner: OWNER_CHOICES.includes(rs.owner) ? rs.owner : OWNER_CHOICES[0],
    look: SHOP_LOOKS[rs.look] ? rs.look : DEFAULT_LOOK,
    // The day this lease was signed. A save from before shops could move
    // reads day one, which is the lease it has been paying all along.
    leaseFrom: intIn(rs.leaseFrom, 1, 100000) || 1,
  };
  // A move bought last night and not yet walked into. Kept so that closing
  // the tab on the settlement screen does not cost somebody the morning the
  // key money was for.
  const rm = raw.moved && typeof raw.moved === 'object' ? raw.moved : null;
  const moved = rm && SHOP_SIZES[rm.from] && SHOP_SIZES[rm.to]
    ? { from: rm.from, to: rm.to, day: intIn(rm.day, 1, 100000) || 1 }
    : null;
  const lang = LANGS.includes(raw.lang) ? raw.lang : null;

  // The books the tab was closed on. Anything wrong with them and they are
  // dropped, which puts the player at the start of the next day: the same
  // place every save used to land, with nothing lost but the shopping.
  const settling = readSettling(raw.settling, day);
  // A name this build no longer has a day for simply reads as an ordinary
  // one, the same as a save from before there were any.
  const event = DAY_EVENTS[raw.event] ? raw.event : null;

  // A save with no focus, or one naming a dish this build has never heard of,
  // simply points at nothing.
  const rf = raw.focus && typeof raw.focus === 'object' ? raw.focus : null;
  const focusDay = rf ? intIn(rf.day, 1, 100000) : null;
  const focus = rf && focusDay !== null && MENU[rf.dish]
    ? { dish: rf.dish, day: focusDay }
    : null;

  // A save from before the crew had a mood starts them where everyone starts.
  const morale = typeof raw.morale === 'number' && raw.morale >= 0 && raw.morale <= 1
    ? raw.morale : MORALE.start;
  // A save from before the shop had a name to lose opens on the same footing
  // a new shop does, rather than being punished or rewarded for a past this
  // build cannot read.
  const reputation = typeof raw.reputation === 'number'
    && raw.reputation >= 0 && raw.reputation <= 1 ? raw.reputation : REPUTATION.start;
  const arrears = intIn(raw.arrears, 0, 99) || 0;
  const extraHand = intIn(raw.extraHand, 0, 100000) || 0;
  // Absent in every save written before the books kept score, and absent
  // again in one that has been edited by hand: either way it starts at zero
  // rather than refusing the save.
  const rb = raw.best && typeof raw.best === 'object' ? raw.best : {};
  const best = {
    net: intIn(rb.net, 0, 1e12) || 0,
    served: intIn(rb.served, 0, 1e9) || 0,
    combo: intIn(rb.combo, 0, 1e6) || 0,
  };
  // The book of regulars, read one entry at a time: anything misspelt, or
  // naming a person or a dish this build has never heard of, is dropped and
  // the rest of the book still stands. A regular is a nicety, and no part of
  // it is worth refusing to open a shop over.
  const regulars = (Array.isArray(raw.regulars) ? raw.regulars : [])
    .slice(0, REGULARS.max)
    .map((r) => (r && typeof r === 'object' ? {
      id: intIn(r.id, 1, 1e9),
      type: CUSTOMER_TYPES[r.type] ? r.type : null,
      dish: MENU[r.dish] ? r.dish : null,
      seed: intIn(r.seed, 0, 1e9) ?? 0,
      visits: intIn(r.visits, 1, 1e6) || 1,
      last: 1,
    } : null))
    .filter((r) => r && r.id && r.type && r.dish);

  // The floor's hands. Capped at a number of hands no shop can hold, and
  // anybody without a workable id is dropped rather than taking the save
  // down with them.
  const hands = (Array.isArray(raw.hands) ? raw.hands : [])
    .slice(0, 24)
    .map((h) => (h && typeof h === 'object' ? {
      id: intIn(h.id, 1, 1e9),
      jobs: intIn(h.jobs, 0, 1e7) ?? 0,
      shifts: intIn(h.shifts, 0, 1e6) ?? 0,
    } : null))
    .filter((h) => h && h.id);
  const nextHand = intIn(raw.nextHand, 1, 1e9)
    ?? hands.reduce((m, h) => Math.max(m, h.id), 1);
  // And the kitchen's, kept by role, so a hand let go takes their time back
  // there with them and a role this build has never heard of is simply
  // skipped.
  const kitchenJobs = {};
  if (raw.kitchenJobs && typeof raw.kitchenJobs === 'object') {
    for (const id of KITCHEN_ROLE_IDS) {
      const n = intIn(raw.kitchenJobs[id], 0, 1e7);
      if (n !== null && n !== undefined) kitchenJobs[id] = n;
    }
  }

  const goals = readGoals(raw.goals);
  const rform = raw.form && typeof raw.form === 'object' ? raw.form : {};
  const form = {
    served: moneyIn(rform.served),
    revenue: moneyIn(rform.revenue),
  };
  const haveForm = form.served !== null && form.served > 0
    && form.revenue !== null && form.revenue > 0;

  const staff = intIn(ro.staff, 0, STAFF.max);
  const robots = intIn(ro.robots, 0, ROBOT.max);
  if (staff === null || robots === null) return null;

  // A save from before the kitchen could be hired into, or one naming
  // somebody this build has never heard of, simply comes with whoever the
  // lease came with. The head cook is never on this list: he is not hired.
  const rk = Array.isArray(ro.kitchen) ? ro.kitchen : [];
  const kitchen = KITCHEN_ROLE_IDS
    .filter((id) => !KITCHEN_ROLES[id].permanent && rk.includes(id));

  return {
    version: SAVE_VERSION,
    day,
    wallet,
    levels,
    ops: { order, pay: ro.pay, staff, robots, kitchen },
    morale,
    reputation,
    arrears,
    extraHand,
    best,
    hands,
    nextHand,
    kitchenJobs,
    regulars,
    goals,
    form: haveForm ? form : null,
    shop,
    moved,
    focus,
    lang,
    event,
    settling,
  };
}

// --- reading and writing --------------------------------------------------

export function saveGame(game, store) {
  try {
    store.setItem(SAVE_KEY, JSON.stringify(serialize(game)));
    return true;
  } catch {
    return false;                 // quota, blocked storage: play on regardless
  }
}

export function loadGame(store) {
  let text;
  try {
    text = store.getItem(SAVE_KEY);
  } catch {
    return null;
  }
  if (typeof text !== 'string' || text.length === 0) return null;
  return deserialize(text);
}

export function clearSave(store) {
  try { store.removeItem(SAVE_KEY); } catch { /* nothing to do */ }
}

// Applies a validated save onto a fresh game. Returns false if given nothing.
export function applySave(game, state) {
  if (!state) return false;
  Object.assign(game.wallet, state.wallet);
  game.progress.levels = { ...game.progress.levels, ...state.levels };
  game.progress.ops = { ...game.progress.ops, ...state.ops };
  game.progress.morale = state.morale;
  game.progress.reputation = state.reputation;
  game.progress.arrears = state.arrears || 0;
  game.progress.extraHand = state.extraHand || 0;
  game.progress.best = state.best || { net: 0, served: 0, combo: 0 };
  game.progress.hands = state.hands || [];
  game.progress.nextHand = state.nextHand || 1;
  game.progress.kitchenJobs = state.kitchenJobs || {};
  game.regulars = createRegulars(state.regulars || []);
  game.progress.form = state.form || createForm();
  // A save from before there were goals opens with three fresh ones rather
  // than with none: a day with no goals on the board would read as a bug.
  game.day.goals = state.goals || rollGoals(game.progress.form);
  game.progress.closed = (state.arrears || 0) >= BROKE.grace;
  game.progress.shop = { ...game.progress.shop, ...state.shop };
  game.progress.moved = state.moved || null;
  game.focus = state.focus || null;
  if (state.lang) setLang(state.lang);
  game.day.number = state.day;
  game.day.event = state.event || null;
  // Put the books back up if that is where the tab was closed. The day number
  // goes back to the day they are for; opening tomorrow moves it on again,
  // exactly as pressing the button on the night would have.
  if (state.settling) {
    game.day.number = state.settling.record.number;
    game.day.phase = 'settlement';
    game.day.record = state.settling.record;
    game.savedRecord = state.settling.record;
    // On the books, what was saved is tomorrow's weather, not today's.
    game.day.event = null;
    game.day.nextEvent = state.event || null;
    game.day.record.nextEvent = state.event || null;
    // And tomorrow's three, which were rolled at these books. Without this
    // they would be rolled again in the morning, from the same form — a
    // different three every time the tab was closed on the settlement.
    game.day.nextGoals = game.day.record.nextGoals
      || rollGoals(game.progress.form || createForm());
    game.day.record.nextGoals = game.day.nextGoals;
    if (game.ad) game.ad.rewardedUsed = state.settling.rewardedUsed;
  }
  return true;
}
