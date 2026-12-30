#!/usr/bin/env python3
# The ground of each world: a picture that fits onto itself on all sides (www/gr/g_<world>.webp) and a second one with which way it slopes, how wet it shines and where it glows (h_<world>.webp).
#   python3 tools/ground.py [flats|cryo|cinder]
import sys, os, numpy as np, cv2
from scipy.spatial import cKDTree
N = 1024; OUT = os.environ.get('OUT') or os.path.join(os.path.dirname(__file__), '../www/gr'); os.makedirs(OUT, exist_ok=True)
fy, fx = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N, indexing='ij'); F = np.hypot(fx, fy) + 1e-6
Y, X = np.mgrid[0:N, 0:N].astype(np.float32)
def noise(seed, lo, hi, p=1.6, sx=1., sy=1.):  # periodic by nature: made from waves that fit
    r = np.random.default_rng(seed); f = np.hypot(fx * sx, fy * sy) + 1e-6; a = np.where((f >= lo) & (f <= hi), f ** -p, 0); n = np.fft.ifft2(np.fft.fft2(r.standard_normal((N, N))) * a).real; return ((n - n.mean()) / n.std()).astype(np.float32)
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def cells(seed, n, warp=0, w1=None, w2=None):  # plates: distance to the nearest edge, which plate, distance to its middle
    r = np.random.default_rng(seed); k = int(np.sqrt(n)); g = (np.stack(np.meshgrid(np.arange(k), np.arange(k)), -1).reshape(-1, 2) + r.random((k * k, 2)) * .9) / k * N; P = np.concatenate([g + [i * N, j * N] for i in (-1, 0, 1) for j in (-1, 0, 1)]); x, y = X, Y
    if warp: x = X + w1 * warp; y = Y + w2 * warp
    d, i = cKDTree(P).query(np.stack([x, y], -1).reshape(-1, 2), k=2, workers=2); a, b = P[i[:, 0]], P[i[:, 1]]; q = np.stack([x, y], -1).reshape(-1, 2); m = (a + b) / 2; v = b - a; e = np.abs(((q - m) * v).sum(1)) / np.linalg.norm(v, axis=1)
    return e.reshape(N, N).astype(np.float32), (i[:, 0] % (k * k)).reshape(N, N), d[:, 0].reshape(N, N).astype(np.float32), r.random(k * k).astype(np.float32)
def blur(a, s): return np.fft.ifft2(np.fft.fft2(a) * np.exp(-(F / N * np.pi * 2 * s) ** 2 / 2)).real.astype(np.float32)
def save(name, col, h, wet, glow, k=2.2):
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; l = np.sqrt(gx * gx + gy * gy + 1); nx, ny = -gx / l, -gy / l
    ao = np.clip(1 + (h - blur(h, 9)) * .55, .45, 1.25); col = np.clip(col * ao[..., None], 0, 1); im = (col * 255).astype(np.uint8)
    cv2.imwrite(f'{OUT}/g_{name}.webp', im[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 84]); q = np.stack([nx * .5 + .5, ny * .5 + .5, np.clip(glow, 0, 1)], -1)
    cv2.imwrite(f'{OUT}/h_{name}.webp', (np.clip(q, 0, 1) * 255).astype(np.uint8)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 70]); print(name, 'mean', im.mean(axis=(0, 1)).round())
c3 = lambda *v: np.array(v, np.float32) / 255
def mixc(a, b, t): return a * (1 - t[..., None]) + b * t[..., None]
def pebbles(seed, n, r0, r1, h, col, c, dens):
    r = np.random.default_rng(seed); m = np.zeros((N, N), np.float32)
    for _ in range(n):
        x, y, q = r.random() * N, r.random() * N, r0 + (r1 - r0) * r.random() ** 3; X0, Y0 = int(x), int(y)
        if dens[Y0 % N, X0 % N] < r.random(): continue
        R = int(q * 1.6) + 2; yy, xx = np.mgrid[-R:R + 1, -R:R + 1]; a = r.random() * 3.1; u = xx * np.cos(a) + yy * np.sin(a); v = (-xx * np.sin(a) + yy * np.cos(a)) * (1.1 + r.random() * .6); d = np.sqrt(u * u + v * v) / q; b = np.sqrt(np.clip(1 - d * d, 0, 1)).astype(np.float32) * q * .34
        iy, ix = (Y0 + yy) % N, (X0 + xx) % N; m[iy, ix] = np.maximum(m[iy, ix], b)
    k = ss(0, .6, m); return np.maximum(h, h * 0 + h + m), mixc(col, c, k * .9), m
def flats():
    a, b, d = noise(1, 2, 24, 1.3), noise(2, 2, 24, 1.3), noise(3, 1, 7, 1.0); f = noise(4, 30, 420, .7); e, i, m, q = cells(5, 330, 9, a, b); drift = ss(-.35, .8, d + f * .05)
    crack = 1 - ss(.6, 3.6, e); plate = ss(1, 9, e) * .9 + q[i] * .55 + f * .10; h = plate * 1.5 * (1 - drift * .85) - crack * 1.6 * (1 - drift) + drift * (1.6 + noise(6, 20, 60, .5, .35, 1.6) * .20) + a * .25
    col = mixc(c3(112, 62, 40), c3(74, 42, 32), np.clip(q[i] * .9 + f * .10, 0, 1)); col = mixc(col, c3(24, 14, 13), crack * (1 - drift) * .9); col = mixc(col, c3(146, 88, 54), drift * .8); col *= (1 + f * .06 + noise(7, 1, 5, 1) * .07)[..., None]
    h, col, _ = pebbles(8, 520, 1.6, 9, h, col, c3(96, 64, 50), 1 - drift * .8); save('flats', col, h, 0, crack * 0)
def cryo():
    a, b, d = noise(11, 2, 20, 1.3), noise(12, 2, 20, 1.3), noise(13, 1, 6, 1.0); f = noise(14, 30, 420, .7); e, i, m, q = cells(15, 46, 26, a, b); e2, i2, _, q2 = cells(16, 260, 14, b, a); snow = ss(.45, 1.35, d + noise(19, 8, 60, 1.2) * .16 + f * .03)
    big = 1 - ss(.3, 2.2, e); halo = np.exp(-e / 15); fine = (1 - ss(.2, 1.4, e2)) * (q2[i2] > .45) * .55; deep = noise(17, 1, 9, 1.2); h = f * .03 - big * .9 - fine * .3 + snow * (1.9 + f * .06 + noise(20, 14, 60, 1) * .16) + q[i] * .25
    col = mixc(c3(20, 38, 58), c3(10, 20, 34), ss(-1, 1.2, deep)); col = mixc(col, c3(52, 104, 140), halo * .34); col = mixc(col, c3(170, 214, 236), np.clip(big + fine, 0, 1) * .75); col = mixc(col, c3(128, 152, 178), snow * .78); col *= (1 + f * .035)[..., None]
    r = np.random.default_rng(18); bub = np.zeros((N, N), np.float32)
    for _ in range(420): cv2.circle(bub, (int(r.random() * N), int(r.random() * N)), int(1 + r.random() ** 4 * 5), float(.25 + r.random() * .4), 1, cv2.LINE_AA)
    col = mixc(col, c3(120, 178, 208), bub * (1 - snow)); save('cryo', col, h, 0, big * 0 + halo * .10 * (1 - snow))
def cinder():
    a, b, d = noise(21, 2, 22, 1.3), noise(22, 2, 22, 1.3), noise(23, 1, 6, 1.0); f = noise(24, 30, 420, .7); e, i, m, q = cells(25, 420, 7, a, b); hot = ss(.15, 1.3, d); ash = ss(.5, 1.5, -d + a * .15)
    crack = 1 - ss(.5, 3.4, e); h = ss(.6, 10, e) * 1.7 + q[i] * .9 + f * .16 - crack * 1.3; h = h * (1 - ash * .8) + ash * (1.9 + f * .12)
    col = mixc(c3(52, 46, 46), c3(28, 25, 28), np.clip(q[i] + f * .12, 0, 1)); col = mixc(col, c3(74, 68, 68), ash * .75); col = mixc(col, c3(12, 9, 10), crack * (1 - hot) * (1 - ash)); g = np.clip(crack * hot + np.exp(-e / 5) * hot * .32, 0, 1) * (1 - ash); col = mixc(col, c3(255, 110, 30), np.clip(crack * hot * (1 - ash), 0, 1) * .9); col *= (1 + f * .07)[..., None]
    h, col, _ = pebbles(26, 340, 1.4, 7, h, col, c3(46, 40, 42), 1 - hot * .7); save('cinder', col, h, 0, g)
W = dict(flats=flats, cryo=cryo, cinder=cinder)
for k in (sys.argv[1:] or W): W[k]()
