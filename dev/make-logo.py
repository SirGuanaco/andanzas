"""Draws the logo, the walking A and the app icons, pixel by pixel.
Run from the project folder:  python dev/make-logo.py"""
from PIL import Image

DEEP = '#6E2A40'
INK, RED, RED2, RED3 = '#2A1F2D', '#E8574C', '#B93A44', '#FF8A73'
YEL, YEL2, YEL3, CREAM = '#FFD657', '#F2A63A', '#FFF0A8', '#FFF6E3'
ORA = '#E8853A'
BOOT, BOOT2, BOOT3, SOLE = '#5B7FD0', '#3F5CA8', '#7395E0', '#FFF6E3'
rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)

# The letter that walks. Its boots are drawn apart so they can take steps.
A = """
.....######.....
....########....
....########....
....########....
...####..####...
...####..####...
...####..####...
..############..
..############..
..############..
..####....####..
.####......####.
.####......####.""".split()
BOOT_ = """
.####..
.####..
.#####.
.######
#######""".split()
# Thick uprights, thin crossbars: the same recipe as the typeface.
L = {
 'n': '########. ######### ###...### ###...### ###...### ###...### ###...### ###...### ###...### ###...###'.split(),
 'd': '......### ......### ......### ......### .######## ######### ###...### ###...### ###...### ###...### ###...### ###...### ######### .########'.split(),
 'a': '.#######. ######### ......### ......### .######## ######### ###...### ###...### ######### .########'.split(),
 'z': '######### ######### .....#### ....####. ...####.. ..####... .####.... ####..... ######### #########'.split(),
 's': '.######## ######### ###...... ###...... ########. .######## ......### ......### ######### ########.'.split(),
}

class Art:
    def __init__(s, w, h): s.w, s.h, s.px = w, h, {}
    def put(s, x, y, c):
        if 0 <= x < s.w and 0 <= y < s.h: s.px[(x, y)] = c
    def stamp(s, rows, x, y, paint):
        for j, r in enumerate(rows):
            for i, ch in enumerate(r):
                if ch == '#': s.put(x + i, y + j, paint(i, j, rows))
    def outline(s, c=INK, eight=True):
        near = [(1, 0), (-1, 0), (0, 1), (0, -1)] + ([(1, 1), (1, -1), (-1, 1), (-1, -1)] if eight else [])
        for (x, y) in list(s.px):
            for dx, dy in near:
                if (x + dx, y + dy) not in s.px: s.put(x + dx, y + dy, c)
    def image(s):
        im = Image.new('RGBA', (s.w, s.h)); [im.putpixel(p, rgb(c)) for p, c in s.px.items()]; return im

at = lambda r, i, j: 0 <= j < len(r) and 0 <= i < len(r[j]) and r[j][i] == '#'
def twice(r):
    """Doubles a shape and cuts its corners (the old Scale2x rule), so it can be painted in fine pixels."""
    out = []
    for y in range(len(r)):
        top, bot = '', ''
        for x in range(len(r[0])):
            e, b, d, f, h = at(r, x, y), at(r, x, y - 1), at(r, x - 1, y), at(r, x + 1, y), at(r, x, y + 1)
            q = [d if d == b and b != f and d != h else e, f if b == f and b != d and f != h else e, d if d == h and d != b and h != f else e, f if h == f and d != h and b != f else e]
            t = ['#' if v else '.' for v in q]; top += t[0] + t[1]; bot += t[2] + t[3]
        out += [top, bot]
    return out
A, BOOT_, L = twice(A), twice(BOOT_), {k: twice(v) for k, v in L.items()}

def red(i, j, r):
    """Light from the top left: a bright edge above, a dark one below and to the right."""
    if not at(r, i, j - 1) or (not at(r, i, j - 2) and (i + j) % 2): return RED3
    if not at(r, i, j + 1) or not at(r, i + 1, j) or not at(r, i, j + 2): return RED2
    if not at(r, i + 2, j) and (i + j) % 2: return RED2
    return RED
def gold(i, j, r):
    k = j - (len(r) - 20)                                          # same bands for short and tall letters
    if not at(r, i, j - 1): return CREAM
    if not at(r, i, j - 2) or not at(r, i - 1, j) and k < 10: return YEL3
    if k < 9 or (k in (9, 10) and (i + j) % 2) or (k == 11 and (i + 2 * (j % 2)) % 4 == 0): return YEL
    if k < 16 or (k == 16 and (i + j) % 2): return YEL2
    return ORA
def boot(i, j, r):
    H = len(r)
    if j >= H - 2: return SOLE if j == H - 2 else '#D9C9B0'
    if j < 2: return '#8FB0F0' if j == 0 else BOOT3
    if not at(r, i + 1, j) or not at(r, i + 2, j) or (j == H - 3 and i % 2): return BOOT2
    if i in (4, 5) and j in (3, 5): return CREAM                   # laces
    return BOOT

# Four steps: (left foot dx, dy, right foot dx, dy, whole letter dy)
STEPS = [(0, 0, 0, 0, 0), (2, -4, -2, 0, -2), (0, 0, 0, 0, 0), (2, 0, -2, -4, -2)]
def walking_a(art, x, y, f=0):
    lx, ly, rx, ry, up = STEPS[f]
    art.stamp(BOOT_, x + lx, y + 24 + ly, boot); art.stamp(BOOT_, x + 20 + rx, y + 24 + ry, boot)
    art.stamp(A, x, y + up, red)

WORD, WAVE, W, H = 'ndanzas', [0, 0, -2, -3, -2, 0, 0], 176, 46
def wordmark(f=0):
    art = Art(W, H); x = 36
    for c, dy in zip(WORD, WAVE):
        r = L[c]; art.stamp(r, x, 35 - len(r) + dy, gold); x += 20
    front = dict(art.px)
    # A solid block under the letters, like a sign cut out of wood.
    for (px, py) in list(front):
        for k in range(1, 7):
            q = (px, py + k); under = any((px, y) in front for y in range(py + k, H))
            if q not in front and (q not in art.px or k < 3): art.put(*q, DEEP if under else RED if k == 1 else RED2 if k < 5 else DEEP)
    # Whatever the letters close in is in shadow too.
    out, todo = set(), [(0, 0)]
    while todo:
        q = todo.pop()
        if q in out or q in art.px or not (0 <= q[0] < W and 0 <= q[1] < H): continue
        out.add(q); todo += [(q[0] + 1, q[1]), (q[0] - 1, q[1]), (q[0], q[1] + 1), (q[0], q[1] - 1)]
    for y in range(H):
        for x in range(W):
            if (x, y) not in out: art.px.setdefault((x, y), DEEP)
    art.outline()
    a = Art(W, H); walking_a(a, 1, 6, f); a.outline(); art.px.update(a.px)
    return art.image()
def letter(f=0, w=44, h=44, x=3, y=6):
    a = Art(w, h); walking_a(a, x, y, f); a.outline(); return a.image()

# The icon: the A on a stop of the map, where three paths meet.
MAP, TUFT, EDGE, PATH, DASH = '#3C9C8E', '#2F8478', '#C9A86A', '#F3E2B8', '#E0C68C'
def icon(size, n=64):
    bg = Art(n, n); c, r = 32, 25
    ways = ((32, 32, -6, 17), (32, 32, 70, 14), (32, 32, 40, 72))
    def near(x, y, w):
        for x0, y0, x1, y1 in ways:
            t = max(0, min(1, ((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2)))
            if (x - x0 - t * (x1 - x0)) ** 2 + (y - y0 - t * (y1 - y0)) ** 2 < w * w: return True
        return (x - c) ** 2 + (y - c) ** 2 < (r + w - 6.5) ** 2
    for y in range(n):
        for x in range(n): bg.put(x, y, PATH if near(x, y, 6.5) else EDGE if near(x, y - 3, 6.5) else MAP)
    for x, y in ((4, 5), (16, 4), (45, 3), (57, 4), (3, 33), (6, 47), (14, 58), (24, 61), (56, 34), (59, 45), (53, 56), (4, 59), (60, 59), (30, 2)):
        if not near(x + 1, y, 8.5): [bg.put(x + dx, y + dy, TUFT) for dx, dy in ((0, 0), (1, 0), (2, 0), (1, -1))]
    for y in range(n):
        for x in range(n):
            d = ((x - 31.5) / 20) ** 2 + ((y - 49) / 4.2) ** 2
            if d < 1: bg.put(x, y, DASH)
    im = bg.image(); im.alpha_composite(letter(1), (n // 2 - 20, 9))
    return im.resize((size, size), Image.NEAREST)

def fab(n=33):
    a = Art(n, n); c = (n - 1) / 2
    inside = lambda x, y, r: (x - c) ** 2 + (y - c) ** 2 < r * r
    for y in range(n):
        for x in range(n):
            if inside(x, y, 16.6): a.put(x, y, INK)
            if inside(x, y, 15.5): a.put(x, y, RED2 if not inside(x, y + 3.6, 15.5) else RED3 if not inside(x, y - 1.6, 15.5) else RED)
    for k, col in ((1, RED2), (0, CREAM)):
        for x, y, w, h in ((14, 8, 5, 15), (9, 13, 15, 5)):
            for j in range(h):
                for i in range(w): a.put(x + i, y + j + k * 2, col)
    return a.image()

if __name__ == '__main__':
    fr = [wordmark(f) for f in range(4)]
    strip = Image.new('RGBA', (W, H * 4)); [strip.paste(im, (0, H * i)) for i, im in enumerate(fr)]; strip.save('icons/logo.png', optimize=True)
    wk = Image.new('RGBA', (44 * 4, 44)); [wk.paste(letter(f), (44 * f, 0)) for f in range(4)]; wk.save('icons/a.png', optimize=True)
    for n in (192, 512): icon(n).convert('RGB').save(f'icons/icon-{n}.png', optimize=True)
    fab().save('icons/fab.png', optimize=True)
