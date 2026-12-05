"""Renders the Poké Balls of the PC's party tray, each seen from straight above with its button facing up.

A small ray caster: a sphere with a sunken band through the button, glossy plastic halves, a rubber band and a
domed button in its collar, lit by a key light from the top left and a softbox reflected in the varnish. Rendered at
four times the size and scaled down, so the edge is smooth. Each ball is its colours and the pattern painted on its
shell, one file per ball in assets/ui/pc-balls/, named by the item's id.

    python tools/render-pc-ball.py
"""
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "assets" / "ui" / "pc-balls"
SIZE = 160
SUPER = 4

BAND = 0.075        # half the band's width, on the sphere
LIP = 0.025         # the bevel where each half meets the band
RING = 0.30         # the dark ring around the button
COLLAR = 0.235      # the pale collar inside it
GAP = 0.175         # the dark seam between collar and button
DOME = 0.16         # the button itself


def rgb(hex_code):
    """A colour as the renderer works in it: linear light, from sRGB hex."""
    return (np.array([int(hex_code[i:i + 2], 16) for i in (1, 3, 5)]) / 255) ** 2.2


def disc(x, y, cx, cy, r):
    return (x - cx) ** 2 + (y - cy) ** 2 < r * r


def heart(x, y, cx, cy, size):
    u, v = (x - cx) / size, -(y - cy) / size
    return (u * u + v * v - 1) ** 3 - u * u * v ** 3 < 0


def two_tone(top, bottom="#f2f0ea"):
    return lambda x, y: [(y < 0, top), (y >= 0, bottom)]


def stripes(top, stripe, inner, outer, bottom="#f2f0ea", reach=-0.12):
    """Two stripes running from the band up over the top, at `inner`..`outer` from the middle."""
    return lambda x, y: [(y < 0, top), (y >= 0, bottom), ((y < reach) & (np.abs(x) > inner) & (np.abs(x) < outer), stripe)]


def rings(top, ring, bottom="#f2f0ea", count=26):
    return lambda x, y: [(y < 0, top), (y >= 0, bottom), ((y < 0) & (np.sin(np.hypot(x, y + 1.05) * count) > 0.55), ring)]


WHITE = "#f2f0ea"

# What each ball is painted with: (mask, colour) layers over the shell, then the band, its ring and the collar.
BALLS = {
    "poke-ball": dict(shell=two_tone("#dc2f26")),
    "great-ball": dict(shell=lambda x, y: [(y < 0, "#2c62c8"), (y >= 0, WHITE),
                                           ((y < -0.14) & (np.abs(x) > 0.4), "#e0372d")]),
    "ultra-ball": dict(shell=stripes("#26262a", "#f2c230", 0.2, 0.4)),
    "master-ball": dict(shell=lambda x, y: [(y < 0, "#7b3ea6"), (y >= 0, WHITE),
                                            (disc(x, y, -0.52, -0.5, 0.17) | disc(x, y, 0.52, -0.5, 0.17), "#ea5aa4")]),
    "premier-ball": dict(shell=two_tone(WHITE), band="#d0362c", ring="#d0362c"),
    "dive-ball": dict(shell=lambda x, y: [(y < 0, "#2d6fd1"), (y >= 0, WHITE),
                                          ((y < 0) & (np.sin(y * 20 + np.sin(x * 7) * 1.4) > 0.5), "#86d8f6")]),
    "dream-ball": dict(shell=lambda x, y: [(y < 0, "#f07cb8"), (y >= 0, "#f7d6e8"),
                                           ((y < 0) & (np.sin(x * 9) * np.sin(y * 9) > 0.35), "#9150c8")]),
    "dusk-ball": dict(shell=lambda x, y: [(y < 0, "#2f8c3a"), (y >= 0, "#1c1c1e"),
                                          ((y < 0) & (np.abs(x) > 0.36), "#1c1c1e"),
                                          ((y < -0.1) & (np.abs(np.abs(x) - 0.33) < 0.035), "#f08a24")]),
    "fast-ball": dict(shell=lambda x, y: [(y < 0, WHITE), (y >= 0, WHITE),
                                          ((y < -0.18) & (np.abs(x) > 0.3), "#dc2f26"), (y < -0.78, "#f2c230")]),
    "friend-ball": dict(shell=stripes("#3fa04c", "#dc2f26", 0.24, 0.36)),
    "heal-ball": dict(shell=two_tone("#f28fba"), band="#e2669c", ring="#e2669c"),
    "heavy-ball": dict(shell=lambda x, y: [(y < 0, "#6d757d"), (y >= 0, "#b9bec4"),
                                           ((y < 0) & (np.abs(y + 0.5) < 0.09), "#2f60aa"),
                                           ((y < 0) & (np.abs(y + 0.5) < 0.09) & (np.abs(x) > 0.55), "#f2c230")]),
    "level-ball": dict(shell=lambda x, y: [(y < 0, "#dc2f26"), (y >= 0, WHITE),
                                           ((y < 0) & (np.abs(x) < 0.2), "#26262a"),
                                           ((y < -0.1) & (np.abs(np.abs(x) - 0.25) < 0.05), "#f2c230")]),
    "love-ball": dict(shell=lambda x, y: [(y < 0, "#f27aa8"), (y >= 0, WHITE), (heart(x, y, 0, -0.62, 0.17), "#d8243f")]),
    "lure-ball": dict(shell=lambda x, y: [(y < 0, "#2c62c8"), (y >= 0, WHITE),
                                          ((y < -0.12) & (np.abs(x) > 0.48), "#e0372d"), (y < -0.82, "#f2c230")]),
    "luxury-ball": dict(shell=lambda x, y: [(y < 0, "#1e1e20"), (y >= 0, "#1e1e20"),
                                            (np.abs(y + 0.56) < 0.05, "#d9a72b"), (np.abs(y + 0.42) < 0.035, "#c8302a")],
                        band="#d9a72b", collar="#e7c463"),
    "moon-ball": dict(shell=lambda x, y: [(y < 0, "#3b6e87"), (y >= 0, WHITE),
                                          ((disc(x, y, -0.48, -0.52, 0.14) & ~disc(x, y, -0.42, -0.56, 0.12))
                                           | (disc(x, y, 0.48, -0.52, 0.14) & ~disc(x, y, 0.54, -0.56, 0.12))
                                           | disc(x, y, 0, -0.8, 0.09), "#f5d75a")]),
    "nest-ball": dict(shell=rings("#5ea338", "#c6d84a")),
    "net-ball": dict(shell=lambda x, y: [(y < 0, "#2ea7b6"), (y >= 0, WHITE),
                                         ((y < 0) & ((np.abs(np.sin(x * 15)) < 0.2) | (np.abs(np.sin(y * 15)) < 0.2)), "#1c1c1e")]),
    "quick-ball": dict(shell=lambda x, y: [(y < 0, "#2a80da"), (y >= 0, WHITE),
                                           ((y < -0.1) & (np.abs(np.abs(x) - 0.36) < 0.06), "#f2c230"),
                                           ((y < 0) & (np.abs(y + 0.62) < 0.06), "#f2c230")]),
    "repeat-ball": dict(shell=rings("#e2642a", "#f2c230", count=18)),
    "safari-ball": dict(shell=lambda x, y: [(y < 0, "#5f8f3a"), (y >= 0, "#e3d6a4"),
                                            ((y < 0) & (np.sin(x * 11 + 1) + np.sin(y * 13 + x * 5) > 0.9), "#3c6528"),
                                            ((y < 0) & (np.sin(x * 7 - 2) * np.sin(y * 9 + 1) > 0.55), "#8fb158")]),
    "sport-ball": dict(shell=lambda x, y: [(y < 0, "#f0a22a"), (y >= 0, WHITE),
                                           ((y < -0.1) & (np.abs(np.abs(x) - 0.3) < 0.04), "#6b3b1e"),
                                           ((y < 0) & (np.abs(y + 0.55) < 0.04), "#6b3b1e")]),
    "timer-ball": dict(shell=lambda x, y: [(y < 0, WHITE), (y >= 0, WHITE),
                                           ((y < -0.1) & (np.abs(x) < 0.07), "#dc2f26"),
                                           ((y < 0) & (np.abs(y + 0.55) < 0.07), "#dc2f26"),
                                           (y < -0.86, "#26262a")]),
}


def normalize(v):
    return v / np.linalg.norm(v, axis=-1, keepdims=True)


def smooth(edge0, edge1, x):
    t = np.clip((x - edge0) / (edge1 - edge0), 0, 1)
    return t * t * (3 - 2 * t)


def render(shell, band="#18181b", ring=None, collar="#e8e6df"):
    n = SIZE * SUPER
    coords = (np.arange(n) + 0.5) / n * 2 - 1
    x, y = np.meshgrid(coords, coords)
    r2 = x * x + y * y
    inside = r2 < 1
    z = np.sqrt(np.clip(1 - r2, 0, 1))
    normal = np.stack([x, y, z], axis=-1)
    radial = np.sqrt(r2)

    # The halves bevel down into the band: tilt the normal toward the band near its edges.
    ay = np.abs(y)
    lip = smooth(BAND + LIP, BAND, ay) * (ay > BAND)
    tilt = -np.sign(y) * lip * 0.9
    normal = normal + np.stack([np.zeros_like(x), tilt, np.zeros_like(x)], axis=-1)

    # The button is a lower dome rising from its collar: steeper than the sphere at its edge.
    dome = radial < DOME
    dz = np.sqrt(np.clip(1 - (radial / DOME) ** 2, 0, 1))
    dome_normal = np.stack([x / DOME * 0.55, y / DOME * 0.55, dz + 0.45], axis=-1)
    normal = np.where(dome[..., None], dome_normal, normal)
    # The collar is a flat washer, facing the eye.
    collar_mask = (radial >= GAP) & (radial < COLLAR)
    normal = np.where(collar_mask[..., None], np.array([x * 0.15, y * 0.15, np.ones_like(x)]).transpose(1, 2, 0), normal)
    normal = normalize(normal)

    band_mask = (ay < BAND) & (radial >= COLLAR)
    ring_mask = (radial >= COLLAR) & (radial < RING)
    seam = (radial >= DOME) & (radial < GAP)
    black = band_mask | ring_mask | seam

    base = np.zeros(x.shape + (3,))
    for mask, colour in shell(x, y):
        base = np.where(mask[..., None], rgb(colour), base)
    base = np.where(band_mask[..., None], rgb(band), base)
    base = np.where(ring_mask[..., None], rgb(ring or band), base)
    base = np.where(seam[..., None], rgb("#18181b"), base)
    base = np.where(collar_mask[..., None], rgb(collar), base)
    base = np.where(dome[..., None], rgb("#f4f4f1"), base)

    view = np.array([0.0, 0.0, 1.0])
    key = normalize(np.array([-0.55, -0.65, 0.75]))
    fill = normalize(np.array([0.7, 0.5, 0.5]))
    ndotv = np.clip(normal[..., 2], 0, 1)

    diffuse = np.clip(normal @ key, 0, 1) * 0.95 + np.clip(normal @ fill, 0, 1) * 0.12
    ambient = 0.08 + 0.10 * normal[..., 2]

    # Shade where surfaces meet: in the band's groove, around the ring, in the seam.
    occlusion = np.ones_like(x)
    occlusion *= 1 - 0.55 * smooth(BAND * 0.6, 0, np.abs(ay - BAND)) * (radial >= RING)
    occlusion *= 1 - 0.35 * smooth(0.03, 0, np.abs(radial - RING))
    occlusion *= 1 - 0.5 * seam
    occlusion *= 1 - 0.25 * smooth(0.25, 1.0, radial) * (1 - z)

    color = base * (diffuse + ambient)[..., None] * occlusion[..., None]

    # Varnish: a sharp key highlight and the softbox it hangs beside, stronger at grazing angles.
    half = normalize(key + view)
    gloss = np.where(black, 18, 160)
    shine = np.where(black, 0.12, 1.0)
    specular = np.clip(normal @ half, 0, 1) ** gloss * shine + np.clip(normal @ half, 0, 1) ** 12 * np.where(black, 0.03, 0.10)
    reflect = 2 * ndotv[..., None] * normal - view
    softbox = smooth(0.72, 0.9, reflect @ normalize(np.array([-0.6, -0.7, 0.4])))
    fresnel = 0.04 + 0.96 * (1 - ndotv) ** 5
    env = softbox * (0.10 + 0.9 * fresnel) * np.where(black, 0.2, 0.45)
    rim = fresnel * 0.08
    color = color + (specular + env + rim)[..., None]

    # The plastic is a little translucent: light glows through the shell where it is thin.
    color = color + np.where(~black & ~collar_mask & ~dome, 1, 0)[..., None] * base * 0.08 * (1 - ndotv)[..., None]

    color = np.clip(color, 0, 1) ** (1 / 2.2)
    alpha = inside.astype(float)
    rgba = np.dstack([color * alpha[..., None], alpha])
    image = Image.fromarray((rgba * 255).round().astype(np.uint8), "RGBA")
    image = image.resize((SIZE, SIZE), Image.LANCZOS)
    # Undo the premultiplication now the edge is averaged.
    data = np.asarray(image).astype(float)
    a = data[..., 3:4] / 255
    data[..., :3] = np.where(a > 0, data[..., :3] / np.maximum(a, 1e-6), 0)
    return Image.fromarray(np.clip(data, 0, 255).round().astype(np.uint8), "RGBA")


if __name__ == "__main__":
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for name, spec in BALLS.items():
        out = OUT_DIR / f"{name}.webp"
        render(**spec).save(out, "WEBP", lossless=True, quality=100, method=6)
        print(out.name, out.stat().st_size, "bytes")
