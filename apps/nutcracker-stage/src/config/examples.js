// ─────────────────────────────────────────────────────────────
//  예시 작품 — 무대에 처음 들어가면 보여 주는 그림 (직접 만든 선)
//  선 하나 = [ [x, y, t], ... ]  (무대 좌표 1600×1000, t = 그린 시간 ms)
//  모양별 특별 소리를 골고루 들을 수 있게 만들었어요.
// ─────────────────────────────────────────────────────────────

/** 꺾은선(점 목록)을 촘촘한 점으로 */
function poly(points, step = 8) {
  const out = [];
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1], [bx, by] = points[i];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / step));
    for (let k = 0; k < n; k++) out.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]);
  }
  out.push(points[points.length - 1]);
  return out;
}
const wave = (x0, x1, y, amp, waves) => {
  const n = Math.round((x1 - x0) / 8);
  return Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n, y - amp * Math.sin((i / n) * waves * 2 * Math.PI)]);
};
const circle = (cx, cy, r) => Array.from({ length: 73 }, (_, i) => [cx + r * Math.cos(-Math.PI / 2 + (i / 72) * 2 * Math.PI), cy + r * Math.sin(-Math.PI / 2 + (i / 72) * 2 * Math.PI)]);
const dot = (x, y) => [[x, y]];

/** 그린 시간 t 붙이기 */
const timed = (pts) => pts.map(([x, y], i) => [Math.round(x), Math.round(y), i * 16]);

const make = (lines) => lines.map((pts, i) => ({ id: `ex${i}`, color: i, points: timed(pts) }));

export const EXAMPLES = {
  russian: {
    title: '눈 내리는 궁전의 트레팍',
    strokes: make([
      poly([[220, 760], [330, 560], [440, 760], [550, 560], [660, 760], [770, 560]]), // ⚡ 지그재그 → 탬버린
      dot(900, 260), dot(1010, 200), dot(1120, 260),                                   // • 점 → 트라이앵글·눈송이
      poly([[860, 820], [1300, 300]]),                                                 // ↗️ 올라가는 선 → 점점 크게
      poly([[300, 880], [1250, 880]]),                                                 // ➖ 가로선 → 호른
    ]),
  },
  waltz: {
    title: '꽃밭의 빙글빙글 왈츠',
    strokes: make([
      wave(200, 1000, 400, 90, 2),          // 〰️ 꼬불꼬불 → 첼레스타
      circle(1150, 380, 150),               // ⭕ 동그라미 → 하프 아르페지오·빙글
      wave(250, 1150, 680, 210, 0.75),      // 부드럽게 오르내리는 선율 (기본 소리)
      poly([[350, 900], [1300, 900]]),      // ➖ 가로선 → 호른
    ]),
  },
};
