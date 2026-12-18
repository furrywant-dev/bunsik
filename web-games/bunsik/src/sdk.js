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
export function dataModule() {
  const s = sdk();
  if (!s || !s.data) return null;
  const d = s.data;
  if (typeof d.getItem !== 'function' || typeof d.setItem !== 'function') return null;
  return d;
}

// Told the portal that play has started or paused. No-ops without an SDK.
export function gameplayStart() {
  try { sdk()?.game?.gameplayStart?.(); } catch { /* portal not ready */ }
}

export function gameplayStop() {
  try { sdk()?.game?.gameplayStop?.(); } catch { /* portal not ready */ }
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
export function requestAd(type, { onStart, onFinish, onFail } = {}) {
  // An ad has one ending, whichever arrives first. The SDK is a third party:
  // it has been seen to call back more than once, and a finish followed by an
  // error would otherwise hand out a reward and then take the screen back.
  let settled = false;
  const fail = (e) => { if (!settled) { settled = true; onFail?.(e); } };
  const finish = () => { if (!settled) { settled = true; onFinish?.(); } };
  const s = sdk();
  if (!ready || !s || !s.ad || typeof s.ad.requestAd !== 'function') {
    fail({ code: 'noSdk', message: 'No portal SDK in this page' });
    return;
  }
  try {
    // adError must be passed. Without it the SDK calls adFinished instead, and
    // a rewarded ad nobody watched would pay out.
    s.ad.requestAd(type, {
      adStarted: () => { try { onStart?.(); } catch { /* ignore */ } },
      adFinished: () => finish(),
      adError: (error) => fail(error || { code: 'other', message: '' }),
    });
  } catch (e) {
    fail({ code: 'other', message: String(e) });
  }
}
