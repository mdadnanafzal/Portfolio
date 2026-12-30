"""Turn a background-removed portrait into the particle point cloud.

Particles sit on an even hexagonal grid (like an LED screen); each one carries the
local brightness of the photo, which the shader turns into dot size and glow.

Usage:
  pip install opencv-python numpy rembg
  rembg i photo.png photo_cut.png            # remove background
  python scripts/portrait.py photo_cut.png src/assets/portraitData.js [preview.png]
"""
import sys, base64
import cv2
import numpy as np

N = 16000
rng = np.random.default_rng(7)

im = cv2.imread(sys.argv[1], cv2.IMREAD_UNCHANGED)  # BGRA
alpha = im[:, :, 3].astype(np.float32) / 255
ys, xs = np.where(alpha > 0.5)
top = ys.min()
# frame head + upper chest: the face should own the picture, not the suit
H = int((ys.max() - top) * 0.80)
x0, x1 = xs.min(), xs.max()
im = im[top:top + H, x0:x1 + 1]

S = 520 / H
img = cv2.resize(im, (int(im.shape[1] * S), 520), interpolation=cv2.INTER_AREA)
h, w = img.shape[:2]
a = img[:, :, 3].astype(np.float32) / 255
a = cv2.erode(a, np.ones((3, 3), np.uint8))
gray = cv2.cvtColor(img[:, :, :3], cv2.COLOR_BGR2GRAY)

# local contrast so eyes, glasses, smile and beard separate cleanly
g = cv2.createCLAHE(clipLimit=2.6, tileGridSize=(6, 6)).apply(gray).astype(np.float32) / 255
blur = cv2.GaussianBlur(g, (0, 0), 3)
g = np.clip(g + (g - blur) * 0.9, 0, 1)  # unsharp mask
inside = a > 0.5
lo, hi = np.percentile(g[inside], [3, 97])
g = np.clip((g - lo) / (hi - lo), 0, 1) ** 0.85

# keep the light suit from outshining the face; dissolve the bottom edge
t = np.linspace(0, 1, h)[:, None]
g *= np.clip(1.0 - np.clip((t - 0.55) / 0.45, 0, 1) * 0.55, 0, 1)
a *= np.clip((1 - t) / 0.16, 0, 1)
# narrow the shoulders so the portrait stays in its half of the screen
xr = np.abs(np.linspace(-1, 1, w))[None, :]
g *= np.clip((0.78 - xr) / 0.22, 0, 1) ** 0.7
a *= (xr < 0.78)

# hex grid spacing chosen so the masked area holds ~N points
area = float((a > 0.5).sum())
sp = np.sqrt(area * 2 / (np.sqrt(3) * N))
def grid(sp):
    out, r, y = [], 0, 0.0
    row_h = sp * np.sqrt(3) / 2
    while y < h:
        x = (sp / 2) if r % 2 else 0.0
        while x < w:
            jx, jy = x + rng.normal(0, sp * 0.08), y + rng.normal(0, sp * 0.08)
            ix, iy = int(min(w - 1, max(0, jx))), int(min(h - 1, max(0, jy)))
            if a[iy, ix] > 0.5:
                out.append((jx, jy, g[iy, ix]))
            x += sp
        y += row_h
        r += 1
    return out

for _ in range(30):
    pts = grid(sp)
    if N <= len(pts) <= N * 1.03:
        break
    sp *= np.sqrt(len(pts) / (N * 1.015))
pts = np.array(pts, np.float32)
if len(pts) > N:  # thin evenly at random, never by cutting rows
    pts = pts[np.sort(rng.choice(len(pts), N, replace=False))]
# top up with faint duplicates if the grid came out a little short
if len(pts) < N:
    extra = pts[rng.integers(0, len(pts), N - len(pts))].copy()
    extra[:, 2] *= 0.3
    pts = np.vstack([pts, extra])

px, py, lum = pts[:, 0], pts[:, 1], pts[:, 2]
scale = 5.2 / h
X = (px - w / 2) * scale
Y = -(py - h * 0.45) * scale
Z = (lum - 0.5) * 0.28 + rng.normal(0, 0.01, N)
out = np.stack([X, Y, Z, lum], 1).astype(np.float32)
rng.shuffle(out)  # phones take the first 7,000; keep them evenly spread

open(sys.argv[2], 'w').write(
    '// %d points sampled from the profile photo: x, y, z, luminance (Float32, base64)\n'
    'export default "%s"\n' % (N, base64.b64encode(out.tobytes()).decode()))
print('wrote', sys.argv[2], out.shape, 'spacing px', round(sp, 2))

if len(sys.argv) > 3:
    # rough stand-in for the shader: additive soft dots, size and glow by luminance
    P = 900
    canvas = np.zeros((P, P, 3), np.float32)
    deep = np.array([0.62, 0.27, 0.20]); warm = np.array([0.68, 0.86, 1.0])  # BGR
    for x, y, l in zip(X, Y, lum):
        cx, cy = int((x + 3) / 6 * P), int((-y + 3) / 6 * P)
        rad = 1.2 + 2.2 * l
        col = deep + (warm - deep) * min(1, max(0, (l - 0.05) / 0.9))
        al = 0.22 + 1.1 * l * l
        cv2.circle(canvas, (cx, cy), int(round(rad)), (col * al * 0.9).tolist(), -1, cv2.LINE_AA)
    cv2.imwrite(sys.argv[3], np.clip(canvas * 255, 0, 255).astype(np.uint8))
