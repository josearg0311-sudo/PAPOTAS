"""Recorte de respaldo sin IA: quita el fondo gris liso de un personaje.
Uso: python3 recorte_local.py entrada.png salida.png
Rellena desde los bordes los píxeles parecidos al color de las esquinas y suaviza el contorno."""
import sys
import numpy as np
from PIL import Image, ImageFilter
from collections import deque

im = Image.open(sys.argv[1]).convert('RGB'); a = np.asarray(im).astype(int); H, W, _ = a.shape
esq = np.concatenate([a[:8, :8].reshape(-1, 3), a[:8, -8:].reshape(-1, 3), a[-8:, :8].reshape(-1, 3), a[-8:, -8:].reshape(-1, 3)])
ref = np.median(esq, axis=0)
dist = np.sqrt(((a - ref) ** 2).sum(2)); sat = a.max(2) - a.min(2)
fondo_px = (dist < 38) & (sat < 22)
vis = np.zeros((H, W), bool); q = deque()
for x in range(W):
    for y in (0, H - 1):
        if fondo_px[y, x]: vis[y, x] = True; q.append((y, x))
for y in range(H):
    for x in (0, W - 1):
        if fondo_px[y, x] and not vis[y, x]: vis[y, x] = True; q.append((y, x))
while q:
    y, x = q.popleft()
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        ny, nx = y + dy, x + dx
        if 0 <= ny < H and 0 <= nx < W and not vis[ny, nx] and fondo_px[ny, nx]:
            vis[ny, nx] = True; q.append((ny, nx))
alfa = Image.fromarray(((~vis) * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
out = im.convert('RGBA'); out.putalpha(alfa); out.save(sys.argv[2])
print('ok', sys.argv[2])
