# -*- coding: utf-8 -*-
"""图片资源压缩: 控制微信小游戏包体体积(分包+主包)

- 立绘 PNG: RGBA 量化为 256 色调色板(P 模式内嵌 alpha), 尺寸不变, 实测 -80% 左右
- 背景/加载页 JPG: 质量降到 80 重存, 尺寸不变, 实测 -20% 左右
- 压缩前统一备份到 tools/asset_backup_YYYYMMDD/ (沿用 bgm_backup 约定)

用法:
  python compress_assets.py          # 压缩全部(立绘+背景+加载页)
  python compress_assets.py --dry    # 只打印预估, 不写文件
"""
import shutil
import sys
from datetime import datetime
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"

CHAR_DIR = ASSETS / "bundles" / "chapter01" / "char"
BG_DIR = ASSETS / "bundles" / "chapter01" / "bg"
LOAD_BG = ASSETS / "resources" / "ui" / "load_bg.jpg"

JPEG_QUALITY = 80
PALETTE_COLORS = 256


def compress_png(path: Path) -> tuple[int, int]:
    before = path.stat().st_size
    img = Image.open(path)
    img.load()
    quantized = img.quantize(colors=PALETTE_COLORS, method=Image.FASTOCTREE)
    img.close()
    tmp = path.with_suffix(".png.tmp")
    quantized.save(tmp, format="PNG", optimize=True)
    quantized.close()
    tmp.replace(path)
    return before, path.stat().st_size


def compress_jpg(path: Path) -> tuple[int, int]:
    before = path.stat().st_size
    img = Image.open(path)
    img.load()
    rgb = img.convert("RGB")
    img.close()
    tmp = path.with_suffix(".jpg.tmp")
    rgb.save(tmp, format="JPEG", quality=JPEG_QUALITY, optimize=True)
    rgb.close()
    tmp.replace(path)
    return before, path.stat().st_size


def main() -> None:
    dry = "--dry" in sys.argv
    backup_dir = ROOT / "tools" / ("asset_backup_" + datetime.now().strftime("%Y%m%d"))

    png_files = sorted(CHAR_DIR.glob("*.png"))
    jpg_files = sorted(BG_DIR.glob("*.jpg")) + ([LOAD_BG] if LOAD_BG.exists() else [])

    if not png_files and not jpg_files:
        print("没有待压缩的图片")
        return

    if not dry:
        backup_dir.mkdir(parents=True, exist_ok=True)
        for f in png_files + jpg_files:
            shutil.copy2(f, backup_dir / f.name)

    total_before = total_after = 0
    print(f"{'文件':<28}{'原大小':>10}{'压缩后':>10}{'比例':>8}")
    print("-" * 58)
    for f in png_files:
        b, a = (f.stat().st_size, f.stat().st_size) if dry else compress_png(f)
        total_before += b
        total_after += a
        print(f"{f.name:<28}{b // 1024:>8}KB{a // 1024:>8}KB{a / b:>8.0%}")
    for f in jpg_files:
        b, a = (f.stat().st_size, f.stat().st_size) if dry else compress_jpg(f)
        total_before += b
        total_after += a
        print(f"{f.name:<28}{b // 1024:>8}KB{a // 1024:>8}KB{a / b:>8.0%}")

    print("-" * 58)
    print(f"合计: {total_before / 1024 / 1024:.2f}MB -> {total_after / 1024 / 1024:.2f}MB "
          f"(节省 {(total_before - total_after) / 1024 / 1024:.2f}MB, {total_after / total_before:.0%})")
    if not dry:
        print(f"备份目录: {backup_dir}")


if __name__ == "__main__":
    main()
