"""Draws the app's own digits (fonts/cifras-*.ttf). They sit on the same 5x7 grid as Pixelify Sans,
whose 2, 5 and S are hard to tell apart in dates. Original drawings, no other font is read.
Run from the project folder:  python dev/make-digits.py"""
import struct

G = {
 '0': '.###. #...# #...# #...# #...# #...# .###.', '1': '..#.. .##.. ..#.. ..#.. ..#.. ..#.. .###.',
 '2': '.###. #...# ....# ...#. ..#.. .#... #####', '3': '.###. #...# ....# ..##. ....# #...# .###.',
 '4': '...#. ..##. .#.#. #..#. ##### ...#. ...#.', '5': '##### #.... ####. ....# ....# #...# .###.',
 '6': '.###. #.... #.... ####. #...# #...# .###.', '7': '##### ....# ...#. ...#. ..#.. ..#.. ..#..',
 '8': '.###. #...# #...# .###. #...# #...# .###.', '9': '.###. #...# #...# .#### ....# ....# .###.',
}
STEP = 91

def rects(rows):
    """Horizontal and vertical runs, so strokes have no seams."""
    out, used = [], set()
    for y, r in enumerate(rows):
        x = 0
        while x < 5:
            if r[x] == '#':
                e = x
                while e + 1 < 5 and r[e + 1] == '#': e += 1
                if e > x: out.append((x, y, e, y)); used.update((i, y) for i in range(x, e + 1))
                x = e
            x += 1
    for x in range(5):
        y = 0
        while y < 7:
            if rows[y][x] == '#':
                e = y
                while e + 1 < 7 and rows[e + 1][x] == '#': e += 1
                if e > y or (x, y) not in used: out.append((x, y, x, e))
                y = e
            y += 1
    return out

def glyph(rects_, w, hgt, left):
    pts, ends = [], []
    for x0, y0, x1, y1 in rects_:
        a, b = left + x0 * STEP, left + x1 * STEP + w
        top, bot = (7 - y0) * STEP - 10 + (hgt - STEP) // 2, (6 - y1) * STEP - 10
        pts += [(a, bot), (a, top), (b, top), (b, bot)]; ends.append(len(pts) - 1)
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    box = (min(xs), min(ys), max(xs), max(ys))
    d = struct.pack('>hhhhh', len(ends), *box) + b''.join(struct.pack('>H', e) for e in ends) + struct.pack('>H', 0) + b'\x41' + b'\x01' * (len(pts) - 1)
    for v in (xs, ys):
        prev = 0
        for q in v: d += struct.pack('>h', q - prev); prev = q
    return d + b'\0' * (-len(d) % 4), box, len(pts), len(ends)

def font(path, weight, w, hgt, adv, left=60):
    data, loca, boxes, mp, mc = b'\0' * 0, [0, 0], [(0, 0, 0, 0)], 0, 0     # glyph 0 is empty
    for ch in '0123456789':
        g, box, np_, nc = glyph(rects(G[ch].split()), w, hgt, left)
        data += g; loca.append(len(data)); boxes.append(box); mp, mc = max(mp, np_), max(mc, nc)
    n = 11
    xmin, ymin, xmax, ymax = (f(b[i] for b in boxes[1:]) for i, f in enumerate((min, min, max, max)))
    asc, desc = 900, -200
    style = b'Bold' if weight > 500 else b'Regular'
    names = [(1, b'Andanzas Cifras'), (2, style), (3, b'Andanzas Cifras ' + style), (4, b'Andanzas Cifras ' + style), (5, b'Version 1.0'), (6, b'AndanzasCifras-' + style)]
    st, rec = b'', b''
    for i, t in names:
        u = t.decode().encode('utf-16-be'); rec += struct.pack('>6H', 3, 1, 0x409, i, len(u), len(st)); st += u
    sub = struct.pack('>7H', 4, 32, 0, 4, 4, 1, 0) + struct.pack('>2H', 0x39, 0xFFFF) + struct.pack('>H', 0) + struct.pack('>2H', 0x30, 0xFFFF) + struct.pack('>2H', (1 - 0x30) & 0xFFFF, 1) + struct.pack('>2H', 0, 0)
    bold = weight > 500
    t = {
        b'OS/2': struct.pack('>HhHHH11h', 4, adv, weight, 5, 0, 650, 600, 0, 75, 650, 600, 0, 350, 50, 300, 0) + b'\0' * 10 + struct.pack('>4I', 1, 0, 0, 0) + b'ANDZ' + struct.pack('>3H3h2H2I2h3H', 0x20 if bold else 0x40, 0x30, 0x39, asc, desc, 0, asc, -desc, 1, 0, 450, 637, 0, 32, 1),
        b'cmap': struct.pack('>4HI', 0, 1, 3, 1, 12) + sub,
        b'glyf': data,
        b'head': struct.pack('>IIIIHHQQ4hHHhhh', 0x10000, 0x10000, 0, 0x5F0F3CF5, 3, 1000, 0, 0, xmin, ymin, xmax, ymax, 1 if bold else 0, 8, 2, 1, 0),
        b'hhea': struct.pack('>I3hH3h3h4hhH', 0x10000, asc, desc, 0, adv, 60, adv - xmax, xmax, 1, 0, 0, 0, 0, 0, 0, 0, n),
        b'hmtx': b''.join(struct.pack('>Hh', adv, b[0]) for b in boxes),
        b'loca': b''.join(struct.pack('>I', x) for x in loca),
        b'maxp': struct.pack('>I14H', 0x10000, n, mp, mc, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0),
        b'name': struct.pack('>3H', 0, len(names), 6 + 12 * len(names)) + rec + st,
        b'post': struct.pack('>IIhhIIIII', 0x30000, 0, -100, 50, 0, 0, 0, 0, 0),
    }
    cks = lambda b: sum(struct.unpack('>%dI' % ((len(b) + 3) // 4), b + b'\0' * (-len(b) % 4))) & 0xFFFFFFFF
    off = 12 + 16 * len(t); head = struct.pack('>I4H', 0x10000, len(t), 128, 3, len(t) * 16 - 128); body = b''; at = {}
    for k in sorted(t):
        at[k] = off + len(body); head += k + struct.pack('>3I', cks(t[k]), at[k], len(t[k])); body += t[k] + b'\0' * (-len(t[k]) % 4)
    out = bytearray(head + body)
    struct.pack_into('>I', out, at[b'head'] + 8, (0xB1B0AFBA - cks(bytes(out))) & 0xFFFFFFFF)
    open(path, 'wb').write(out); print(path, len(out))

font('fonts/cifras-400.ttf', 400, 100, 100, 586)
font('fonts/cifras-700.ttf', 700, 118, 108, 603, 62)
