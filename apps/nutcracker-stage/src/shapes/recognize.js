// 선 모양 알아보기 — 간단한 계산만 사용
//  경로 길이, 시작-끝 거리, 방향 전환 횟수, 꺾임 각도, 수평/수직 정도
import { SHAPE_RULES as R } from '../config/shapes.js';

const deg = (r) => (r * 180) / Math.PI;

/** 일정한 간격으로 다시 나눈 점들 (각 점의 '시간 길이' s 도 함께) */
function resample(stroke, step) {
  const pts = stroke.points, cum = stroke.cum;
  const out = [{ x: pts[0].x, y: pts[0].y, s: 0 }];
  let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const seg = Math.hypot(b.x - a.x, b.y - a.y);
    if (!seg) continue;
    let d = step - carry;
    while (d <= seg) {
      const t = d / seg;
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, s: cum[i - 1] + (cum[i] - cum[i - 1]) * t });
      d += step;
    }
    carry = seg - (d - step);
  }
  const l = pts[pts.length - 1];
  out.push({ x: l.x, y: l.y, s: cum[cum.length - 1] });
  return out;
}

/** 한 방향(축)으로 오르내림이 몇 번 바뀌는지 (작은 떨림은 무시) */
function countTurns(rs, key, minAmp) {
  let turns = 0, dir = 0, ext = rs[0][key];
  for (const p of rs) {
    const v = p[key];
    if (dir >= 0 && v > ext) { ext = v; dir = dir || 1; }
    else if (dir <= 0 && v < ext) { ext = v; dir = dir || -1; }
    if (dir === 1 && ext - v > minAmp) { turns++; dir = -1; ext = v; }
    else if (dir === -1 && v - ext > minAmp) { turns++; dir = 1; ext = v; }
    else if (dir === 0 && Math.abs(v - ext) > minAmp) { dir = v > ext ? 1 : -1; ext = v; }
  }
  return turns;
}

/** 두 점 사이 진행 방향(라디안) */
const heading = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
function angleDiff(a, b) {
  let d = Math.abs(a - b);
  if (d > Math.PI) d = 2 * Math.PI - d;
  return deg(d);
}

/**
 * 뾰족한 모서리 찾기
 *  - 그 점 앞뒤의 '팔'(짧은 직선 구간) 방향이 sharpAngle 이상 달라야 하고
 *  - 각 팔은 거의 곧아야 해요 (둥근 곡선은 팔도 휘어 있어서 모서리가 아님)
 */
function findCorners(rs) {
  const k = R.zigzag.armSteps;
  const out = [];
  for (let i = k; i < rs.length - k; i++) {
    const inH = heading(rs[i - k], rs[i]);
    const outH = heading(rs[i], rs[i + k]);
    const turn = angleDiff(inH, outH);
    if (turn < R.zigzag.sharpAngle) continue;
    const h = Math.floor(k / 2);
    const inBend = angleDiff(heading(rs[i - k], rs[i - h]), heading(rs[i - h], rs[i]));
    const outBend = angleDiff(heading(rs[i], rs[i + h]), heading(rs[i + h], rs[i + k]));
    if (Math.max(inBend, outBend) > R.zigzag.maxArmBend) continue;
    const prev = out[out.length - 1];
    if (prev && i - prev.i <= k) { if (turn > prev.angle) out[out.length - 1] = { i, angle: turn, ...rs[i] }; continue; }
    out.push({ i, angle: turn, ...rs[i] });
  }
  return out;
}

/**
 * 반환: { type: 'dot'|'closed'|'zigzag'|'wavy'|'horizontal'|'rising'|null, corners:[{x,y,s}], stats }
 *  (s = 소리 시간 길이 위치. 지그재그 모서리에서 탬버린을 칠 때 사용)
 */
export function recognize(stroke) {
  const L = stroke.length;
  const pts = stroke.points;
  if (pts.length < 2 || L < R.dot.maxLength) return { type: 'dot', corners: [] };

  const rs = resample(stroke, R.resampleStep);
  const first = pts[0], last = pts[pts.length - 1];
  const chord = Math.hypot(last.x - first.x, last.y - first.y);
  const straightness = chord / L;
  const corners = findCorners(rs);
  const amp = R.wavy.minAmplitude;
  const turns = Math.max(countTurns(rs, 'y', amp), countTurns(rs, 'x', amp));
  const tilt = deg(Math.atan2(Math.abs(last.y - first.y), Math.abs(last.x - first.x)));
  const stats = { length: Math.round(L), straightness: +straightness.toFixed(2), corners: corners.length, turns, tilt: Math.round(tilt) };
  const res = (type) => ({ type, corners: type === 'zigzag' ? corners.map(({ x, y, s }) => ({ x, y, s })) : [], stats });

  if (L >= R.closed.minLength && chord < R.closed.maxGapRatio * L) return res('closed');
  if (corners.length >= R.zigzag.minCorners) return res('zigzag');
  if (corners.length >= 2 && turns >= R.wavy.minTurns) return res('zigzag'); // 꺾임이 조금 덜 뚜렷한 작은 지그재그
  if (turns >= R.wavy.minTurns && corners.length <= R.wavy.maxSharpCorners) return res('wavy');
  if (straightness >= R.horizontal.minStraightness && tilt <= R.horizontal.maxTiltDeg && L >= R.horizontal.minLength) return res('horizontal');
  if (straightness >= R.rising.minStraightness && last.y < first.y && tilt >= R.rising.minRiseDeg && L >= R.rising.minLength) return res('rising');
  return res(null);
}
