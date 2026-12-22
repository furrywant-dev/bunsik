// Thin wrapper around the portal SDK.
//
// The game has to run identically with no SDK at all: locally, on itch, or in
// a portal that has not finished loading its script. Every call here degrades
// to doing nothing rather than throwing — and for an ad, "doing nothing" means
// reporting a failure straight away, because the shop upstairs is waiting with
// its buttons switched off until somebody says the ad is over.

export function sdk() {
  if (typeof window === 'undefined') return null;
  const cg = window.CrazyGames;
  return cg && cg.SDK ? cg.SDK : null;
}

// The v3 SDK does nothing until it has been initialised, and initialising is
// asynchronous. Nothing waits for this: the shop opens on time and the portal
// joins in when it is ready, or never.
let ready = false;

export function sdkReady() { return ready; }

export async function initSdk(onSettings) {
  const s = sdk();
  if (!s || typeof s.init !== 'function') return false;
  try {
    await s.init();
    ready = true;
  } catch {
    return false;                       // not on the portal, or it said no
  }
  // Anything said before the portal was listening is said again now.
  if (loading) { try { s.game?.loadingStart?.(); } catch { /* ignore */ } }
  flushPlaying();
  checkAdblock();
  // The portal has a mute of its own, and it outranks the switches in the
  // pause menu: a player who muted the whole page does not want the shop
  // deciding otherwise.
  try {
    onSettings?.(portalSettings());
    s.game?.addSettingsChangeListener?.((next) => onSettings?.(next || {}));
  } catch { /* an older SDK without settings: nothing to listen to */ }
  return true;
}

export function portalSettings() {
  try { return sdk()?.game?.settings || {}; } catch { return {}; }
}

// The portal's own key/value store for player progress.
//
// Only once the SDK has actually initialised. The script loads from the
// portal's CDN on any site that asks for it, so on a plain web host the module
// is sitting there in the page with nothing behind it: every call throws
// "CrazySDK is not initialized yet". Handing that out as the save store lost
// every game on GitHub Pages, quietly, because the throw was caught and read
// as "no save".
export function dataModule() {
  if (!ready) return null;
  const s = sdk();
  if (!s || !s.data) return null;
  const d = s.data;
  if (typeof d.getItem !== 'function' || typeof d.setItem !== 'function') return null;
  return d;
}

// The portal's own loading bar, which it draws over the game while the
// artwork comes down. Both calls are safe before init: the SDK is told the
// moment it is listening, and if it never listens the game's own loading
// screen is the only one anybody sees.
let loading = false;

export function loadingStart() {
  loading = true;
  if (!ready) return;
  try { sdk()?.game?.loadingStart?.(); } catch { /* portal not listening */ }
}

export function loadingStop() {
  if (!loading) return;
  loading = false;
  if (!ready) return;
  try { sdk()?.game?.loadingStop?.(); } catch { /* portal not listening */ }
}

// Whether an adblocker is in the page. Used to take the rewarded offer down
// rather than leave a button that can only fail: the portal's rules say a
// blocked feature is explained, never left looking available.
//
// The SDK answers this with a promise, so the answer is asked for once after
// init and kept. Until it comes back the answer is "no", which is the safe way
// round: an offer that turns out to be blocked fails politely, where an offer
// wrongly withheld is a feature nobody ever sees.
let blocked = false;

export function adsBlocked() { return blocked; }

async function checkAdblock() {
  try {
    const f = sdk()?.ad?.hasAdblock;
    if (typeof f !== 'function') return;
    blocked = !!(await f.call(sdk().ad));
  } catch { /* no portal, or an older SDK: assume nothing is blocked */ }
}

// Told the portal that play has started or paused.
//
// Nothing is said until the SDK has initialised. Calling before that throws
// inside the SDK, and it writes "CrazySDK is not initialized yet" to the
// console on its way out, which is what a player saw on every load of the
// plain web build. The last thing the game wanted is remembered instead and
// sent the moment the portal is listening, so a shop opened during the wait
// still counts as play.
let playing = null;

function flushPlaying() {
  if (playing === null) return;
  const want = playing;
  playing = null;
  if (want) gameplayStart(); else gameplayStop();
}

export function gameplayStart() {
  if (!ready) { playing = true; return; }
  try { sdk()?.game?.gameplayStart?.(); } catch { /* portal not listening */ }
}

export function gameplayStop() {
  if (!ready) { playing = false; return; }
  try { sdk()?.game?.gameplayStop?.(); } catch { /* portal not listening */ }
}

// Ask for an ad. `type` is 'midgame' or 'rewarded'.
//
// Three things can happen and the caller is told which: the ad started playing
// (mute, and keep the shop frozen), it finished (a rewarded ad has earned its
// reward here and nowhere else), or it failed. Failure is the common case, not
// the exception — no ad was filled, an adblocker is on, the portal says it is
// too soon — and the shop has to carry on as if nothing had been asked.
//
// onFail is called exactly once even when there is no SDK in the page at all,
// which is what happens every time this game is played anywhere but the portal.
// How long the portal is given to answer at all, and how long an ad that has
// started is given to end.
//
// Without these the shop had no way out of a portal that took the request and
// said nothing. The screen upstairs is frozen from the request until somebody
// says how it went, so an SDK that never called back left every button on the
// books dead — the next day, the upgrades, all of it — and the only way on was
// to reload and lose the evening. Seen on a build served outside the portal,
// where the script loads and the request goes nowhere.
//
// The fill wait is short because the player is looking at a frozen screen for
// all of it. The playing wait is long because by then an advert really is on,
// and cutting a real one short to be safe would be the worse bug.
const AD_FILL_MS = 8000;
const AD_PLAY_MS = 120000;

export function requestAd(type, { onStart, onFinish, onFail } = {}) {
  // An ad has one ending, whichever arrives first. The SDK is a third party:
  // it has been seen to call back more than once, and a finish followed by an
  // error would otherwise hand out a reward and then take the screen back.
  let settled = false;
  let timer = null;
  const stop = () => { if (timer !== null) { clearTimeout(timer); timer = null; } };
  // A late answer finds it settled already and changes nothing, which is the
  // same guard that covers an SDK calling back twice.
  const fail = (e) => { if (!settled) { settled = true; stop(); onFail?.(e); } };
  const finish = () => { if (!settled) { settled = true; stop(); onFinish?.(); } };
  const waitFor = (ms) => {
    stop();
    timer = setTimeout(() => fail({ code: 'timeout', message: `no answer in ${ms}ms` }), ms);
    // Node's timers hold the process open; the browser's do not have this.
    timer?.unref?.();
  };
  const s = sdk();
  if (!ready || !s || !s.ad || typeof s.ad.requestAd !== 'function') {
    fail({ code: 'noSdk', message: 'No portal SDK in this page' });
    return;
  }
  try {
    // adError must be passed. Without it the SDK calls adFinished instead, and
    // a rewarded ad nobody watched would pay out.
    waitFor(AD_FILL_MS);
    s.ad.requestAd(type, {
      // An ad that has begun gets the long wait instead: it is on screen now,
      // and how long it runs is the advertiser's business, not ours.
      adStarted: () => { waitFor(AD_PLAY_MS); try { onStart?.(); } catch { /* ignore */ } },
      adFinished: () => finish(),
      adError: (error) => fail(error || { code: 'other', message: '' }),
    });
  } catch (e) {
    fail({ code: 'other', message: String(e) });
  }
}
