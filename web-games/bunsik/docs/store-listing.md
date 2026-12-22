# Submission text — CrazyGames

Everything the Developer Portal asks for that is not a file. Kept here so the
wording is the same every time it is pasted in, and so a change to the game
and a change to its description go through the same review.

The portal's own rules that shaped what is below: the description and the
controls text are both required; the listing is English, and the translations
inside the game have to be accurate rather than approximate; the name must be
specific enough to be the game's own, which is why "Diner Master" alone would
not do. No character limits are stated in the docs, so these are written short
on the assumption that the field is not generous.

---

## Title

    Bring 'Em All On! Diner Master — Tteokbokki

Matches the name on the three covers and on the title screen, which is the
whole reason it is this long. Not to be shortened in one place only.

## Short description

    Run a Korean tteokbokki shop. Take the orders, carry the plates, keep the
    room happy — and read tomorrow's weather before you spend tonight's takings.

## Description

    You have signed a lease on a small Korean snack bar and the first customers
    are already at the door.

    There is no action button and nothing to time. Stand where the work is and
    the work gets done: at a table to take an order, at the counter to pick up
    a plate, beside somebody with their hand up to hear them out. The kitchen
    cooks behind the wall, and you can go back there and stand over the cook to
    push the pace — but every second you spend in the kitchen is a second
    nobody is on the floor.

    Every night the books tell you what tomorrow is. Rain and nobody comes in.
    Market day and they all come at once. The delivery is short and three
    things come off the board. A part-timer does not turn up, and you pay the
    wage anyway. What you buy tonight should depend on which it is.

    The rent goes up every four days. End three days in a row owing money and
    the lease is gone.

    - Ten, twenty or thirty pyeong: pick the room you think you can fill
    - Hire part-timers, a fry cook, a prep hand, a serving robot
    - Fourteen dishes to put on the board, from tteokbokki to army stew
    - Carry the plates yourself to fill the gauge, then spend it on ten
      seconds of double tips
    - Ten kinds of day, told to you the night before
    - Korean and English

## Controls

    Arrow keys or W A S D to walk. Standing at a table takes the order,
    standing at the sill picks the plate up, standing in front of a cook
    cooks: there is no action button and nothing to time. Space is only for
    going round the back - stand in the hatch, press it, and stay there.

    On a phone or tablet, tap where you want to go. Standing somewhere does
    the work; there is nothing else to press.

## Suggested tags

    cooking, restaurant, management, simulation, time management, korea,
    idle, singleplayer, 2d, casual

No tag rules are stated in the docs, so these are the plain genre words rather
than anything clever.

## Submission settings

- Orientation: **landscape**. The game draws a turn-your-device screen in
  portrait and stops the clock while it is up.
- Progress Save: **yes**. The game uses the SDK's Data module, with the
  browser's own storage as a fallback for every other place it is played.
- Lobby sizes: not applicable; there is no multiplayer.

## Files to upload

| What | File | Checked against the docs |
|---|---|---|
| Landscape cover | `store/cover-landscape-en.png` | 1920x1080, 16:9 |
| Portrait cover | `store/cover-portrait-en.png` | 800x1200, 2:3 |
| Square cover | `store/cover-square-en.png` | 800x800, 1:1 |
| Video, landscape | `store/preview-landscape.mp4` | 19.0s, 1920x1080, no audio, 5.3MB |
| Video, portrait | `store/preview-portrait.mp4` | 19.0s, 720x1080, no audio, 2.4MB |
| Game | zip of `index.html`, `src/`, `assets/` | 103 files, 6.2MB — limits are 1500 files and 250MB |

The zip holds the game and nothing else: no tests, no tools, no store art, no
notes. Build it from a clean checkout so nothing untracked rides along, and
check it serves and plays from its own folder before it goes up — a file that
is only ever loaded at runtime does not show up in a build.

## Recording the two videos

Nothing about this was written down, and by the time it was wanted again the
driver was steering a kitchen the game no longer has. In order, from
`web-games/bunsik`, with the dev server up on 8777:

1. `node tools/record-preview.cjs <dir> 250` — opens a twenty pyeong shop with
   one part-timer and plays it through a real pointer for a whole day, writing
   one webm. It stops and says so if the shop did not open, which is what
   happens when the opening screen has changed under it. It tries for one
   trip round the back early on, while the room is still quiet, and in
   practice it does not get one: see below. The floor cut is what it is for.
2. `node tools/record-kitchen.cjs <dir>` - the kitchen clip, on its own, for
   the reason given below. It says whether it got through; if it did not,
   run it again rather than cutting from a day recording.
3. `python3 -I tools/pick-window.py <webm> floor 13.4` on the day, and
   `kitchen 5.5` on the kitchen clip. It sorts every frame into which screen it is — the floor,
   the kitchen, the books, the last half minute with the CLOSING banner up —
   and picks the busiest run of the one asked for. It prints where to start
   and where to crop the portrait cut. Both were got wrong by eye before it
   existed: a window chosen for sheer white pixels landed on the settlement
   screen, and a crop centred on the frame sat on the empty half of the floor.
4. Build each video as: the cover held for one frame, then the floor cut, then
   the kitchen cut. 30fps, `-an`, h264, yuv420p. Landscape is scaled to
   1920x1080; portrait is scaled to 1920x1080 and then cropped 720 wide at the
   x the picker gave for that cut.

The two cuts come from different recordings, and not only usually: the day
driver cannot be made to go round the back at all. The way in closes while a
plate is on the sill, and in a two-hob shop the sill is clear only in
snatches, so the driver chose the kitchen, walked over, and found a plate
waiting every time. Four days were recorded without the kitchen once on
screen. The kitchen cut is shot on its own, by a script that serves the room
for a minute and a half - enough to move the counters the kitchen screen shows
along its bottom - and then stands in the gap pressing for it until a snatch
comes. Both are real play either way, and the floor cut is the one the whole
day driver exists for.

Lean on the prep hand for twelve seconds at least. She warms to being leaned
on over about nine, and only then does she straighten up and work like it; cut
away before that and the clip shows the pose the shop has always had and none
of what the leaning is for.

Both come out at 18.93s against the 20s limit. Re-record after any change to
either room, the wall or the HUD: the first set outlived the kitchen it was
shot in by two days and showed a room the game no longer had.

The square cover is the one the mobile listing leans on, and it has to say
what the game is, not only what the food is: the first one drawn showed the
cook and the pan alone and read as a picture of tteokbokki. The one in now
keeps the cook at about half the frame and puts the queue, the counter and the
other two dishes around him, so a 200px thumbnail still shows a shop with
people waiting in it. Any redraw has to keep those.

**The English covers are the ones that go in.** The Korean set
(`cover-*-ko.png`) stays in the repository for Korean listings and for the
press kit; CrazyGames shows one cover to everybody, the listing is in English,
and a cover whose title is in a script most visitors cannot read is a cover
that does not say what the game is. The artwork is identical either way — only
the lettering differs — so nothing about the game is misrepresented by it.
