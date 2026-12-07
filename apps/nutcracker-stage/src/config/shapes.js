// ─────────────────────────────────────────────────────────────
//  도형 판단 기준값 — 숫자만 바꾸면 인식이 달라져요.
//  길이 단위는 무대 좌표(가로 1600 × 세로 1000)
// ─────────────────────────────────────────────────────────────
export const SHAPE_RULES = {
  resampleStep: 10,     // 선을 이 간격으로 다시 나눠서 계산해요

  // • 톡 찍은 점
  dot: { maxLength: 18 },

  // ⭕ 동그라미·닫힌 도형: 시작-끝 거리가 경로 길이의 15% 미만
  closed: { maxGapRatio: 0.15, minLength: 160 },

  // ⚡ 뾰족 지그재그: 60° 이상 '날카롭게' 꺾인 곳이 3곳 이상
  zigzag: {
    sharpAngle: 60,        // 꺾임 각도(°) — 진행 방향이 이만큼 이상 바뀌면 꺾임
    armSteps: 4,           // 모서리 앞뒤로 살펴볼 '팔' 길이 (resampleStep 단위 → 40)
    maxArmBend: 30,        // 팔이 이보다 더 휘어 있으면 둥근 곡선으로 봐요(°)
    minCorners: 3,
  },

  // 〰️ 꼬불꼬불: 위아래(또는 좌우) 방향 전환이 3번 이상이고, 뾰족한 꺾임은 거의 없음
  wavy: { minTurns: 3, minAmplitude: 25, maxSharpCorners: 1 },

  // ➖ 곧고 긴 가로선
  horizontal: { minStraightness: 0.9, maxTiltDeg: 12, minLength: 300 },

  // ↗️ 위로 쭉 올라가는 선 (대체로 곧고 위쪽 방향)
  rising: { minStraightness: 0.85, minRiseDeg: 25, minLength: 150 },
};

// 모양별 화면 표시와 소리 설명
export const SHAPE_INFO = {
  closed: { icon: '⭕', label: '동그라미', sound: '하프 아르페지오' },
  wavy: { icon: '〰️', label: '꼬불꼬불', sound: '첼레스타 반짝' },
  zigzag: { icon: '⚡', label: '뾰족뾰족', sound: '탬버린' },
  horizontal: { icon: '➖', label: '긴 가로선', sound: '호른' },
  dot: { icon: '🔔', label: '톡!', sound: '트라이앵글' },
  rising: { icon: '↗️', label: '쭉 올라가기', sound: '점점 크게' },
};
