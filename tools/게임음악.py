"""탈출해용 배경음악: Gemini 곡에서 좋은 부분만 잘라 끊김 없이 도는 토막으로 만들고 게임/audio/<이름>.js 로 씁니다.

실행:  PYTHONIOENCODING=utf-8 py -3 tools/게임음악.py        (ffmpeg 필요)
- 원본은 assets/원본/음악-*.mp3. 아래 표의 숫자(첫 박 · 빠르기 · 시작 마디 · 마디 수)는 소리를 재서 정했다.
- '차분'과 '급함'은 같은 빠르기·같은 길이라 게임이 동시에 틀어 놓고 크기만 바꾼다(박자가 어긋나지 않는다).
- 토막 앞뒤에 반대쪽 끝을 0.2초씩 더 붙인다: mp3 를 푸는 기기마다 생기는 짧은 밀림이 있어도 이어지는 자리가 끊기지 않는다.
- mp3 가 아니라 js(base64)인 까닭: 인터넷 없이 파일로 열어도(교육용 zip) 소리를 읽을 수 있게.
"""
import base64, json, subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SR, 덧 = 44100, 0.2
# 이름: (원본, 첫 박(초), 빠르기, 마디 수, 끝을 줄이며 마침(초), {토막: (시작 마디, 크기 dB)})
곡들 = {
    '탈출1': ('paws_on_the_floor', .040, 120, 16, 0, {'차분': (0, -19), '급함': (56, -15.5)}),
    '탈출2': ('garden_gate_gambit', .040, 120, 16, 0, {'차분': (0, -19), '급함': (32, -15.5)}),
    '시작': ('buttonwood_lane', .070, 100, 16, 2.0, {'차분': (0, -18)}),
}


def 읽기(p):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(p), '-af', 'highpass=f=45', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).astype(float)


def 토막(x, 처음, 길이, 줄임, 크기):
    a, n, m = round(처음 * SR), round(길이 * SR), round(.012 * SR)
    y = x[a:a + n].copy(); 문 = np.linspace(0, 1, m)
    y[-m:] = y[-m:] * (1 - 문) + x[a - m:a] * 문 if a >= m else y[-m:] * (1 - 문)   # 이어지는 자리 0.012초를 겹쳐 '틱' 소리를 없앤다
    if 줄임: k = round(줄임 * SR); y[-k:] *= np.cos(np.linspace(0, np.pi / 2, k)) ** 2
    y *= 10 ** (크기 / 20) / np.sqrt((y ** 2).mean()); 최 = np.abs(y).max()
    if 최 > .95: y = np.tanh(y / 최 * 1.6) / np.tanh(1.6) * .95 if 최 > 1.3 else y / 최 * .95
    d = round(덧 * SR); return np.concatenate([y[-d:], y, y[:d]])


out = ROOT / '게임' / 'audio'; out.mkdir(exist_ok=True)
for 이름, (원본, 첫, 빠르기, 마디, 줄임, 부분) in 곡들.items():
    x = 읽기(ROOT / 'assets' / '원본' / f'음악-{원본}.mp3'); 박 = 60 / 빠르기 * 4; 실 = {}
    for 부, (시작, 크기) in 부분.items():
        y = 토막(x, 첫 + 시작 * 박, 마디 * 박, 줄임, 크기)
        r = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '64k', '-map_metadata', '-1', '-f', 'mp3', '-'], input=y.astype(np.float32).tobytes(), capture_output=True, check=True)
        실[부] = base64.b64encode(r.stdout).decode(); print(f'{이름} {부}: {마디 * 박:.1f}초 {len(r.stdout) // 1024}KB 최고 {np.abs(y).max():.2f} 평균 {20 * np.log10(np.sqrt((y ** 2).mean())):.1f}dB')
    p = out / f'{이름}.js'
    p.write_text(f'/* tools/게임음악.py 가 만든 파일입니다. Gemini 곡 「{원본}」에서 자른 토막(mp3) */\n(window.탈출음악 = window.탈출음악 || {{}})[{json.dumps(이름, ensure_ascii=False)}] = {{ 길이: {마디 * 박:g}, 앞: {덧}, 부분: {json.dumps(실, ensure_ascii=False)} }};\n', encoding='utf-8')
    print(f'  → {p.relative_to(ROOT)} {p.stat().st_size // 1024}KB')
