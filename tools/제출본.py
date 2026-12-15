# 공모전·Claude 프로젝트에 올릴 사진 2장을 바탕화면 제출본 폴더에 만든다:  py -3 tools/제출본.py
#   - node tools/화면캡처.js 로 실제 화면을 찍어 배포/화면/ 에 두고(저장소에 안 올라감)
#   - 02_우리집대피계획 화면모음.png : 폰 화면 7장을 한 장으로
#   - 03_우리집대피계획 계획서와 요약그림.png : A4 계획서 모양 + 폰 요약 그림
#   올리는 곳이 폴더를 받지 않아서, 제출본 폴더 안에는 하위 폴더 없이 파일만 둔다.
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SHOTS = ROOT / '배포' / '화면'
OUT = Path.home() / 'Desktop' / '안전해용_Claude컨테스트_제출본'
BG, SHADOW = (243, 233, 220), (120, 90, 60, 60)


def card(bg, im, x, y, r):
    """둥근 모서리 + 옅은 그림자로 붙인다."""
    w, h = im.size
    sh = Image.new('RGBA', (w, h)); ImageDraw.Draw(sh).rounded_rectangle([0, 0, w - 1, h - 1], r, fill=SHADOW)
    bg.paste(sh, (x + 10, y + 14), sh)
    mask = Image.new('L', (w, h)); ImageDraw.Draw(mask).rounded_rectangle([0, 0, w - 1, h - 1], r, fill=255)
    bg.paste(im.convert('RGB'), (x, y), mask)


def row(ims, gap, margin, r, max_w):
    h = max(i.height for i in ims)
    bg = Image.new('RGB', (margin * 2 + sum(i.width for i in ims) + gap * (len(ims) - 1), margin * 2 + h), BG)
    x = margin
    for im in ims:
        card(bg, im, x, margin + (h - im.height) // 2, r)
        x += im.width + gap
    bg.thumbnail((max_w, max_w))
    return bg


def main():
    if not sys.stdout.isatty():
        sys.stdout.reconfigure(encoding='utf-8')
    subprocess.run(['node', str(ROOT / 'tools' / '화면캡처.js'), str(SHOTS)], check=True)
    OUT.mkdir(parents=True, exist_ok=True)
    phones = [Image.open(p) for p in sorted(SHOTS.glob('0[1-7] *.png'))]
    assert len(phones) == 7, f'폰 화면이 {len(phones)}장'
    a = OUT / '02_우리집대피계획 화면모음.png'
    row(phones, 60, 80, 48, 3000).save(a)
    a4 = Image.open(SHOTS / '08 A4 계획서.png').convert('RGB')
    paper = Image.new('RGB', (a4.width + 152, a4.height + 120), 'white')   # 종이 여백(좌우 10mm·위아래 8mm, 2배 화면)
    paper.paste(a4, (76, 60)); a4 = paper
    summ = Image.open(SHOTS / '09 폰 요약 그림.png')
    summ = summ.resize((round(summ.width * a4.height / summ.height), a4.height))   # 높이를 A4에 맞춤
    b = OUT / '03_우리집대피계획 계획서와 요약그림.png'
    row([a4, summ], 80, 80, 24, 2400).save(b)
    for p in (a, b):
        print(f'{p} {Image.open(p).size[0]}x{Image.open(p).size[1]} {p.stat().st_size // 1024}KB')


if __name__ == '__main__':
    main()
