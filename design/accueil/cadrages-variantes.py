# Nuit, Noël, Noël de nuit : mêmes cadrages que cadrages.py. python cadrages-variantes.py ../../public/marque
import sys

import cv2
import numpy as np

out = sys.argv[1]
E, L, D = 440, 790, 300.0
rng = np.random.default_rng(1)


def ciel(b, n, d):
    # Les 4 premières lignes seulement : le pompon d'un bonnet commence juste après.
    top = cv2.GaussianBlur(b[:4].mean(0, keepdims=True).astype(np.float32), (601, 1), 0, borderType=cv2.BORDER_REPLICATE)
    k = np.arange(n, 0, -1, dtype=np.float32)[:, None, None]
    sky = top + d * n * 0.8 * (1 - np.exp(-k / (n * 0.8))) + rng.normal(0, 0.8, (n, b.shape[1], 3))
    return np.clip(np.vstack([sky, b.astype(np.float32)]), 0, 255).astype(np.uint8)


for name in ("nuit", "noel", "noel-nuit"):
    a = cv2.imread(f"original-{name}.jpg")
    H, W = a.shape[:2]
    # le défaut gris entre les jambes de Jaay
    z = (slice(840, 922), slice(1264, 1316))
    hsv = cv2.cvtColor(a, cv2.COLOR_BGR2HSV)[z]
    m = np.zeros((H, W), np.uint8)
    m[z] = ((hsv[..., 1] < 80) & (hsv[..., 2] > 25) & (hsv[..., 2] < 145)).astype(np.uint8) * 255
    m = cv2.dilate(cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)), np.ones((5, 5), np.uint8))
    f = a.copy()
    for y, x in zip(*np.where(m)):
        f[y, x] = a[926 + (y - 835) * 50 // 95, min(1302, max(1280, x))]
    s = cv2.GaussianBlur(m, (0, 0), 0.8)[..., None] / 255
    a = cv2.fastNlMeansDenoisingColored((a * (1 - s) + f * s).astype(np.uint8), None, 2, 2, 5, 15)
    d = np.clip((a[:16, :600].mean((0, 1)) - a[60:76, :600].mean((0, 1))) / 60, -0.3, 0)[None, None]
    # PC : le côté gauche s'étire en douceur, les personnages ne bougent pas
    S = L + E
    x = np.arange(W + E, dtype=np.float32)
    s = np.clip(S - x, 0, None)
    q = E / (S - D / 2)
    dep = np.where(s < D, s - q * s * s / (2 * D), s - q * D / 2 - q * (s - D))
    src = np.where(x < S, L - dep, x - E).astype(np.float32)
    mx = np.repeat(src[None], H, 0)
    my = np.repeat(np.arange(H, dtype=np.float32)[:, None], W + E, 1)
    pc = ciel(cv2.remap(a, mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE), 110, d)
    tel = ciel(a[:, 790:1830], 470, d)
    for end, im, size in (("", pc, (2200, 1116)), ("-m", pc, (1440, 730)), ("-tel", tel, (900, 1404))):
        cv2.imwrite(f"{out}/accueil-{name}{end}.webp", cv2.resize(im, size, interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 80])
