// How the simulation says what just happened.
//
// The shop makes noise, but nothing in sim/ knows that: it drops a word on a
// list and whoever is listening decides whether that is a doorbell or nothing
// at all. The headless checks pass no list and so hear nothing, which is the
// point — a test that has to stub out an audio context is a test that has
// audio in the wrong place.

export function cue(world, name) {
  if (world && world.cues) world.cues.push(name);
}
