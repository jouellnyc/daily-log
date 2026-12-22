#!/usr/bin/env python3
"""
Draws the app icons (a rust check mark on the dark background) into daily-log/icons/.
Pure standard library; run it again if you change the colours.
"""
import math
import os
import struct
import zlib

BG = (0x14, 0x16, 0x1a)
FG = (0xc9, 0x74, 0x3a)


def seg_dist(px, py, ax, ay, bx, by):
    dx, dy = bx - ax, by - ay
    t = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
    return math.hypot(px - (ax + t * dx), py - (ay + t * dy))


def render(size, mark_scale):
    """RGB rows. mark_scale < 1 shrinks the mark (maskable icons need a safe zone)."""
    s = size
    pts = [(0.27, 0.53), (0.43, 0.69), (0.75, 0.33)]
    c = 0.5
    pts = [(c + (x - c) * mark_scale, c + (y - c) * mark_scale) for x, y in pts]
    half = 0.065 * mark_scale * s          # half stroke width in pixels
    rows = []
    for y in range(s):
        row = bytearray()
        for x in range(s):
            d = min(seg_dist(x + .5, y + .5, pts[i][0] * s, pts[i][1] * s, pts[i + 1][0] * s, pts[i + 1][1] * s)
                    for i in range(2))
            cov = max(0.0, min(1.0, half + 0.5 - d))     # 1px anti-aliased edge
            row += bytes(round(BG[k] + (FG[k] - BG[k]) * cov) for k in range(3))
        rows.append(bytes(row))
    return rows


def write_png(path, rows, size):
    raw = b''.join(b'\x00' + r for r in rows)

    def chunk(tag, data):
        body = tag + data
        return struct.pack('>I', len(data)) + body + struct.pack('>I', zlib.crc32(body) & 0xffffffff)

    png = (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0))
           + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b''))
    with open(path, 'wb') as f:
        f.write(png)


if __name__ == '__main__':
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'daily-log', 'icons')
    os.makedirs(out, exist_ok=True)
    for name, size, scale in (('icon-192.png', 192, 1.0), ('icon-512.png', 512, 1.0), ('icon-maskable-512.png', 512, 0.72)):
        write_png(os.path.join(out, name), render(size, scale), size)
        print('wrote', name)
