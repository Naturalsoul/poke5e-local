"""Renders the Poké Ball of the PC's party tray, seen from straight above with its button facing up.

A small ray caster: a sphere with a sunken band through the button, glossy plastic halves, a rubber band and a
domed button in its ring, lit by a key light from the top left and a softbox reflected in the varnish. Rendered at
four times the size and scaled down, so the edge is smooth.

    python tools/render-pc-ball.py
"""
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "ui" / "pc-ball.webp"
SIZE = 160
SUPER = 4

RED = np.array([0.72, 0.035, 0.03])
WHITE = np.array([0.90, 0.89, 0.86])
BLACK = np.array([0.035, 0.035, 0.04])
BUTTON = np.array([0.95, 0.95, 0.93])

BAND = 0.075        # half the band's width, on the sphere
LIP = 0.025         # the bevel where each half meets the band
RING = 0.30         # the black ring around the button
COLLAR = 0.235      # the pale collar inside it
GAP = 0.175         # the dark seam between collar and button
DOME = 0.16         # the button itself


def normalize(v):
    return v / np.linalg.norm(v, axis=-1, keepdims=True)


def smooth(edge0, edge1, x):
    t = np.clip((x - edge0) / (edge1 - edge0), 0, 1)
    return t * t * (3 - 2 * t)


def render():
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
    collar = (radial >= GAP) & (radial < COLLAR)
    normal = np.where(collar[..., None], np.array([x * 0.15, y * 0.15, np.ones_like(x)]).transpose(1, 2, 0), normal)
    normal = normalize(normal)

    band = (ay < BAND) & (radial >= COLLAR)
    ring = (radial >= COLLAR) & (radial < RING)
    seam = (radial >= DOME) & (radial < GAP)
    black = band | ring | seam

    base = np.where((y < 0)[..., None], RED, WHITE)
    base = np.where(black[..., None], BLACK, base)
    base = np.where(collar[..., None], WHITE * 0.95, base)
    base = np.where(dome[..., None], BUTTON, base)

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

    # The plastic is a little translucent: light glows through the red where it is thin.
    color = color + np.where((y < 0) & ~black & ~collar & ~dome, 1, 0)[..., None] * RED * 0.06 * (1 - ndotv)[..., None]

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
    render().save(OUT, "WEBP", lossless=True, quality=100, method=6)
    print(OUT, OUT.stat().st_size, "bytes")
