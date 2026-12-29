"""게임 그림: Gemini 묶음 그림을 칸마다 잘라 초록 배경·반짝이를 지우고 게임/img/<이름>.webp 로 만든 뒤 게임/img/목록.js 를 새로 씁니다.

실행:  PYTHONIOENCODING=utf-8 py -3 tools/게임그림.py <묶음그림.png> <이름1> <이름2> ...   (읽는 순서: 왼쪽 위 → 오른쪽 → 다음 줄)
       한 장짜리(마을처럼 칸 없음): 이름 하나만 주면 통째로 씁니다.   --칸 2x1 : 초록 띠로 못 나눌 때 똑같이 나누기
       --목록만 : 그림은 그대로 두고 목록.js 만 새로 씀
- 자르기·초록 지우기·반짝이 지우기는 그림-나누기.py / 그림-변환.py 의 함수를 그대로 씁니다(같은 규칙).
- 묶음 원본은 assets/원본/묶음-<첫 이름>.png 로 옮깁니다.
"""
import argparse, importlib.util, json, shutil, sys
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
_s = importlib.util.spec_from_file_location('나누기', Path(__file__).with_name('그림-나누기.py'))
나누기 = importlib.util.module_from_spec(_s); _s.loader.exec_module(나누기)
변환 = 나누기.변환
IMG = ROOT / '게임' / 'img'
SPRITE_W, SCENE_W = 400, 900   # 사람·물건은 화면에서 커도 폭 200px 남짓(2배 화면 400), 배경은 화면 폭 가득


def 목록():
    found, size = {}, {}
    for p in sorted(IMG.glob('*.webp')):
        found[p.stem] = f'img/{p.name}'
        im = Image.open(p); px = im.convert('RGBA').getpixel((2, 2))
        size[p.stem] = [im.width, im.height] + ([] if px[3] < 255 else ['#%02X%02X%02X' % px[:3]])   # 불투명 그림은 가장자리 색(화면 남는 곳을 채움)
    (IMG / '목록.js').write_text('/* tools/게임그림.py 가 만든 목록입니다. 손으로 고치지 마세요.\n'
                                '   여기에 없는 그림은 화면이 단순한 도형으로 대신 그립니다(없는 파일을 부르지 않아 오류가 나지 않아요).\n'
                                '   게임그림크기: [가로, 세로, (배경 그림이면) 가장자리 색] — 그림이 다 불러와지기 전에도 자리를 계산하려고 */\n'
                                f'window.게임그림 = {json.dumps(found, ensure_ascii=False, indent=1)};\n'
                                f'window.게임그림크기 = {json.dumps(size, ensure_ascii=False)};\n', encoding='utf-8')
    print(f'그림 목록: {len(found)}장')


def 테색(im):
    """오려 낸 가장자리에 남은 초록 기운을 던다: 초록이 '가까운 안쪽의 초록 비율'보다 많은 만큼만 줄인다(밝기 무늬와 투명도는 그대로)."""
    a = np.asarray(im).astype(np.float32)
    안 = cv2.erode((a[..., 3] > 250).astype(np.uint8), np.ones((9, 9), np.uint8))
    거리, 표 = cv2.distanceTransformWithLabels(1 - 안, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    큰 = np.maximum(np.maximum(a[..., 0], a[..., 2]), 1)
    비 = np.zeros(표.max() + 1, np.float32); 비[표[안 > 0]] = (a[..., 1] / 큰)[안 > 0]
    한 = np.maximum(큰 * cv2.blur(비[표], (9, 9)) * 1.01, (a[..., 0] + a[..., 2]) / 2)   # 빨강·파랑의 가운데보다 낮추면 회색이 보랏빛이 된다
    칠 = (안 == 0) & (a[..., 3] > 0) & (거리 < 16)
    a[..., 1] = np.where(칠, np.minimum(a[..., 1], 한), a[..., 1])
    return Image.fromarray(a.round().astype(np.uint8), 'RGBA')


def 저장(a, name, full):
    keyed = None if full else 변환.key_green(a, name)
    im = 테색(keyed[0]) if keyed else Image.fromarray(a.round().astype(np.uint8))
    w = SCENE_W if full else SPRITE_W
    if im.width > w:
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    out = IMG / f'{name}.webp'
    im.save(out, 'WEBP', quality=82, method=6)
    print(f'{name}.webp  {im.width}x{im.height}  {out.stat().st_size // 1024}KB  {"투명" if keyed else "불투명"}')


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument('묶음', nargs='?'); ap.add_argument('이름', nargs='*')
    ap.add_argument('--칸'); ap.add_argument('--목록만', action='store_true')
    o = ap.parse_args()
    IMG.mkdir(parents=True, exist_ok=True)
    if o.목록만:
        목록(); return 0
    src = Path(o.묶음)
    a, sparkle = 변환.unsparkle(np.asarray(Image.open(src).convert('RGB'), float))
    if len(o.이름) == 1 and not o.칸:
        found = [(0, 0, a.shape[1], a.shape[0], True)]
    else:
        found = 나누기.grid(a, *map(int, o.칸.lower().split('x'))) if o.칸 else 나누기.tiles(a)
    if len(found) != len(o.이름):
        print(f'칸 {len(found)}개를 찾았는데 이름은 {len(o.이름)}개예요. --칸 2x2 처럼 나눌 모양을 주세요.'); return 1
    h, w = a.shape[:2]
    for (x0, y0, x1, y1, full), name in zip(found, o.이름):
        if full and len(found) > 1:
            d = round(min(x1 - x0, y1 - y0) * .01); x0, y0, x1, y1 = x0 + d, y0 + d, x1 - d, y1 - d
        elif not full:
            p = round(min(x1 - x0, y1 - y0) * .05); x0, y0, x1, y1 = max(x0 - p, 0), max(y0 - p, 0), min(x1 + p, w), min(y1 + p, h)
        저장(a[y0:y1, x0:x1], name, full)
    print(f'✦ {"지움" if sparkle else "못 찾음 — 그림 오른쪽 아래를 눈으로 확인"}')
    keep = ROOT / 'assets' / '원본' / f'묶음-{o.이름[0]}{src.suffix}'
    keep.parent.mkdir(parents=True, exist_ok=True)
    shutil.move(str(src), str(keep))
    print(f'묶음 원본: {keep.relative_to(ROOT)}')
    목록(); return 0


if __name__ == '__main__':
    sys.exit(main())
