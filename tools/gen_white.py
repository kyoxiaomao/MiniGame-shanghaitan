# -*- coding: utf-8 -*-
"""生成 UI 纯色底图(白块,Sprite.color 染任意色)。"""
from pathlib import Path

from PIL import Image

OUT = Path(r"d:\wxminiapp\Game02\shanghaitan\assets\resources\ui\white.png")

img = Image.new("RGBA", (8, 8), (255, 255, 255, 255))
OUT.parent.mkdir(parents=True, exist_ok=True)
img.save(OUT)
print(f"saved {OUT}")
