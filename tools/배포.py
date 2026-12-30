# 배포본 만들기 (원본 파일은 건드리지 않음):  py -3 tools/배포.py
#   1) 교육용 zip — 찾아가는 안전교육(강사 노트북)·행사 부스용. 인터넷 없이 동작하고, 바깥 주소가 0개인지 검사한다.
#      설정 파일의 바깥 주소(대피소 찾기·게임 주소)는 비운다. 압축을 풀어 '우리 집 대피계획 열기.html'을 더블클릭.
#   2) 웹판 — 대피계획/index.html 에 카톡 미리보기(og) 태그, 미리보기 그림 img/og.jpg(시작 그림을 1200×630으로 자름)
#      웹판 첫 주소(index.html)는 대피계획/ 으로 넘긴다(게임배포.py 가 게임·대피계획을 고르는 화면으로 바꿈). 주소(WEB)가 있으면 포스터 QR(배포/포스터 QR.png·svg)도 만든다.
#   3) 검수표 PDF — tools/검수표.html 을 엣지(없으면 크롬)로 A4 가로 PDF로 (안전정책관·용인소방서에 보낼 것)
#   올리기(공개)는 py -3 tools/게임배포.py --올리기 로 한다. 여기서 --올리기 를 쓰면 게임이 빠지므로, 웹에 게임이 있으면 멈춘다.
# 결과는 저장소 안 배포/ (git에 넣지 않음). node tools/인쇄시험.js 가 배포/교육용 을 인터넷을 끊고 열어 본다.
import html
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
import zipfile
from pathlib import Path
from urllib.parse import quote

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / '배포'

# 웹판 주소(끝에 / 포함). GitHub Pages: 저장소 mgy800712-bot/anjeon-haeyong 의 gh-pages 가지.
# 비우면 og 그림·주소 태그와 포스터 QR을 빼고 만든다(카톡은 og:image 를 절대 주소로만 읽음).
WEB = 'https://mgy800712-bot.github.io/anjeon-haeyong/'

VERSION = re.search(r"const VERSION = '([^']+)'", (ROOT / '대피계획/화면.js').read_text(encoding='utf-8')).group(1)
EDU_NAME = f'우리 집 대피계획 (교육용) v{VERSION}'
IMAGES = [p.relative_to(ROOT).as_posix() for d in ('대피계획/img', '공통/img')
          for p in sorted((ROOT / d).glob('*')) if p.suffix in ('.webp', '.png')]
FILES = ['대피계획/index.html', '대피계획/화면.js', '대피계획/계획.js', '대피계획/대피계획.css', '대피계획/img/목록.js',
         '공통/색.css', '공통/우리시-설정.js', '공통/행동요령.js'] + IMAGES
TEXT = ('.html', '.js', '.css', '.txt')
EXTERNAL = re.compile(r'(?i)\b(?:https?|wss?|ftp)://|\b(?:src|href|url|action)\s*[=(]\s*["\']?//')

OPENER = '''<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><title>{title}</title>
<meta http-equiv="refresh" content="0; url={url}"></head>
<body><p><a href="{url}">{title} 열기</a></p></body></html>
'''
GUIDE = f'''우리 집 대피계획 — 교육용 v{VERSION}

■ 여는 법
1. zip 파일의 압축을 먼저 풀어 주세요. 압축을 풀지 않고 열면 그림과 글이 나오지 않아요.
2. 「우리 집 대피계획 열기.html」을 더블클릭하면 크롬·엣지에서 열려요.
   인터넷이 없어도 돼요. 입력한 내용은 저장하지도 보내지도 않아요.

■ 행사 부스에서
「행사 부스용 열기 (1분 뒤 처음으로).html」로 여세요.
1분 동안 손대지 않으면 입력한 내용이 지워지고 처음 화면으로 돌아가요(40초에 알림이 떠요).
다음 사람이 앞사람 내용을 보지 않게, 이 화면에서는 인쇄만 돼요(PDF·폰 그림 저장 단추 없음).
웹판에서는 주소 끝에 ?행사 를 붙이면 같은 화면이 돼요.

■ 인쇄
결과 화면의 [A4로 인쇄]를 누르고 용지를 A4로 고르세요. 계획서는 A4 한 장에 나와요.

■ 고치기
기관 표시·문의처는 공통/우리시-설정.js 를 메모장으로 열어 따옴표 안만 고치세요.
이 교육용 판에는 인터넷 주소(대피소 찾기 등)를 넣지 마세요.
'''


def build(dst, patch):
    """FILES 를 dst 로 복사한다. 글 파일은 patch(경로, 내용)가 돌려준 내용으로 쓴다."""
    if dst.exists():
        shutil.rmtree(dst)
    for f in FILES:
        src, out = ROOT / f, dst / f
        out.parent.mkdir(parents=True, exist_ok=True)
        if src.suffix in TEXT:
            s = patch(f, src.read_text(encoding='utf-8'))
            if f == '공통/우리시-설정.js' and not any(x.startswith('게임/') for x in FILES):
                s = re.sub(r'(게임주소:\s*)"[^"]*"', r'\1""', s)   # 게임을 같이 싣지 않는 동안은 '게임으로 연습하기' 단추를 숨김
            out.write_text(s, encoding='utf-8')
        else:
            shutil.copyfile(src, out)


def edu_patch(f, s):
    if f == '공통/우리시-설정.js':
        s = re.sub(r'"(?:[a-z]+:)?//[^"]*"', '""', s)   # 바깥 주소 설정은 비움
    if f == '대피계획/화면.js':
        s = s.replace(f"const VERSION = '{VERSION}'", f"const VERSION = '{VERSION} 교육용'", 1)
    return s


def og_meta():
    tags = [('og:type', 'website'), ('og:locale', 'ko_KR'), ('og:site_name', '우리 집 대피계획'),
            ('og:title', '우리 가족 대피계획, 5분이면 만들어요'),
            ('og:description', '질문에 답하면 우리 가족 맞춤 대피계획서 한 장이 나와요. 설치·가입 없이, 입력한 내용은 저장하지도 보내지도 않아요.')]
    if WEB:
        page = quote(WEB + '대피계획/', safe=':/%')
        tags += [('og:url', page), ('og:image', page + 'img/og.jpg'), ('og:image:width', '1200'), ('og:image:height', '630'),
                 ('og:image:alt', '아파트 단지 앞에서 대피계획을 함께 보는 가족 그림')]
    return ''.join(f'<meta property="{k}" content="{html.escape(v)}">\n' for k, v in tags)


def web_patch(f, s):
    if f != '대피계획/index.html':
        return s
    assert s.count('</head>') == 1
    return s.replace('</head>', og_meta() + '</head>')


def og_image(dst):
    # 시작 그림(3:2)을 카톡 미리보기 비율(1200×630)로: 가족이 잘리지 않게 아래쪽을 더 남긴다
    im = Image.open(ROOT / '공통/img/시작-가족.webp').convert('RGB')
    h = round(im.width * 630 / 1200)
    top = round((im.height - h) * 0.75)
    im.crop((0, top, im.width, top + h)).resize((1200, 630), Image.LANCZOS).save(dst, quality=85, optimize=True, progressive=True)


def poster_qr():
    import qrcode, qrcode.image.svg   # 주소가 정해졌을 때만 필요(pip: qrcode)
    q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_Q, box_size=24, border=4)   # 긁혀도 읽히게 Q
    q.add_data(WEB)
    q.make(fit=True)
    png = q.make_image(fill_color='black', back_color='white')
    png.save(OUT / '포스터 QR.png')
    q.make_image(image_factory=qrcode.image.svg.SvgPathImage).save(str(OUT / '포스터 QR.svg'))   # 인쇄는 svg가 깨끗함
    return f'{WEB} → 배포/포스터 QR.png({png.size[0]}px)·svg'


def publish(web):
    """배포/웹판 을 origin 의 gh-pages 가지에 올린다(GitHub Pages 가 보여 주는 가지). 작업 중인 가지·파일은 건드리지 않는다."""
    env = {**os.environ, 'GIT_INDEX_FILE': str(ROOT / '.git/pages-index')}

    def git(*a, check=True):
        r = subprocess.run(['git', f'--git-dir={ROOT / ".git"}', f'--work-tree={web}', *a], cwd=web, env=env,
                           capture_output=True, text=True, encoding='utf-8')
        if check and r.returncode:
            raise SystemExit(f'git {a[0]} 실패: {r.stderr.strip()}')
        return r.stdout.strip()

    Path(env['GIT_INDEX_FILE']).unlink(missing_ok=True)
    git('add', '-A')
    tree = git('write-tree')
    parent = git('rev-parse', '-q', '--verify', 'refs/heads/gh-pages^{commit}', check=False)
    if parent and git('ls-tree', parent, '게임') and not (web / '게임').exists():
        raise SystemExit('올리지 않았어요: 이대로 올리면 웹에서 게임이 지워져요. py -3 tools/게임배포.py --올리기 를 쓰세요.')
    if parent and git('rev-parse', parent + '^{tree}') == tree:
        return '바뀐 것이 없어 올리지 않음'
    commit = git('commit-tree', tree, *(['-p', parent] if parent else []), '-m',
                 f'웹판 v{VERSION} (tools/배포.py --올리기)\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>')
    git('update-ref', 'refs/heads/gh-pages', commit)
    git('push', 'origin', 'gh-pages')
    return f'gh-pages {commit[:7]} → {WEB} (GitHub가 1~2분 뒤 바꿈)'


def review_pdf():
    exe = next((p for p in (r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
                            r'C:\Program Files\Google\Chrome\Application\chrome.exe') if Path(p).exists()), None)
    if not exe:
        return '엣지·크롬이 없어 건너뜀'
    out = OUT / f'검수표 v{VERSION}.pdf'
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as profile:   # 쓰던 브라우저와 섞이지 않게
        subprocess.run([exe, '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
                        f'--user-data-dir={profile}', '--no-pdf-header-footer', f'--print-to-pdf={out}',
                        (ROOT / 'tools/검수표.html').as_uri()], check=True, capture_output=True, timeout=120)
        # 엣지 158부터는 실행 파일이 먼저 끝나고 PDF는 조금 뒤에 써진다: 끝(%%EOF)까지 써질 때를 기다린다
        for _ in range(600):
            if out.exists() and out.read_bytes().rstrip().endswith(b'%%EOF'):
                break
            time.sleep(0.1)
        else:
            raise SystemExit(f'검수표 PDF가 만들어지지 않았어요: {out}')
    pdf = out.read_bytes().decode('latin-1')
    pages = len(re.findall(r'/Type\s*/Page(?![s\w])', pdf))
    box = re.search(r'/MediaBox\s*\[\s*0 0 ([\d.]+) ([\d.]+)', pdf)
    shape = 'A4 가로' if box and float(box.group(1)) > float(box.group(2)) else f'용지 확인 필요 {box.groups() if box else ""}'
    return f'{out.relative_to(ROOT)} ({pages}쪽, {shape})'


def main():
    if not sys.stdout.isatty():
        sys.stdout.reconfigure(encoding='utf-8')   # 파이프로 받을 때(Git Bash 등) 한글이 깨지지 않게
    OUT.mkdir(exist_ok=True)

    # 1) 교육용
    edu = OUT / '교육용'
    build(edu, edu_patch)
    (edu / '우리 집 대피계획 열기.html').write_text(OPENER.format(title='우리 집 대피계획', url='대피계획/index.html'), encoding='utf-8')
    (edu / '행사 부스용 열기 (1분 뒤 처음으로).html').write_text(
        OPENER.format(title='우리 집 대피계획 (행사 부스용)', url='대피계획/index.html?행사'), encoding='utf-8')
    (edu / '사용 안내.txt').write_text(GUIDE, encoding='utf-8-sig')   # 메모장에서 글자가 깨지지 않게 BOM
    bad = [f'{p.relative_to(edu)}: {m.group(0)}' for p in sorted(edu.rglob('*')) if p.suffix in TEXT
           for m in EXTERNAL.finditer(p.read_text(encoding='utf-8-sig'))]
    if bad:
        raise SystemExit('교육용에 바깥 주소가 남아 있어요:\n  ' + '\n  '.join(bad))
    for old in OUT.glob('우리 집 대피계획 (교육용) v*.zip'):
        old.unlink()
    z = OUT / f'{EDU_NAME}.zip'
    files = [p for p in sorted(edu.rglob('*')) if p.is_file()]
    with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as zf:   # 한글 파일 이름은 UTF-8 표시로 들어감
        for p in files:
            zf.write(p, f'{EDU_NAME}/{p.relative_to(edu).as_posix()}')
    print(f'교육용: {z.relative_to(ROOT)} (파일 {len(files)}개, {z.stat().st_size // 1024}KB) · 바깥 주소 0개')

    # 2) 웹판
    web = OUT / '웹판'
    build(web, web_patch)
    og_image(web / '대피계획/img/og.jpg')
    # 첫 주소(QR이 가리키는 곳)는 대피계획/ 으로 넘기고, 카톡이 이 주소를 읽어도 미리보기가 나오게 og 태그를 같이 둔다
    (web / 'index.html').write_text(OPENER.format(title='우리 집 대피계획', url='대피계획/').replace('</head>', og_meta() + '</head>'), encoding='utf-8')
    (web / '.nojekyll').write_text('')   # GitHub Pages 가 파일을 가공하지 않게
    print(f'웹판: {web.relative_to(ROOT)} · og 미리보기 그림 1200×630 ({(web / "대피계획/img/og.jpg").stat().st_size // 1024}KB) · '
          + (f'주소 {WEB}' if WEB else '주소가 아직 없어 og 그림·주소 태그는 뺌 (tools/배포.py 의 WEB)'))
    for old in OUT.glob('포스터 QR.*'):
        old.unlink()
    if WEB:
        print('포스터 QR:', poster_qr())

    # 3) 검수표 PDF
    for old in OUT.glob('검수표 v*.pdf'):
        old.unlink()
    print('검수표:', review_pdf())

    if '--올리기' in sys.argv[1:]:
        if not WEB:
            raise SystemExit('WEB 주소가 비어 있어 올리지 않았어요.')
        print('웹판 올리기:', publish(web))


if __name__ == '__main__':
    main()
