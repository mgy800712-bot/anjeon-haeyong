"""첫 화면 단추에 얹는 작은 그림 넷을 이미 있는 그림에서 잘라 만들고 목록.js 를 새로 씁니다.

실행:  PYTHONIOENCODING=utf-8 py -3 tools/메뉴그림.py
"""
import importlib.util
from pathlib import Path
from PIL import Image, ImageDraw

_s = importlib.util.spec_from_file_location('게임그림', Path(__file__).with_name('게임그림.py'))
게임그림 = importlib.util.module_from_spec(_s); _s.loader.exec_module(게임그림)
IMG = 게임그림.IMG
그림 = lambda n: Image.open(IMG / f'{n}.webp').convert('RGBA')


def 얹기(판, im, 높이, x, y, 돌림=0):   # x, y = 가운데 아래
    im = im.resize((round(im.width * 높이 / im.height), 높이), Image.LANCZOS)
    if 돌림: im = im.rotate(돌림, Image.BICUBIC, expand=True)
    판.alpha_composite(im, (round(x - im.width / 2), round(y - im.height)))


def 저장(im, 이름):
    im.convert('RGB').save(IMG / f'메뉴-{이름}.webp', 'WEBP', quality=82, method=6); print(이름, im.size, (IMG / f'메뉴-{이름}.webp').stat().st_size // 1024, 'KB')


# 배우기: 마을 / 대피계획: 냉장고에 붙인 계획을 보는 가족
마을 = 그림('마을'); 저장(마을.crop((30, 250, 834, 786)).resize((330, 220), Image.LANCZOS), '배우기')
가족 = Image.open(게임그림.ROOT / '대피계획/img/완성-가족.webp').convert('RGBA'); k = 가족.width / 1248
저장(가족.crop(tuple(round(v * k) for v in (380, 190, 1010, 610))).resize((330, 220), Image.LANCZOS), '계획')

# 설정: 휴대폰 화면의 조절 막대를 손가락으로 만지는 모습 (4배로 그려 줄인다)
판 = Image.new('RGBA', (1320, 880), '#F6E3C4'); 폰 = 그림('휴대폰'); 폰 = 폰.resize((round(폰.width * 3.1), round(폰.height * 3.1)), Image.LANCZOS); d = ImageDraw.Draw(폰)
for i, (색, 자리) in enumerate((('#2E7D5B', .8), ('#C24D34', .56), ('#E0A021', .3))):
    왼, 오, y = 폰.width * .2, 폰.width * .8, 폰.height * (.15 + i * .16); 점 = 왼 + (오 - 왼) * 자리
    d.rounded_rectangle((왼, y - 26, 오, y + 26), 26, fill='#FFFFFF'); d.rounded_rectangle((왼, y - 26, 점, y + 26), 26, fill=색); d.ellipse((점 - 56, y - 56, 점 + 56, y + 56), fill=색, outline='#FFFFFF', width=12)
판.alpha_composite(폰, (240, 70)); 얹기(판, 그림('가리키는손'), 700, 900, 1010, 28)
저장(판.resize((330, 220), Image.LANCZOS), '설정')

# 도전: 운동장에서 달리는 아이와 안전 물건
판 = 그림('학교운동장'); w = 판.width; 판 = 판.resize((800, round(판.height * 800 / w)), Image.LANCZOS); 위 = round(판.height * .3); 판 = 판.crop((0, 위, 800, 위 + 400))
얹기(판, 그림('자동심장충격기'), 190, 660, 395); 얹기(판, 그림('소화기-몸통'), 250, 330, 392); 얹기(판, 그림('나-달림1'), 360, 490, 396)
저장(판.resize((420, 210), Image.LANCZOS), '도전')

# 긴 도전 게임 두 가지. 글이 아래를 덮으므로 볼 것은 위쪽 반에 둔다
저장(그림('탈출-시작').crop((90, 195, 430, 422)).resize((330, 220), Image.LANCZOS), '탈출')
저장(그림('길터줘-시작').crop((89, 405, 509, 685)).resize((330, 220), Image.LANCZOS), '길터줘')
게임그림.목록()
