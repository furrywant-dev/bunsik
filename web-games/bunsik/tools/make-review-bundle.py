"""Pack the whole game into one file, so a reviewer can read all of it at once.

Run from the game directory:  python3 -I tools/make-review-bundle.py out.md
"""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# In reading order: what the thing is, then the loop, then the rules, then
# what is drawn, then everything around it.
ORDER = [
    'index.html',
    'src/main.js',
    'src/input.js',
    'src/save.js',
    'src/sdk.js',
    'src/audio.js',
    'src/i18n.js',
    'src/sim/layout.js',
    'src/sim/day.js',
    'src/sim/customer.js',
    'src/sim/kitchen.js',
    'src/sim/economy.js',
    'src/sim/progress.js',
    'src/sim/helper.js',
    'src/sim/coach.js',
    'src/sim/cues.js',
    'src/data/menu.js',
    'src/data/customers.js',
    'src/data/shops.js',
    'src/data/operations.js',
    'src/data/upgrades.js',
    'src/data/looks.js',
    'src/data/sprites.js',
    'src/render/draw.js',
    'src/render/atlas.js',
    'src/render/character.js',
    'src/render/shop.js',
    'src/render/party.js',
    'src/render/start.js',
    'src/render/settlement.js',
    'src/render/pause.js',
    'src/render/rotate.js',
    'src/render/adwait.js',
    'test/loop-test.mjs',
]

LANG = {'.js': 'javascript', '.mjs': 'javascript', '.html': 'html', '.css': 'css'}


def tree():
    lines = []
    for base, dirs, files in os.walk(ROOT):
        dirs[:] = sorted(d for d in dirs if d not in ('.git', 'node_modules', 'store'))
        rel = os.path.relpath(base, ROOT)
        depth = 0 if rel == '.' else rel.count(os.sep) + 1
        if rel != '.':
            lines.append('  ' * (depth - 1) + os.path.basename(base) + '/')
        for f in sorted(files):
            if f.startswith('.'):
                continue
            size = os.path.getsize(os.path.join(base, f))
            lines.append('  ' * depth + f'{f}  ({size:,} bytes)')
    return '\n'.join(lines)


def main(out):
    parts = [open(os.path.join(ROOT, 'tools', 'review-header.md'), encoding='utf-8').read()]
    parts.append('\n\n## Every file in the project\n\n```\n' + tree() + '\n```\n')
    parts.append('\n\n# The source, in reading order\n')
    seen = set()
    for rel in ORDER:
        path = os.path.join(ROOT, rel)
        if not os.path.exists(path):
            parts.append(f'\n## {rel}\n\n(missing)\n')
            continue
        seen.add(rel)
        lang = LANG.get(os.path.splitext(rel)[1], '')
        body = open(path, encoding='utf-8').read()
        parts.append(f'\n## {rel}\n\n```{lang}\n{body}\n```\n')
    # Anything the list forgot, so the bundle is never quietly short.
    for base, dirs, files in os.walk(os.path.join(ROOT, 'src')):
        for f in sorted(files):
            rel = os.path.relpath(os.path.join(base, f), ROOT)
            if rel in seen or not f.endswith('.js'):
                continue
            body = open(os.path.join(base, f), encoding='utf-8').read()
            parts.append(f'\n## {rel}\n\n```javascript\n{body}\n```\n')
    text = ''.join(parts)
    open(out, 'w', encoding='utf-8').write(text)
    print(out, f'{len(text):,} characters', f'{text.count(chr(10)):,} lines')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'review-bundle.md')
