// Every sound the shop makes.
//
// There is not one audio file in this game. A sprite sheet is one request for
// twenty drawings and sound is not like that: a dozen short samples is a dozen
// files, a licence to keep track of for each one, and a slice of a twenty
// megabyte budget that the drawings are already eating. So all of it —
// the till, the door, the griddle, the music — is oscillators and filtered
// noise, built the moment it is heard and thrown away after.
//
// Nothing here runs outside a browser, and nothing here throws. A machine with
// no Web Audio, a tab that refuses to start one, a context that dies mid-game:
// each of those leaves a silent game, never a broken one.

const KEY = 'bunsik.audio';

// How loud each bus runs when it is on. The sounds below are written at the
// level that keeps them in balance with each other, which came out quiet; one
// number each fixes that without disturbing the balance. Music sits under the
// shop rather than beside it.
const SFX_LEVEL = 2.2;
const MUSIC_LEVEL = 1.3;

// Kept out of the save on purpose. Giving a shop up wipes the save, and
// somebody who turned the music off did not mean to turn it back on by
// starting again.
function loadPrefs() {
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    if (!raw) return { sfx: true, music: true };
    const v = JSON.parse(raw);
    return { sfx: v.sfx !== false, music: v.music !== false };
  } catch {
    return { sfx: true, music: true };
  }
}

function savePrefs() {
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify({ sfx: A.sfx, music: A.music }));
  } catch { /* blocked storage: the setting lasts this session only */ }
}

const prefs = loadPrefs();

const A = {
  ctx: null,
  master: null,
  sfxBus: null,
  musicBus: null,
  noise: null,
  sfx: prefs.sfx,
  music: prefs.music,
  sizzle: null,          // { src, gain } once the griddle bed is running
  sizzleWant: 0,
  // Two reasons to be silent that are nobody's switch to flip: the portal
  // muted the whole page, and an advert is playing. Both outrank the pause
  // menu — a player who silenced the page did not ask the shop's opinion.
  forced: false,
  adPlaying: false,
  musicNext: 0,          // when the next music bar is due, in context time
  musicBar: 0,
  last: new Map(),       // cue name -> when it last played, for throttling
  dead: false,
};

export function sfxOn() { return A.sfx; }
export function musicOn() { return A.music; }

function applyMaster() {
  if (!A.master) return;
  try {
    A.master.gain.value = (A.forced || A.adPlaying) ? 0 : 0.85;
  } catch { /* context gone */ }
}

// The portal's own mute setting. It is checked once the SDK is up and again
// whenever the player changes it there.
export function setForcedMute(on) {
  A.forced = !!on;
  applyMaster();
}

// An advert is on screen. Muted only once it actually starts playing, never
// when one is merely asked for: an ad that never arrives would otherwise dip
// the music for no reason the player can see.
export function setAdMute(on) {
  A.adPlaying = !!on;
  applyMaster();
}

// Whether anything can be heard at all, whatever the pause menu says: the
// portal's mute, or an advert on screen. Only the checks read this.
export function audioSilenced() { return A.forced || A.adPlaying; }

// 'none' before the first press, then whatever the browser says. Only the
// checks read this; the game itself never asks.
export function audioState() {
  if (A.dead) return 'dead';
  if (!A.ctx) return 'none';
  return A.ctx.state;
}

// --- the graph ------------------------------------------------------------

// Browsers will not start audio until the player has touched something, so
// this is called from the first press and from nothing else.
//
// `into` is for the preview tool: hand it an OfflineAudioContext and every
// sound below is built into that instead of the speakers, so what gets
// listened to before a change ships is the code that ships, not a copy of it.
export function unlockAudio(into = null) {
  if (!into && (A.dead || A.ctx)) { resumeAudio(); return; }
  try {
    const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!into && !Ctor) { A.dead = true; return; }
    const ctx = into || new Ctor();
    A.dead = false;
    A.sizzle = null;
    A.last.clear();
    A.musicBar = 0;
    A.ctx = ctx;
    // A busy lunchtime fires half a dozen of these on top of each other, and
    // the sum of six sounds that each sit safely under the ceiling does not.
    // The limiter is what stands between that and a crackle.
    // A curve that bends whatever comes out of the mix back under one:
    // straight through at the level a single sound reaches, and a ceiling once
    // they pile up. The browser's own compressor was here first and took six
    // decibels off everything, sounds nowhere near its threshold included.
    const limiter = ctx.createWaveShaper();
    const curve = new Float32Array(1025);
    for (let i = 0; i < curve.length; i++) {
      curve[i] = Math.tanh((i / (curve.length - 1)) * 2 - 1);
    }
    limiter.curve = curve;
    limiter.oversample = '2x';
    limiter.connect(ctx.destination);
    A.master = ctx.createGain();
    A.master.gain.value = (A.forced || A.adPlaying) ? 0 : 0.85;
    A.master.connect(limiter);
    A.sfxBus = ctx.createGain();
    A.sfxBus.gain.value = A.sfx ? SFX_LEVEL : 0;
    A.sfxBus.connect(A.master);
    A.musicBus = ctx.createGain();
    A.musicBus.gain.value = A.music ? MUSIC_LEVEL : 0;
    A.musicBus.connect(A.master);

    // Two seconds of white noise, made once. Every sizzle, every scribble and
    // every plate is a window onto this one buffer.
    const len = Math.floor(ctx.sampleRate * 2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    A.noise = buf;
    A.musicNext = ctx.currentTime + 0.1;
  } catch {
    A.dead = true;
    A.ctx = null;
  }
}

// The tab went away, or the portal put an advert up.
export function suspendAudio() {
  try { A.ctx?.suspend?.(); } catch { /* already gone */ }
}

export function resumeAudio() {
  try { if (A.ctx && A.ctx.state === 'suspended') A.ctx.resume(); } catch { /* ignore */ }
}

export function setSfx(on) {
  A.sfx = !!on;
  if (A.sfxBus) A.sfxBus.gain.value = A.sfx ? SFX_LEVEL : 0;
  savePrefs();
}

export function setMusic(on) {
  A.music = !!on;
  if (A.musicBus) A.musicBus.gain.value = A.music ? MUSIC_LEVEL : 0;
  savePrefs();
}

// --- the pieces everything is built from ----------------------------------

// A gain that rises fast and falls away. Exponential ramps cannot reach zero,
// so they stop just short of it and the node is thrown away after.
function env(g, t0, dur, peak, attack = 0.006) {
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
}

function blip(t0, f0, f1, dur, peak, wave = 'sine', bus = A.sfxBus) {
  const ctx = A.ctx;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = wave;
  o.frequency.setValueAtTime(f0, t0);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
  env(g, t0, dur, peak);
  o.connect(g);
  g.connect(bus);
  o.start(t0);
  o.stop(t0 + dur + 0.03);
}

// A burst of noise pushed through a sweeping band. Scribbles, plates, steam.
function hiss(t0, dur, peak, f0, f1 = f0, q = 1) {
  const ctx = A.ctx;
  const s = ctx.createBufferSource();
  s.buffer = A.noise;
  s.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = q;
  f.frequency.setValueAtTime(f0, t0);
  if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(60, f1), t0 + dur);
  const g = ctx.createGain();
  env(g, t0, dur, peak, 0.004);
  s.connect(f);
  f.connect(g);
  g.connect(A.sfxBus);
  s.start(t0, Math.random() * 1.5);
  s.stop(t0 + dur + 0.03);
}

const SEMI = (n) => 440 * Math.pow(2, n / 12);

// --- the sounds themselves ------------------------------------------------

// Each one takes the time it should start at. Kept short: these fire on top of
// each other in a busy shop, and anything with a tail turns into mud.
const CUES = {
  // Lifting something out of a bin.
  pickup: (t) => blip(t, 520, 720, 0.07, 0.21, 'triangle'),
  // Putting it on the heat: a soft thud and the first touch of the pan.
  place: (t) => {
    blip(t, 210, 120, 0.09, 0.26, 'sine');
    hiss(t + 0.01, 0.13, 0.09, 2400, 900, 1.2);
  },
  // A dish is cooked and sitting on the pass.
  ready: (t) => {
    blip(t, 880, 880, 0.1, 0.13, 'sine');
    blip(t + 0.085, 1320, 1320, 0.2, 0.11, 'sine');
  },
  // The plate going down in front of somebody.
  serve: (t) => {
    hiss(t, 0.05, 0.08, 3200, 1500, 2);
    blip(t + 0.03, 660, 990, 0.15, 0.13, 'triangle');
  },
  // Money.
  coin: (t) => {
    blip(t, 1050, 1050, 0.07, 0.12, 'square');
    blip(t + 0.055, 1500, 1500, 0.16, 0.1, 'square');
  },
  // Writing an order down.
  // A narrow band throws away most of what you put into it, so this is
  // written far louder than it sounds. It is a pen on a pad, not a siren.
  order: (t) => hiss(t, 0.17, 0.5, 1500, 2700, 2.5),
  // The bell over the door.
  arrive: (t) => {
    blip(t, 1175, 1175, 0.4, 0.1, 'sine');
    blip(t + 0.15, 1568, 1568, 0.5, 0.085, 'sine');
  },
  // Somebody ran out of patience and left.
  walkout: (t) => blip(t, 420, 220, 0.34, 0.2, 'sawtooth'),
  // Somebody finished and walked out without paying.
  unpaid: (t) => {
    blip(t, 330, 150, 0.4, 0.14, 'square');
    blip(t + 0.1, 247, 120, 0.4, 0.1, 'square');
  },
  // Something bought in the settlement.
  upgrade: (t) => {
    [0, 4, 7, 12].forEach((n, i) => {
      blip(t + i * 0.07, SEMI(n - 9), SEMI(n - 9), 0.22, 0.11, 'triangle');
    });
  },
  // Opening up.
  dayStart: (t) => {
    [0, 7, 12].forEach((n, i) => {
      blip(t + i * 0.1, SEMI(n - 9), SEMI(n - 9), 0.3, 0.12, 'triangle');
    });
  },
  // Shutters down.
  dayEnd: (t) => {
    [12, 7, 0].forEach((n, i) => {
      blip(t + i * 0.12, SEMI(n - 9), SEMI(n - 9), 0.34, 0.1, 'triangle');
    });
  },
  // Any button on any screen.
  button: (t) => blip(t, 760, 760, 0.05, 0.17, 'square'),
};

// Two of the same sound inside this many seconds is one sound. A busy shop
// serves three people in a breath and three identical dings on top of each
// other is three times as loud, not three times as clear.
const THROTTLE = 0.045;

export function cue(name) {
  if (!A.ctx || !A.sfx || A.dead) return;
  const make = CUES[name];
  if (!make) return;
  const t = A.ctx.currentTime;
  if (t - (A.last.get(name) || -1) < THROTTLE) return;
  A.last.set(name, t);
  try { make(t + 0.01); } catch { /* context died: play on in silence */ }
}

// --- the griddle ----------------------------------------------------------

// One noise source that never stops, with its volume following how much of the
// kitchen is actually cooking. Starting and stopping a source per pan clicked;
// this way the room just gets busier.
export function setSizzle(amount) {
  A.sizzleWant = Math.max(0, Math.min(1, amount));
  if (!A.ctx || A.dead) return;
  if (!A.sizzle) {
    try {
      const ctx = A.ctx;
      const s = ctx.createBufferSource();
      s.buffer = A.noise;
      s.loop = true;
      const lo = ctx.createBiquadFilter();
      lo.type = 'lowpass';
      lo.frequency.value = 2600;
      const hi = ctx.createBiquadFilter();
      hi.type = 'highpass';
      hi.frequency.value = 700;
      const g = ctx.createGain();
      g.gain.value = 0;
      s.connect(hi);
      hi.connect(lo);
      lo.connect(g);
      g.connect(A.sfxBus);
      s.start();
      A.sizzle = { src: s, gain: g };
    } catch {
      return;
    }
  }
  try {
    A.sizzle.gain.gain.setTargetAtTime(A.sizzleWant * 0.075, A.ctx.currentTime, 0.25);
  } catch { /* ignore */ }
}

// --- music ----------------------------------------------------------------

// A bed, not a tune. Four chords going round, a soft pad under them and the
// odd pentatonic note on top. Nothing with a hook in it: this plays for as
// long as somebody keeps the shop open, and a melody that good at being
// remembered is a melody they end up muting.
const CHORDS = [
  [-9, -2, 3, 7],    // C  major-ish
  [-12, -5, 0, 4],   // A  minor
  [-14, -7, -2, 3],  // F
  [-7, 0, 4, 9],     // G
];
const PENT = [3, 5, 7, 10, 12, 15];
const BAR = 3.4;

function scheduleBar(t0) {
  const ctx = A.ctx;
  const chord = CHORDS[A.musicBar % CHORDS.length];

  // The pad: two slightly detuned voices per note, slow in and slow out.
  for (const n of chord) {
    for (const cents of [-5, 5]) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.value = SEMI(n) * Math.pow(2, cents / 1200);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.028, t0 + 0.9);
      g.gain.linearRampToValueAtTime(0.0001, t0 + BAR + 0.5);
      o.connect(g);
      g.connect(A.musicBus);
      o.start(t0);
      o.stop(t0 + BAR + 0.6);
    }
  }

  // And one or two notes over the top, placed but not played to a beat.
  const beats = [0.0, 0.85, 1.7, 2.55];
  beats.forEach((b, i) => {
    if (((A.musicBar * 7 + i * 3) % 5) > 2) return;    // sparse, and not random
    const n = PENT[(A.musicBar * 3 + i * 2) % PENT.length];
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = SEMI(n);
    env(g, t0 + b, 0.7, 0.05, 0.02);
    o.connect(g);
    g.connect(A.musicBus);
    o.start(t0 + b);
    o.stop(t0 + b + 0.75);
  });

  A.musicBar += 1;
}

// Called every frame. Keeps about a second of music queued up, so a dropped
// frame never leaves a hole, and stops dead when the music is off: the bars
// that are already queued are the only ones that play.
export function tickMusic(playing, now = null) {
  if (!A.ctx || A.dead || !A.music || !playing) return;
  const t = now === null ? A.ctx.currentTime : now;
  if (A.musicNext < t) A.musicNext = t + 0.05;
  while (A.musicNext < t + 1.0) {
    try { scheduleBar(A.musicNext); } catch { return; }
    A.musicNext += BAR;
  }
}
