#!/usr/bin/env python3
"""Resize the product screenshots to 720px wide and write WebP + PNG fallback.

The pages show these images at most 360 CSS px wide, so 720px covers 2x screens.
Larger sources (for example new 1349x2760 exports) are scaled down; images that
are already 720px wide are only re-encoded.
"""
from pathlib import Path

try:
    from PIL import Image
except ImportError as exc:
    raise SystemExit('Install Pillow: pip3 install pillow') from exc

ROOT = Path(__file__).resolve().parent.parent / 'assets' / 'images'
TARGET_WIDTH = 720
TARGETS = [
    'screenshot-light-720.png',
    'screenshot-dark-720.png',
    'collection-light-720.png',
    'collection-dark-720.png',
]


def main() -> None:
    for name in TARGETS:
        src = ROOT / name
        if not src.exists():
            print(f'skip missing {name}')
            continue
        before = src.stat().st_size
        img = Image.open(src).convert('RGBA')
        if img.width > TARGET_WIDTH:
            height = round(img.height * TARGET_WIDTH / img.width)
            img = img.resize((TARGET_WIDTH, height), Image.Resampling.LANCZOS)
        img.save(src, 'PNG', optimize=True)
        dst = src.with_suffix('.webp')
        img.save(dst, 'WEBP', quality=85, method=6)
        print(f'{name}: {img.width}x{img.height}, PNG {before // 1024}KB -> {src.stat().st_size // 1024}KB, '
              f'WebP {dst.stat().st_size // 1024}KB')


if __name__ == '__main__':
    main()
