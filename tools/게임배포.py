# 「안전해용!」 게임 배포본 (원본 파일은 건드리지 않음):  py -3 tools/게임배포.py
#   0) node tools/게임점검.js --검수표 — 점검이 통과해야 계속하고, tools/게임검수표.html 을 새로 만든다
#   1) 교육용 zip — 배포/안전해용 게임 (교육용) v….zip. 인터넷 없이 동작하고 바깥 주소가 0개인지 검사한다.
#      게임 안 '우리 집 대피계획 만들기' 단추가 열리도록 대피계획도 함께 넣는다(tools/배포.py 의 교육용과 같은 고침).
#   2) 웹판 — 배포/웹판/게임/ : 카톡 미리보기(og) 태그 + 미리보기 그림 게임/img/og.jpg(실제 게임 화면 3장, tools/게임캡처.js).
#      웹판 첫 주소는 저장소의 index.html(게임·대피계획 고르는 화면)로 바꾼다.
#      배포/웹판 은 tools/배포.py 가 만드는 대피계획 웹판이다(같은 GitHub Pages 주소). 그 안에 게임만 더하므로 배포.py 를 먼저 돌린다.
#   3) 검수표 PDF — tools/게임검수표.html → 배포/게임 검수표 v….pdf (A4 가로, 안전정책과·용인소방서에 보낼 것)
#      검수 요청서 PDF — tools/검수요청서.html → 배포/검수 요청서.pdf (검수표 두 개와 함께 보내는 A4 한 장)
#      수업 안내 PDF — tools/수업안내.html → 배포/수업 안내.pdf (안전교육 강사에게 주는 A4 한 장)
#      제안서 PDF — tools/제안서.html → 배포/제안서.pdf (시에 내는 제안서 A4 두 쪽, 이용 권리 안내 포함)
#   py -3 tools/게임배포.py --올리기  → 위를 만든 뒤 배포/웹판(대피계획+게임)을 gh-pages 에 올린다(=웹판 갱신, 공개됨).
import html
import re
import shutil
import subprocess
import sys
import tempfile
import time
import zipfile
from pathlib import Path
from urllib.parse import quote

from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
import 배포 as D   # 대피계획 배포본: 파일 목록·교육용 고침·바깥 주소 검사·여는 파일·PDF·올리기를 같이 쓴다

ROOT, OUT = D.ROOT, D.OUT
VERSION = re.search(r"버전: '([^']+)'", (ROOT / '게임/js/틀.js').read_text(encoding='utf-8')).group(1)
EDU_NAME = f'안전해용 게임 (교육용) v{VERSION}'
GAME = sorted(p.relative_to(ROOT).as_posix() for d in ('게임/js', '게임/mg', '게임/img', '게임/audio') for p in (ROOT / d).glob('*')
              if p.suffix in ('.js', '.webp', '.png')) + ['게임/index.html', '게임/탈출.html', '게임/길터줘.html']
FILES = GAME + [f for f in D.FILES if f not in GAME]   # 게임 + 공통 + 대피계획
OG_SHOTS = ['mg01', '마을', 'mg07']   # 미리보기 그림에 넣을 화면(소화기 · 안전 마을 · 도움 요청)

GUIDE = f'''안전해용! 안전 미니게임 — 교육용 v{VERSION}

■ 여는 법
1. zip 파일의 압축을 먼저 풀어 주세요. 압축을 풀지 않고 열면 그림과 글이 나오지 않아요.
2. 「안전해용 게임 열기.html」을 더블클릭하면 크롬·엣지에서 열려요. 인터넷이 없어도 돼요.
   이름 같은 입력값은 저장하지도 보내지도 않아요(이 기기에는 설정과 최고 점수만 남아요).

■ 쓰는 법
- 도전: 몇 초짜리 짧은 미니게임이 이어 나와요. 하트 3개.
- 탈출해용!: 불이 번지는 건물에서 5층부터 1층까지 내려가는 긴 도전 게임이에요. 건물이 날마다 바뀌고 배경음악이 나와요.
- 길 터줘용!: 소방차가 지나갈 길을 막은 차를 차례로 빼는 퍼즐이에요. 단계가 오를수록 차가 많아져요.
- 주제별 배우기: 안전 마을에서 건물(아파트·학교·호수공원·겨울 도로·네거리)을 누르면 그 주제를 차례로 배워요.
- 어르신·저학년은 설정에서 「천천히 모드」를 켜세요. 가슴압박 박자(1분에 100~120번)는 어떤 모드에서도 같아요.
- 시연·검수: 제목을 세 번 누르거나 키보드 A → 미니게임 목록에서 바로 실행(행사 모드에서는 안 열림).

■ 행사 부스에서
「행사 부스용 열기 (한 판 2분).html」로 여세요.
- 한 판은 최대 2분. 시간이 다 되면 그 판을 마치고 결과로 가요(웹판은 주소 끝에 ?행사, 90초면 ?행사=90).
- 결과에서 별명(3~6자)을 쓰면 「오늘의 순위」에 올라가요. 실제 이름은 쓰지 말라고 안내해 주세요.
  순위는 이 기기에만 남고, 날짜가 바뀌면 새로 시작해요.
- 1분 동안 손대지 않으면 처음 화면으로 돌아가요.
- 행사가 끝나면 설정 → 「오늘의 순위 · 최고 점수 지우기 (직원용)」 → 「지우기」라고 써서 지워요.

■ 함께 든 것
「우리 집 대피계획 열기.html」 — 질문에 답하면 우리 가족 대피계획서 한 장이 나오는 도구(게임 시작 화면의 단추와 같아요).

■ 고치기
기관 표시·문의처는 공통/우리시-설정.js, 행동요령 문구는 공통/행동요령.js 를 메모장으로 열어 따옴표 안만 고치세요.
이 교육용 판에는 인터넷 주소를 넣지 마세요.
'''


def build(dst, patch):
    """FILES 를 dst 로 복사한다(dst 는 지우지 않음). 글 파일은 patch(경로, 내용)가 돌려준 내용으로 쓴다."""
    for f in FILES:
        src, out = ROOT / f, dst / f
        out.parent.mkdir(parents=True, exist_ok=True)
        if src.suffix in D.TEXT:
            out.write_text(patch(f, src.read_text(encoding='utf-8')), encoding='utf-8')
        else:
            shutil.copyfile(src, out)


def edu_patch(f, s):
    if f == '게임/js/틀.js':
        s = s.replace(f"버전: '{VERSION}'", f"버전: '{VERSION} 교육용'", 1)
    return D.edu_patch(f, s)


def og_meta():
    page = quote(D.WEB + '게임/', safe=':/%')
    tags = [('og:type', 'website'), ('og:locale', 'ko_KR'), ('og:site_name', '안전해용!'),
            ('og:title', '안전해용! 3초 안전 미니게임'),
            ('og:description', '불·지진·응급처치·겨울 안전을 몇 초짜리 게임으로 연습해요. 설치·가입 없이, 개인정보를 모으지 않아요.'),
            ('og:url', page), ('og:image', page + 'img/og.jpg'), ('og:image:width', '1200'), ('og:image:height', '630'),
            ('og:image:alt', '소화기로 불 끄기 · 안전 마을 · 쓰러진 사람 도움 요청 게임 화면')]
    return ''.join(f'<meta property="{k}" content="{html.escape(v)}">\n' for k, v in tags)


def web_patch(f, s):
    if f != '게임/index.html':
        return D.web_patch(f, s)   # 대피계획 index.html 은 배포.py 와 같은 og 태그로
    assert s.count('</head>') == 1
    return s.replace('</head>', og_meta() + '</head>')


def og_image(dst):
    """실제 게임 화면 3장을 크림색 바탕에 나란히(1200×630)."""
    with tempfile.TemporaryDirectory() as shots:
        subprocess.run(['node', str(ROOT / 'tools/게임캡처.js'), shots, *(f'{n}={q}' for n, q in
                        (('mg01', '?mg=1'), ('마을', '?마을'), ('mg07', '?mg=7')))], check=True, capture_output=True)
        ims = [Image.open(Path(shots) / f'{n}.png').convert('RGB') for n in OG_SHOTS]
    bg = Image.new('RGB', (1200, 630), (243, 233, 220))
    h = 570
    w = round(ims[0].width * h / ims[0].height)
    gap = 36
    x = (1200 - 3 * w - 2 * gap) // 2
    for im in ims:
        im = im.resize((w, h), Image.LANCZOS)
        mask = Image.new('L', (w, h))
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, w - 1, h - 1], 22, fill=255)
        bg.paste(im, (x, 30), mask)
        x += w + gap
    bg.save(dst, quality=85, optimize=True, progressive=True)


def review_pdf(원본, 이름):
    exe = next((p for p in (r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
                            r'C:\Program Files\Google\Chrome\Application\chrome.exe') if Path(p).exists()), None)
    if not exe:
        return '엣지·크롬이 없어 건너뜀'
    out = OUT / 이름
    out.unlink(missing_ok=True)
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as profile:
        subprocess.run([exe, '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
                        f'--user-data-dir={profile}', '--no-pdf-header-footer', f'--print-to-pdf={out}',
                        (ROOT / 원본).as_uri()], check=True, capture_output=True, timeout=120)
        for _ in range(600):   # 엣지는 PDF를 조금 뒤에 다 쓴다(배포.py 와 같음)
            if out.exists() and out.read_bytes().rstrip().endswith(b'%%EOF'):
                break
            time.sleep(0.1)
        else:
            raise SystemExit(f'검수표 PDF가 만들어지지 않았어요: {out}')
    pages = len(re.findall(r'/Type\s*/Page(?![s\w])', out.read_bytes().decode('latin-1')))
    return f'{out.relative_to(ROOT)} ({pages}쪽)'


def main():
    if not sys.stdout.isatty():
        sys.stdout.reconfigure(encoding='utf-8')
    r = subprocess.run(['node', str(ROOT / 'tools/게임점검.js'), '--검수표'], capture_output=True, text=True, encoding='utf-8')
    if r.returncode:
        raise SystemExit('게임 점검 실패 — 배포본을 만들지 않았어요:\n' + r.stdout[-2000:] + r.stderr[-1000:])
    print(r.stdout.strip().splitlines()[0])
    for 이름, 점검 in (('탈출해용', '탈출점검.js'), ('길 터줘용', '길터줘점검.js')):
        r = subprocess.run(['node', str(ROOT / 'tools' / 점검), '60'], capture_output=True, text=True, encoding='utf-8')
        if r.returncode:
            raise SystemExit(이름 + ' 점검 실패 — 배포본을 만들지 않았어요:\n' + r.stdout[-2000:] + r.stderr[-1000:])
    OUT.mkdir(exist_ok=True)

    # 1) 교육용
    edu = OUT / '게임교육용'
    shutil.rmtree(edu, ignore_errors=True)
    build(edu, edu_patch)
    (edu / '안전해용 게임 열기.html').write_text(D.OPENER.format(title='안전해용!', url='게임/index.html'), encoding='utf-8')
    (edu / '행사 부스용 열기 (한 판 2분).html').write_text(D.OPENER.format(title='안전해용! (행사 부스용)', url='게임/index.html?행사'), encoding='utf-8')
    (edu / '우리 집 대피계획 열기.html').write_text(D.OPENER.format(title='우리 집 대피계획', url='대피계획/index.html'), encoding='utf-8')
    (edu / '사용 안내.txt').write_text(GUIDE, encoding='utf-8-sig')
    bad = [f'{p.relative_to(edu)}: {m.group(0)}' for p in sorted(edu.rglob('*')) if p.suffix in D.TEXT
           for m in D.EXTERNAL.finditer(p.read_text(encoding='utf-8-sig'))]
    if bad:
        raise SystemExit('교육용에 바깥 주소가 남아 있어요:\n  ' + '\n  '.join(bad))
    for old in OUT.glob('안전해용 게임 (교육용) v*.zip'):
        old.unlink()
    z = OUT / f'{EDU_NAME}.zip'
    files = [p for p in sorted(edu.rglob('*')) if p.is_file()]
    with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for p in files:
            zf.write(p, f'{EDU_NAME}/{p.relative_to(edu).as_posix()}')
    with tempfile.TemporaryDirectory() as shots:   # 인터넷을 끊고 열어 봄: 시작 · 미니게임 · 탈출해용 · 길 터줘용 · 대피계획 단추가 가는 곳
        r = subprocess.run(['node', str(ROOT / 'tools/게임캡처.js'), shots, '--교육용', '시작=', 'mg08=?mg=8', '마을=?마을', '탈출=탈출.html', '길터줘=길터줘.html', '대피=../대피계획/index.html'],
                           capture_output=True, text=True, encoding='utf-8')
        if r.returncode:
            raise SystemExit('교육용을 인터넷 없이 열다가 오류:\n' + r.stdout + r.stderr)
    print(f'교육용: {z.relative_to(ROOT)} (파일 {len(files)}개, {z.stat().st_size // 1024}KB) · 바깥 주소 0개 · 인터넷 없이 열어 봄(오류 0)')

    # 2) 웹판(대피계획 웹판에 게임을 더함)
    web = OUT / '웹판'
    if not (web / '대피계획/index.html').exists():
        raise SystemExit('배포/웹판 이 없어요. 먼저 py -3 tools/배포.py 로 대피계획 웹판을 만드세요.')
    shutil.rmtree(web / '게임', ignore_errors=True)
    build(web, web_patch)
    og_image(web / '게임/img/og.jpg')
    첫화면 = (ROOT / 'index.html').read_text(encoding='utf-8')
    (web / 'index.html').write_text(첫화면, encoding='utf-8')
    없음 = [u for u in re.findall(r'(?:href=|url\()"([^":?]+)', 첫화면) if not (web / u).is_file()]
    if 없음:
        raise SystemExit(f'첫 화면이 가리키는 파일이 웹판에 없어요: {없음}')
    size = sum(p.stat().st_size for p in (web / '게임').rglob('*') if p.is_file())
    print(f'웹판: {(web / "게임").relative_to(ROOT)} ({size // 1024}KB) · og 미리보기 그림 1200×630 → {D.WEB}게임/')

    # 3) 검수표 PDF
    for old in OUT.glob('게임 검수표 v*.pdf'):
        old.unlink()
    print('검수표:', review_pdf('tools/게임검수표.html', f'게임 검수표 v{VERSION}.pdf'))
    for 원본, 이름, 쪽 in (('검수요청서', '검수 요청서', 1), ('수업안내', '수업 안내', 1), ('제안서', '제안서', 2)):
        결과 = review_pdf(f'tools/{원본}.html', f'{이름}.pdf')
        print(f'{이름}:', 결과)
        if f'({쪽}쪽' not in str(결과):
            sys.exit(f'{이름}은(는) A4 {쪽}쪽이어야 해요. tools/{원본}.html 의 글을 줄이세요.')

    if '--올리기' in sys.argv[1:]:
        print('웹판 올리기:', D.publish(web))


if __name__ == '__main__':
    main()
