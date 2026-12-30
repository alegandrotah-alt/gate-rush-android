#!/usr/bin/env python3
"""The app icon, its foreground for Android's adaptive icon, the start picture and the icons of the web app:
Bolt coming at you through a gate. The figures come from the forge (tools/forge), the light is painted here.   python3 tools/icon.py"""
import os, subprocess, tempfile, numpy as np
from PIL import Image, ImageFilter, ImageDraw, ImageFont
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); ART = os.path.join(ROOT, 'art'); T = tempfile.mkdtemp()
subprocess.run(['node', '-e', '''
const K=require(%r),put=(n,px,w)=>{const s=K.sheet(w,w);s.put(px,w,w,0,0);s.save(n,97)};const N=1400;
{const S=new K.Forge(),m=K.RIDE.bolt(S,{});put(%r,K.shoot(S,{yaw:20,pitch:27,half:m.R*.74,ty:m.cy-.02,floor:-9,exp:1.12},N,N),N)}
{const S=new K.Forge(),m=K.PROP.post(S,{g:'#38b6ff'});put(%r,K.shoot(S,{yaw:14,pitch:10,half:m.R,ty:m.cy,floor:-9,exp:.9},900,900),900)}
''' % (os.path.join(ROOT, 'tools/forge'), T + '/ride.webp', T + '/post.webp')], check=True)
ride = Image.open(T + '/ride.webp').convert('RGBA'); ride = ride.crop(ride.getbbox()); post = Image.open(T + '/post.webp').convert('RGBA'); post = post.crop(post.getbbox())
def glow(a, x, y, rx, ry, c, k, p=2.0):  # adds light to a float picture
    h, w = a.shape[:2]; Y, X = np.mgrid[0:h, 0:w]; d = np.clip(1 - ((X - x) / rx) ** 2 - ((Y - y) / ry) ** 2, 0, 1) ** p; a += d[..., None] * np.array(c) * k
def scene(n, s=1.0, cx=.5, cy=.5):
    """n: size, s: how big the group is (1: fills the icon), cx/cy: its middle"""
    a = np.zeros((n, n, 3)); Y, X = np.mgrid[0:n, 0:n] / n; u = n * s; x0, y0 = n * cx, n * cy
    d = np.hypot(X - cx, Y - cy); a += np.clip(1 - d * 1.25, 0, 1)[..., None] * np.array([.020, .055, .115]) + np.array([.012, .016, .030])
    fl = np.clip((Y - (cy + .17 * s)) / .5, 0, 1)[..., None]; a += fl * np.array([.10, .030, .016]) * np.clip(1 - np.abs(X - cx) * 1.3, 0, 1)[..., None]
    glow(a, x0, y0 + .02 * u, .62 * u, .56 * u, [.05, .30, .72], .62, 2.2)
    # the curtain between the posts: brightest at its foot
    L, Rr, top, bot = x0 - .40 * u, x0 + .40 * u, y0 - .43 * u, y0 + .30 * u; r = np.random.default_rng(4); cols = np.repeat(r.random(60), int(np.ceil(n / 60)))[:n] * .5 + np.repeat(r.random(170), int(np.ceil(n / 170)))[:n] * .5
    PX, PY = np.meshgrid(np.arange(n), np.arange(n)); inside = np.clip((PX - L) / 6, 0, 1) * np.clip((Rr - PX) / 6, 0, 1) * np.clip((PY - top) / (.10 * u), 0, 1) * (PY < bot); f = np.clip((PY - top) / (bot - top), 0, 1)
    v = inside * np.clip(.34 + .52 * f ** 1.3 + .34 * cols[None, :] * f, 0, 1); a = a * (1 - .8 * v[..., None]) + v[..., None] * np.array([.10, .52, 1.0]) * 1.0; a += (inside * f ** 14)[..., None] * np.array([.7, .9, 1.0]) * .8
    glow(a, x0, bot, .50 * u, .075 * u, [.35, .75, 1.0], .85, 1.6); im = Image.fromarray((np.clip(a, 0, 1) ** .92 * 255).astype('uint8')).convert('RGBA')
    ph = int(.86 * u); p = post.resize((int(post.width * ph / post.height * .62), ph), Image.LANCZOS); g = np.asarray(p).astype(float); g[..., :3] *= [.50, .82, 1.08]; p = Image.fromarray(np.clip(g, 0, 255).astype('uint8'), 'RGBA')
    for q in (-1, 1): im.alpha_composite(p if q < 0 else p.transpose(Image.FLIP_LEFT_RIGHT), (int(x0 + q * .418 * u - p.width / 2), int(y0 - .47 * u)))
    return im
def craft(im, s=1.0, cx=.5, cy=.5, w=.80):
    n = im.width; u = n * s; rw = int(w * u); r = ride.resize((rw, int(ride.height * rw / ride.width)), Image.LANCZOS); x, y = int(n * cx - rw / 2), int(n * cy + .10 * u - r.height * .46)
    # its shadow on the ground, a burning edge behind it, then itself
    sh = Image.new('RGBA', im.size); ImageDraw.Draw(sh).ellipse((n * cx - rw * .40, y + r.height * .80, n * cx + rw * .40, y + r.height * 1.06), fill=(0, 0, 0, 190)); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(u * .022)))
    m = Image.new('L', im.size); m.paste(r.getchannel('A'), (x, y)); e = Image.new('RGBA', im.size, (120, 215, 255, 0)); e.putalpha(m.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(u * .010)).point(lambda v: int(v * .85))); im.alpha_composite(e); im.alpha_composite(r, (x, y)); return im
S = 1024; icon = craft(scene(S)); icon.convert('RGB').save(ART + '/icon.png')
# the foreground alone, inside the middle two thirds that every launcher shows; its background is one dark blue (tools/android_setup.py)
fg = scene(S, .68); mask = Image.new('L', (S, S)); d = ImageDraw.Draw(mask); d.ellipse((S * .10, S * .10, S * .90, S * .90), fill=255); fg.putalpha(mask.filter(ImageFilter.GaussianBlur(S * .07))); craft(fg, .68).save(ART + '/icon_foreground.png')
N = 2048; sp = craft(scene(N, .30, .5, .44), .30, .5, .44); f = ImageFont.truetype(T + '/f.ttf', 10) if False else None
sp.convert('RGB').save(ART + '/splash.jpg', quality=93)
W = os.path.join(ROOT, 'www/icons')
for n, k in (('icon-192', 192), ('icon-512', 512), ('apple-touch-icon', 180)): icon.convert('RGB').resize((k, k), Image.LANCZOS).save(f'{W}/{n}.png', optimize=True)
craft(scene(S, .80), .80).convert('RGB').resize((512, 512), Image.LANCZOS).save(W + '/maskable-512.png', optimize=True); print('icon, foreground, start picture and web icons')
