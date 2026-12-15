# 우리 집 대피계획

질문에 5분 답하면 우리 집 구조와 가족에 맞춘 **A4 대피계획서 한 장**과 **폰 요약 그림**이 나오는 시민 안전교육 웹 도구.

- 써 보기: https://mgy800712-bot.github.io/anjeon-haeyong/
- 입력한 내용은 저장하지도 보내지도 않아요. 실명·전화번호 칸이 없고, 바깥 통계·광고 코드도 없어요.

> A citizen safety-education tool (Korean). Answer picture-card questions about your home and family and get a one-page A4 fire & earthquake evacuation plan plus a phone summary image. No data is stored or sent. Plain HTML/CSS/JS, no libraries, works offline.

## 쓰는 법
- 웹: 위 주소
- 인터넷 없이: 폴더를 받아 `대피계획/index.html`을 더블클릭(설치 없음). 행사 부스는 `대피계획/index.html?행사`
- 기기 점검: 주소 뒤에 `?점검` — 오류가 나면 화면에 알림

## 폴더
| 위치 | 내용 |
|---|---|
| `대피계획/` | 화면(`화면.js`), 계획서 만들기(`계획.js`), 스타일, 그림(`img/`) |
| `공통/행동요령.js` | 안내 문구 44개 — 문구마다 출처·검수 상태·적용 조건 |
| `공통/우리시-설정.js` | 대피소 찾기 링크 등 지역 설정 |
| `tools/` | 점검·시험·배포·그림 변환·요청서·화면 캡처 도구 |
| `assets/` | 그림 목록·Gemini 요청서·그림 원본 |

## 도구 (저장소 폴더에서)
```
node tools/점검.js              # 모든 답 조합(175,176가지) 계획서 점검
node tools/인쇄시험.js          # 엣지·크롬으로 A4 1쪽·폰 화면·접근성·개인정보 시험
py -3 tools/배포.py             # 교육용 zip·웹판·포스터 QR·검수표 PDF (--올리기: GitHub Pages)
py -3 tools/그림-변환.py        # 받은 그림 → 배경 투명·webp·그림 목록
node tools/화면캡처.js <폴더>   # 소개용 화면 사진
```

## 알아 둘 것
- 안내 문구는 소방청·행정안전부 행동요령을 출처로 하지만 **전문가 검토 전 시안**이에요(계획서에도 표시).
- 그림: AI(Gemini)로 제작.
- 시가 정식으로 채택한 도구가 아니에요.
