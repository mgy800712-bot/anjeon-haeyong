"""길 터줘용! 그림 손질: 긴 차 셋(버스·짐차·소방차)을 게임 칸 비율에 맞게 늘립니다(그냥 늘이면 창문·사다리가 뭉개져 가운데 무늬를 되풀이).

실행:  PYTHONIOENCODING=utf-8 py -3 tools/길터줘그림.py
- 먼저 tools/게임그림.py 로 assets/원본/묶음-길차-크림.png 을 '길차-크림 길차-파랑 길차-노랑 길차-보라 길차-하늘 길차-버스 길차-짐차 길차-소방차' 로 잘라 둔다.
- 두 번 돌리면 이미 긴 그림은 건너뛴다.
"""
import importlib.util
from pathlib import Path
from PIL import Image

_s = importlib.util.spec_from_file_location('게임그림', Path(__file__).with_name('게임그림.py'))
게임그림 = importlib.util.module_from_spec(_s); _s.loader.exec_module(게임그림)

for 이름, 비, 위, 아래, 되풀이 in (('버스', 2.81, 141, 237, True), ('짐차', 2.81, 190, 320, False), ('소방차', 2.6, 172, 249, True)):   # 비 = 세로/가로, 위~아래 = 늘릴 가운데(px)
    p = 게임그림.IMG / f'길차-{이름}.webp'; im = Image.open(p).convert('RGBA'); w, h = im.size
    if h / w > 2.3: continue
    넣 = round(w * 비) - h + (아래 - 위); 가운데 = im.crop((0, 위, w, 아래)); 띠 = Image.new('RGBA', (w, 넣))
    if 되풀이:
        n = max(1, round(넣 / 가운데.height)); 줄 = Image.new('RGBA', (w, 가운데.height * n))
        for i in range(n): 줄.paste(가운데, (0, i * 가운데.height))
        가운데 = 줄
    띠.paste(가운데.resize((w, 넣), Image.LANCZOS))
    out = Image.new('RGBA', (w, 위 + 넣 + h - 아래)); out.paste(im.crop((0, 0, w, 위))); out.paste(띠, (0, 위)); out.paste(im.crop((0, 아래, w, h)), (0, 위 + 넣))
    out.save(p, 'WEBP', quality=84, method=6); print(이름, im.size, '→', out.size)
게임그림.목록()
