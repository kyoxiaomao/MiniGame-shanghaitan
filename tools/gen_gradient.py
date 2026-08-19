# -*- coding: utf-8 -*-
"""生成底部纸色渐变贴图:自上而下 透明 → 纸色(#f4ead4)。
复刻 demo CSS linear-gradient(0.38@34%, 0.8@68%, 1@100%)。"""
from pathlib import Path

from PIL import Image

OUT = Path(r"d:\wxminiapp\Game02\shanghaitan\assets\bundles\chapter01\bg\grad_paper.png")

W, H = 16, 256
PAPER = (244, 234, 212)

# 与 CSS 渐变关键帧一致: (位置%, 纸色不透明度)
STOPS = [(0.0, 0.0), (0.34, 0.38), (0.68, 0.8), (1.0, 1.0)]


def alpha_at(t: float) -> int:
    for (p0, a0), (p1, a1) in zip(STOPS, STOPS[1:]):
        if t <= p1:
            k = 0 if p1 == p0 else (t - p0) / (p1 - p0)
            return round((a0 + (a1 - a0) * k) * 255)
    return 255


img = Image.new("RGBA", (W, H))
px = img.load()
for y in range(H):
    a = alpha_at(y / (H - 1))
    for x in range(W):
        px[x, y] = (*PAPER, a)

OUT.parent.mkdir(parents=True, exist_ok=True)
img.save(OUT)
print(f"saved {OUT}  {W}x{H}")
