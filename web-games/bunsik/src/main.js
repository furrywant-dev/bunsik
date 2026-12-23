// Diner Master - core loop.
//
// Fixed timestep so the simulation runs identically at 60, 144 or 165 Hz.
// The world is a fixed 1280x720 and is letterboxed into whatever space the
// portal iframe gives us.

import {
  WORLD_W, WORLD_H, openTables, useLook, currentRoom, PAY_POINT, TAKEAWAY,
  keepOffCounter, PASS, atPass, DOOR, atKitchenDoor, SELF_BAR, atSelfBar, ENTRANCE,
} from './sim/layout.js';
import { goalFor as goalForTap, nearestParty as nearestPartyIn } from './sim/tap.js';
import {
  createKitchen, updateKitchen, syncOrders, takeWanted, putBack, clearKitchen,
  kitchenHeat, holdPush,
} from './sim/kitchen.js';
import { coaching, nextStep, soothingLesson, soothingStep, kitchenLesson } from './sim/coach.js';
import { createWallet, dailyCostOf, registerTurnedAway } from './sim/economy.js';
import {
  spawnInto, updateParty, tryServe, anyoneWants,
  needsOrderTaken, needsCollecting, tryTakeOrder, tryCollect, needsSoothing, trySoothe,
  needsSettling, trySettleChild,
} from './sim/customer.js';
import { createHelpers, updateHelpers } from './sim/helper.js';
import {
  createSelfBar, fillSelfBar, useSelfBar, restockSelfBar,
} from './sim/selfbar.js';
import { CUSTOMER_TYPES } from './data/customers.js';
import { createRegulars, startDayRegulars } from './sim/regulars.js';
import { rollGoals, goalMet, goalLost, goalNow } from './sim/goals.js';
import { GOALS, GOAL_PAY, GOAL_SWEEP } from './data/goals.js';
import { MENU } from './data/menu.js';
import { makeLook, drawCharacter, drawRobot } from './render/character.js';
import {
  drawFloor, drawPass, drawPassFront, drawPassBoard, passBoardRect, drawTakeaway, drawStools,
  drawTableTop, drawKiosk, drawSelfBar,
} from './render/shop.js';
import { drawMember, drawPartyOverlay, drawPatronLink } from './render/party.js';
import {
  text, textWidth, circle, clamp, meter, fillRound, setDrawScale,
} from './render/draw.js';
import { initInput, readMove, input, consumePress, consumeTap, dropTap, pressAt } from './input.js';
import { syncA11y } from './a11y.js';
import {
  createDay, updateDay, startNextDay, snapshotWallet, noteArrival,
  spawnIntervalFor, closeEarly, DAY_LENGTH, rushComing, RUSH_BONUS,
} from './sim/day.js';
import {
  drawSettlement, drawClosingBanner, hitNextButton, hitRewardButton, hitUpgrade,
  hitGiveUp, hitGiveUpKeep, GIVE_UP_BUTTON,
  giveUpSplit as settleGiveUpSplit,
  NEXT_BUTTON, REWARD_BUTTON, rewardOffered, upgradeRowRect,
} from './render/settlement.js';
import {
  createProgress, derive, offers, buy, restDay, moraleOf, recordDay,
  kitchenLearned, noteShift,
} from './sim/progress.js';
import { applyEvent, DAY_EVENTS } from './data/events.js';
import { skillOf } from './data/crew-skill.js';
import { pickStore, loadGame, saveGame, clearSave, applySave } from './save.js';
import { loadSheets, allSettled, loadProgress } from './render/atlas.js';
import { drawBoot } from './render/boot.js';
import {
  gameplayStart, gameplayStop, initSdk, requestAd, loadingStart, loadingStop, adsBlocked,
} from './sdk.js';
import { drawAdWait } from './render/adwait.js';
import {
  drawStart, drawGate, hitStart, hitGate, settle, inHandOf, canAfford, QUICK_CHOICE,
  GATE_QUICK, GATE_CUSTOM, OPEN_BUTTON, BACK_BUTTON,
  langRect, lookRect, ownerRect, sizeRect, opsRect, staffOptions,
} from './render/start.js';
import {
  drawPause, drawPauseButton, hitPause, hitPauseButton,
  drawSoundButton, hitSoundButton, PAUSE_BTN, SOUND_BTN, rowRect, toggleRect,
  giveUpSplit,
} from './render/pause.js';
import {
  drawFeverButton, drawFeverShout, hitFeverButton, FEVER_BTN,
} from './render/fever.js';
import { COMBO, FEVER, comboBonus, comboStep } from './data/heat.js';
import {
  unlockAudio, suspendAudio, resumeAudio, cue, setSizzle, tickMusic,
  setSfx, setMusic, sfxOn, musicOn, audioState, audioSilenced,
  setForcedMute, setAdMute,
} from './audio.js';
import {
  shopSize, DEFAULT_SHOP_SIZE, SHOP_SIZES, SHOP_SIZE_IDS, seatsOf,
} from './data/shops.js';
import { DEFAULT_LOOK, floorTop, SHOP_LOOKS, LOOK_IDS } from './data/looks.js';
import { OWNER_CHOICES } from './data/sprites.js';
import { drawRotate } from './render/rotate.js';
import {
  createKitchenView, updateKitchenView, kitchenGoal, wayIn, wayOut, roleAt,
  canGoThrough, WAY_IN,
} from './sim/kitchenroom.js';
import { drawKitchenRoom, drawWayIn, drawWayMark } from './render/kitchenroom.js';
import {
  pushLift, rushOf, breakRate, BREAKAGE,
} from './data/kitchen-crew.js';
import { BROKE } from './data/operations.js';
import { setLang, detectLang, getLang } from './i18n.js';
import { say, nameOf, LANGS, LANG_LABELS } from './i18n.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.25;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d', { alpha: false });

const view = { scale: 1, ox: 0, oy: 0, dpr: 1, vw: 0, vh: 0, portrait: false };

// How much of the screen the phone keeps for itself: the notch, the rounded
// corners, the bar at the bottom you swipe to go home. The numbers come from
// the browser through an empty box in the page, because env() is CSS and there
// is no way to ask for it in script. A desktop browser returns zeroes.
const safeProbe = document.getElementById('safe');

function safeInsets() {
  if (!safeProbe) return { left: 0, right: 0, top: 0, bottom: 0 };
  const cs = getComputedStyle(safeProbe);
  const px = (v) => Math.max(0, Math.round(parseFloat(v) || 0));
  return {
    left: px(cs.paddingLeft), right: px(cs.paddingRight),
    top: px(cs.paddingTop), bottom: px(cs.paddingBottom),
  };
}

function resize() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  view.vw = vw;
  view.vh = vh;
  // Taller than it is wide: the shop does not fit, and nothing runs until it
  // does. A desktop window pulled narrow lands here too, and the words cover
  // both cases.
  const wasPortrait = view.portrait;
  view.portrait = vh > vw;
  // The portal counts play time, and a phone sitting on a table the wrong way
  // round is not play time.
  if (view.portrait !== wasPortrait && game.phase === 'playing') {
    if (view.portrait) { gameplayStop(); suspendAudio(); } else { gameplayStart(); resumeAudio(); }
  }
  view.dpr = Math.min(window.devicePixelRatio || 1, 2);
  // The shop is fitted into what is left after the phone has taken its cut, so
  // the pause button is never under a notch and the money is never behind the
  // home bar. The canvas still covers the whole screen: the letterbox simply
  // grows on the side the phone is eating.
  const safe = safeInsets();
  const aw = Math.max(1, vw - safe.left - safe.right);
  const ah = Math.max(1, vh - safe.top - safe.bottom);
  view.scale = Math.min(aw / WORLD_W, ah / WORLD_H);
  // Writing has a smallest real size it may be drawn at, and only this knows
  // how much of a real pixel a world one is worth right now.
  setDrawScale(view.scale);
  view.ox = safe.left + (aw - WORLD_W * view.scale) / 2;
  view.oy = safe.top + (ah - WORLD_H * view.scale) / 2;
  canvas.width = Math.round(vw * view.dpr);
  canvas.height = Math.round(vh * view.dpr);
  canvas.style.width = `${vw}px`;
  canvas.style.height = `${vh}px`;
}

function toWorld(clientX, clientY) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (clientX - r.left - view.ox) / view.scale,
    y: (clientY - r.top - view.oy) / view.scale,
  };
}

const game = {
  player: {
    x: 500, y: 350, facing: 1, facingVis: 1, walkT: 0, moving: false, pop: 0,
    // Where a tap said to go, in world coordinates, or null.
    goal: null,
    carry: null, look: makeLook(0, { sprite: 'owner', shirt: '#e4572e', hairStyle: 'short' }),
  },
  kitchen: createKitchen(),
  // The trays and the water urn on the counter. Laid out full every
  // morning, whether or not the shop has bought one yet.
  selfbar: createSelfBar(),
  wallet: createWallet(),
  parties: [],
  occupancy: new Set(),
  day: createDay(),
  progress: createProgress(),
  // The shop's memory of people. Replaced wholesale when a save is read, so
  // it is already last week's book by the time anybody walks in.
  regulars: createRegulars(),
  derived: null,
  offers: [],
  helpers: [],
  world: null,
  store: null,
  savedRecord: null,
  // The last thing bought on the settlement screen, shown there until morning.
  bought: null,
  // What to point at in the shop on the morning after a purchase.
  focus: null,
  spawnTimer: 2,
  pending: [],
  actionCooldown: 0,
  // Behind the hatch. `kitchenView` is null out on the floor and is where the
  // owner is standing in the kitchen when he is in it; `pushing` is whoever he
  // is leaning on; `throughT` is how long he has been stood at the hatch with
  // nothing to carry, which is how you get back there.
  kitchenView: null,
  pushing: null,
  // How long he has been stood over that one person, which is what decides
  // how far into their nature you have got.
  pushHeat: 0,
  // Set on the way out, cleared by stepping off the hatch: what stops coming
  // out of the kitchen from putting you straight back into it.
  throughHeld: false,
  aimedAtHatch: false,
  breakT: 0,
  breakFlash: 0,
  // How much is left of the note on the door saying somebody was turned away,
  // and who it was if the shop knew them.
  doorFlash: 0,
  doorLost: null,
  // The goal that was just met, and how long its word has left on screen.
  goalShout: null,
  goalShoutT: 0,
  // The run of plates the owner has carried over without losing anybody, the
  // step of it last shouted about, and how long that shout has left.
  combo: 0,
  comboBest: 0,
  comboShoutT: 0,
  // Misses already counted against the run, so one walkout breaks it once.
  missSeen: 0,
  // The gauge, 0 to FEVER.full, and what is left of a running fever.
  fever: 0,
  feverLeft: 0,
  feverShoutT: 0,
  // What was served during a fever and what the best run of the day was, for
  // the books.
  feverUsed: 0,
  throughT: 0,
  hallState: { waiting: 0, walkouts: 0, ready: 0, complaints: 0, loose: 0 },
  elapsed: 0,
  // 'start' until the shop is opened for the first time. A returning player
  // never sees it: their shop is already chosen and already running.
  phase: 'start',
  paused: false,
  // When the warning on "start a new shop" went up, so a double tap cannot
  // confirm it.
  armedAt: 0,
  // Giving the shop up takes two presses, because it cannot be undone.
  giveUpArmed: false,
  // Advertising. `busy` freezes the screen from the moment one is asked for
  // until the portal has either shown it or given up; `rewardedUsed` keeps the
  // nightly offer to one a night; `note` is what to tell the player about the
  // last one. Everything but the note is cleared when a new day's books open.
  ad: { busy: false, rewardedUsed: false, note: null },
  choice: {
    // 'gate' is the two-button screen; 'custom' is the setup behind it.
    stage: 'gate',
    lang: 'en', owner: OWNER_CHOICES[0], size: DEFAULT_SHOP_SIZE, look: DEFAULT_LOOK,
    staff: 0, order: 'inperson', pay: 'inperson',
  },
};

// Takes the choices off the opening screen and makes them the shop. The money
// comes from the size: the bigger the place, the more of it the deposit and
// the fit-out already swallowed.
// How long the upgrade rows ignore presses after a purchase. Long enough to
// cover a double tap, short enough that nobody deliberately buying two things
// in a row notices the wait.
const BUY_LOCK = 0.4;

// What to ring in the shop: the dish bought at last night's books, on the pass
// the first morning it comes out of the kitchen.
function shopFocus() {
  const f = game.focus;
  if (!f) return null;
  if (!MENU[f.dish] || game.day.number > f.day) { game.focus = null; return null; }
  // Bought at last night's books: the shop it belongs to opens in the morning.
  if (game.day.number < f.day) return null;
  return { dish: f.dish };
}

// The small shop, run by hand, nobody hired: the shape the game teaches in.
function quickStart() {
  game.choice = settle({ ...game.choice, ...QUICK_CHOICE });
  openShop();
}

function openShop() {
  const c = game.choice;
  game.progress.shop = { size: c.size, owner: c.owner, look: c.look };
  // The room has to be standing before the kitchen is built in it: the stoves
  // and the ingredient bins sit on whichever counter this picture has.
  useLook(c.look, c.size);
  game.kitchen = createKitchen();
  fillSelfBar(game.selfbar);
  game.progress.ops = { ...game.progress.ops, order: c.order, pay: c.pay, staff: c.staff };
  // Whatever the shop was set up with was paid for out of the same money, so
  // what is left is what there is to trade with.
  game.wallet.money = inHandOf(c);
  game.player.look.sprite = c.owner;
  game.phase = 'playing';
  // The first morning's three. Every morning after this one gets them at the
  // books the night before.
  game.day.goals = rollGoals(game.progress.form);
  refreshShop();
  snapshotWallet(game.day, game.wallet);
  saveGame(game, game.store);
  gameplayStart();
}

// Giving the shop up: the save goes and the game is put back the way it was
// before anybody opened anything, so the opening screen is a real choice
// again rather than the old shop wearing a new front.
function giveUpShop() {
  clearSave(game.store);
  Object.assign(game.wallet, createWallet());
  const fresh = createProgress();
  game.progress.levels = fresh.levels;
  game.progress.ops = fresh.ops;
  game.progress.morale = fresh.morale;
  game.progress.reputation = fresh.reputation;
  game.progress.shop = fresh.shop;
  game.progress.day = 1;
  game.progress.arrears = 0;
  game.progress.closed = false;
  game.progress.extraHand = 0;
  // The shop is somebody else's now, and nobody is their regular.
  game.regulars = createRegulars();
  game.progress.form = fresh.form;
  Object.assign(game.day, createDay());
  game.day.goals = rollGoals(game.progress.form);
  for (const p of game.parties) {
    for (const k of p.seatKeys) game.occupancy.delete(k);
  }
  game.parties.length = 0;
  game.pending.length = 0;
  game.helpers.length = 0;
  game.player.carry = null;
  game.player.x = 500;
  game.player.y = 350;
  game.choice = {
    stage: 'gate',
    lang: getLang(), ...fresh.shop, order: fresh.ops.order, pay: fresh.ops.pay, staff: 0,
  };
  useLook(fresh.shop.look, fresh.shop.size);
  game.kitchen = createKitchen();
  fillSelfBar(game.selfbar);
  game.player.look.sprite = fresh.shop.owner;
  game.paused = false;
  game.giveUpArmed = false;
  game.phase = 'start';
  refreshShop();
  snapshotWallet(game.day, game.wallet);
  gameplayStop();
}

function nearestParty(x, y, radius) {
  return nearestPartyIn(game.parties, x, y, radius);
}

function goalFor(x, y) {
  return goalForTap(game.parties, x, y);
}

// Close enough to have arrived. Smaller than this and the cook jitters on the
// spot against the fixed step.
const ARRIVED = 7;

function updatePlayer(dt) {
  const pl = game.player;
  const dir = readMove(pl.x, pl.y);
  pl.moving = dir.x !== 0 || dir.y !== 0;
  if (pl.moving || pl.goal) input.walkSeen = true;
  // A hand on the controls outranks a walk that was asked for earlier.
  if (pl.moving) pl.goal = null;
  else if (pl.goal) {
    const dx = pl.goal.x - pl.x;
    const dy = pl.goal.y - pl.y;
    const len = Math.hypot(dx, dy);
    if (len <= ARRIVED) {
      pl.goal = null;
    } else {
      dir.x = dx / len;
      dir.y = dy / len;
      pl.moving = true;
      // Do not overshoot on the last step, or the cook circles the target.
      const step = legSpeed() * dt;
      if (step > len) { dir.x *= len / step; dir.y *= len / step; }
    }
  }
  // The legs are driven by ground covered, not by the clock. Running them off
  // the clock meant the stride stayed the same whatever the speed, so the two
  // pairs of shoes that are bought with the day's takings changed how fast the
  // cook crossed the room and not how they looked crossing it: the feet slid.
  // 285 is the pace the walk cycle was drawn at.
  pl.walkT += dt * (pl.moving ? legSpeed() / 285 : 1);
  pl.pop = Math.max(0, pl.pop - dt * 3.4);
  // The turn used to take a quarter of a second, which at a full run is most
  // of a table's width spent facing the way you are no longer going.
  pl.facingVis += (pl.facing - pl.facingVis) * Math.min(1, dt * 24);
  if (pl.moving) {
    pl.x += dir.x * legSpeed() * dt;
    pl.y += dir.y * legSpeed() * dt;
    if (dir.x < -0.1) pl.facing = -1;
    if (dir.x > 0.1) pl.facing = 1;
  }
  pl.x = clamp(pl.x, 40, WORLD_W - 40);
  const room = currentRoom();
  pl.y = clamp(pl.y, room.backWall, WORLD_H - 30);
  keepOffCounter(pl, room);

  // Topping up the self-serve bar. Presence, like the cooking: stand at it
  // with your hands free and it fills. It is outside the cooldown because it
  // is not an action, it is a job you are in the middle of.
  if (game.derived.selfbar && !pl.carry && game.day.phase !== 'settlement'
      && atSelfBar(pl.x, pl.y)) {
    restockSelfBar(game.selfbar, dt);
  }

  // Answering a complaint is not an action with a cooldown, it is standing
  // there: the same gesture as filling the jug or leaning on the cooker. Both
  // hands may be full while you do it — you can hear somebody out with a
  // plate in your hand.
  if (game.day.phase !== 'settlement') {
    const cross = nearestParty(pl.x, pl.y, 76);
    if (cross && needsSoothing(cross)) trySoothe(cross, dt, game.world);
    // And a child out of its chair, which is the same gesture again: you go
    // over and you are there. Only the owner does this. A part-timer sent
    // after a child is a part-timer not carrying a plate, and then hiring
    // one more would take the last thing off the owner's own hands.
    if (cross && needsSettling(cross)) trySettleChild(cross, dt, game.world);
  }

  game.actionCooldown = Math.max(0, game.actionCooldown - dt);
  if (game.actionCooldown > 0) return;

  // Taking an order and taking the money are things only a person can do.
  const near = nearestParty(pl.x, pl.y, 76);
  if (near) {
    if (needsOrderTaken(near) && tryTakeOrder(near)) {
      cue('order');
      pl.pop = 0.7;
      game.actionCooldown = 0.26;
      return;
    }
    if (!pl.carry && needsCollecting(near) && tryCollect(near, game.world)) {
      cue('coin');
      pl.pop = 0.7;
      game.actionCooldown = 0.26;
      return;
    }
  }

  if (!pl.carry) {
    // Everything here happens by standing still, so the step that set a plate
    // down on the pass would pick it straight back up next time the cooldown
    // ran out, and the player would stand there juggling it. Putting a thing
    // down means stepping away from where it was put down.
    if (pl.dropAt && Math.hypot(pl.dropAt.x - pl.x, pl.dropAt.y - pl.y) > 44) pl.dropAt = null;
    if (pl.dropAt || !atPass(pl.x, pl.y)) return;
    // Only a plate somebody is waiting for. Reaching over the pass and coming
    // away with a dish nobody ordered is a wasted walk, and with both hands
    // full it is a wasted minute.
    const got = takeWanted(game.kitchen, (id) => anyoneWants(game.parties, id), pl.x);
    if (got) {
      pl.carry = {
        kind: 'dish', dishId: got.dish, dish: MENU[got.dish], rushed: !!got.rushed,
        age: got.age || 0,
      };
      cue('pickup');
      pl.pop = 0.5;
      game.actionCooldown = 0.28;
    }
    return;
  }

  const target = nearestParty(pl.x, pl.y, 72);
  if (target && tryServe(target, pl.carry.dishId, false, pl.carry.rushed,
    game.world, pl.carry.age)) {
    ownServed(target);
    pl.carry = null;
    pl.pop = 1;
    game.actionCooldown = 0.28;
    return;
  }
  // Nobody in the shop is waiting for it: the pass will take it back.
  if (!anyoneWants(game.parties, pl.carry.dishId) && atPass(pl.x, pl.y)
      && putBack(game.kitchen, pl.carry.dishId, game.derived, pl.carry.rushed,
        pl.carry.age)) {
    cue('place');
    pl.carry = null;
    pl.dropAt = { x: pl.x, y: pl.y };
    pl.pop = 0.6;
    game.actionCooldown = 0.28;
  }
}

// How fast the owner crosses the room right now: what the shoes bought, and
// then the fever on top for as long as one runs. The shoes are worth keeping
// separate — they are a thing the shop owns and this is a thing the player
// just did.
function legSpeed() {
  return game.derived.playerSpeed * (game.feverLeft > 0 ? FEVER.speed : 1);
}

// A plate the owner carried over themselves. The part-timer's plates and the
// robot's do not come through here, which is the whole point: the run is a
// measure of the person playing, so buying hands must not raise it.
function ownServed(party) {
  game.combo += 1;
  if (game.combo > game.comboBest) game.comboBest = game.combo;
  // What this plate is worth is settled now and carried on the party, because
  // the bill falls due some seconds later and the run has moved on by then.
  party.comboBonus = comboBonus(game.combo);
  if (game.feverLeft > 0) {
    party.feverServed = true;
    game.feverUsed += 1;
  } else if (game.day.phase === 'service') {
    // A fever cannot be stocked up during the fever it is paying for.
    game.fever = Math.min(FEVER.full, game.fever + FEVER.perServe);
  }
  const step = comboStep(game.combo);
  if (step > 0) {
    game.comboShoutT = COMBO.shout;
    cue('combo', step);
  } else {
    cue('serve');
  }
}

// Somebody was lost. Any of the three ways counts, and the run goes back to
// nothing: this is the only thing that ends it, which is what makes a full
// shop frightening rather than merely busy.
function breakCombo() {
  game.combo = 0;
  game.comboShoutT = 0;
}

function startFever() {
  game.fever = 0;
  game.feverLeft = FEVER.seconds;
  game.feverShoutT = 0;
  cue('fever');
}

function updateSpawns(dt) {
  if (game.day.phase !== 'service') return;
  // One at a time until the first plate has been served.
  if (game.world.practice) return;
  const every = spawnIntervalFor(game.day, game.derived);
  game.spawnTimer -= dt;

  if (game.pending.length && game.spawnTimer < every - 1.1) {
    const type = game.pending.shift();
    const why = {};
    const res = spawnInto(game.parties, game.occupancy, Math.random, type, game.derived, why,
      game.regulars);
    if (res) noteArrival(game.day, res.party.type.id);
    else if (why.full) turnedAwayAtDoor(why.lostRegular);
  }
  if (game.spawnTimer > 0) return;
  game.spawnTimer = every;

  const why = {};
  const res = spawnInto(game.parties, game.occupancy, Math.random, null, game.derived, why,
    game.regulars);
  if (!res) {
    // Full. Somebody looked in, saw no seat and went somewhere else: it costs
    // the shop its name now rather than nothing at all, and it is said on the
    // door so the owner knows it happened.
    if (why.full) turnedAwayAtDoor(why.lostRegular);
    return;
  }
  cue(res.party.regular ? 'regular' : 'arrive');
  noteArrival(game.day, res.party.type.id);
  if (res.companion) game.pending.push(res.companion);
}

// Nobody came in because there was nowhere to put them. Counted against the
// shop's name at the end of the day, and said at the door at the time: a loss
// the player never sees is a loss they cannot do anything about.
function turnedAwayAtDoor(lostRegular = null) {
  registerTurnedAway(game.wallet);
  game.doorFlash = 1;
  // Losing a regular on the doorstep is a different loss from losing a
  // stranger, and it is said differently: the door flashes either way, but
  // this one says who it was.
  if (lostRegular) game.doorLost = lostRegular;
  cue('walkout');
}

// The pause menu. Resuming and closing up are ordinary; giving the shop up
// is not, so the first press only arms it and the second one does it.
function takePausePress(press) {
  const row = press.confirm ? 'resume' : hitPause(press.x, press.y, game.giveUpArmed);
  if (row === 'sfx') { setSfx(!sfxOn()); cue('button'); return; }
  if (row === 'music') { setMusic(!musicOn()); return; }
  if (row) cue('button');
  if (row === 'homeCancel') { game.giveUpArmed = false; return; }
  if (row !== 'home') game.giveUpArmed = false;
  if (row === 'resume' || press.confirm) {
    game.paused = false;
    gameplayStart();
    return;
  }
  if (row === 'close') {
    // Greyed out once the shop is already closing: pressing it then did
    // nothing at all, which reads as the menu being broken.
    if (game.day.phase !== 'service') return;
    game.paused = false;
    closeEarly(game.day);
    gameplayStart();
    return;
  }
  if (row === 'home') {
    if (!game.giveUpArmed) {
      game.giveUpArmed = true;
      game.armedAt = performance.now();
      return;
    }
    // Two taps in the same place is how a finger behaves, not how somebody
    // decides to throw a shop away. The second one only counts once the
    // warning has been up long enough to have been read.
    if (performance.now() - (game.armedAt || 0) < 550) return;
    giveUpShop();
  }
}

// The first days are the player learning what the shop is. The portal asks
// that nothing interrupt before somebody has had a proper go, and three days
// is about where a run stops being a tutorial.
const FIRST_AD_DAY = 3;

// Starting tomorrow. The ad, if there is one, goes here: the end of a day is
// the shop's own curtain, nobody is mid-anything, and the portal decides for
// itself whether one is actually due. A player who has just watched a rewarded
// ad for the bonus is left alone — two adverts in one breath is the thing that
// makes people close the tab.
function openTomorrow() {
  // A shop that has shut does not open tomorrow. The button under the books
  // says so, and pressing it puts the opening screen back: a real choice
  // again, not the old shop wearing a new front.
  if (game.progress.closed) {
    giveUpShop();
    return;
  }
  if (game.day.number >= FIRST_AD_DAY && !game.ad.rewardedUsed) {
    // Both ways out open tomorrow. An ad that was never filled, or one an
    // adblocker stopped, must not leave somebody stuck on last night's books
    // pressing a button that does nothing.
    showAd('midgame', nextDay, nextDay);
  } else {
    nextDay();
  }
}

function nextDay() {
  game.bought = null;
  // Last night's bonus is felt from this morning; the day itself then takes
  // its own bite out of them.
  restDay(game.progress);
  noteShift(game.progress);
  // Key money paid last night buys a different room this morning. The floor
  // is rebuilt before anything else is: the tables, the bar and the hatch all
  // move, and the day that is about to open has to be laid out in the room it
  // is actually opening in.
  const moved = game.progress.moved || null;
  if (moved) {
    useLook(game.progress.shop.look, game.progress.shop.size);
    game.progress.moved = null;
  }
  // The day turns over first: the shop has to be built for the day it is
  // about to open, not for the one that just closed.
  startNextDay(game.day, game.world);
  refreshShop();
  if (moved) {
    game.curtain = { t: 0, from: moved.from, to: moved.to };
    cue('move');
  }
  game.ad.rewardedUsed = false;
  game.ad.note = null;
  game.player.carry = null;
  game.player.dropAt = null;
  game.player.goal = null;
  // Yesterday's kitchen does not carry over. Whatever was still in a pot at
  // closing, and whatever was sitting cooked on the pass, was there again in
  // the morning: a plate cooked on day one could be sold on day four, and a
  // run that ended with every station loaded started the next day with free
  // stock. A shop opens with the stoves empty.
  clearKitchen(game.kitchen);
  fillSelfBar(game.selfbar);
  // Nor does yesterday's run or yesterday's gauge. A gauge banked overnight
  // would be a free first minute, and the first minute is the one the whole
  // day is balanced on.
  game.combo = 0;
  game.comboBest = 0;
  game.comboShoutT = 0;
  game.missSeen = game.wallet.walkouts + game.wallet.unpaid + (game.wallet.turnedAway || 0);
  // Who was won and who was lost is cleared as the shutters go up, not as
  // they come down: the books report last night, and a tally wiped at
  // closing time is a tally the player never reads.
  startDayRegulars(game.regulars);
  if (!FEVER.keepOvernight) game.fever = 0;
  game.feverLeft = 0;
  game.feverUsed = 0;
  game.spawnTimer = 1.4;
  game.pending.length = 0;
  cue('dayStart');
  saveGame(game, game.store);
  gameplayStart();
}

// Doubling the day's profit, in exchange for watching something. Offered once
// a night and only on a night there is a profit to double; the reward is paid
// in the finished callback and nowhere else, so an ad that never ran never
// pays.
// The rewarded offer: a pair of hands tomorrow, for nothing. The alternative
// is on the same screen and always has been — hiring one with money — which
// is what the portal asks for and what makes this a choice rather than a toll.
function watchForBonus() {
  const record = game.day.record;
  if (!rewardOffered(record, game.ad, game.derived, adsBlocked())) return;
  game.ad.rewardedUsed = true;
  game.ad.note = null;
  showAd('rewarded', () => {
    game.progress.extraHand = game.day.number + 1;
    refreshShop();
    game.ad.note = 'settle.adDone';
    cue('coin');
    saveGame(game, game.store);
  }, () => {
    // No ad, an adblocker, or the portal saying not yet. No reward, and the
    // offer does not come back tonight: a button that can be pressed again and
    // again until one lands is a button that teaches people to press it.
    game.ad.note = 'settle.adNone';
  });
}

// Everything an advert touches, in one place. The screen is frozen from the
// request until the portal answers, the sound goes only when an advert really
// starts, and both callbacks are guaranteed to run exactly once.
function showAd(type, onFinish, onFail) {
  if (game.ad.busy) return;
  game.ad.busy = true;
  gameplayStop();
  const done = () => {
    game.ad.busy = false;
    setAdMute(false);
    resumeAudio();
  };
  requestAd(type, {
    onStart: () => { setAdMute(true); },
    onFinish: () => { done(); onFinish?.(); },
    onFail: () => { done(); onFail?.(); },
  });
}

function update(dt) {
  game.elapsed += dt;
  const world = game.world;

  // An advert is being fetched or is on screen. Nothing in the shop answers a
  // press until the portal has said how it went.
  if (game.ad.busy) {
    setSizzle(0);
    consumePress();
    dropTap();
    return;
  }

  // Moving day. The shutters are still down on the new place: the clock
  // waits, nobody walks in, and the only thing happening is the room
  // arriving. Held rather than played underneath, because a day that starts
  // while the player is reading what they just bought is a day they lose the
  // front of.
  if (game.curtain) {
    game.curtain.t += dt;
    setSizzle(0);
    consumePress();
    dropTap();
    if (game.curtain.t >= CURTAIN.len) game.curtain = null;
    return;
  }

  // Held upright: the clock stops with everything else, and whatever press
  // turned the phone does not also walk the cook across the room.
  if (view.portrait) {
    setSizzle(0);
    consumePress();
    dropTap();
    return;
  }

  if (game.phase === 'start') {
    setSizzle(0);
    const press = consumePress();
    // The same press is also sitting in the tap slot, and the shop reads that
    // slot as a place to walk to. Left there, pressing OPEN walked the cook to
    // wherever the button had been before the room was even drawn.
    dropTap();
    if (!press) return;

    // The first screen asks for nothing: one press opens a small shop, and
    // the setup screen is behind the other button for whoever wants it.
    if (game.choice.stage !== 'custom') {
      if (press.confirm) { cue('button'); quickStart(); return; }
      const g = hitGate(press.x, press.y);
      if (!g) return;
      cue('button');
      if (g.quick) { quickStart(); return; }
      if (g.custom) { game.choice.stage = 'custom'; return; }
      if (g.lang) { game.choice.lang = setLang(g.lang); return; }
      return;
    }

    if (press.confirm) { cue('button'); openShop(); return; }
    const hit = hitStart(press.x, press.y, game.choice);
    if (!hit || hit.refused) return;
    cue('button');
    if (hit.open) { openShop(); return; }
    if (hit.back) { game.choice.stage = 'gate'; return; }
    if (hit.lang) { game.choice.lang = setLang(hit.lang); return; }
    // A way of running the shop that the money will not stretch to is drawn
    // greyed out, and tapping it now does nothing. It used to be taken, and
    // settle quietly gave up whichever other choice cost most to pay for it:
    // you pressed the pay kiosk and the ordering kiosk you had already picked
    // let go, with nothing on screen to say why.
    if (hit.size === undefined && !canAfford(game.choice, hit)) return;
    // Picking a smaller shop is different: it is allowed to make the rest
    // unaffordable, and then the setup gives way to the shop.
    game.choice = settle({ ...game.choice, ...hit });
    return;
  }

  if (game.day.phase === 'settlement') {
    setSizzle(0);
    const press = consumePress();
    dropTap();
    if (!press) return;

    // Nothing on this screen but the one button once the shop has closed:
    // the rows are not drawn, so a press that lands where one used to be is a
    // press on nothing.
    if (game.progress.closed) {
      if (press.confirm || hitNextButton(press.x, press.y)) {
        cue('button');
        openTomorrow();
      }
      return;
    }
    // Throwing the shop away, which takes two presses with a warning between
    // them. Anything else pressed on this screen disarms it, so a stray
    // first press cannot be finished off by a press on something else.
    if (!press.confirm
      && hitGiveUpKeep(press.x, press.y, game.day.record, game.giveUpArmed)) {
      game.giveUpArmed = false;
      cue('button');
      return;
    }
    if (!press.confirm
      && hitGiveUp(press.x, press.y, game.day.record, game.giveUpArmed)) {
      if (!game.giveUpArmed) {
        game.giveUpArmed = true;
        game.armedAt = performance.now();
        cue('button');
        return;
      }
      if (performance.now() - (game.armedAt || 0) < 550) return;
      giveUpShop();
      return;
    }
    game.giveUpArmed = false;
    if (!press.confirm
      && hitRewardButton(press.x, press.y, game.day.record, game.ad,
        game.derived, adsBlocked())) {
      watchForBonus();
      return;
    }
    // A purchase reshuffles the list under the finger, so for a moment after
    // one the rows take no presses at all. Without that, a double tap meant to
    // land on one upgrade bought it and then bought whatever slid into its
    // place — the second thing nobody chose and nobody saw.
    const settled = game.bought && game.elapsed - game.bought.at >= BUY_LOCK;
    if (!press.confirm && (!game.bought || settled)) {
      const id = hitUpgrade(press.x, press.y, game.offers);
      if (id) {
        const offer = game.offers.find((o) => o.id === id);
        if (buy(game.progress, id, game.wallet)) {
          cue('upgrade');
          game.bought = { name: nameOf(offer), price: offer.price, at: game.elapsed };
          // A dish bought at the books arrives in the shop tomorrow as a tub
          // on the counter and, often, a machine on the floor. Both are new,
          // and nothing says which to touch first.
          game.focus = MENU[id]
            ? { dish: id, day: game.day.number + 1 }
            : null;
          refreshShop();
          saveGame(game, game.store);
        }
        return;
      }
    }
    if (press.confirm || hitNextButton(press.x, press.y)) {
      cue('button');
      openTomorrow();
    }
    return;
  }
  // Presses in the shop are movement, with one exception: the pause button,
  // and then the menu it opens, which take the press before the player moves.
  const shopPress = consumePress();
  if (game.paused) {
    setSizzle(0);
    dropTap();
    if (shopPress) takePausePress(shopPress);
    return;
  }
  if (shopPress && !shopPress.confirm && hitSoundButton(shopPress.x, shopPress.y)) {
    dropTap();
    // One button for all of it. Somebody reaching for a speaker icon wants the
    // room quiet, not a choice between two kinds of quiet.
    const off = sfxOn() || musicOn();
    setSfx(!off);
    setMusic(!off);
    if (!off) cue('button');
    return;
  }
  // The fever. Only on the floor — there is nothing to spend it on behind the
  // hatch — and only while it is full, so for the rest of the day a tap down
  // there is a tap on the floor like any other.
  if (shopPress && !shopPress.confirm && !game.kitchenView
      && game.day.phase === 'service' && game.feverLeft <= 0
      && hitFeverButton(shopPress.x, shopPress.y, game.fever >= FEVER.full)) {
    dropTap();
    startFever();
    return;
  }
  if (shopPress && !shopPress.confirm && hitPauseButton(shopPress.x, shopPress.y)) {
    dropTap();
    cue('button');
    game.paused = true;
    game.giveUpArmed = false;
    gameplayStop();
    return;
  }

  // A tap the interface did not answer is a place to walk to. Behind the
  // hatch it is a place to walk to in the kitchen instead, and the floor is
  // left to run itself, which is the entire cost of being back there.
  const tap = consumeTap();
  if (game.kitchenView) {
    if (tap) game.kitchenView.goal = kitchenGoal(tap.x, tap.y);
    updateKitchenView(game.kitchenView, dt);
    const over = roleAt(game.kitchenView, game.derived.kitchenCrew);
    // How long he has been stood over this one. Moving on resets it, which is
    // what makes the prep hand a decision rather than a free bonus: she only
    // gets going once you have stayed put, and the moment you wander off to
    // lean on somebody else you start again.
    game.pushHeat = over && over === game.pushing ? game.pushHeat + dt : 0;
    game.pushing = over;
    const { size, kitchenCrew } = game.derived;
    holdPush(game.kitchen, pushLift(size, kitchenCrew, over, game.pushHeat));
    game.kitchen.rush = rushOf(over, game.pushHeat);
    // The kitchen hand drops things when he is watched, and a dropped bowl is
    // money off the day. It lands as it happens rather than at settlement, so
    // it is obvious what caused it.
    game.breakT = (game.breakT || 0) + breakRate(over, game.pushHeat) * dt;
    while (game.breakT >= 1) {
      game.breakT -= 1;
      game.wallet.money -= BREAKAGE;
      game.wallet.breakages = (game.wallet.breakages || 0) + 1;
      game.breakFlash = 1;
      cue('bad');
    }
    game.breakFlash = Math.max(0, (game.breakFlash || 0) - dt * 1.4);
    // Standing in the doorway long enough puts him back on the floor, at the
    // hatch, which is where he went in.
    if (wayOut(game.kitchenView, dt) >= 1) leaveKitchen();
  } else if (shopPress && shopPress.confirm && atKitchenDoor(game.player.x, game.player.y)) {
    // The keyboard's way in. Walking into the hatch is deliberately not
    // enough - that took people off the floor by accident - but somebody on
    // arrow keys has no hatch to tap, so without this the kitchen, and the
    // lesson that points at it, were shut to them altogether.
    game.aimedAtHatch = true;
  } else if (tap) {
    const g = goalFor(tap.x, tap.y);
    // Only a tap aimed at the hole arms the way into the kitchen. Every other
    // tap puts it away again, including a tap on a plate at the end of the
    // same sill: picking food up and going round the back are different asks.
    game.aimedAtHatch = !!g.hatch;
    const room = currentRoom();
    const x = clamp(g.x, 40, WORLD_W - 40);
    // A tap on the counter itself is a tap on the floor in front of it, so
    // the walk ends somewhere the cook can actually stand.
    game.player.goal = { x, y: clamp(g.y, floorTop(room, x), WORLD_H - 30) };
  }

  game.doorFlash = Math.max(0, (game.doorFlash || 0) - dt * 0.8);
  if (game.doorFlash <= 0) game.doorLost = null;
  if (!game.kitchenView) {
    updatePlayer(dt);
    // Stood at the hatch with nothing to carry and nothing waiting on it: the
    // only reason to be there is to go round the back.
    if (wayIn(game, dt) >= 1) enterKitchen();
  }
  // Who is actually working a stove. A serving robot carries plates; it does
  // Whatever the room has asked for and nobody is dealing with yet. Counted
  // afresh each tick, because an order can arrive three ways and a party can
  // walk out from under one.
  const held = [];
  if (game.player.carry) held.push(game.player.carry.dishId);
  for (const h of game.helpers) if (h.carry) held.push(h.carry.dishId);
  syncOrders(game.kitchen, game.parties, held, game.derived);
  if (updateKitchen(game.kitchen, dt, game.derived)) {
    cue('ready');
    // Whoever is back there has one more plate behind them now.
    kitchenLearned(game.progress, game.derived.kitchenHired);
  }
  // The practice opening: one customer, one order, and nothing else running.
  // The clock is stopped, nobody else comes in, nobody runs out of patience
  // and no bill falls due, so the first thing anyone is asked to do is served
  // without a timer on it. Serving that first plate ends it for good — the
  // save remembers that somebody has been served, so it never comes back.
  world.practice = coaching(game) && game.parties.some((p) => !p.gone);
  // The fever, which has to be in place before anybody's temper is updated or
  // anything comes off a hob: both read it.
  if (game.feverLeft > 0) {
    game.feverLeft = Math.max(0, game.feverLeft - dt);
    game.feverShoutT += dt;
  }
  world.fever = game.feverLeft > 0;
  world.regulars = game.regulars;
  world.bestCombo = game.comboBest;
  world.feverUsed = game.feverUsed;
  if (game.derived) game.derived.heat = world.fever ? FEVER.kitchen : 1;
  game.comboShoutT = Math.max(0, game.comboShoutT - dt);
  updateSpawns(dt);
  useSelfBar(game.selfbar, dt, game.parties, game.derived);
  updateHelpers(game.helpers, dt, world, game.kitchen, game.derived);
  for (const p of game.parties) updateParty(p, dt, world);
  for (let i = game.parties.length - 1; i >= 0; i--) {
    if (game.parties[i].gone) game.parties.splice(i, 1);
  }
  const wasPhase = game.day.phase;
  if (!world.practice) updateDay(game.day, dt, world);
  if (wasPhase === 'service' && game.day.phase !== 'service') cue('dayEnd');

  // What the floor is doing, for the strip along the bottom of the kitchen.
  // Worked out whether or not anybody is back there to read it, because it
  // costs nothing and the alternative is a number that is a tick stale the
  // one time it matters.
  // Waiting on you: sitting down with an order not yet taken or not yet
  // served, and sitting with the bill. Not the ones eating, who are fine.
  // Anybody lost this tick, however they were lost, ends the run. Counted off
  // the wallet's own totals rather than hooked into the three places that do
  // the losing, so a fourth way of losing somebody cannot be added without
  // this noticing.
  // A goal just met. Checked here rather than where each figure is counted,
  // because the eight of them are counted in eight places and a goal that
  // had to be told about from each of them would be eight chances to forget
  // one. `done` is kept on the goal so this says it once.
  if (game.day.goals && game.day.phase === 'service') {
    const counts = countsNow();
    for (const g of game.day.goals) {
      if (g.done || !goalMet(g, counts)) continue;
      // A goal you hold rather than reach is only met at the shutters: a
      // shop told at noon that it has kept its walkouts down has been told
      // something that is not true yet.
      if (GOALS[g.id] && GOALS[g.id].kind === 'atMost') continue;
      g.done = true;
      game.goalShout = g;
      game.goalShoutT = 0;
      game.goalShoutLost = false;
      cue('goal');
    }
    // And the moment one is broken, once. A goal you hold goes red on the
    // line when it goes, which is only seen by somebody already looking at
    // the line — and the whole reason it went is that they were looking at
    // the room instead. Said in the same place a goal met is said, so there
    // is one spot on the screen that goals speak from.
    for (const g of game.day.goals) {
      if (g.toldLost || !goalLost(g, counts)) continue;
      g.toldLost = true;
      game.goalShout = g;
      game.goalShoutT = 0;
      game.goalShoutLost = true;
      cue('bad');
    }
  }
  if (game.goalShout) {
    game.goalShoutT += dt;
    if (game.goalShoutT > 2.2) game.goalShout = null;
  }
  if (game.loadNote) {
    game.loadNoteT += dt;
    // Longer than a goal is said for. This one is a sentence, and it is read
    // by somebody who has just come back and is still working out where
    // they are.
    if (game.loadNoteT > 5.5) game.loadNote = null;
  }

  const missed = game.wallet.walkouts + game.wallet.unpaid + (game.wallet.turnedAway || 0);
  if (missed > game.missSeen) {
    game.missSeen = missed;
    breakCombo();
  }

  game.hallState.waiting = game.parties.filter(
    (p) => !p.gone && (p.state === 'waiting' || p.state === 'billing' || p.state === 'entering'),
  ).length;
  game.hallState.walkouts = game.wallet.walkouts;
  // What is waiting on somebody right now, which is the only thing that
  // decides whether to go back out. A running total of the day's walkouts
  // cannot: it is the same number whether the room is empty or on fire, and
  // it never comes down.
  game.hallState.ready = game.kitchen.shelf.length;
  game.hallState.complaints = game.parties.filter(
    (p) => !p.gone && needsSoothing(p),
  ).length;
  game.hallState.loose = game.parties.filter(
    (p) => !p.gone && needsSettling(p),
  ).length;
  // The shutters coming down puts him back on the floor: there is no kitchen
  // to stand in once the day is over, and the books are the next screen.
  if (game.kitchenView && game.day.phase !== 'service') leaveKitchen();

  // Whatever the simulation did on its own this tick.
  for (const name of world.cues) cue(name);
  world.cues.length = 0;

  // How much of the kitchen is actually on the heat right now.
  setSizzle(kitchenHeat(game.kitchen, game.derived));

  // The end of a day is the one point where everything is settled, so that is
  // where progress is written.
  if (game.day.phase === 'settlement' && game.savedRecord !== game.day.record) {
    game.savedRecord = game.day.record;
    // Which high scores today broke, worked out once and kept on the record
    // so the books can say so without the figure changing underneath them.
    game.day.record.broke = recordDay(game.progress, game.day.record);
    saveGame(game, game.store);
    gameplayStop();
  }
}

// Recomputed whenever an upgrade lands, so the shop and the offer list on
// screen never disagree with what was bought.
// Going through the hatch and coming back. The shop keeps running either way:
// nothing is paused, nobody waits, and what the floor does without you is the
// price of whatever the kitchen gains.
function enterKitchen() {
  game.wallet.wentIn = (game.wallet.wentIn || 0) + 1;
  game.kitchenView = createKitchenView();
  game.throughT = 0;
  game.aimedAtHatch = false;
  game.player.goal = null;
  game.player.x = DOOR.stand.x;
  game.player.y = DOOR.stand.y;
  cue('button');
}

function leaveKitchen() {
  game.kitchenView = null;
  game.pushing = null;
  game.pushHeat = 0;
  game.kitchen.push = 1;
  game.kitchen.rush = 0;
  game.throughT = 0;
  // He comes out a step in front of the door rather than inside it, and the
  // way back in stays latched until he has walked off the spot.
  game.throughHeld = true;
  game.aimedAtHatch = false;
  game.player.goal = null;
  game.player.x = DOOR.stand.x;
  game.player.y = Math.min(WORLD_H - 30, DOOR.stand.y + 44);
  cue('button');
}

function refreshShop() {
  // The shop as it is, bent into whatever shape today happens to be. One
  // place, so there is no way for the screen and the sim to be running
  // different days.
  //
  // The day count goes onto progress first, because the rent is worked out
  // from it and derive() has no other way to know how long the place has
  // been open.
  game.progress.day = game.day ? game.day.number : 1;
  game.derived = applyEvent(derive(game.progress), game.day && game.day.event);
  game.offers = offers(game.progress);
  game.helpers = createHelpers(game.derived, game.helpers);
  if (game.world) game.world.derived = game.derived;
}

// The shop is painted now, and three opaque slabs sat on top of the shelf and
// hid it. A scrim does the same job the slabs were doing — giving white text
// something dark to sit on — without covering anything up: it is strongest at
// the very top edge, where there is nothing to see, and gone by the time it
// reaches the shelf.
function hudScrim() {
  const g = ctx.createLinearGradient(0, 0, 0, HUD_SCRIM_H);
  g.addColorStop(0, 'rgba(14,11,10,.62)');
  g.addColorStop(0.55, 'rgba(14,11,10,.3)');
  g.addColorStop(1, 'rgba(14,11,10,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WORLD_W, HUD_SCRIM_H);
}

const HUD_SCRIM_H = 96;
const HUD_SHADOW = 'rgba(0,0,0,.55)';

// From the left edge of the coin to the first menu sign, with a little air.
const HUD_LEFT_ROOM = 296;

// How wide the money, the served count and the walkouts come to at a given
// scale, measured the same way they are drawn.
function hudRowWidth(money, served, walkouts, s) {
  return 35 * s + textWidth(ctx, money, 26 * s, 800) + 22 * s
    + 14 * s + textWidth(ctx, served, 22 * s, 700) + 26 * s
    + 12 * s + textWidth(ctx, walkouts, 22 * s, 700);
}

// One colour each, so the pill is read before the word is. Warm for the days
// that bring people in, cool for the ones that keep them away, red for the
// ones that take something off you.
const EVENT_TINT = {
  rain: 'rgba(61,139,253,.82)',
  festival: 'rgba(224,139,0,.86)',
  hot: 'rgba(194,42,63,.82)',
  shortage: 'rgba(138,92,240,.84)',
  rowdy: 'rgba(194,42,63,.82)',
  noshow: 'rgba(90,74,60,.86)',
  buzz: 'rgba(31,111,82,.86)',
  group: 'rgba(17,118,156,.86)',
  takeout: 'rgba(176,96,24,.86)',
  critic: 'rgba(60,60,72,.88)',
};

// Today's dishes that are not coming, as words.
function soldOutNames() {
  const out = game.derived && game.derived.soldOut;
  return out && out.length ? out.map((id) => nameOf(MENU[id])).join(', ') : '';
}

// The run, over the hatch where the plates come from, which is where the eyes
// already are. Nothing at all below two: a run of one is just a plate.
//
// It swells for a moment each time a step is reached and then settles, so a
// glance tells you the number and the corner of an eye tells you it moved.
// What the shop counts as it stands this second, in the shape the books
// come in. The goals read today off this while it is still moving, so that
// the three lines on the wall mean the same thing at noon as they will at
// the settlement.
function countsNow() {
  const w = game.wallet;
  const s = game.day.snapshot || { served: 0, walkouts: 0, money: 0 };
  return {
    served: w.served - (s.served || 0),
    walkouts: w.walkouts - (s.walkouts || 0),
    turnedAway: (w.turnedAway || 0) - (s.turnedAway || 0),
    revenue: w.money - (s.money || 0),
    bestCombo: game.comboBest,
    feverUsed: game.feverUsed,
    complaints: game.day.complaints || 0,
    complaintsFixed: game.day.complaintsFixed || 0,
    regularsWon: game.regulars ? game.regulars.gained.length : 0,
  };
}

// Today's three, on the wall under the money.
//
// On the floor rather than only at the books, because a goal a player reads
// about after the shutters come down is a score, not a goal. Three thin
// lines, left aligned under the till, where the eye already goes for the
// money: a goal has to be glanceable in the middle of a rush or it will be
// read once in the morning and never again.
function drawGoals() {
  const goals = game.day.goals;
  if (!goals || !goals.length || game.day.phase === 'settlement') return;
  const counts = countsNow();
  goals.forEach((g, i) => {
    const def = GOALS[g.id];
    if (!def) return;
    const met = goalMet(g, counts);
    const lost = goalLost(g, counts);
    const now = goalNow(g, counts);
    const label = say(`goal.${g.id}`, { n: g.target.toLocaleString() });
    // English counts and Korean does not, so the unit is asked for by the
    // number it is going to sit next to rather than once for the line.
    const unitFor = (n) => say(`goal.${n === 1 ? 'unitOne' : 'unit'}.${g.id}`);
    const unit = unitFor(now);
    // Where it stands, in the goal's own terms.
    //
    // The two kinds used to be written the same way, and that was the single
    // worst thing on the screen: `2/6` wanted pushing up and `0/2` wanted
    // holding down, and nothing on the line said which. A goal you reach
    // still counts towards its number. A goal you hold now reads as an
    // allowance and how much of it has been spent, which cannot be read
    // backwards even at a glance in the middle of a rush.
    const tally = def.kind === 'atMost'
      ? say(g.target === 0 ? 'goal.none' : 'goal.allow', {
        now: now.toLocaleString(), max: g.target.toLocaleString(),
        unit, unitMax: unitFor(g.target),
      })
      : `${Math.min(now, g.target).toLocaleString()}/${g.target.toLocaleString()}${unitFor(g.target)}`;
    // A goal you reach is banked the moment you reach it and gets the tick.
    // A goal you hold is not won until the shutters come down, however well
    // it is going, so it never gets one: a tick at noon on a line that can
    // still be lost is a promise the shop cannot keep.
    const banked = met && def.kind !== 'atMost';
    const safe = met && def.kind === 'atMost';
    const y = 62 + i * 25;
    const w = textWidth(ctx, label, 13, 700) + textWidth(ctx, tally, 12, 800) + 36;
    fillRound(ctx, 18, y, w, 22, 11,
      lost ? 'rgba(90,24,34,.62)' : banked ? 'rgba(31,111,82,.82)' : 'rgba(28,22,18,.5)');
    text(ctx, banked ? '\u2713' : lost ? '\u2715' : '\u00b7', 29, y + 16, {
      size: 13, color: banked ? '#b7f5d8' : lost ? '#ff9db0' : '#b5ab99',
      align: 'center', weight: 800,
    });
    text(ctx, label, 38, y + 16, {
      size: 13, color: lost ? '#e8b7c2' : '#fff', weight: 700,
    });
    text(ctx, tally, 38 + textWidth(ctx, label, 13, 700) + 8, y + 16, {
      size: 12,
      color: banked ? '#b7f5d8' : lost ? '#ff9db0' : safe ? '#9be8c6' : '#ffd166',
      weight: 800,
    });
  });
}

// A goal met, said once. Over the till rather than in the middle of the
// room: the three lines it is about are up there, and this is the moment one
// of them turns green.
function drawGoalShout() {
  const g = game.goalShout;
  if (!g || !GOALS[g.id]) return;
  const age = game.goalShoutT;
  const rise = Math.min(1, age / 0.2);
  const fade = age > 1.6 ? Math.max(0, 1 - (age - 1.6) / 0.6) : 1;
  const lost = game.goalShoutLost;
  const line = `${say(lost ? 'goal.lost' : 'goal.done')} · ${say(`goal.${g.id}`)}`;
  ctx.save();
  ctx.globalAlpha = fade;
  const w = textWidth(ctx, line, 17, 800) + 26;
  const y = 142 + 10 * (1 - rise);
  fillRound(ctx, 18, y, w, 28, 14,
    lost ? 'rgba(144,36,52,.92)' : 'rgba(31,111,82,.92)');
  text(ctx, line, 18 + w / 2, y + 20, {
    size: 17, color: '#fff', align: 'center', weight: 800,
  });
  ctx.restore();
}

// The shape of the day, said out loud.
//
// The simulation already thickens and thins the queue on its own, and a player
// who is looking at the floor will feel it a few seconds late — by which time
// the seats are gone. So the warning comes first and is worth more than the
// crowd: five seconds is enough to put the pans on and get back out front,
// which is exactly the decision a rush is supposed to be about.
//
// Drawn under the clock on the right rather than across the middle: it has to
// be readable while the room is busy, and the middle of the screen is where
// the room is.
// How far along a pair of hands is, as three pips. Small, dark-rimmed and
// right over the head, so it reads at a glance in a room full of people and
// disappears the moment nobody is looking for it.
function drawPips(ctx, x, y, t) {
  const n = 3;
  const gap = 11;
  const r = 3.4;
  const w = gap * (n - 1) + r * 2 + 10;
  const h = r * 2 + 8;
  const left = x - (gap * (n - 1)) / 2;
  // On a dark pill, the way the regulars' hearts are. Bare dots on a wooden
  // floor were there and could not be read: at a glance they were three
  // specks of dust, and under a speech bubble they were nothing at all. The
  // pill is what makes the difference between two part-timers visible from
  // across the room, which is the only reason the pips exist.
  fillRound(ctx, x - w / 2, y - h / 2, w, h, h / 2, 'rgba(26,20,17,.62)');
  for (let i = 0; i < n; i++) {
    // Each pip is a third of the way, and fills as that third is earned.
    const got = Math.max(0, Math.min(1, t * n - i));
    circle(ctx, left + i * gap, y, r,
      got >= 0.999 ? '#f2c14a' : got > 0 ? 'rgba(242,193,74,.55)' : 'rgba(255,255,255,.26)');
  }
}

// Is the owner's head inside the readout's rectangle? His feet are his
// position; he stands about a hundred tall and is forty across.
function headBehind(rect) {
  const p = game.player;
  const x = p.x - 20;
  const y = p.y - 104;
  return x < rect.x + rect.w && x + 40 > rect.x
    && y < rect.y + rect.h && y + 104 > rect.y;
}

function drawRush(barX) {
  const d = game.day;
  if (d.phase !== 'service') return;
  const coming = rushComing(d);
  const here = d.stretch && d.stretch.peak ? d.stretch : null;
  if (!coming && !here) return;
  const r = coming || here;
  const label = coming
    ? say('rush.coming', { rush: say(`rush.${r.id}`) })
    : say(`rush.${r.id}`);
  // A warning that sits still is scenery. It beats about twice a second while
  // the rush is still coming and holds steady once it is here, so that the
  // change of state is visible without reading the words again.
  const beat = coming ? 0.5 + 0.5 * Math.sin(game.elapsed * 11) : 1;
  const w = textWidth(ctx, label, 14, 800) + 22;
  const x = barX + 70 - w;
  const y = d.event && DAY_EVENTS[d.event] ? 79 : 54;
  fillRound(ctx, x, y, w, 22, 11,
    coming ? `rgba(239,71,111,${0.5 + 0.42 * beat})` : 'rgba(255,122,61,.92)');
  text(ctx, label, x + w / 2, y + 16, {
    size: 14, color: '#fff', align: 'center', weight: 800,
  });
}

// Got through one clean. Said in the middle, because this one is a reward and
// a reward nobody notices is not one.
// Moving day.
//
// A shop that spent four hundred thousand won on a bigger floor and simply
// found itself standing in it next morning had bought a number. The shutter
// comes down on the old place, the new lease is read out on the dark, and
// the shutter goes back up on a room that is visibly not the one that closed
// last night. It is the only time the game stops to say something happened,
// which is the point: it happens twice in a shop's life.
const CURTAIN = { down: 0.45, hold: 1.9, up: 0.75, len: 3.1 };

function drawCurtain() {
  const c = game.curtain;
  const t = c.t;
  // How much of the screen the shutter covers. Down fast, up slower: the
  // reveal is the part worth watching.
  const cover = t < CURTAIN.down ? t / CURTAIN.down
    : t < CURTAIN.down + CURTAIN.hold ? 1
      : Math.max(0, 1 - (t - CURTAIN.down - CURTAIN.hold) / CURTAIN.up);
  const h = WORLD_H * cover;
  ctx.save();
  ctx.fillStyle = '#17120f';
  ctx.fillRect(0, 0, WORLD_W, h);
  // The slats, so it reads as a shutter and not as a loading screen.
  ctx.fillStyle = 'rgba(255,255,255,.045)';
  for (let y = 0; y < h; y += 18) ctx.fillRect(0, y, WORLD_W, 8);
  ctx.fillStyle = '#c0442f';
  ctx.fillRect(0, Math.max(0, h - 7), WORLD_W, 7);

  // The lease, read out while the shutter is down. Faded in and out with the
  // hold, so nothing is ever half off the bottom of a moving shutter.
  const said = Math.min(1, Math.max(0, (t - CURTAIN.down) / 0.3))
    * Math.min(1, Math.max(0, (CURTAIN.down + CURTAIN.hold - t) / 0.35));
  if (said > 0.01) {
    const from = SHOP_SIZES[c.from];
    const to = SHOP_SIZES[c.to];
    ctx.globalAlpha = said;
    const mid = WORLD_H / 2;
    text(ctx, say('move.done'), WORLD_W / 2, mid - 54, {
      size: 20, color: '#f2c14a', align: 'center', weight: 800,
    });
    // The two rooms, named the way each language names them: pyeong in
    // Korean, which is how a shop is spoken of there, and the lease's own
    // words in English. Shrunk to fit rather than cropped, because one of
    // the two is a good deal longer than the other.
    const line = say('move.sizes', {
      from: nameOf(from), to: nameOf(to), fromP: from.pyeong, toP: to.pyeong,
    });
    let big = 54;
    while (big > 26 && textWidth(ctx, line, big, 900) > WORLD_W - 140) big -= 2;
    text(ctx, line, WORLD_W / 2, mid + 4, {
      size: big, color: '#fff', align: 'center', weight: 900,
    });
    text(ctx, say('move.what', {
      seats: seatsOf(to), staff: to.staffMax, rent: to.dailyRent.toLocaleString(),
    }), WORLD_W / 2, mid + 44, {
      size: 18, color: 'rgba(255,255,255,.82)', align: 'center', weight: 700,
    });
  }
  ctx.restore();
}

function drawRushDone() {
  const d = game.day;
  if (!d.rushDone) return;
  const age = d.rushShoutT || 0;
  const rise = Math.min(1, age / 0.25);
  const fade = age > 2 ? Math.max(0, 1 - (age - 2) / 0.6) : 1;
  ctx.save();
  ctx.globalAlpha = fade;
  const y = WORLD_H / 2 - 40 - 18 * rise;
  text(ctx, say('rush.cleared', { rush: say(`rush.${d.rushDone}`) }), WORLD_W / 2, y, {
    size: 30, color: '#fff', weight: 900, align: 'center',
    stroke: 'rgba(0,0,0,.65)', strokeWidth: 5,
  });
  text(ctx, `+${RUSH_BONUS.toLocaleString()}`, WORLD_W / 2, y + 32, {
    size: 26, color: '#ffd166', weight: 900, align: 'center',
    stroke: 'rgba(0,0,0,.65)', strokeWidth: 5,
  });
  ctx.restore();
}

function drawCombo() {
  if (game.combo < COMBO.tiers[0].at || game.day.phase === 'settlement') return;
  const shout = game.comboShoutT / COMBO.shout;
  const grow = 1 + 0.22 * shout * shout;
  const bonus = comboBonus(game.combo);
  const label = say('combo.run', { n: game.combo });
  const size = 21 * grow;
  const sub = bonus > 0 ? say('combo.pay', { n: Math.round(bonus * 100) }) : '';
  const w = textWidth(ctx, label, size, 900)
    + (sub ? textWidth(ctx, sub, size * 0.8, 800) + 12 : 0) + 30;
  // Over the owner, not over the pass.
  //
  // It used to sit above the menu board at a fixed spot near the counter,
  // which is nowhere near where the eye is: a run is made by walking plates
  // to tables, so for the whole of it the player is watching a table at the
  // other end of the room and the one thing telling them the run is still
  // alive is in the corner behind them. It follows the person who is making
  // it, kept inside the screen so it never slides off at the edges.
  const pl = game.player;
  const x = Math.max(12, Math.min(WORLD_W - w - 12, pl.x - w / 2));
  const y = Math.max(40, pl.y - 172);
  fillRound(ctx, x, y, w, size * 1.6, 13,
    shout > 0 ? 'rgba(255,122,61,.92)' : 'rgba(32,26,22,.58)');
  text(ctx, label, x + 15, y + size * 1.12, {
    size, color: '#fff', weight: 900,
  });
  if (sub) {
    text(ctx, sub, x + w - 15, y + size * 1.1, {
      size: size * 0.8, color: '#ffd166', weight: 800, align: 'right',
    });
  }
  // What ends it, said while it is being shouted about and not after. There
  // is no clock on a run — waiting on a pan does not cost you one — so the
  // only thing worth saying is the thing that does: losing anybody.
  if (shout > 0) {
    const note = say(game.derived.staff || game.derived.robots
      ? 'combo.ownOnly' : 'combo.breaks');
    text(ctx, note, x + w / 2, y + size * 1.6 + 15, {
      size: 13, color: '#ffe0a6', weight: 700, align: 'center',
      stroke: 'rgba(40,20,8,.75)',
    });
  }
}

// Said once when a day is started again, under the clock rather than over
// the room: it explains a number the player is about to look at and
// disbelieve, so it belongs next to the numbers.
function drawLoadNote() {
  if (!game.loadNote) return;
  const t = game.loadNoteT;
  const fade = t > 4.5 ? Math.max(0, 1 - (t - 4.5)) : 1;
  ctx.save();
  ctx.globalAlpha = fade;
  const w = textWidth(ctx, game.loadNote, 15, 700) + 28;
  const x = WORLD_W / 2 - w / 2;
  fillRound(ctx, x, 96, w, 30, 15, 'rgba(32,26,22,.86)');
  text(ctx, game.loadNote, WORLD_W / 2, 117, {
    size: 15, color: '#ffe0a6', align: 'center', weight: 700,
  });
  ctx.restore();
}

function drawHud() {
  hudScrim();

  const money = game.wallet.money.toLocaleString();
  const served = String(game.wallet.served);
  const walkouts = String(game.wallet.walkouts);

  // Everything on the left has to be finished before the menu signs painted on
  // the wall start at x 328. All three numbers grow a digit at a time over a
  // long run, and a shop that has taken a million and served four figures ran
  // the row straight over the first sign. So the row is measured and shrunk to
  // fit rather than wrapped or rounded off: the money is the one number a
  // player checks to the won, and 1.2M is not that number.
  const need = hudRowWidth(money, served, walkouts, 1);
  const s = Math.max(0.6, Math.min(1, HUD_LEFT_ROOM / need));

  circle(ctx, 23 + 13 * s, 41, 13 * s, '#ffd166');
  circle(ctx, 23 + 13 * s, 41, 9 * s, '#f2b749');
  text(ctx, money, 23 + 35 * s, 49, {
    size: 26 * s, color: '#fff', weight: 800, stroke: HUD_SHADOW, strokeWidth: 3,
  });

  const statsX = 23 + 35 * s + textWidth(ctx, money, 26 * s, 800) + 22 * s;
  text(ctx, '\u2665', statsX, 49, { size: 22 * s, color: '#2dbd8a', align: 'center', stroke: HUD_SHADOW, strokeWidth: 3 });
  text(ctx, served, statsX + 14 * s, 48, { size: 22 * s, color: '#fff', weight: 700, stroke: HUD_SHADOW, strokeWidth: 3 });
  const warnX = statsX + 14 * s + textWidth(ctx, served, 22 * s, 700) + 26 * s;
  text(ctx, '!', warnX, 49, { size: 22 * s, color: '#ef476f', align: 'center', stroke: HUD_SHADOW, strokeWidth: 3 });
  text(ctx, walkouts, warnX + 12 * s, 48, { size: 22 * s, color: '#fff', weight: 700, stroke: HUD_SHADOW, strokeWidth: 3 });

  // day and remaining service time, on the wall to the right of the signs,
  // with the pause button on the end of the row
  const d = game.day;
  const barX = WORLD_W - 134;
  text(ctx, say('hud.day', { n: d.number }), barX - 12, 48, {
    size: 20, color: '#fff', weight: 800, align: 'right', stroke: HUD_SHADOW, strokeWidth: 3,
  });
  const t01 = d.phase === 'service' ? d.clock / DAY_LENGTH : 0;
  meter(ctx, barX, 34, 70, 12, t01,
    d.phase === 'service' ? '#ffd166' : '#ef476f', 'rgba(0,0,0,.45)');
  // What kind of day this is, under the clock and on screen all day. The
  // books said it last night; this is so a player who came back to the tab
  // an hour later does not have to remember.
  if (d.event && DAY_EVENTS[d.event]) {
    // The board on the wall is painted on, so a dish that is off today is
    // off with nothing to show for it. The pill carries the names, because
    // 'two things are off' without saying which is a riddle, not a day.
    const label = soldOutNames() ? `${say(`day.${d.event}.name`)} · ${soldOutNames()}`
      : say(`day.${d.event}.name`);
    const w = textWidth(ctx, label, 13, 800) + 20;
    const x = barX + 70 - w;
    fillRound(ctx, x, 54, w, 21, 10, EVENT_TINT[d.event] || 'rgba(0,0,0,.5)');
    text(ctx, label, x + w / 2, 69, {
      size: 13, color: '#fff', align: 'center', weight: 800,
    });
  }
  drawGoals();
  drawLoadNote();
  drawRush(barX);
  drawPauseButton(ctx);
  drawSoundButton(ctx, sfxOn() || musicOn());
  drawCombo();

  // Neither the hint nor the coaching belongs behind the hatch: both of them
  // are about the floor, and the strip along the bottom of the kitchen has
  // the only thing worth saying back there.
  if (game.kitchenView) return;

  // Two things have to be said at the start, and they are not the same thing.
  // What to do comes from the lesson; how to do anything at all is this one
  // line, and it stays up until the cook has been walked somewhere. It used to
  // hang on "nothing has been touched yet", which is never true in the shop:
  // the door is three taps away from the title.
  // Not over the pause screen. The lesson says what to do next, and paused is
  // the one moment there is no next; the screen on top has its own five lines
  // saying the same things more slowly, and the two of them landed on each
  // other at the foot of the room.
  if (game.paused) return;
  const teaching = coaching(game);
  if (teaching) {
    const step = nextStep(game);
    const low = !input.walkSeen;
    text(ctx, say(`coach.${step.key}`, { dish: nameOf(step.dish) }),
      WORLD_W / 2, WORLD_H - (low ? 64 : 34), {
        size: 21, color: '#fff', stroke: 'rgba(0,0,0,.7)', strokeWidth: 4,
        align: 'center', weight: 700,
      });
    if (low) {
      ctx.save();
      ctx.globalAlpha = 0.78 + Math.sin(game.elapsed * 3) * 0.18;
      text(ctx, say('hud.hint'), WORLD_W / 2, WORLD_H - 30, {
        size: 24, color: '#ffd166', stroke: 'rgba(0,0,0,.7)', strokeWidth: 4,
        align: 'center', weight: 700,
      });
      ctx.restore();
    }
  } else if (soothingLesson(game)) {
    // The one other thing the shop ever explains, and it waits for a hand to
    // go up to explain it. Said in the same place as the first lesson so it
    // reads as the same voice, and never at the same time as it.
    const step = soothingStep(game);
    if (step) {
      text(ctx, say('coach.soothe', { what: say(`complaint.${step.what}`) }),
        WORLD_W / 2, WORLD_H - 34, {
          size: 21, color: '#fff', stroke: 'rgba(0,0,0,.7)', strokeWidth: 4,
          align: 'center', weight: 700,
        });
    }
  } else if (kitchenLesson(game)) {
    // The way in is already marked on the floor; this says what it is for.
    text(ctx, say('coach.kitchen'), WORLD_W / 2, WORLD_H - 34, {
      size: 21, color: '#fff', stroke: 'rgba(0,0,0,.7)', strokeWidth: 4,
      align: 'center', weight: 700,
    });
  }
}

// A ring on the floor where the line above says to go. Drawn under everybody,
// in the depth pass, so a person standing on it covers it rather than the
// other way round.
// The tables that would take the plate in hand, and the one that needs it
// most. Under everybody's feet, so a customer walking past never hides it.
function drawPlateTargets(dishId) {
  let best = null;
  let worst = Infinity;
  const takers = [];
  for (const p of game.parties) {
    if (p.gone || p.state !== 'waiting') continue;
    if (p.ordered[p.servedCount] !== dishId) continue;
    takers.push(p);
    // Least patience left of its own, not of everyone's: a grandmother with
    // a third of hers is in more trouble than a student with a third of his.
    const share = p.patience / Math.max(1, p.type.patience);
    if (share < worst) { worst = share; best = p; }
  }
  if (!takers.length) return;
  const t = game.elapsed;
  for (const p of takers) {
    const urgent = p === best && takers.length > 1;
    ctx.save();
    ctx.lineWidth = urgent ? 4 : 3;
    ctx.globalAlpha = urgent ? 0.95 : 0.4;
    ctx.strokeStyle = '#8ef0b6';
    const pulse = urgent ? 1 + Math.sin(t * 5) * 0.08 : 1;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 4, 44 * pulse, 16 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  // The arrow is held back for the overlay pass. Down here it is drawn on
  // the floor, and a table at the back wears its arrow behind the counter.
  game.plateArrow = takers.length > 1 ? best : null;
}

// One arrow, over the table closest to leaving, above everything else in the
// room. Several arrows would be the row of order bubbles again in a louder
// colour, which is the thing this is for getting away from.
function drawPlateArrow() {
  const best = game.plateArrow;
  if (!best || best.gone || !game.player.carry) return;
  const t = game.elapsed;
  const bob = Math.sin(t * 4.4) * 4;
  const y = p0y(best) - 118 + bob;
  ctx.save();
  ctx.fillStyle = '#8ef0b6';
  ctx.strokeStyle = 'rgba(14,52,34,.7)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(best.x, y + 18);
  ctx.lineTo(best.x - 11, y);
  ctx.lineTo(best.x + 11, y);
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
  ctx.restore();
}

// The top of a party, for putting something over its head.
function p0y(p) {
  let top = Infinity;
  for (const m of p.members) top = Math.min(top, p.y + m.oy);
  return top;
}

function coachRing(ctx, x, y, t) {
  const pulse = 1 + Math.sin(t * 4.5) * 0.1;
  ctx.save();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(255,209,102,.95)';
  ctx.beginPath();
  ctx.ellipse(x, y, 40 * pulse, 15 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.ellipse(x, y, 54 * pulse, 20 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// The door is held shut until every picture has arrived or failed, and never
// for longer than this however badly the network is going. The portal measures
// how many people who open a game reach gameplay, and a shop that assembles
// itself in front of somebody is a shop they close.
const BOOT_LIMIT = 14;
let booting = true;
let bootWanted = null;              // what to do the moment the door opens

function bootProgress() {
  const { done, total } = loadProgress();
  return total ? done / total : 1;
}

function openTheDoor() {
  booting = false;
  loadingStop();
  if (bootWanted) { bootWanted(); bootWanted = null; }
}

function render() {
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  ctx.fillStyle = '#0e0b0a';
  ctx.fillRect(0, 0, canvas.width / view.dpr, canvas.height / view.dpr);
  if (view.portrait) {
    drawRotate(ctx, view.vw, view.vh, game.elapsed);
    return;
  }
  ctx.save();
  ctx.translate(view.ox, view.oy);
  ctx.scale(view.scale, view.scale);
  ctx.beginPath();
  ctx.rect(0, 0, WORLD_W, WORLD_H);
  ctx.clip();

  if (booting) {
    drawBoot(ctx, bootProgress(), game.elapsed);
    ctx.restore();
    return;
  }

  if (game.phase === 'start') {
    if (game.choice.stage === 'custom') drawStart(ctx, game.choice, game.elapsed);
    else drawGate(ctx, game.choice, game.elapsed);
    ctx.restore();
    return;
  }

  // Behind the hatch the shop is not drawn at all: the floor is still running
  // and still costing, but it is out of sight, which is the point.
  if (game.kitchenView) {
    drawKitchenRoom(ctx, game);
    drawHud();
    // Everything that goes over the top of the shop goes over the top of the
    // kitchen too. It used to stop at the HUD and return, so pressing pause
    // behind the hatch paused the game and drew nothing: the menu was there,
    // it took presses, and one of its buttons throws the shop away.
    drawOverlays();
    ctx.restore();
    return;
  }

  drawFloor(ctx, currentRoom(), game.derived);
  // Where the lesson is pointing, if a lesson is running at all. Worked out
  // once, because the mark for the way into the kitchen needs to know it too.
  let lesson = null;
  if (coaching(game) && input.anyInputSeen) {
    const step = nextStep(game);
    if (step && step.x !== undefined) lesson = step;
  } else if (soothingLesson(game)) {
    lesson = soothingStep(game);
  }
  if (lesson) coachRing(ctx, lesson.x, lesson.y, game.elapsed);
  // Who this plate is for, marked on the floor while it is being carried.
  //
  // The order bubbles say what each table is waiting on, but reading six of
  // them with a plate in your hand and a queue at the door is not something
  // anybody does: the plate is already chosen, and the only question left is
  // which way to walk. So the question the floor answers changes the moment
  // a plate is picked up — from what does everyone want to who takes this.
  //
  // Every table that would accept it is ringed, because a plate handed to
  // the nearer of two is not a mistake. The one that has least patience left
  // is ringed brighter and gets the arrow: with the same dish wanted in two
  // places, the one about to walk out is the one worth the steps.
  game.plateArrow = null;
  if (game.player.carry && game.day.phase !== 'settlement') {
    drawPlateTargets(game.player.carry.dishId);
  }
  const focus = shopFocus();
  drawPass(ctx, game.kitchen, game.derived);
  drawSelfBar(ctx, game.derived, game.selfbar);
  drawStools(ctx, game.derived);
  // The floor mark for the way into the kitchen, under everybody's feet. Never
  // while either lesson is up: the first puts its own ring on the same spot,
  // and the second is pointing at a table. One thing at a time.
  // It used to be hidden for the whole of a first day, because the lesson was
  // said to put its own ring on the same spot. The lesson rings the hatch at
  // one step out of five, and that step has a plate on the sill, which hides
  // the mark anyway. So for most of the first day the one thing that says
  // there is a kitchen at all was being held back from the one person who
  // does not know there is a kitchen. Now only the ring itself hides it.
  const ringOnPass = !!lesson
    && Math.abs(lesson.x - DOOR.stand.x) < DOOR.w / 2 + 40
    && Math.abs(lesson.y - DOOR.stand.y) < 48;
  if (game.day.phase === 'service' && !ringOnPass
      && !game.player.carry && !game.kitchen.shelf.length) {
    drawWayMark(ctx, DOOR.stand.x, DOOR.stand.y, DOOR.w, game.elapsed);
    // And what the mark is for, in words, until this save has been through it
    // once. The mark says a thing is there and the arrow says it goes through
    // the wall, and neither of them says that the way to take it is to tap it:
    // the only line that said so appeared after the tap, which is no use to
    // the person who has not worked out that there is a tap to make.
    if (!game.wallet.wentIn && !game.aimedAtHatch) {
      text(ctx, say('kitchen.tapIn'), DOOR.stand.x, DOOR.stand.y + 36, {
        size: 13, color: '#eaf8ff', stroke: 'rgba(0,0,0,.55)',
        align: 'center', weight: 800,
      });
    }
  }

  // Somebody looked in and found nowhere to sit. Said at the door, where it
  // happened, and for long enough to be read from the other end of the room.
  if (game.doorFlash > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, game.doorFlash);
    const lost = game.doorLost;
    const line = lost ? say('floor.noSeatRegular', { who: nameOf(CUSTOMER_TYPES[lost.type]) })
      : say('floor.noSeat');
    // On a dark strip rather than on the room. It is written beside the door,
    // which is where the people are: in a full shop the bare words landed on
    // top of a head and a bubble, and the one sentence saying the shop just
    // lost somebody was the hardest thing on the screen to read.
    const w = textWidth(ctx, line, 15, 800) + 22;
    const x = WORLD_W - 12 - w;
    const y = ENTRANCE.y - 172;
    fillRound(ctx, x, y, w, 25, 12, 'rgba(32,18,22,.72)');
    text(ctx, line, x + w / 2, y + 18, {
      size: 15, color: lost ? '#ff8aa8' : '#ffb39b',
      align: 'center', weight: 800,
    });
    ctx.restore();
  }

  // Show who is quietly covering whose bill.
  for (const payer of game.parties) {
    const pays = payer.type.relations?.paysFor;
    if (!pays || payer.gone) continue;
    for (const other of game.parties) {
      if (other !== payer && !other.gone && pays.includes(other.type.id)) {
        drawPatronLink(ctx, payer, other);
      }
    }
  }

  const pl = game.player;
  const drawables = [
    ...openTables(game.derived.tableCount).map((t) => ({ y: t.y, table: t })),
    { y: pl.y, player: true },
  ];
  // Each person sorts on their own feet, not on the party's anchor.
  for (const p of game.parties) {
    if (p.gone) continue;
    for (const m of p.members) drawables.push({ y: p.y + m.oy, p, member: m });
  }
  for (const h of game.helpers) drawables.push({ y: h.y, helper: h });
  drawables.push({ y: TAKEAWAY.y, takeaway: true });
  // The till stands on the floor like everything else, so people walk in
  // front of it and behind it properly.
  if (game.derived.payMode.id === 'kiosk') {
    drawables.push({ y: PAY_POINT.y, kiosk: 'kiosk_pay', x: PAY_POINT.x });
  }
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) {
    if (d.table) {
      drawTableTop(ctx, d.table);
    } else if (d.takeaway) {
      drawTakeaway(ctx, game.derived);
    } else if (d.kiosk) {
      drawKiosk(ctx, d.kiosk, d.x, d.y);
    } else if (d.helper) {
      if (d.helper.kind === 'robot') {
        drawRobot(ctx, d.helper);
      } else {
        drawCharacter(ctx, {
          x: d.helper.x, y: d.helper.y, look: d.helper.look,
          facing: d.helper.facing, turn: d.helper.facingVis,
          walkT: d.helper.walkT, moving: d.helper.moving, carry: d.helper.carry, apron: true,
        });
        // Three pips over the head, filling up as they learn the job. The
        // whole reason a part-timer is now a person rather than a number is
        // that two of them can differ, and that only works if the floor says
        // which is which without being asked. Stood down when they are
        // flagging: the sagging dots sit at the same height and matter more.
        if (d.helper.hand && !(d.helper.flagging && !d.helper.carry)) {
          drawPips(ctx, d.helper.x, d.helper.y - 102, skillOf(d.helper.hand.jobs || 0));
        }
        // Somebody standing about when there is a stove going needs an
        // explanation on the spot, or it reads as the game being broken.
        if (d.helper.flagging && !d.helper.carry) {
          const sag = Math.sin(game.elapsed * 1.6 + d.helper.x) * 2;
          text(ctx, '. .', d.helper.x, d.helper.y - 96 + sag, {
            size: 20, color: 'rgba(255,255,255,.72)', stroke: 'rgba(0,0,0,.5)',
            align: 'center', weight: 800,
          });
        }
      }
    } else if (d.player) {
      drawCharacter(ctx, {
        x: pl.x, y: pl.y, look: pl.look,
        facing: pl.facing, turn: pl.facingVis,
        walkT: pl.walkT, moving: pl.moving, pop: pl.pop, carry: pl.carry, apron: true,
      });
    } else {
      drawMember(ctx, d.p, d.member);
    }
  }
  // The hatch frame, its lamps and the plates on its shelf go over whoever is
  // standing at it, so the shelf reads as being between them and the kitchen.
  drawPassFront(ctx, game.kitchen, game.derived, focus, game.elapsed);
  // The ring that fills while he stands at the hatch on his way round the
  // back of it. Over the hatch, because that is what it is about.
  if (canGoThrough(game)) {
    drawWayIn(ctx, DOOR.stand.x, DOOR.stand.y, Math.min(1, game.throughT / WAY_IN));
  }
  // Bubbles and floating money always sit above the furniture.
  const boardRect = passBoardRect();
  for (const p of game.parties) drawPartyOverlay(ctx, p, boardRect);
  drawPlateArrow();
  // The two kitchen counts go over everybody, bubbles included. They were
  // painted on the counter with the rest of the room, which read well in an
  // empty shop and not at all in a busy one: a customer at the end table puts
  // a speech bubble straight through them, and a readout you cannot read when
  // the shop is full is a readout for the wrong half of the game.
  // Over everybody, except the one person it would be standing on. The board
  // sits on the counter at head height, so whoever is at that end of it loses
  // their head behind it - and the owner idles there. It fades instead. From
  // that close the plates on the sill say what the board says.
  drawPassBoard(ctx, game.kitchen, game.derived, headBehind(boardRect) ? 0.2 : 1);

  // The gauge lives on the floor and only on the floor: there is nothing to
  // spend it on behind the hatch, and the settlement has its own screen.
  if (game.day.phase !== 'settlement') {
    drawFeverButton(ctx, game.fever / FEVER.full,
      game.feverLeft / FEVER.seconds, game.elapsed);
    if (game.feverLeft > 0 && game.feverShoutT < 0.9) drawFeverShout(ctx, game.feverShoutT);
    drawRushDone();
    drawGoalShout();
  }

  drawHud();
  drawOverlays();
  ctx.restore();
}

// What goes over the top of whichever room is being drawn.
function drawOverlays() {
  if (game.paused) {
    drawPause(ctx, game.giveUpArmed, { sfx: sfxOn(), music: musicOn() },
      { phase: game.day.phase, inside: game.parties.filter((p) => !p.gone).length });
  }
  if (game.day.phase === 'closing') {
    drawClosingBanner(ctx, game.parties.filter((p) => !p.gone).length);
  }
  if (game.day.phase === 'settlement') {
    drawSettlement(ctx, game.day.record, game.offers, game.wallet, game.elapsed,
      {
        staff: game.progress.ops.staff, morale: moraleOf(game.progress),
        hands: game.progress.hands || [],
      }, game.ad,
      game.bought, dailyCostOf(game.derived), game.derived, adsBlocked(),
      game.giveUpArmed);
  }
  if (game.curtain) drawCurtain();
  // Over everything, including the settlement: while this is up, nothing
  // underneath it can be pressed.
  if (game.ad.busy) drawAdWait(ctx, game.elapsed);
}

// --- the buttons a keyboard can reach --------------------------------------
//
// One entry per button the canvas has painted on the screen this frame, in
// the order somebody tabbing through them should meet them. src/a11y.js lays
// a real <button> over each. Everything here is read off the same constants
// the drawing and the hit testing use, so a button that moves on screen moves
// with it and one that is not on screen is not in the list.
const a11yHost = document.getElementById('a11y');

// What the canvas itself says it is. It was one fixed English sentence about
// the shop floor, which is wrong in Korean, wrong behind the hatch, and says
// nothing about what is actually going on. Rewritten whenever it changes.
let said = '';

function sceneWords() {
  if (booting) return say('a11y.boot', { pct: Math.round(bootProgress() * 100) });
  if (view.portrait) return say('a11y.turn');
  if (game.phase === 'start') return say('a11y.start');
  if (game.paused) return say('a11y.paused');
  if (game.day.phase === 'settlement') {
    // Owing money is the one thing on this screen somebody must not have to
    // see to know about.
    const r = game.day.record;
    if (r && r.closed) return say('a11y.settleShut');
    if (r && r.arrears) {
      const left = Math.max(1, BROKE.grace - r.arrears);
      return say(left === 1 ? 'a11y.settleOwingLast' : 'a11y.settleOwing', { days: left });
    }
    return say('a11y.settle');
  }
  if (game.kitchenView) {
    return say('a11y.kitchen', {
      who: game.pushing ? say(`crew.${game.pushing}`) : say('a11y.nobody'),
      waiting: game.hallState.waiting,
      ready: game.hallState.ready || 0,
      hands: (game.hallState.complaints || 0) + (game.hallState.loose || 0),
    });
  }
  return say('a11y.shop', {
    waiting: game.hallState.waiting,
    ready: game.kitchen.shelf.length,
    // The board over the hatch, in words. Three quarters of the waiting in
    // this shop is waiting on the kitchen, and a player who cannot see the
    // board cannot see the thing that decides the day.
    cooking: game.kitchen.orders.length + game.kitchen.hobs.length,
    carry: game.player.carry
      ? say('a11y.carry', { dish: nameOf(MENU[game.player.carry.dishId]) }) : '',
    selfbar: game.derived.selfbar
      ? say('a11y.selfbar', { pct: Math.round(game.selfbar.level * 100) }) : '',
    // What a trip through the hatch bought, while it lasts. Nobody who cannot
    // see the strip on the board has any other way of knowing it is running.
    coasting: game.kitchen.coast > 0
      ? say('a11y.coasting', { secs: Math.ceil(game.kitchen.coast) }) : '',
    // Hands in the air. A complaint is a bubble over a head, so without this
    // a player who cannot see the screen has no way of knowing there is one,
    // let alone what it is about or that standing there answers it.
    complaints: complaintWords(),
    // What kind of day it is. The pill on the wall says it; this is the
    // same thing for somebody who cannot see the wall.
    today: (game.day.event && DAY_EVENTS[game.day.event]
      ? ` ${say(`day.${game.day.event}.name`)}. ${say(`day.${game.day.event}.note`)}`
        + (soldOutNames() ? ` ${say('day.soldOut', { dishes: soldOutNames() })}` : '')
      : '')
      + (game.derived.staffBonus ? ` ${say('settle.extraHand')}.` : ''),
  });
}

// The tables with their hands up, named rather than counted, because what
// they are unhappy about is what tells the player whether to walk over or
// fix the thing itself.
function complaintWords() {
  const up = game.parties.filter((p) => !p.gone && needsSoothing(p));
  if (!up.length) return '';
  const kinds = [...new Set(up.map((p) => say(`complaint.${p.complaint.id}`)))];
  return say('a11y.complaints', { n: up.length, what: kinds.join(', ') });
}

function describeScene() {
  const words = sceneWords();
  if (words === said) return;
  said = words;
  canvas.setAttribute('aria-label', words);
}
const boxOf = (b) => ({ x: b.x - b.r, y: b.y - b.r, w: b.r * 2, h: b.r * 2 });

function a11yControls() {
  const out = [];
  const add = (id, label, r, extra = {}) => out.push({ id, label, ...r, ...extra });
  if (booting || view.portrait) return out;

  if (game.phase === 'start') {
    const c = game.choice;
    if (c.stage === 'gate') {
      add('quick', say('start.quick'), GATE_QUICK);
      add('custom', say('start.custom'), GATE_CUSTOM);
      LANGS.forEach((l, i) => add(`lang-${l}`, LANG_LABELS[l], langRect(i),
        { pressed: l === c.lang }));
      return out;
    }
    LOOK_IDS.forEach((id, i) => add(`look-${id}`, nameOf(SHOP_LOOKS[id]), lookRect(i),
      { pressed: id === c.look }));
    LANGS.forEach((l, i) => add(`lang-${l}`, LANG_LABELS[l], langRect(i),
      { pressed: l === c.lang }));
    OWNER_CHOICES.forEach((o, i) => add(`owner-${o}`,
      say('a11y.owner', { n: i + 1 }), ownerRect(i), { pressed: o === c.owner }));
    SHOP_SIZE_IDS.forEach((id, i) => {
      const s = SHOP_SIZES[id];
      add(`size-${id}`, `${nameOf(s)} · ${say('start.pyeong', { n: s.pyeong })}`,
        sizeRect(i), { pressed: id === c.size });
    });
    const groups = [
      ['staff', say('start.crew'), staffOptions(c).map((n) => ({
        value: n, label: n === 0 ? say('start.none') : String(n),
      }))],
      ['pay', say('start.paying'), [
        { value: 'inperson', label: say('start.byHand') },
        { value: 'kiosk', label: say('start.byKiosk') },
      ]],
    ];
    groups.forEach(([key, label, options], g) => {
      options.forEach((opt, i) => {
        const on = c[key] === opt.value;
        add(`ops-${key}-${opt.value}`, `${label}: ${opt.label}`,
          opsRect(g, i, options.length),
          { pressed: on, disabled: !on && !canAfford(c, { [key]: opt.value }) });
      });
    });
    add('open', say('start.begin'), OPEN_BUTTON);
    add('back', say('start.back'), BACK_BUTTON);
    return out;
  }

  if (game.paused) {
    const closable = game.day.phase === 'service';
    add('pause-resume', say('pause.resume'), rowRect(0));
    add('pause-close', say('pause.close'), rowRect(1), { disabled: !closable });
    if (game.giveUpArmed) {
      const split = giveUpSplit();
      add('pause-home-cancel', say('pause.homeCancel'), split.keep);
      add('pause-home-go', `${say('pause.homeSure')} ${say('pause.homeGo')}`, split.go);
    } else {
      add('pause-home', say('pause.home'), rowRect(2));
    }
    add('pause-sfx', `${say('pause.sfx')}: ${say(sfxOn() ? 'pause.on' : 'pause.off')}`,
      toggleRect(0), { pressed: sfxOn() });
    add('pause-music', `${say('pause.music')}: ${say(musicOn() ? 'pause.on' : 'pause.off')}`,
      toggleRect(1), { pressed: musicOn() });
    return out;
  }

  if (game.day.phase === 'settlement') {
    // A shop that has closed has nothing on the shelf and no tomorrow to buy
    // for: one button, and it starts a new shop.
    const shut = !!game.progress.closed;
    if (!shut) {
      game.offers.forEach((o, i) => {
        if (i >= 6) return;
        add(`buy-${o.id}`, o.price
          ? `${nameOf(o)} · ${o.price.toLocaleString()}`
          : nameOf(o), upgradeRowRect(i), { disabled: o.price > game.wallet.money });
      });
      if (rewardOffered(game.day.record, game.ad, game.derived, adsBlocked())) {
        add('reward', say('settle.adBonus'), REWARD_BUTTON);
      }
    }
    add('next-day', say(shut ? 'settle.startAgain' : 'settle.openTomorrow'), NEXT_BUTTON);
    // Giving the shop up. It is drawn on this screen and was reachable by a
    // finger but by nothing else: a screen reader could buy an upgrade and
    // open tomorrow and never be told the shop could be given up at all.
    if (!shut) {
      if (game.giveUpArmed) {
        const split = settleGiveUpSplit();
        add('settle-home-cancel', say('pause.homeCancel'), split.keep);
        add('settle-home-go', `${say('pause.homeSure')} ${say('pause.homeGo')}`, split.go);
      } else {
        add('settle-home', say('pause.home'), GIVE_UP_BUTTON);
      }
    }
    return out;
  }

  add('pause', say('a11y.pause'), boxOf(PAUSE_BTN));
  add('sound', `${say('pause.sfx')}: ${say(audioSilenced() ? 'pause.off' : 'pause.on')}`,
    boxOf(SOUND_BTN), { pressed: !audioSilenced() });
  // The gauge is listed only while it can be pressed, which is the same rule
  // the drawing follows: a control that does nothing is not a control.
  if (!game.kitchenView && game.day.phase === 'service'
      && game.feverLeft <= 0 && game.fever >= FEVER.full) {
    add('fever', say('fever.shout'), boxOf(FEVER_BTN));
  }
  return out;
}

let last = performance.now();
let acc = 0;

// How full the room feels, smoothed. The number of people in the shop jumps
// about by one every few seconds; the music should not.
let musicHeat = 0;
let musicBusy = false;

// Which bed the shop is under, or null for silence. The last stretch of the
// day and the night after it each get their own; the rest of service depends
// on how full the room is, and the two thresholds are far apart so one party
// arriving cannot flip the music back and forth.
const LAST_STRETCH = 30;   // seconds of service that already feel like closing

function moodNow(dt) {
  if (booting || game.paused || view.portrait || game.phase !== 'playing') return null;
  if (game.day.phase === 'settlement') return 'night';
  if (game.day.phase === 'closing') return 'closing';
  if (coaching(game)) return 'warmup';
  if (game.day.clock <= LAST_STRETCH) return 'closing';
  const here = game.parties.reduce((n, p) => (p.gone ? n : n + 1), 0);
  musicHeat += (here - musicHeat) * Math.min(1, dt * 0.7);
  if (musicHeat >= 4.2) musicBusy = true;
  else if (musicHeat <= 2.4) musicBusy = false;
  return musicBusy ? 'busy' : 'quiet';
}

function frame(now) {
  let dt = (now - last) / 1000;
  last = now;
  if (dt > MAX_FRAME) dt = MAX_FRAME;
  acc += dt;
  if (booting) {
    // The clock still runs, so the dots move and the limit can expire, but
    // nothing in the shop does: the first customer is not served to an empty
    // room while somebody is still looking at a loading bar.
    game.elapsed += dt;
    // Anything pressed at the loading bar is thrown away rather than queued,
    // so an impatient tap does not open a shop the moment the door unlocks.
    consumePress();
    dropTap();
    if (allSettled() || game.elapsed > BOOT_LIMIT) openTheDoor();
    acc = 0;
  }
  // Nothing in here may stop the loop.
  //
  // The next frame used to be asked for on the last line, so anything that
  // threw above it meant it was never asked for and that was the end of the
  // session: the canvas sat there showing the last good picture, every button
  // dead, and the only way on was to reload and lose the evening. From the
  // other side of the screen that is indistinguishable from a button that does
  // not work, which is exactly how it gets reported.
  //
  // So each part of a frame is run on its own and a part that fails costs that
  // part of that frame and nothing else. A failing update still leaves the
  // shop drawn and still leaves the buttons live, which is the difference
  // between a bad frame and a lost evening.
  try {
    while (!booting && acc >= STEP) {
      update(STEP);
      acc -= STEP;
    }
  } catch (e) {
    // Whatever time banked up while it was failing is thrown away rather than
    // caught up on: a hundred steps in one frame once it recovers is its own
    // kind of broken.
    acc = 0;
    noteCrash('update', e);
  }
  try { render(); } catch (e) { noteCrash('render', e); }
  try { syncA11y(a11yHost, a11yControls(), view, pressAt); } catch (e) { noteCrash('a11y', e); }
  try { describeScene(); } catch (e) { noteCrash('scene', e); }
  try { tickMusic(moodNow(dt)); } catch (e) { noteCrash('music', e); }
  requestAnimationFrame(frame);
}

// What went wrong, said once per part rather than sixty times a second, and
// kept on the game so a dev build can be asked about it after the fact.
const crashed = new Set();
function noteCrash(part, e) {
  game.crashes = (game.crashes || 0) + 1;
  game.lastCrash = { part, message: String(e && e.message || e), at: game.elapsed };
  if (crashed.has(part)) return;
  crashed.add(part);
  try { console.error(`[bunsik] ${part} failed`, e); } catch { /* no console */ }
}

window.addEventListener('resize', resize);
window.addEventListener('orientationchange', resize);
game.world = {
  parties: game.parties, wallet: game.wallet,
  occupancy: game.occupancy, derived: null,
  selfbar: game.selfbar,
  // The day keeps today's verdict as the tables pay; progress keeps the name
  // the shop has built, which is the only thing besides the money that
  // survives closing time.
  day: game.day, progress: game.progress,
  // And the shop's memory of people, which outlives both.
  regulars: null,
  // What happened this tick that nobody asked for: somebody walked out, a
  // table paid up. Drained once a frame and then forgotten.
  cues: [],
};
// The plain-HTML splash has done its job the moment this module runs: the
// canvas can draw its own loading screen now, with a real figure on it.
document.getElementById('splash')?.remove();
loadingStart();
loadSheets();
// The portal joins in when it is ready, or never. Nothing waits for it.
//
// This has to come before anything that talks to it. Walking straight back
// into a saved shop reports the start of play, and that was happening before
// the portal had been told the game existed at all, so the first session of
// every returning player went unreported.
initSdk((settings) => setForcedMute(!!settings.muteAudio));
game.store = pickStore();
if (applySave(game, loadGame(game.store))) {
  // There is a shop already. Walk straight back into it.
  game.phase = 'playing';
  game.choice = { lang: getLang(), ...game.progress.shop, ...game.progress.ops };
  useLook(game.progress.shop.look, game.progress.shop.size);
  game.kitchen = createKitchen();
  fillSelfBar(game.selfbar);
  game.player.look.sprite = game.progress.shop.owner;
  refreshShop();
  snapshotWallet(game.day, game.wallet);
  // A day is saved when it opens and not again until it closes, because the
  // room itself is not saved: resuming halfway through would put the owner
  // in an empty shop with four minutes on the clock, which is worse than
  // starting the day again. So a day is started again — and said, because a
  // player who had served seven tables and comes back to four has been told
  // nothing and will reasonably think the shop lost them.
  if (game.day.phase === 'service') {
    game.loadNote = say('day.restarted');
    game.loadNoteT = 0;
  }
  // Back on last night's books is not back in the shop: the clock is not
  // running and there is nobody in the room.
  // Not until the door opens. The portal measures the initial download from
  // the first frame to the first gameplayStart, and a shop reported as open
  // while its pictures are still coming down is a shop that loaded instantly
  // and then showed somebody nothing.
  if (game.day.phase !== 'settlement') bootWanted = gameplayStart;
} else {
  game.choice.lang = setLang(detectLang());
  refreshShop();
  snapshotWallet(game.day, game.wallet);
}
resize();
initInput(canvas, toWorld, unlockAudio);
// So a browser check can see whether the sound ever started and whether
// anything is silencing it, without the game keeping a handle on anything it
// does not need. Nothing in the game reads either.
window.bunsikAudioState = audioState;
window.bunsikAudioMuted = audioSilenced;
// The preview video is recorded by a script that plays the shop through a real
// pointer, and to play well it has to see who is waiting for what. Behind
// ?dev, so the shop a player is served has no handle on its own state: the
// money and the day are one assignment away for anyone who finds it.
if (new URLSearchParams(location.search).has('dev')) {
  window.bunsikDev = () => game;
}
// A tab in the background, or a portal advert over the top of the game, is a
// room somebody has left.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) suspendAudio(); else resumeAudio();
});
requestAnimationFrame(frame);
