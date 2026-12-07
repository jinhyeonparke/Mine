// ─────────────────────────────────────────────────────────────
//  소리 규칙 설정 — 수업에 맞게 숫자만 바꾸면 됩니다.
// ─────────────────────────────────────────────────────────────

// 무대(그림판)의 논리 크기. 실제 화면 크기와 상관없이 이 좌표로 저장해요.
// (태블릿·전자칠판 어디서 열어도 같은 그림 = 같은 음악)
export const STAGE_W = 1600;
export const STAGE_H = 1000;

// 1) 음높이 = 세로 위치
export const PITCH = {
  octaves: 3,          // 위아래로 쓰는 음역 (3옥타브 = 음계 음 22개)
  topMargin: 60,       // 이 위쪽은 가장 높은 음과 같음
  bottomMargin: 60,    // 이 아래쪽은 가장 낮은 음과 같음
  hysteresis: 0.18,    // 손떨림으로 음이 왔다갔다하지 않게 하는 여유 (음 칸 단위)
};

// 2) 음 길이 = 선의 길이
export const TIMING = {
  // 선 길이 → 시간: 무대마다 stages.js 의 ballerinaSpeed(발레리나 속도)로 정해요
  verticalWeight: 0.3,   // 세로 움직임은 시간을 덜 써요 → 크게 오르내리면 하프가 '쫙' 훑어요.
  tapLength: 10,         // 이보다 짧으면 '톡 찍은 점'
  tapBeats: 0.5,         // 점 하나의 길이(박)
  minNoteBeats: 0.25,    // 선 끝 음의 최소 길이(박)
  glissMaxSec: 0.1,      // 이보다 짧게(초) 지나가는 음은 하프로 '훑기'
  pizzRepeatBeats: 0.5,  // 피치카토로 길게 이어지는 음은 8분음표마다 다시 튕겨요
  legatoChunkBeats: 6,   // 레가토 음이 아주 길면 이만큼마다 다시 켜요(활 바꾸기)
  harpRingSec: 1.4,      // 하프 한 음이 울리는 시간(초)
  previewThrottleMs: 45, // 그리는 동안 미리 듣기 소리 간격
};

// 공연 순서: 선을 그린 순서대로 하나씩 연주해요
export const PERFORMANCE = {
  countInBars: 1,  // 공연 시작 전에 "쿵-짝"을 몇 마디 들려줄지
  gapBeats: 0,     // 선과 선 사이에 더 쉬는 박 (0 = 선이 끝난 다음 박에서 바로 다음 선)
  tailBars: 1,     // 마지막 선이 끝나고 몇 마디 뒤에 공연을 마칠지
};

// 화면에 보이는 빠르기 말 (빠르기는 바꿀 수 없고, 무대마다 정해진 값)
export const TEMPO = {
  words: [ // 화면에 보이는 빠르기 말
    { max: 100, word: '느리게', icon: '🐢' },
    { max: 129, word: '보통 빠르기', icon: '🚶' },
    { max: 999, word: '빠르게', icon: '🐇' },
  ],
};

// 동시에 울리는 음 수 제한 (저사양 태블릿 보호)
export const POLYPHONY = {
  melody: 16,  // 현악기·호른 (호른 겹치기는 0.5개로 셈)
  harp: 12,    // 하프 훑기
  lowPowerFactor: 0.75, // 저사양 기기에서는 이 비율로 줄여요
};

// 그리기
export const DRAW = {
  minPointDist: 3,   // 점 사이 최소 거리 (너무 촘촘한 점은 버림)
  lineWidth: 12,
  eraserRadius: 28,
  maxStrokes: 120,
};
