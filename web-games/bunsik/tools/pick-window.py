# Finds the stretch of a recording worth putting in the preview.
#
# Picking this by eye went wrong twice. A window chosen for "the most white
# pixels" landed on the settlement screen, which is one big white panel and no
# gameplay at all, and a crop centred on the frame sat on the empty half of a
# twenty pyeong floor with the hatch outside the shot. So both the window and
# the crop are measured here, and every frame is first sorted into which of the
# game's three screens it is - the floor, the kitchen, or the books - because
# two of those are not what the preview is of.
#
#   python3 -I tools/pick-window.py <recording.webm> floor 13.4
#   python3 -I tools/pick-window.py <recording.webm> kitchen 5.5
#
# Prints the start second, and the x to crop 720 of 1920 at for the portrait
# cut. Needs ffmpeg, Pillow and numpy.

import glob
import os
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image

FPS = 2                     # frames sampled a second
SHOT_W, SHOT_H = 320, 180   # enough to tell the screens apart


def frames(src, w=SHOT_W, h=SHOT_H, ss=None, dur=None):
    out = tempfile.mkdtemp()
    cmd = ['ffmpeg', '-v', 'error']
    if ss is not None:
        cmd += ['-ss', str(ss)]
    if dur is not None:
        cmd += ['-t', str(dur)]
    cmd += ['-i', src, '-vf', f'fps={FPS},scale={w}:{h}', os.path.join(out, 'f%05d.png')]
    subprocess.run(cmd, check=True)
    return [np.asarray(Image.open(f).convert('RGB'), float)
            for f in sorted(glob.glob(os.path.join(out, '*.png')))]


def screen_of(a):
    """Which of the game's screens this frame is."""
    h = a.shape[0]
    # The books come first. They are a pale panel over the middle of the
    # screen, far more white than any number of speech bubbles - and the room
    # behind them is dimmed, including the strip along the bottom, so every
    # settlement frame answered the kitchen's test when that test ran first.
    # The picker then handed back the middle of the books as the best five
    # seconds of kitchen the day had in it.
    mid = a[int(h * 0.15):int(h * 0.85)]
    if ((mid[:, :, 0] > 232) & (mid[:, :, 1] > 228) & (mid[:, :, 2] > 220)).mean() > 0.30:
        return 'books'
    # The kitchen has a dark band along the bottom: the way back out, and the
    # count of who is waiting while you are not out there.
    foot = a[int(h * 0.93):]
    if foot.mean() < 70:
        return 'kitchen'
    # The last half minute, with the red CLOSING banner across the top and
    # nobody new let in. The room is still busy and still counts as the floor
    # by every other measure, so a window picked for busyness landed here and
    # the preview opened on a shop turning people away.
    w = a.shape[1]
    top = a[int(h * 0.10):int(h * 0.18), int(w * 0.33):int(w * 0.67)]
    red = (top[:, :, 0] > 150) & (top[:, :, 0] - top[:, :, 1] > 60) & (top[:, :, 0] - top[:, :, 2] > 60)
    if red.mean() > 0.50:
        return 'closing'
    return 'floor'


def busyness(a):
    """How much is being asked of the owner: speech bubbles over the room."""
    h = a.shape[0]
    band = a[int(h * 0.22):int(h * 0.72)]
    return ((band[:, :, 0] > 238) & (band[:, :, 1] > 238) & (band[:, :, 2] > 235)).sum()


def crop_x(src, ss, dur, want):
    """Which 720 of the 1920 columns hold the most of what is happening."""
    # The kitchen is centred by its own design: the pans run across the middle
    # and the owner comes in through the door under them. Measuring it the way
    # the floor is measured put the crop out on the right wall, because that
    # wall is shelves of dark pans and they outweighed the people. There is
    # nothing to find here, so it is not looked for.
    if want == 'kitchen':
        return (1920 - 720) // 2
    band = (0.52, 0.83)
    tot = np.zeros(1920)
    for a in frames(src, 1920, 1080, ss, dur):
        b = a[int(1080 * band[0]):int(1080 * band[1])]
        white = (b[:, :, 0] > 238) & (b[:, :, 1] > 238) & (b[:, :, 2] > 235)
        dark = b.mean(axis=2) < 90
        tot += (white | dark).sum(axis=0)
    return max(range(0, 1920 - 720), key=lambda x: tot[x:x + 720].sum())


def main():
    src, want, secs = sys.argv[1], sys.argv[2], float(sys.argv[3])
    fs = frames(src)
    kind = [screen_of(a) for a in fs]
    busy = np.array([busyness(a) for a in fs], float)
    n = int(round(secs * FPS))
    ok = [i for i in range(len(fs) - n)
          if all(k == want for k in kind[i:i + n])]
    if not ok:
        counts = {k: kind.count(k) / FPS for k in set(kind)}
        sys.exit(f'no {secs}s of {want} in this recording; it holds '
                 + ', '.join(f'{v}s of {k}' for k, v in sorted(counts.items())))
    best = max(ok, key=lambda i: busy[i:i + n].mean()) if want == 'floor' else ok[0]
    ss = best / FPS
    print(f'start {ss:.1f}  crop_x {crop_x(src, ss, secs, want)}  '
          f'busy {busy[best:best + n].mean():.0f}  '
          f'of {len(fs) / FPS:.0f}s, {kind.count(want) / FPS:.0f}s of it {want}')


main()
