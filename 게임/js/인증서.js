/* 안전해용 인증서 — 캔버스 한 장(A4 세로 비율)에 그린다. 화면에 보이는 그림 · 인쇄 · 그림 저장이 모두 이 한 장
   이름은 본인이 쓰고 싶을 때만(비우면 손으로 쓸 밑줄). 이름은 어디에도 저장하거나 보내지 않는다
   발급 기관은 공통/우리시-설정.js 의 기관표시 — 비어 있으면 그 줄을 그리지 않는다(시가 채택하기 전에는 비워 둔다) */
(function () {
  'use strict';
  const G = window.게임;
  const W = 1000, H = 1414;
  const 분야들 = ['화재', '지진', '응급처치', '겨울', '교통', '생활'];
  const 글꼴 = (굵기, 크기) => `${굵기} ${크기}px system-ui, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif`;

  function 줄바꿈(g, 글, 폭) {   // 낱말(띄어쓰기) 단위로 폭에 맞춰 나눈다
    const 줄 = []; let 지금 = '';
    for (const 말 of String(글).split(' ')) {
      const 시험 = 지금 ? 지금 + ' ' + 말 : 말;
      if (g.measureText(시험).width > 폭 && 지금) { 줄.push(지금); 지금 = 말; } else 지금 = 시험;
    }
    if (지금) 줄.push(지금);
    return 줄;
  }

  /* 정보: { 이름, 점수, 성공, 판수, 분야[], 명령어[], 날짜(Date), 기관 } → 캔버스 */
  G.인증서 = function (정보, cv) {
    cv = cv || document.createElement('canvas');
    cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    g.textAlign = 'center'; g.textBaseline = 'middle';
    // 바탕과 두 겹 테두리
    g.fillStyle = '#FBF4EA'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#A9482F'; g.lineWidth = 14; G.둥근네모(g, 40, 40, W - 80, H - 80, 36); g.stroke();
    g.strokeStyle = '#D29D81'; g.lineWidth = 4; G.둥근네모(g, 70, 70, W - 140, H - 140, 24); g.stroke();
    // 위쪽 작은 집 · 방패 무늬(도형만)
    g.fillStyle = '#F0D3AD'; g.beginPath(); g.moveTo(W / 2, 140); g.lineTo(W / 2 + 70, 196); g.lineTo(W / 2 + 70, 270); g.lineTo(W / 2 - 70, 270); g.lineTo(W / 2 - 70, 196); g.closePath(); g.fill();
    g.fillStyle = '#C57D70'; g.beginPath(); g.moveTo(W / 2, 122); g.lineTo(W / 2 + 92, 200); g.lineTo(W / 2 - 92, 200); g.closePath(); g.fill();
    g.fillStyle = '#A97A55'; G.둥근네모(g, W / 2 - 20, 214, 40, 56, 8); g.fill();
    g.fillStyle = '#A9482F'; g.font = 글꼴(900, 84); g.fillText('안전해용 인증서', W / 2, 360);
    g.fillStyle = '#5E4A3C'; g.font = 글꼴(700, 30); g.fillText('안전 미니게임으로 위험할 때 하는 행동을 연습했어요', W / 2, 440);
    // 이름: 썼으면 이름, 안 썼으면 손으로 쓸 밑줄
    const 이름 = String(정보.이름 || '').trim().slice(0, 12);
    g.strokeStyle = '#9C8470'; g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2 - 250, 580); g.lineTo(W / 2 + 190, 580); g.stroke();
    g.fillStyle = '#33241A'; g.font = 글꼴(900, 64); if (이름) g.fillText(이름, W / 2 - 30, 540);
    g.font = 글꼴(800, 44); g.textAlign = 'left'; g.fillText('님', W / 2 + 205, 548); g.textAlign = 'center';
    // 점수
    g.fillStyle = '#fff'; G.둥근네모(g, 150, 640, W - 300, 150, 28); g.fill();
    g.fillStyle = '#A9482F'; g.font = 글꼴(900, 72); g.fillText(정보.점수 + '점', W / 2, 700);
    g.fillStyle = '#5E4A3C'; g.font = 글꼴(700, 30); g.fillText(`성공 ${정보.성공} / ${정보.판수}`, W / 2, 760);
    // 연습한 분야: 다 보여 주고, 한 것은 진하게 + O
    g.font = 글꼴(800, 32); g.fillStyle = '#33241A'; g.fillText('연습한 분야', W / 2, 860);
    분야들.forEach((분야, i) => {
      const x = W / 2 + (i - (분야들.length - 1) / 2) * 140, y = 940, 함 = 정보.분야.includes(분야);
      g.fillStyle = 함 ? '#F7E3D6' : '#F2ECE3'; G.둥근네모(g, x - 66, y - 38, 132, 76, 38); g.fill();
      g.strokeStyle = 함 ? '#A9482F' : '#D9CFC3'; g.lineWidth = 4; g.stroke();
      g.fillStyle = 함 ? '#33241A' : '#B3A595'; g.font = 글꼴(800, 22); g.fillText(분야, x + (함 ? 12 : 0), y + 2);
      if (함) { g.strokeStyle = '#2E7D5B'; g.lineWidth = 5; g.beginPath(); g.arc(x - 50, y, 8, 0, 7); g.stroke(); }
    });
    // 연습한 행동(명령어)
    g.fillStyle = '#5E4A3C'; g.font = 글꼴(700, 30);
    줄바꿈(g, 정보.명령어.join(' · '), W - 260).slice(0, 4).forEach((줄, i) => g.fillText(줄, W / 2, 1028 + i * 43));
    // 날짜 · 발급 기관(설정에 있을 때만) · 도장
    const d = 정보.날짜 || new Date();
    g.fillStyle = '#33241A'; g.font = 글꼴(700, 34); g.fillText(`${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`, W / 2, 1210);
    if (정보.기관) { g.font = 글꼴(800, 36); g.fillText(String(정보.기관).slice(0, 30), W / 2, 1270); }
    g.save(); g.translate(W - 210, 1230); g.rotate(-0.18);
    g.strokeStyle = 'rgba(169,72,47,.85)'; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 78, 0, 7); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 64, 0, 7); g.stroke();
    g.fillStyle = 'rgba(169,72,47,.9)'; g.font = 글꼴(900, 30); g.fillText('참 잘', 0, -16); g.fillText('했어용', 0, 22);
    g.restore();
    return cv;
  };
  G.인증서.분야들 = 분야들;
})();
