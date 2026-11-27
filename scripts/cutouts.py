"""
Recorta as fotos reais (assets-src/) em PNG/WebP com fundo transparente para public/images/real/.
Uso: python scripts/cutouts.py [--preview pasta]
Fontes:
  - pote-mockup.png ............ mockup oficial do pote (frente e verso)
  - trinco-foto-superior.jpg ... foto real de um chip TRINCÔ
  - trinco-foto-macro.jpg ...... macro real da textura do chip (farelos)
  - cenoura-pixabay-3179988.jpg  cenoura com rama (Pixabay, licença Pixabay, uso livre)
  - ../public/images/rotulo-frontal.webp  fatia de cenoura da arte oficial do rótulo
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets-src"
OUT = ROOT / "public" / "images" / "real"
OUT.mkdir(parents=True, exist_ok=True)


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def blur(a, r):
    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(r)), dtype=np.float32) / 255


def morph(mask, size, op):
    im = Image.fromarray((mask * 255).astype(np.uint8))
    f = ImageFilter.MaxFilter(size) if op == "dilate" else ImageFilter.MinFilter(size)
    return np.asarray(im.filter(f), dtype=np.float32) / 255


def fill_holes(mask):
    """Preenche buracos: tudo que não é alcançado a partir da borda vira objeto."""
    from collections import deque

    solid = mask > 0.5
    h, w = solid.shape
    outside = np.zeros_like(solid)
    q = deque()
    for y in range(h):
        for x in (0, w - 1):
            if not solid[y, x] and not outside[y, x]:
                outside[y, x] = True
                q.append((y, x))
    for x in range(w):
        for y in (0, h - 1):
            if not solid[y, x] and not outside[y, x]:
                outside[y, x] = True
                q.append((y, x))
    while q:
        y, x = q.popleft()
        for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= ny < h and 0 <= nx < w and not solid[ny, nx] and not outside[ny, nx]:
                outside[ny, nx] = True
                q.append((ny, nx))
    return (~outside).astype(np.float32)


def bbox_crop(rgba, margin=8):
    a = rgba[..., 3]
    ys, xs = np.where(a > 8)
    y0, y1 = max(ys.min() - margin, 0), min(ys.max() + margin, a.shape[0])
    x0, x1 = max(xs.min() - margin, 0), min(xs.max() + margin, a.shape[1])
    return rgba[y0:y1, x0:x1]


def save(rgba, name, max_side=None, quality=88):
    im = Image.fromarray(np.clip(rgba, 0, 255).astype(np.uint8), "RGBA")
    if max_side and max(im.size) > max_side:
        im.thumbnail((max_side, max_side), Image.LANCZOS)
    im.save(OUT / f"{name}.webp", "WEBP", quality=quality, method=6)
    print(name, im.size)
    return im


def fit_background(img, exclude=None):
    """Ajusta uma superfície quadrática por canal ao fundo (robusto a objetos)."""
    h, w, _ = img.shape
    yy, xx = np.mgrid[0:h:6, 0:w:6]
    x = xx.ravel() / w
    y = yy.ravel() / h
    A = np.stack([np.ones_like(x), x, y, x * x, y * y, x * y], 1)
    samp = img[::6, ::6].reshape(-1, 3).astype(np.float64)
    keep = np.ones(len(x), bool) if exclude is None else ~exclude[::6, ::6].ravel()
    for _ in range(4):
        coef, *_ = np.linalg.lstsq(A[keep], samp[keep], rcond=None)
        res = np.abs(A @ coef - samp).max(1)
        keep &= res < 10
    Y, X = np.mgrid[0:h, 0:w]
    Xn, Yn = X / w, Y / h
    full = np.stack([np.ones_like(Xn), Xn, Yn, Xn * Xn, Yn * Yn, Xn * Yn], -1)
    return full @ coef


def difference_matte(img, bg, lo, hi, soft=1.2):
    d = np.abs(img - bg).max(-1)
    a = smoothstep(lo, hi, blur(d / 255, soft) * 255)
    safe = np.maximum(a, 0.04)[..., None]
    col = bg + (img - bg) / safe
    return np.concatenate([np.clip(col, 0, 255), (a * 255)[..., None]], -1)


# ───────────────────────── pote (mockup oficial) ─────────────────────────
def pot():
    img = np.asarray(Image.open(SRC / "pote-mockup.png").convert("RGB"), dtype=np.float32)
    h, w, _ = img.shape
    Y, X = np.mgrid[0:h, 0:w]
    # região aproximada dos dois potes, só para ajustar o fundo
    ex = (((X - 365) / 345) ** 2 + ((Y - 560) / 380) ** 2 < 1) | (((X - 1075) / 345) ** 2 + ((Y - 560) / 380) ** 2 < 1)
    bg = fit_background(img, ex)
    rgba = difference_matte(img, bg, 4, 26)
    lum = lambda a: a @ np.array([0.299, 0.587, 0.114], np.float32)  # noqa: E731
    darker = lum(bg) - lum(img)  # > 0 onde há sombra

    for name, x0, x1 in (("pote-frente", 0, 724), ("pote-verso", 724, w)):
        part = rgba[:, x0:x1].copy()
        cx = 365 if x0 == 0 else 1075 - 724
        yy, xx = np.mgrid[0:h, 0 : x1 - x0]
        hull = ((xx - cx) / 360) ** 2 + ((yy - 575) / 395) ** 2 < 1
        part[..., 3] *= blur(hull.astype(np.float32), 6)
        # mesmo recorte de antes, para as medidas abaixo valerem em coordenadas do arquivo final
        a = part[..., 3]
        ys, xs = np.where(a > 8)
        oy, ox = max(ys.min() - 4, 0), max(xs.min() - 4, 0)
        ey, ex_ = min(ys.max() + 4, h), min(xs.max() + 4, x1 - x0)
        part = part[oy:ey, ox:ex_]
        dk = darker[oy:ey, x0 + ox : x0 + ex_]
        ph, pw = part.shape[:2]
        Y2, X2 = np.mgrid[0:ph, 0:pw].astype(np.float32)
        g = POT_GEOM[name]
        # silhueta do pote (tampa + corpo + fundo)
        lid = ((X2 - g["cx"]) / g["lrx"]) ** 2 + ((Y2 - g["lcy"]) / g["lry"]) ** 2 < 1
        t = np.clip((Y2 - g["lcy"]) / (g["bcy"] - g["lcy"]), 0, 1)
        left = g["cx"] - g["lrx"] + t * (g["lrx"] - g["brx"])
        right = g["cx"] + g["lrx"] - t * (g["lrx"] - g["brx"])
        body = (Y2 >= g["lcy"]) & (Y2 <= g["bcy"]) & (X2 >= left) & (X2 <= right)
        bottom = ((X2 - g["cx"]) / g["brx"]) ** 2 + ((Y2 - g["bcy"]) / g["bry"]) ** 2 < 1
        inside = blur((lid | body | bottom).astype(np.float32), 1.5)
        # rótulo: sempre opaco (as letras creme não podem "vazar" o fundo)
        label = ((X2 - g["cx"]) / g["Lrx"]) ** 2 + ((Y2 - g["Lcy"]) / g["Lry"]) ** 2 < 1
        label = blur(label.astype(np.float32), 1.5)
        # fora do pote: só sombra (mais escuro que o fundo), em marrom bem escuro
        shadow = smoothstep(3, 26, blur(np.clip(dk, 0, 255) / 255, 3) * 255) * 0.75
        # dentro do plástico: o fundo cinza visto através dele também vira só sombra leve
        src = img[oy:ey, x0 + ox : x0 + ex_]
        sat = src.max(-1) - src.min(-1)
        colorful = smoothstep(16, 42, sat)
        gray_dark = (1 - colorful) * (dk > 0)
        gray_light = (1 - colorful) * (dk <= 0)
        # reflexos do plástico: só os brilhos fortes ficam (a névoa clara do estúdio some)
        glint = smoothstep(14, 48, np.clip(-dk, 0, 255))
        alpha_in = (
            part[..., 3] / 255 * colorful
            + shadow * 0.3 * gray_dark
            + np.minimum(part[..., 3] / 255, glint) * gray_light
        )
        alpha_in = np.maximum(alpha_in, label)
        alpha = inside * alpha_in  # a sombra no chão fica por conta do CSS (drop-shadow)
        brown = np.array([40, 14, 8], np.float32)
        col_in = part[..., :3] * (1 - gray_dark[..., None]) + brown * gray_dark[..., None]
        col_in = np.where(label[..., None] > 0.5, src, col_in)
        col = col_in * inside[..., None] + brown * (1 - inside[..., None])
        part = np.concatenate([col, (alpha * 255)[..., None]], -1)
        save(part, name, max_side=1100)


# medidas em pixels do arquivo final (ver pote-frente/verso.webp)
POT_GEOM = {
    "pote-frente": dict(cx=349, lcy=309, lrx=346, lry=307, bcy=688, brx=282, bry=54, Lcy=303, Lrx=302, Lry=266),
    "pote-verso": dict(cx=356, lcy=309, lrx=350, lry=307, bcy=690, brx=286, bry=54, Lcy=303, Lrx=306, Lry=266),
}


# ───────────────────────── chip real ─────────────────────────
def chip():
    im = Image.open(SRC / "trinco-foto-superior.jpg").convert("RGB")
    img = np.asarray(im, dtype=np.float32)[495:1010, 350:750]
    mx, mn = img.max(-1), img.min(-1)
    sat = mx - mn
    m = ((sat > 31) & (mn < 205)).astype(np.float32)
    m = morph(morph(m, 9, "dilate"), 9, "erode")  # fecha falhas da borda
    m = fill_holes(m)
    m = morph(morph(m, 7, "erode"), 7, "dilate")  # tira pontinhos soltos
    m = morph(m, 3, "erode")
    a = blur(m, 1.1)
    # leve ajuste de cor (mais vivo, como no produto)
    hsv = Image.fromarray(img.astype(np.uint8)).convert("HSV")
    hsv = np.asarray(hsv, dtype=np.float32)
    hsv[..., 1] = np.clip(hsv[..., 1] * 1.12, 0, 255)
    hsv[..., 2] = np.clip(hsv[..., 2] * 1.06, 0, 255)
    rgb = np.asarray(Image.fromarray(hsv.astype(np.uint8), "HSV").convert("RGB"), dtype=np.float32)
    rgba = np.concatenate([rgb, (a * 255)[..., None]], -1)
    save(bbox_crop(rgba, 6), "chip", max_side=700)


# ───────────────────────── textura macro (farelos) ─────────────────────────
def macro():
    im = Image.open(SRC / "trinco-foto-macro.jpg").convert("RGB")
    w, h = im.size
    s = min(w, h) - 120
    crop = im.crop(((w - s) // 2, (h - s) // 2, (w + s) // 2, (h + s) // 2)).resize((1024, 1024), Image.LANCZOS)
    crop.save(OUT / "textura-chip.webp", "WEBP", quality=82, method=6)
    print("textura-chip", crop.size)


# ───────────────────────── cenoura com rama ─────────────────────────
def carrot():
    img = np.asarray(Image.open(SRC / "cenoura-pixabay-3179988.jpg").convert("RGB"), dtype=np.float32)
    mn = img.min(-1)
    sat = img.max(-1) - mn
    dark = 255 - mn
    a = np.maximum(smoothstep(14, 70, sat), smoothstep(40, 110, dark))
    a = blur(a, 0.7)
    bg = np.full_like(img, 250.0)
    safe = np.maximum(a, 0.04)[..., None]
    col = np.clip(bg + (img - bg) / safe, 0, 255)
    rgba = np.concatenate([col, (a * 255)[..., None]], -1)
    save(bbox_crop(rgba, 6), "cenoura", max_side=1100)


# ───────────────────────── fatia de cenoura (arte oficial do rótulo) ─────────────────────────
def slice_():
    img = np.asarray(Image.open(ROOT / "public/images/rotulo-frontal.webp").convert("RGB"), dtype=np.float32)
    x0, y0 = 880, 530
    crop = img[y0 + 250 : y0 + 410, x0 + 10 : x0 + 200]
    h, w, _ = crop.shape
    m = Image.new("L", (w * 4, h * 4), 0)
    d = ImageDraw.Draw(m)
    # face de cima + espessura (duas elipses e a faixa entre elas)
    cx, cy, rx, ry, th = SLICE
    for k in range(0, th * 4 + 1, 2):
        d.ellipse([(cx - rx) * 4, (cy - ry) * 4 + k, (cx + rx) * 4, (cy + ry) * 4 + k], fill=255)
    m = m.resize((w, h), Image.LANCZOS)
    a = blur(np.asarray(m, dtype=np.float32) / 255, 0.6)
    rgba = np.concatenate([crop, (a * 255)[..., None]], -1)
    save(bbox_crop(rgba, 3), "fatia", max_side=400, quality=92)


SLICE = (93, 70, 81, 52, 12)  # cx, cy, rx, ry, espessura (px do recorte)

if __name__ == "__main__":
    only = sys.argv[1:] or ["chip", "macro", "carrot", "slice"]  # "pot" (mockup antigo) não é mais usado
    for job in only:
        {"pot": pot, "chip": chip, "macro": macro, "carrot": carrot, "slice": slice_}[job]()
