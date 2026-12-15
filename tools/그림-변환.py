"""받은 그림을 정리해 webp로 저장합니다.

실행:  PYTHONIOENCODING=utf-8 python tools/그림-변환.py
- 공통/img, 대피계획/img 안의 .png/.jpg 를 같은 이름의 .webp 로 바꿉니다.
- Gemini 반짝이 표시(✦)를 지웁니다. 오른쪽·아래에서 96px 들어온 자리의 48px 흰 반투명 별을
  tools/반짝이-모양.png(초록 배경 그림 4장에서 뽑은 별의 투명도)로 거꾸로 계산해 원래 색을 살립니다.
- 테두리가 초록(#00FF00)이면 배경을 투명하게 지우고, 떨어져 남은 작은 조각을 없애고, 여백을 맞춰 자릅니다.
  GLASS 에 적은 자리의 초록 창유리는 지우지 않고 연한 하늘색으로 칠합니다.
- 원본은 assets/원본/ 으로 옮깁니다(같은 이름이 있으면 시각을 붙여 따로 둡니다).
- 끝나면 대피계획/img/목록.js(있는 그림 이름과 확장자)를 새로 씁니다. 화면은 이 목록에 있는 그림만 불러와서
  아직 없는 그림 때문에 콘솔 오류가 나지 않습니다. 그림을 넣거나 지운 뒤에는 이 도구를 한 번 돌리세요.
"""
import json
import os
import shutil
import sys
import time
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
FOLDERS = ['공통/img', '대피계획/img']
MAX_W = {'시작-가족': 1200, '완성-가족': 1200}   # 그림별 최대 가로(px). 없으면 아래 기본값
DEFAULT_W = 800
CARD_W, CARD = 480, ('집-', '장소-', '가족-', '소화기', '화재감지기')   # 작은 카드 그림은 480px이면 충분
QUALITY = 82
# ponytail: ✦ 자리·크기는 1184x864·1248x832·1024x1024 그림에서 잰 값(모두 오른쪽·아래 96px, 48px). 다른 크기에서 '못 찾음'이 나오면 다시 잰다.
SPARKLE = np.asarray(Image.open(Path(__file__).with_name('반짝이-모양.png')), float)[..., None] / 255
SPARKLE_GAP = 96
# 지우지 않고 하늘색으로 칠할 창유리 자리(원본 좌표 x0, y0, x1, y1). 그림을 새로 받으면 다시 잰다.
GLASS = {'완강기': [(360, 215, 500, 435)]}
SKY_TOP, SKY_BOTTOM = np.array([220., 232., 240.]), np.array([188., 207., 220.])


def unsparkle(a):
    """✦가 있으면 지운 배열과 True, 없으면 그대로와 False."""
    s = SPARKLE.shape[0]
    y, x = a.shape[0] - SPARKLE_GAP - s, a.shape[1] - SPARKLE_GAP - s
    box = a[y:y + s, x:x + s]
    lum, t = box.mean(2), SPARKLE[..., 0]
    # 흰 별이라 밝은 크림 배경에서는 차이가 4 정도뿐 → 배경 밝기로 기대한 차이의 60%를 넘으면 있는 것으로
    expect = t[t > .15].mean() * (255 - lum[t == 0].mean())
    if lum[t > .15].mean() - lum[t == 0].mean() < max(2, expect * .6):
        return a, False
    a = a.copy()
    a[y:y + s, x:x + s] = ((box - SPARKLE * 255) / (1 - SPARKLE)).clip(0, 255)
    return a, True


def key_green(a, name):
    """초록 배경이면 (투명 그림, 지운 조각 수, 잘라 낸 왼쪽 위 좌표), 아니면 None."""
    bg = np.median(np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]]), 0)
    if not (bg[1] > 200 and bg[0] < 60 and bg[2] < 60):
        return None
    a = a.copy()
    spill = a[..., 1] - np.maximum(a[..., 0], a[..., 2])
    for x0, y0, x1, y1 in GLASS.get(name, []):
        glass = np.zeros(spill.shape, bool)
        glass[y0:y1, x0:x1] = spill[y0:y1, x0:x1] > 6
        k = ((np.arange(a.shape[0]) - y0) / (y1 - y0)).clip(0, 1)[:, None, None]
        a[glass] = np.broadcast_to(SKY_TOP * (1 - k) + SKY_BOTTOM * k, a.shape)[glass]
        spill[glass] = 0
    s1 = bg[1] - max(bg[0], bg[2]) - 20
    alpha = ((s1 - spill) / (s1 - 15)).clip(0, 1)
    al = alpha[..., None]
    with np.errstate(divide='ignore', invalid='ignore'):
        fg = np.nan_to_num((a - (1 - al) * bg) / al).clip(0, 255)
    fg[..., 1] = np.where(alpha < 1, np.minimum(fg[..., 1], fg[..., [0, 2]].max(2)), fg[..., 1])
    n, lab, st, _ = cv2.connectedComponentsWithStats((alpha > 0).astype(np.uint8), connectivity=8)
    small = [i for i in range(1, n) if st[i, 4] < st[1:, 4].max() * .01]
    alpha[np.isin(lab, small)] = 0
    ys, xs = np.nonzero(alpha)
    pad = round(max(xs.max() - xs.min(), ys.max() - ys.min()) * .04)
    y0, y1 = max(ys.min() - pad, 0), min(ys.max() + pad + 1, a.shape[0])
    x0, x1 = max(xs.min() - pad, 0), min(xs.max() + pad + 1, a.shape[1])
    rgba = np.dstack([fg, alpha * 255])[y0:y1, x0:x1]
    return Image.fromarray(rgba.round().astype(np.uint8), 'RGBA'), len(small), (int(x0), int(y0))


def convert(src: Path) -> None:
    im = Image.open(src)
    im.load()
    if im.mode in ('RGBA', 'LA', 'P') and im.convert('RGBA').getextrema()[3][0] < 255:
        im, sparkle, note = im.convert('RGBA'), False, '원래 투명'
    else:
        a, sparkle = unsparkle(np.asarray(im.convert('RGB'), float))
        keyed = key_green(a, src.stem)
        if keyed:
            im, dropped, at = keyed
            note = f'초록 배경 지움 · 떨어진 조각 {dropped}개 지움 · 자른 자리 {at}'
        else:
            im, note = Image.fromarray(a.round().astype(np.uint8)), '불투명'
    w = MAX_W.get(src.stem, CARD_W if src.stem.startswith(CARD) else DEFAULT_W)
    if im.width > w:
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    out = src.with_suffix('.webp')
    im.save(out, 'WEBP', quality=QUALITY, method=6)
    keep = ROOT / 'assets' / '원본' / src.name
    keep.parent.mkdir(parents=True, exist_ok=True)
    if keep.exists():
        keep = keep.with_name(f'{src.stem}-{time.strftime("%Y%m%d%H%M%S")}{src.suffix}')
    shutil.move(str(src), str(keep))
    print(f'{src.relative_to(ROOT)} → {out.relative_to(ROOT)}  {im.width}x{im.height}  '
          f'{out.stat().st_size // 1024}KB  ✦ {"지움" if sparkle else "못 찾음"} · {note}  (원본: {keep.relative_to(ROOT)})')


def write_list() -> None:
    """대피계획/img/목록.js: 화면(대피계획/index.html)에서 본 그림 주소 → 확장자. webp 가 있으면 webp."""
    page = ROOT / '대피계획'
    found = {}
    for f in FOLDERS:
        for p in sorted((ROOT / f).glob('*')):
            if p.suffix.lower() in ('.webp', '.png'):
                key = os.path.relpath(p.with_suffix(''), page).replace(os.sep, '/')
                if found.get(key) != 'webp':
                    found[key] = p.suffix.lower()[1:]
    out = page / 'img' / '목록.js'
    out.write_text('/* tools/그림-변환.py 가 만든 목록입니다. 손으로 고치지 마세요(그림을 넣거나 지운 뒤 도구를 다시 돌리면 바뀜).\n'
                   '   화면은 여기 있는 그림만 불러옵니다. 없는 그림을 찾느라 콘솔 오류가 나지 않게. */\n'
                   f'window.그림목록 = {json.dumps(found, ensure_ascii=False, indent=1)};\n', encoding='utf-8')
    print(f'그림 목록: {out.relative_to(ROOT)} ({len(found)}장)')


def main() -> int:
    found = [p for f in FOLDERS for p in sorted((ROOT / f).glob('*'))
             if p.suffix.lower() in ('.png', '.jpg', '.jpeg')]
    if not found:
        print('바꿀 그림이 없어요. (공통/img, 대피계획/img 에 .png/.jpg 를 넣어 주세요)')
    for p in found:
        convert(p)
    write_list()
    return 0


if __name__ == '__main__':
    sys.exit(main())
