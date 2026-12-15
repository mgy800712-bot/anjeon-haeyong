# 요청서(Gemini 그림·음악 등)를 복사 단추가 달린 HTML로 바탕화면에 만든다:  py -3 tools/요청서.py assets/요청서-○○.md
#   - ``` 로 감싼 블록마다 [복사] 단추. 누른 블록은 '복사함'으로 남아 어디까지 보냈는지 보인다(이 컴퓨터 브라우저에만 저장).
#   - `파일이름.png` 처럼 ` 로 감싼 글자는 눌러서 복사하는 작은 단추가 된다(받은 그림 저장할 때 이름 붙여 넣기).
#   - 결과: 바탕화면\안전해용 <md 파일 이름>.html — 사용자는 폴더 안 파일을 헷갈려 해서 요청서는 바탕화면에 바로 둔다.
#   - 원본 md 는 저장소 assets/ 에 두고(기록), 고치면 이 도구를 다시 돌린다. 바깥 주소·라이브러리 없음.
import html
import re
import sys
from pathlib import Path

PROJECT = Path(__file__).resolve().parents[1].name   # 저장소 폴더 이름(안전해용). 다른 프로젝트에 복사해도 그대로 씀

PAGE = '''<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<style>
body {{ margin: 0; background: #FBF4EA; color: #33241A; font: 18px/1.6 system-ui, "Malgun Gothic", sans-serif; word-break: keep-all; }}
main {{ max-width: 52rem; margin: 0 auto; padding: 1rem 1.25rem 4rem; }}
.top {{ position: sticky; top: 0; z-index: 2; display: flex; flex-wrap: wrap; gap: .5rem 1rem; align-items: center; padding: .6rem 1.25rem;
  background: #33241A; color: #fff; }}
.top p {{ margin: 0; flex: 1 1 20rem; }}
h1 {{ font-size: 1.6rem; margin: 1rem 0; }}
h2 {{ font-size: 1.3rem; margin: 2rem 0 .5rem; padding-top: 1rem; border-top: 2px solid #E3CDB7; }}
h3 {{ font-size: 1.15rem; margin: 1.75rem 0 .4rem; }}
table {{ border-collapse: collapse; margin: .5rem 0; }} td, th {{ border: 1px solid #E3CDB7; padding: .3rem .6rem; text-align: left; }}
.blk {{ position: relative; margin: .5rem 0 1rem; border: 2px solid #9C8470; border-radius: 12px; background: #fff; }}
.blk pre {{ margin: 0; padding: 1rem 1rem 1rem; white-space: pre-wrap; font: 16px/1.6 Consolas, "Malgun Gothic", monospace; }}
.blk .copy {{ display: block; width: 100%; min-height: 48px; border: 0; border-radius: 10px 10px 0 0; background: #A9482F; color: #fff;
  font: 700 1.05rem system-ui, "Malgun Gothic", sans-serif; cursor: pointer; }}
.blk.done {{ border-color: #6E6C33; }}
.blk.done .copy {{ background: #6E6C33; }}
.chip {{ display: inline-block; min-height: 2rem; margin: 0 .1rem; padding: 0 .5rem; border: 2px solid #A9482F; border-radius: 8px; background: #F7E3D6;
  color: #33241A; font: 600 .95em Consolas, "Malgun Gothic", monospace; cursor: pointer; }}
.chip.done {{ border-color: #6E6C33; background: #EAE7D2; }}
.reset {{ min-height: 40px; padding: 0 .9rem; border: 2px solid #fff; border-radius: 8px; background: none; color: #fff; font: inherit; cursor: pointer; }}
.toast {{ position: fixed; left: 50%; bottom: 1.5rem; transform: translateX(-50%); padding: .6rem 1.2rem; border-radius: 999px; background: #33241A;
  color: #fff; font-weight: 700; opacity: 0; transition: opacity .2s; pointer-events: none; }}
.toast.on {{ opacity: 1; }}
</style></head>
<body>
<div class="top"><p>블록마다 <b>[복사]</b>를 눌러 Gemini에 붙여 넣으세요. 누른 블록은 초록으로 바뀌어요. 파일 이름 단추를 누르면 이름이 복사돼요.</p>
<button type="button" class="reset">표시 지우기</button></div>
<main>
{body}
</main>
<div class="toast" role="status" aria-live="polite"></div>
<script>
(function () {{
  var KEY = 'copy-done:' + document.title, done = {{}};
  try {{ done = JSON.parse(localStorage.getItem(KEY)) || {{}}; }} catch (e) {{}}
  var items = document.querySelectorAll('.blk, .chip'), toast = document.querySelector('.toast'), timer;
  function mark(el, i) {{ el.classList.add('done'); if (el.classList.contains('blk')) el.querySelector('.copy').textContent = '복사함 — 다시 복사'; }}
  function save() {{ try {{ localStorage.setItem(KEY, JSON.stringify(done)); }} catch (e) {{}} }}
  // 클립보드 API가 막힌 브라우저(앱 안 미리보기 등)에서는 예전 방식으로 한 번 더
  function legacy(text) {{
    var t = document.createElement('textarea'), ok = false;
    t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;opacity:0';
    document.body.appendChild(t); t.select();
    try {{ ok = document.execCommand('copy'); }} catch (e) {{}}
    t.remove(); return ok;
  }}
  function copy(text) {{
    var api = navigator.clipboard && window.isSecureContext ? navigator.clipboard.writeText(text) : Promise.reject();
    return api.catch(function () {{ if (!legacy(text)) throw new Error('copy'); }});
  }}
  function say(msg) {{ toast.textContent = msg; toast.classList.add('on'); clearTimeout(timer); timer = setTimeout(function () {{ toast.classList.remove('on'); }}, 1500); }}
  Array.prototype.forEach.call(items, function (el, i) {{
    if (done[i]) mark(el, i);
    var btn = el.classList.contains('blk') ? el.querySelector('.copy') : el;
    btn.addEventListener('click', function () {{
      var text = el.classList.contains('blk') ? el.querySelector('pre').textContent : el.textContent;
      copy(text).then(function () {{ btn.focus(); done[i] = 1; save(); mark(el, i); say('복사했어요'); }}, function () {{ say('복사가 안 됐어요. 글자를 직접 골라 복사해 주세요.'); }});
    }});
  }});
  document.querySelector('.reset').addEventListener('click', function () {{
    if (!confirm('복사함 표시를 모두 지울까요?')) return;
    done = {{}}; save(); location.reload();
  }});
}})();
</script>
</body></html>
'''


def inline(s):
    s = html.escape(s)
    s = re.sub(r'`([^`]+)`', r'<button type="button" class="chip">\1</button>', s)
    return re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', s)


def convert(md):
    out, code, para, lst, table = [], None, [], None, []

    def flush():
        nonlocal para, lst, table
        if para:
            out.append('<p>' + '<br>'.join(inline(x) for x in para) + '</p>')
        if lst:
            tag = lst[0]
            out.append(f'<{tag}>' + ''.join(f'<li>{inline(x)}</li>' for x in lst[1]) + f'</{tag}>')
        if table:
            out.append('<table>' + ''.join('<tr>' + ''.join(f'<td>{inline(c.strip())}</td>' for c in r.strip('|').split('|')) + '</tr>'
                                             for r in table if not re.match(r'^\|[-| :]+\|$', r)) + '</table>')
        para, lst, table = [], None, []

    for line in md.splitlines():
        if code is not None:
            if line.strip() == '```':
                out.append('<div class="blk"><button type="button" class="copy">복사</button><pre>' + html.escape('\n'.join(code)) + '</pre></div>')
                code = None
            else:
                code.append(line)
            continue
        if line.strip().startswith('```'):
            flush(); code = []; continue
        m = re.match(r'^(#{1,4}) (.+)', line)
        if m:
            flush(); n = len(m[1]); out.append(f'<h{n}>{inline(m[2])}</h{n}>'); continue
        m = re.match(r'^\s*(?:(-)|\d+\.) (.+)', line)
        if m:
            tag = 'ul' if m[1] else 'ol'
            if para or table or (lst and lst[0] != tag):
                flush()
            lst = lst or (tag, [])
            lst[1].append(m[2]); continue
        if line.startswith('|'):
            if para or lst:
                flush()
            table.append(line); continue
        if not line.strip():
            flush(); continue
        if lst or table:
            flush()
        para.append(line)
    flush()
    return '\n'.join(out)


def main():
    if not sys.stdout.isatty():
        sys.stdout.reconfigure(encoding='utf-8')
    if len(sys.argv) < 2:
        raise SystemExit('사용법: py -3 tools/요청서.py assets/요청서-○○.md')
    src = Path(sys.argv[1])
    md = src.read_text(encoding='utf-8')
    title = re.search(r'^# (.+)', md, re.M)
    title = f'{PROJECT} — ' + (title[1] if title else src.stem)
    dst = Path.home() / 'Desktop' / f'{PROJECT} {src.stem}.html'
    dst.write_text(PAGE.format(title=html.escape(title), body=convert(md)), encoding='utf-8')
    print(f'{dst} (복사 블록 {len(re.findall(r"^```\s*$", md, re.M)) // 2}개)')


if __name__ == '__main__':
    main()
