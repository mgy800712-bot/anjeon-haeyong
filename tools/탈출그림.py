"""탈출해용 그림 손질: 받은 달리기 그림 한 장에서 달리는 장면 넷(벌림 · 모음 · 반대 발 · 모음)을 만들고, 시작 화면의 장작을 지웁니다.

실행:  PYTHONIOENCODING=utf-8 py -3 tools/탈출그림.py
- 먼저 tools/게임그림.py 로 assets/원본/묶음-나-달림.png 을 '나-달림 버림1 버림2 나-달림뒤' 로, 묶음-탈출-시작.png 을 '탈출-시작 탈출-성공' 으로 잘라 둔다.
- 받은 그림 ①②가 같은 발이라, 다리(바지·신발)와 윗몸을 색으로 나눠 다리만 뒤집거나 모은다.
- 나-달림.webp · 나-달림뒤.webp 은 다 쓴 뒤 지운다(게임은 1~4만 쓴다). 두 번 돌리면 할 일이 없어 그냥 끝난다.
"""
import importlib.util
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

_s = importlib.util.spec_from_file_location('게임그림', Path(__file__).with_name('게임그림.py'))
게임그림 = importlib.util.module_from_spec(_s); _s.loader.exec_module(게임그림)
IMG = 게임그림.IMG


def 나눔(im, 위, 왼, 오):
    """(다리, 윗몸). 위 = 다리가 시작되는 높이(비율), 왼~오 = 엉덩이 폭(비율)"""
    a = np.asarray(im).copy(); h, w = a.shape[:2]; hsv = cv2.cvtColor(a[..., :3], cv2.COLOR_RGB2HSV)
    후드 = ((hsv[..., 1] > .52 * 255) & (hsv[..., 0] > 12) & (hsv[..., 0] < 30)).astype(np.uint8)
    후드 = cv2.morphologyEx(후드, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    아래 = np.arange(h)[:, None] > h * 위; m = 아래 & (후드 == 0) & (a[..., 3] > 0)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8), connectivity=8)
    m = np.isin(lab, [i for i in range(1, n) if st[i][4] > 900])
    m = cv2.dilate(m.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool) & (a[..., 3] > 0) & 아래
    다리, 몸 = a.copy(), a.copy(); 다리[~m, 3] = 0; 몸[m, 3] = 0
    for x in range(int(w * 왼), int(w * 오)):   # 바지를 윗옷 밑으로 조금 늘려 뒤집어도 빈틈이 없게
        ys = np.where(다리[:, x, 3] > 200)[0]
        if len(ys) and ys[0] < h * .75:
            y = ys[0] + 5; 다리[max(0, y - 34):y, x] = 다리[y, x]; 다리[max(0, y - 34):y, x, 3] = 255
    return Image.fromarray(다리), Image.fromarray(몸)


def 장면(다리, 몸, k, cx, P=70):
    """k = 다리 벌림(1 그대로 · 0.5 모음 · 음수는 반대 발)"""
    w, h = 몸.size; out = Image.new('RGBA', (w + 2 * P, h)); y0 = int(h * .6)
    d, c = (다리.transpose(Image.FLIP_LEFT_RIGHT), w - cx) if k < 0 else (다리, cx)
    for j in range(0, h - y0, 2):
        폭 = 1 + (abs(k) - 1) * min(1, max(0, j / (h - y0) - .22) * 2.4); 줄 = d.crop((0, y0 + j, w, min(h, y0 + j + 2)))
        out.alpha_composite(줄.resize((max(1, round(w * 폭)), 줄.height), Image.BILINEAR), (P + round(cx - c * 폭), y0 + j))
    out.alpha_composite(몸, (P, 0)); return out


for 이름, 위, 왼, 오, 가운데 in (('나-달림', .672, .36, .72, .52), ('나-달림뒤', .655, .30, .70, .50)):
    src = IMG / f'{이름}.webp'
    if not src.exists(): continue
    im = Image.open(src).convert('RGBA'); cx = int(im.width * 가운데); 넷 = [장면(*나눔(im, 위, 왼, 오), k, cx) for k in (1, .5, -1, -.5)]
    상자 = [g.getchannel('A').point(lambda v: 255 * (v > 8)).getbbox() for g in 넷]; 반 = max(max(70 + cx - b[0], b[2] - 70 - cx) for b in 상자)
    for i, g in enumerate(넷):   # 네 장면의 몸이 같은 자리에 오게 자른다
        g = g.crop((70 + cx - 반, 0, 70 + cx + 반, im.height)); g.resize((round(g.width * 300 / g.height), 300), Image.LANCZOS).save(IMG / f'{이름}{i + 1}.webp', 'WEBP', quality=84, method=6)
    src.unlink()

p = IMG / '탈출-시작.webp'; a = cv2.cvtColor(np.asarray(Image.open(p).convert('RGB')), cv2.COLOR_RGB2BGR)
if a[351, 166].sum() < 330:   # 장작(짙은 갈색)이 아직 있으면
    m = np.zeros(a.shape[:2], np.uint8); cv2.fillPoly(m, [np.array([[134, 340], [148, 340], [160, 345], [178, 345], [190, 339], [201, 339], [196, 343], [186, 353], [178, 359], [160, 359], [150, 355], [136, 356]])], 255)
    Image.fromarray(cv2.cvtColor(cv2.inpaint(a, m, 4, cv2.INPAINT_TELEA), cv2.COLOR_BGR2RGB)).save(p, 'WEBP', quality=88, method=6); print('장작 지움')
게임그림.목록()
