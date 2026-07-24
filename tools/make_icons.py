#!/usr/bin/env python3
"""Generate EasyMFA extension icons (16/48/128) with no dependencies.

Draws a dark rounded square with three amber "code dots" over an input
underline — the code-pill motif used across the toast, popup, and demo page.
"""
import struct
import zlib
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "icons"
SS = 4  # supersampling factor

INK_TOP = (26, 34, 51)      # #1A2233
INK_BOTTOM = (11, 15, 25)   # #0B0F19
AMBER = (255, 201, 77)      # #FFC94D
BAR = (232, 236, 244)       # #E8ECF4


def rounded_rect_sdf(x, y, cx, cy, hw, hh, r):
    dx = abs(x - cx) - (hw - r)
    dy = abs(y - cy) - (hh - r)
    ax, ay = max(dx, 0.0), max(dy, 0.0)
    outside = (ax * ax + ay * ay) ** 0.5
    inside = min(max(dx, dy), 0.0)
    return outside + inside - r


def circle_sdf(x, y, cx, cy, r):
    return ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5 - r


def coverage(sdf):
    # ~1px anti-aliasing band in supersampled space
    if sdf <= -0.5:
        return 1.0
    if sdf >= 0.5:
        return 0.0
    return 0.5 - sdf


def render(size):
    s = size * SS
    px = bytearray(s * s * 4)
    cx = cy = s / 2.0
    body_r = s * 0.225
    dot_r = s * 0.095
    dot_gap = s * 0.26
    dot_y = s * 0.435
    bar_hw, bar_hh = s * 0.26, s * 0.0375
    bar_y = s * 0.675

    for y in range(s):
        t = y / (s - 1)
        bg = tuple(INK_TOP[i] + (INK_BOTTOM[i] - INK_TOP[i]) * t for i in range(3))
        for x in range(s):
            a = coverage(rounded_rect_sdf(x + 0.5, y + 0.5, cx, cy, s / 2, s / 2, body_r))
            if a <= 0.0:
                continue
            r, g, b = bg
            for dx in (-dot_gap, 0.0, dot_gap):
                da = coverage(circle_sdf(x + 0.5, y + 0.5, cx + dx, dot_y, dot_r))
                if da > 0.0:
                    r = r + (AMBER[0] - r) * da
                    g = g + (AMBER[1] - g) * da
                    b = b + (AMBER[2] - b) * da
            ba = coverage(rounded_rect_sdf(x + 0.5, y + 0.5, cx, bar_y, bar_hw, bar_hh, bar_hh)) * 0.85
            if ba > 0.0:
                r = r + (BAR[0] - r) * ba
                g = g + (BAR[1] - g) * ba
                b = b + (BAR[2] - b) * ba
            i = (y * s + x) * 4
            px[i], px[i + 1], px[i + 2], px[i + 3] = int(r), int(g), int(b), int(a * 255)

    # box-filter downsample
    out = bytearray(size * size * 4)
    n = SS * SS
    for y in range(size):
        for x in range(size):
            acc = [0, 0, 0, 0]
            for sy in range(SS):
                for sx in range(SS):
                    i = ((y * SS + sy) * s + (x * SS + sx)) * 4
                    for c in range(4):
                        acc[c] += px[i + c]
            i = (y * size + x) * 4
            for c in range(4):
                out[i + c] = acc[c] // n
    return bytes(out)


def write_png(path, size, rgba):
    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(
            ">I", zlib.crc32(tag + data) & 0xFFFFFFFF
        )

    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    raw = b"".join(
        b"\x00" + rgba[y * size * 4 : (y + 1) * size * 4] for y in range(size)
    )
    path.write_bytes(
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", zlib.compress(raw, 9))
        + chunk(b"IEND", b"")
    )


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    for size in (16, 48, 128):
        write_png(OUT / f"icon{size}.png", size, render(size))
        print(f"icons/icon{size}.png")
