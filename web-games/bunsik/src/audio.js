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
  musicMood: null,       // which of MOODS is being scheduled right now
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
  // A run of serves reaching its next step. The same figure five times over,
  // a fourth higher each time, so how well the last minute went is audible
  // with your eyes on the floor. It climbs out of the pentatonic the music
  // uses on purpose: this has to cut through the bed, not blend into it.
  combo: (t, step) => {
    const up = (Math.max(1, Math.min(5, step)) - 1) * 5;
    blip(t, SEMI(3 + up), SEMI(3 + up), 0.1, 0.17, 'triangle');
    blip(t + 0.07, SEMI(10 + up), SEMI(10 + up), 0.2, 0.15, 'triangle');
  },
  // The fever going off. Low to high and open, so it reads as the room
  // opening up rather than as another thing going wrong.
  fever: (t) => {
    [-12, -5, 0, 7, 12, 19].forEach((n, i) => {
      blip(t + i * 0.055, SEMI(n), SEMI(n), 0.34, 0.13, 'triangle');
    });
    hiss(t, 0.5, 0.1, 600, 5200, 1.1);
  },
  // Somebody the shop knows walking back in. A doorbell with a turn in it:
  // the same two notes the door makes, and then one more, which is the shop
  // recognising the face.
  regular: (t) => {
    blip(t, 1175, 1175, 0.34, 0.1, 'sine');
    blip(t + 0.13, 1568, 1568, 0.4, 0.085, 'sine');
    blip(t + 0.25, 1865, 1865, 0.34, 0.14, 'triangle');
  },
  // One of the day's three goals met. A short rising pair that lands on the
  // octave: done, and nothing more — it must not sound bigger than the fever
  // or the shop will read a goal as the better thing to chase.
  goal: (t) => {
    blip(t, SEMI(7), SEMI(7), 0.22, 0.1, 'sine');
    blip(t + 0.09, SEMI(12), SEMI(12), 0.26, 0.2, 'sine');
  },
  // A rush starting. Two rising thirds, deliberately like a shop's door chime
  // heard through a wall: the crowd has not arrived yet, it is on its way.
  rush: (t) => {
    blip(t, SEMI(0), SEMI(0), 0.26, 0.14, 'triangle');
    blip(t + 0.1, SEMI(4), SEMI(4), 0.26, 0.14, 'triangle');
    blip(t + 0.2, SEMI(7), SEMI(7), 0.3, 0.2, 'triangle');
  },
  // A rush got through with nobody lost. Settles on the tonic instead of
  // climbing off it, so that it sounds like something finishing.
  rushdone: (t) => {
    [12, 16, 19, 24].forEach((n, i) => {
      blip(t + i * 0.07, SEMI(n), SEMI(n), 0.22, 0.16, 'sine');
    });
    blip(t + 0.3, SEMI(24), SEMI(24), 0.26, 0.4, 'triangle');
  },
  // Moving day. A shutter rolling up — noise swept under a filter — and then
  // the whole chord of the new place over the top of it. The longest sound in
  // the game, because it happens at most twice in a shop's life.
  move: (t) => {
    hiss(t, 0.9, 0.2, 200, 1600, 0.7);
    [0, 4, 7, 12].forEach((n, i) => {
      blip(t + 0.75 + i * 0.1, SEMI(n), SEMI(n), 0.26, 0.5, 'triangle');
    });
    blip(t + 1.25, SEMI(19), SEMI(19), 0.3, 0.8, 'sine');
  },
};

// Two of the same sound inside this many seconds is one sound. A busy shop
// serves three people in a breath and three identical dings on top of each
// other is three times as loud, not three times as clear.
const THROTTLE = 0.045;

// `arg` is passed on to the cue that wants one. Only the combo chime does: it
// is the same sound five times over, a tone higher each step, which is what
// lets a player hear a run getting longer without looking up from the floor.
export function cue(name, arg = 0) {
  if (!A.ctx || !A.sfx || A.dead) return;
  const make = CUES[name];
  if (!make) return;
  const t = A.ctx.currentTime;
  if (t - (A.last.get(name) || -1) < THROTTLE) return;
  A.last.set(name, t);
  try { make(t + 0.01, arg); } catch { /* context died: play on in silence */ }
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

// One song, five lights.
//
// What was here was a bed: four chords drifting round a three-and-a-half
// second bar, with the odd note dropped on top at no particular moment. It
// was written to be unmemorable, on the reasoning that anything catchy gets
// muted by hour two. That reasoning holds for a game somebody leaves running.
// It is the wrong trade for a shop that is meant to feel busy: a room with no
// pulse in it feels slow however many people are in it.
//
// So: a bass on the one and the three, eighths ticking between them, and an
// eight-bar tune over the top that comes back round. Bright on purpose — I,
// V, vi, IV is the brightest four chords there are, and the melody never
// leaves C major pentatonic, so nothing in it can sound sour against a chord
// underneath.
//
// The five moods are not five tunes. They are the same four chords read at
// different speeds, starting on a different one, with more or less of the
// room playing: the shop before its first customer hears them slowly, the
// quiet shop gets the tune, a full shop gets the beat under it, the last
// minute drives, and the night counts up with no percussion. A change of mood
// lands as the same shop in a different light rather than as a track change,
// and nothing has to cross-fade: a mood swaps at the bar line, because the
// bar line is the only place the scheduler ever decides anything.
//
// The thing that makes a loop wear out is not the tune, it is hearing the
// same bar twice in a row. Each turn is eight bars rather than four, the tune
// sits bars out, and the offbeats lean late, so what comes round is a phrase
// rather than a pattern.

const BEATS = 4;
// How far the offbeat eighths lean late. Dead-straight eighths sound
// mechanical; this is the difference between a drum machine and a shop.
const SWING = 0.03;

const C = { pad: [-9, -5, -2, 3], bass: -21 };
const G = { pad: [-10, -7, -2, 2], bass: -14 };
const Am = { pad: [-12, -9, -5, 0], bass: -12 };
const F = { pad: [-16, -12, -9, -4], bass: -16 };
const Dm = { pad: [-7, -4, 0, 5], bass: -19 };

// Rotations of the same four chords. Where the loop starts decides what it
// feels like: on C it opens, on Am it broods, on F it settles. Only the
// closing turn brings in a chord of its own — the ii is what makes the last
// minute feel like it is being pulled somewhere.
const BRIGHT = [C, G, Am, F];
const PUSH = [Am, Dm, G, C];
const WARM = [F, C, Am, G];

// The tune, one row per bar of an eight-bar turn: which eighth the note lands
// on, and how far above A4 it sits. Every note is C, D, E, G or A, which is
// what keeps it from clashing with whichever chord is underneath it.
const TUNE = [
  [[0, 7], [3, 10], [6, 7]],
  [[0, 5], [2, 7], [4, 10], [7, 5]],
  [[1, 3], [3, 7], [6, 12]],
  [[0, 10], [4, 7]],
  [[0, 10], [3, 12], [6, 10]],
  [[2, 7], [4, 5], [6, 7], [7, 10]],
  [[1, 12], [5, 10]],
  [[0, 7], [2, 5], [4, 3]],
];

// The same shape with the gaps filled in, for the last minute.
const RUSH = [
  [[0, 12], [2, 10], [4, 7], [6, 10]],
  [[0, 7], [3, 5], [5, 7], [7, 10]],
  [[0, 12], [2, 15], [4, 12], [6, 10]],
  [[0, 7], [2, 10], [5, 12], [7, 10]],
  [[0, 15], [2, 12], [4, 10], [6, 12]],
  [[0, 10], [3, 7], [5, 10], [7, 12]],
  [[0, 15], [2, 12], [4, 15], [6, 12]],
  [[0, 10], [2, 7], [4, 5], [6, 3]],
];

// And with the gaps opened right up, for the title card and the night.
const CALM = [
  [[0, 7]],
  [[2, 10]],
  [[0, 12], [4, 10]],
  [[4, 7]],
  [[0, 10]],
  [[2, 12]],
  [[0, 15], [4, 12]],
  [[2, 10], [6, 7]],
];

// bpm      how fast the bar goes round
// chords   which rotation, and so which chord the turn opens on
// tune     the melody, or null for chords alone
// rest     bars of the turn the tune sits out, so the room gets a breath
// hats     how loud the eighths tick; 0 is no percussion at all
// drive    bass on every beat rather than on the one and the three
// pad/lead  how loud the chords and the melody sit
// hold     how long a melody note rings
const MOODS = {
  // The first customer has not been served yet, so the clock is frozen and
  // the game is still explaining itself. Slow, no pulse: a shop with the
  // shutter half up.
  warmup: {
    bpm: 84, chords: WARM, tune: CALM, rest: [1, 5],
    hats: 0, drive: false, pad: 0.019, lead: 0.03, bass: 0.044, hold: 0.62,
  },
  // Open, and there is time to think. The tune carries it, the beat stays
  // out of the way.
  quiet: {
    bpm: 108, chords: BRIGHT, tune: TUNE, rest: [3, 6],
    hats: 0.5, drive: false, pad: 0.015, lead: 0.038, bass: 0.052, hold: 0.34,
  },
  // Full room. This is the one from before, at the tempo it was written for.
  busy: {
    bpm: 128, chords: BRIGHT, tune: TUNE, rest: [3],
    hats: 1, drive: false, pad: 0.015, lead: 0.044, bass: 0.058, hold: 0.3,
  },
  // The last minute, and the grace after the shutter comes down. Nothing
  // rests, the bass walks, and the chords pull towards the one.
  closing: {
    bpm: 142, chords: PUSH, tune: RUSH, rest: [],
    hats: 1.3, drive: true, pad: 0.013, lead: 0.046, bass: 0.05, hold: 0.22,
  },
  // Counting the till. No percussion, long notes, and the turn ends on the
  // five so the morning has somewhere to go.
  night: {
    bpm: 76, chords: WARM, tune: CALM, rest: [3, 7],
    hats: 0, drive: false, pad: 0.018, lead: 0.032, bass: 0.046, hold: 0.7,
  },
};

function barLen(mood) {
  return (60 / mood.bpm) * BEATS;
}

// Where an eighth falls, swung.
function at(t0, eighth, bar) {
  return t0 + eighth * (bar / 8) + (eighth % 2 ? SWING : 0);
}

function pluck(t0, n, dur, peak, wave) {
  const ctx = A.ctx;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = wave;
  o.frequency.value = SEMI(n);
  env(g, t0, dur, peak, 0.01);
  o.connect(g);
  g.connect(A.musicBus);
  o.start(t0);
  o.stop(t0 + dur + 0.03);
}

// The ticking between the beats. Filtered noise rather than a note, quiet
// enough to be felt rather than heard, and louder on two and four.
function tick(t0, peak, offset) {
  const ctx = A.ctx;
  const s = ctx.createBufferSource();
  s.buffer = A.noise;
  // Not looped, and not started at a random point in the buffer. Both of
  // those put a single sample's worth of discontinuity at the start of the
  // burst, which at this rate is eight clicks a bar for as long as the shop
  // is open. The window is a twentieth of a second out of a two second
  // buffer, so there is plenty of room to walk along it instead.
  const g = ctx.createGain();
  env(g, t0, 0.05, peak, 0.008);
  // A band rather than a shelf. Open the top end right up and the burst
  // carries energy at the edge of what the rate can hold; the limiter on the
  // master oversamples, and what it does with that is a single sample near
  // full scale on the front of every tick. A narrow band around six
  // kilohertz still reads as a hat and leaves that edge alone.
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = 6200;
  f.Q.value = 1.6;
  s.connect(g);
  g.connect(f);
  f.connect(A.musicBus);
  s.start(t0, offset);
  s.stop(t0 + 0.09);
}

function scheduleBar(t0, mood) {
  const ctx = A.ctx;
  const bar = A.musicBar % 8;
  const chord = mood.chords[bar % mood.chords.length];
  const len = barLen(mood);
  const beat = len / BEATS;

  // The pad: two slightly detuned voices per note, in fast and out by the end
  // of the bar, so it breathes with the beat instead of smearing across it.
  for (const n of chord.pad) {
    for (const cents of [-5, 5]) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.value = SEMI(n) * Math.pow(2, cents / 1200);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(mood.pad, t0 + 0.12);
      g.gain.linearRampToValueAtTime(0.0001, t0 + len);
      o.connect(g);
      g.connect(A.musicBus);
      o.start(t0);
      o.stop(t0 + len + 0.1);
    }
  }

  // The bass: the one and the three, every beat when the mood drives, and a
  // push into the next bar on the way out of every second one.
  const hits = mood.drive ? [0, 1, 2, 3] : [0, 2];
  for (const b of hits) {
    pluck(t0 + b * beat, chord.bass, beat * 0.84,
      mood.bass * (b === 0 ? 1 : 0.86), 'triangle');
  }
  if (bar % 2 === 1) {
    pluck(at(t0, 7, len), chord.bass + 7, beat * 0.4, mood.bass * 0.66, 'triangle');
  }

  if (mood.hats > 0) {
    for (let e = 0; e < 8; e++) {
      tick(at(t0, e, len), (e === 2 || e === 6 ? 0.018 : 0.009) * mood.hats,
        ((A.musicBar * 8 + e) * 0.11) % 1.8);
    }
  }

  if (mood.tune && !mood.rest.includes(bar)) {
    for (const [e, n] of mood.tune[bar]) {
      pluck(at(t0, e, len), n, mood.hold, mood.lead, 'triangle');
    }
  }

  A.musicBar += 1;
}

// Called every frame with the name of the mood the shop is in, or a falsy
// value when there should be no music at all. Keeps about a second queued up,
// so a dropped frame never leaves a hole.
//
// A change of mood takes effect at the next bar line and restarts the turn,
// which is what keeps a switch from landing in the middle of a phrase. The
// bars already queued play out first, so the handover is a bar late at worst
// and never a cut.
export function tickMusic(mood, now = null) {
  const want = mood === true ? 'busy' : mood;
  const m = want && MOODS[want];
  if (!A.ctx || A.dead || !A.music || !m) {
    A.musicMood = null;
    return;
  }
  if (A.musicMood !== want) {
    A.musicMood = want;
    A.musicBar = 0;
  }
  const t = now === null ? A.ctx.currentTime : now;
  if (A.musicNext < t) A.musicNext = t + 0.05;
  while (A.musicNext < t + 1.0) {
    try { scheduleBar(A.musicNext, m); } catch { return; }
    A.musicNext += barLen(m);
  }
}
