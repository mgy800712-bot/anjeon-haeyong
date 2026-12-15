"""Gemini 묶음 그림(한 장에 여러 칸)을 칸마다 잘라 이름을 붙이고, 그림-변환.py 로 webp까지 만듭니다.

실행:  PYTHONIOENCODING=utf-8 py -3 tools/그림-나누기.py <묶음그림.png> <이름1> <이름2> ...
       이름은 읽는 순서(왼쪽 위 → 오른쪽, 그다음 줄)대로. 예: ... 가족-삼촌 가족-이모 가족-형 가족-누나
- 칸 사이·바깥이 초록(#00FF00)이면 초록이 아닌 덩어리를 칸으로 찾습니다(가까이 붙은 조각·그림자는 한 칸으로 묶음).
  초록 띠가 없거나 칸 수가 안 맞으면 --칸 2x2 처럼 주면 똑같이 나눕니다(가로칸x세로칸).
- 칸이 꽉 찬 그림(배경 있는 장면)은 초록이 안 묻게 안쪽으로 조금 잘라 불투명으로,
  초록 위의 그림(오려 쓰는 카드)은 초록 여백째 잘라 그림-변환.py 가 배경을 지우게 합니다.
- Gemini 반짝이 표시(✦)는 묶음 그림 전체에서 먼저 지웁니다.
- 묶음 원본은 assets/원본/묶음-<첫 이름>.png 로 옮깁니다. --곳 <폴더> 를 주면 그 폴더에만 자르고 변환은 안 합니다(시험용).
"""
import argparse
import importlib.util
import shutil
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
_spec = importlib.util.spec_from_file_location('변환', Path(__file__).with_name('그림-변환.py'))
변환 = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(변환)


def tiles(a):
    """초록이 아닌 덩어리의 칸 [(x0, y0, x1, y1, 꽉참)] (읽는 순서)."""
    h, w = a.shape[:2]
    fg = ((a[..., 1] - np.maximum(a[..., 0], a[..., 2])) < 100).astype(np.uint8)
    k = max(3, round(min(h, w) * .02))   # 칸 안의 떨어진 조각(그림자 등)은 묶고, 넓은 초록 띠는 못 넘게
    n, lab, st, _ = cv2.connectedComponentsWithStats(cv2.dilate(fg, np.ones((k, k), np.uint8)), connectivity=8)
    out = []
    for i in range(1, n):
        x, y, bw, bh, area = st[i]
        if area < h * w * .01:   # 반짝이·티끌
            continue
        x0, y0 = x + k // 2, y + k // 2
        x1, y1 = x + bw - k // 2, y + bh - k // 2
        out.append((x0, y0, x1, y1, fg[y0:y1, x0:x1].mean() > .97))
    rows = sorted(out, key=lambda t: t[1])
    lines, cur = [], []
    for t in rows:   # 위 끝이 앞 칸 높이의 절반 안이면 같은 줄
        if cur and t[1] > cur[0][1] + (cur[0][3] - cur[0][1]) / 2:
            lines.append(cur); cur = []
        cur.append(t)
    lines.append(cur)
    return [t for line in lines if line for t in sorted(line, key=lambda t: t[0])]


def grid(a, cols, rows):
    h, w = a.shape[:2]
    return [(round(c * w / cols), round(r * h / rows), round((c + 1) * w / cols), round((r + 1) * h / rows), True)
            for r in range(rows) for c in range(cols)]


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument('묶음'); ap.add_argument('이름', nargs='+')
    ap.add_argument('--칸', help='초록 띠로 못 나눌 때 똑같이 나누기, 예: 2x2 (가로칸x세로칸)')
    ap.add_argument('--곳', help='자른 그림만 이 폴더에 (변환·원본 옮기기 안 함)')
    o = ap.parse_args()
    src = Path(o.묶음)
    a, sparkle = 변환.unsparkle(np.asarray(Image.open(src).convert('RGB'), float))
    found = grid(a, *map(int, o.칸.lower().split('x'))) if o.칸 else tiles(a)
    if len(found) != len(o.이름):
        print(f'칸 {len(found)}개를 찾았는데 이름은 {len(o.이름)}개예요. --칸 2x2 처럼 나눌 모양을 주세요.')
        return 1
    dest = Path(o.곳) if o.곳 else ROOT / '대피계획' / 'img'
    dest.mkdir(parents=True, exist_ok=True)
    h, w = a.shape[:2]
    for (x0, y0, x1, y1, full), name in zip(found, o.이름):
        if full:   # 장면: 가장자리 초록 번짐을 피해 안쪽으로 1%
            d = round(min(x1 - x0, y1 - y0) * .01)
            x0, y0, x1, y1 = x0 + d, y0 + d, x1 - d, y1 - d
        else:      # 오려 쓰는 그림: 초록 여백을 넉넉히 남겨 그림-변환.py 가 배경으로 알아보게
            p = round(min(x1 - x0, y1 - y0) * .05)
            x0, y0, x1, y1 = max(x0 - p, 0), max(y0 - p, 0), min(x1 + p, w), min(y1 + p, h)
        Image.fromarray(a[y0:y1, x0:x1].round().astype(np.uint8)).save(dest / f'{name}.png')
        print(f'{name}.png  {x1 - x0}x{y1 - y0}  {"장면(불투명)" if full else "초록 배경"}')
    print(f'✦ {"지움" if sparkle else "못 찾음"}')
    if o.곳:
        return 0
    keep = ROOT / 'assets' / '원본' / f'묶음-{o.이름[0]}{src.suffix}'
    keep.parent.mkdir(parents=True, exist_ok=True)
    shutil.move(str(src), str(keep))
    print(f'묶음 원본: {keep.relative_to(ROOT)}')
    return 변환.main()


if __name__ == '__main__':
    sys.exit(main())
