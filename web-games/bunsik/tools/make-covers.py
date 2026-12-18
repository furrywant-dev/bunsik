"""Turn the three raw cover paintings into the three covers CrazyGames asks for.

The paintings arrive with a flat band of colour across the top where the title
goes, and a hard horizontal line where that band meets the picture. The line
reads as two images stacked, which is the one thing the portal's cover rules
forbid outright, so the band is faded into the picture before anything else.
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFont

# Run from the game directory:  python3 -I tools/make-covers.py store
#
# Black Han Sans is not in the repository: fetch it once with
#   curl -o /tmp/BlackHanSans.ttf \
#     https://fonts.gstatic.com/s/blackhansans/v24/ea8Aad44WunzF9a-dL6toA8r8nqV.ttf
SRC = 'store/source/'
KO = '/tmp/BlackHanSans.ttf'
EN = '/usr/share/fonts/opentype/inter/InterDisplay-Black.otf'

CREAM = (255, 248, 236)
DARK = (122, 36, 24)
SHADOW = (90, 26, 16)


def seam(img):
    """The last row of the flat title band, or None when there is no band."""
    a = np.asarray(img.convert('RGB')).astype(float)
    sd = a.std(axis=1).mean(axis=1)
    top = int(len(sd) * 0.45)
    flat = [i for i in range(top) if sd[i] < 12]
    return max(flat) if flat else None


def feather(img, y, depth):
    """Fade the band's colour down over the picture so the join stops showing."""
    a = np.asarray(img.convert('RGB')).astype(float)
    h, w, _ = a.shape
    band = a[max(0, y - 6):y + 1].mean(axis=(0, 1))
    lo, hi = max(0, y - depth // 3), min(h, y + depth)
    span = hi - lo
    t = np.linspace(0.0, 1.0, span)
    alpha = (1 - t) ** 2            # 1 at the top of the ramp, 0 at the bottom
    alpha = alpha[:, None, None]
    a[lo:hi] = a[lo:hi] * (1 - alpha) + band[None, None, :] * alpha
    return Image.fromarray(a.clip(0, 255).astype('uint8'))


def fit(draw, s, path, size, room):
    f = ImageFont.truetype(path, size)
    while size > 8 and draw.textlength(s, font=f) > room:
        size -= 2
        f = ImageFont.truetype(path, size)
    return f


def title(img, band, lines, path, pad=0.86):
    """Stack the title's parts inside the band, centred, biggest part in the middle."""
    d = ImageDraw.Draw(img)
    w = img.width
    room = w * pad
    fonts, heights = [], []
    for text, share in lines:
        size = max(10, int(band * share))
        f = fit(d, text, path, size, room)
        fonts.append(f)
        b = f.getbbox(text)
        heights.append(b[3] - b[1])
    gap = int(band * 0.045)
    total = sum(heights) + gap * (len(lines) - 1)
    y = (band - total) / 2
    for (text, _), f, hgt in zip(lines, fonts, heights):
        b = f.getbbox(text)
        x = (w - (b[2] - b[0])) / 2 - b[0]
        top = y - b[1]
        stroke = max(3, int(f.size * 0.09))
        d.text((x, top + f.size * 0.07), text, font=f, fill=SHADOW,
               stroke_width=stroke, stroke_fill=SHADOW)
        d.text((x, top), text, font=f, fill=CREAM,
               stroke_width=stroke, stroke_fill=DARK)
        y += hgt + gap
    return img


def build(name, size, lines, path, band_share):
    img = Image.open(SRC + name).convert('RGB')
    y = seam(img)
    if y is not None and y > img.height * 0.08:
        img = feather(img, y, int(img.height * 0.11))
    img = img.resize(size, Image.LANCZOS)
    band = int(size[1] * band_share)
    return title(img, band, lines, path)


JOBS = {
    'landscape': ('raw-landscape.webp', (1920, 1080), 0.30),
    'portrait': ('raw-portrait.webp', (800, 1200), 0.235),
    'square': ('raw-square.webp', (800, 800), 0.185),
}

TEXT = {
    'ko': {
        'landscape': [('다 쳐내줄게!', 0.20), ('식당마스터', 0.40), ('- 분식 -', 0.16)],
        'portrait': [('다 쳐내줄게!', 0.20), ('식당마스터', 0.40), ('- 분식 -', 0.16)],
        'square': [('다 쳐내줄게!', 0.18), ('식당마스터', 0.36), ('- 분식 -', 0.15)],
        'font': KO,
    },
    'en': {
        'landscape': [('BRING ’EM ALL ON!', 0.17), ('DINER MASTER', 0.36), ('— TTEOKBOKKI —', 0.14)],
        'portrait': [('BRING ’EM ALL ON!', 0.17), ('DINER MASTER', 0.36), ('— TTEOKBOKKI —', 0.14)],
        'square': [('BRING ’EM ALL ON!', 0.15), ('DINER MASTER', 0.32), ('— TTEOKBOKKI —', 0.13)],
        'font': EN,
    },
}

if __name__ == '__main__':
    import sys
    out = sys.argv[1] if len(sys.argv) > 1 else '.'
    for lang, spec in TEXT.items():
        for key, (src, size, share) in JOBS.items():
            img = build(src, size, spec[key], spec['font'], share)
            p = f'{out}/cover-{key}-{lang}.png'
            img.save(p)
            print(p, img.size)
