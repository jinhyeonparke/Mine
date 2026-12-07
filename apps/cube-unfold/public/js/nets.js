// 정육면체 전개도 11가지와 각 전개도에 숨은 보석
// cells: 전개도를 이루는 정사각형 6칸의 (가로, 세로) 위치
// 돌리거나 뒤집어서 같은 모양은 같은 전개도로 봅니다.

const R141 = (a, b) => [[0, 1], [1, 1], [2, 1], [3, 1], [a, 0], [b, 2]];

export const NETS = [
  { id: 'diamond',    group: '1-4-1형', label: '1-4-1형 · 십자', cells: R141(1, 1), gem: { name: '다이아몬드', color: '#bff7ff', shape: 'brilliant' } },
  { id: 'emerald',    group: '1-4-1형', label: '1-4-1형 · ㄷ자', cells: R141(0, 0), gem: { name: '에메랄드', color: '#2ee86b', shape: 'emerald' } },
  { id: 'sapphire',   group: '1-4-1형', label: '1-4-1형 · 계단', cells: R141(0, 1), gem: { name: '사파이어', color: '#2f6bff', shape: 'brilliant' } },
  { id: 'ruby',       group: '1-4-1형', label: '1-4-1형 · 번개', cells: R141(1, 2), gem: { name: '루비', color: '#ff2a4f', shape: 'heart' } },
  { id: 'amethyst',   group: '1-4-1형', label: '1-4-1형 · 갈고리', cells: R141(0, 2), gem: { name: '자수정', color: '#a259ff', shape: 'octa' } },
  { id: 'topaz',      group: '1-4-1형', label: '1-4-1형 · Z자', cells: R141(0, 3), gem: { name: '토파즈', color: '#ffd23f', shape: 'emerald' } },
  { id: 'aquamarine', group: '2-3-1형', label: '2-3-1형 · 첫째', cells: [[0, 0], [1, 0], [1, 1], [2, 1], [3, 1], [3, 2]], gem: { name: '아쿠아마린', color: '#3fe0d6', shape: 'octa' } },
  { id: 'opal',       group: '2-3-1형', label: '2-3-1형 · 둘째', cells: [[0, 0], [1, 0], [1, 1], [2, 1], [3, 1], [2, 2]], gem: { name: '오팔', color: '#ff8fd8', shape: 'heart' } },
  { id: 'amber',      group: '2-3-1형', label: '2-3-1형 · 셋째', cells: [[0, 0], [1, 0], [1, 1], [2, 1], [3, 1], [1, 2]], gem: { name: '호박석', color: '#ff9a1f', shape: 'emerald' } },
  { id: 'peridot',    group: '2-2-2형', label: '2-2-2형 · 계단', cells: [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [3, 2]], gem: { name: '페리도트', color: '#a6ff3f', shape: 'brilliant' } },
  { id: 'obsidian',   group: '3-3형',   label: '3-3형 · 엇갈림', cells: [[0, 0], [1, 0], [2, 0], [2, 1], [3, 1], [4, 1]], gem: { name: '흑요석', color: '#5b3d8f', shape: 'octa' } }
];

function norm(cells) {
  const mx = Math.min(...cells.map(c => c[0])), my = Math.min(...cells.map(c => c[1]));
  return cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(c => c.join(',')).join(' ');
}
// 돌리기 4번 × 뒤집기 2번 중 가장 작은 표현 = 대표 모양
export function canon(cells) {
  let best = null;
  for (const f of [1, -1]) {
    let pts = cells.map(([x, y]) => [f * x, y]);
    for (let r = 0; r < 4; r++) {
      pts = pts.map(([x, y]) => [-y, x]);
      const k = norm(pts);
      if (best === null || k < best) best = k;
    }
  }
  return best;
}
const BY_CANON = new Map(NETS.map(n => [canon(n.cells), n]));
export const identifyNet = (cells) => BY_CANON.get(canon(cells)) || null;
export const netById = (id) => NETS.find(n => n.id === id);

// 작은 전개도 그림 (도감·결과 카드용)
export function netSVG(cells, color = '#ffffff', px = 10) {
  const w = Math.max(...cells.map(c => c[0])) + 1, h = Math.max(...cells.map(c => c[1])) + 1;
  const rects = cells.map(([x, y]) => `<rect x="${x * px + 1}" y="${y * px + 1}" width="${px - 2}" height="${px - 2}" fill="${color}" stroke="#000" stroke-width="1.5"/>`).join('');
  return `<svg class="net-svg" viewBox="0 0 ${w * px} ${h * px}" width="${w * px}" height="${h * px}">${rects}</svg>`;
}
