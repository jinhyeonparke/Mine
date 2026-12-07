// 획 그리기 (획이 바뀔 때만 다시 그려서 가볍게)
import { STAGE_W, STAGE_H, DRAW, PITCH } from '../config/sound-rules.js';

export function strokeColor(stage, stroke) {
  const c = stage.strokeColors;
  return c[stroke.color % c.length];
}

export function traceStroke(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  if (pts.length === 2) ctx.lineTo(pts[1].x, pts[1].y);
  // 부드러운 곡선(중점 이차곡선)
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) / 2, my = (pts[i].y + pts[i + 1].y) / 2;
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
  }
  if (pts.length > 2) ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
}

export function drawStroke(ctx, stroke, color, { width = DRAW.lineWidth, glow = false } = {}) {
  const pts = stroke.points;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (pts.length === 1 || stroke.length < 4) {
    const p = pts[0];
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(p.x, p.y, width * 0.9 + 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(p.x, p.y, width * 0.9, 0, Math.PI * 2); ctx.fill();
    return;
  }
  // 바탕과 상관없이 잘 보이도록 흰 테두리 먼저
  traceStroke(ctx, pts);
  ctx.strokeStyle = glow ? 'rgba(255,255,220,0.95)' : 'rgba(255,255,255,0.8)';
  ctx.lineWidth = width + (glow ? 14 : 7);
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

export function drawOrderBadge(ctx, p, n, color) {
  const r = 17;
  const x = Math.max(r + 2, Math.min(STAGE_W - r - 2, p.x - 22));
  const y = Math.max(r + 2, Math.min(STAGE_H - r - 2, p.y - 22));
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#222';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(n), x, y + 1);
  ctx.restore();
}

/** 트랙 색(모둠 합주)이 있으면 그 색, 없으면 선마다 다른 색 */
export function colorOf(stage, track, stroke) {
  if (track?.color) return track.color;
  if (track?.palette) return track.palette[stroke.color % track.palette.length]; // 퀴즈: 무대와 상관없는 색
  return strokeColor(stage, stroke);
}

/** 퀴즈용 선 색 — 두 무대 어느 쪽과도 같지 않게 */
export const QUIZ_PALETTE = ['#e8590c', '#7048e8', '#0b7285', '#c2255c', '#2f9e44', '#1971c2'];

export class StrokeRenderer {
  /** getTracks: () => [{ store, color? }] */
  constructor(canvas, getTracks, getStage) {
    this.ctx = canvas.getContext('2d');
    this.getTracks = getTracks;
    this.getStage = getStage;
    this.drafts = new Map(); // 그리는 중인 획
  }

  clear() { this.ctx.clearRect(0, 0, STAGE_W, STAGE_H); }

  drawGuides() {
    // 높은 음 / 낮은 음 안내선 (아주 흐리게)
    const ctx = this.ctx;
    ctx.save();
    ctx.setLineDash([6, 14]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    for (const y of [PITCH.topMargin, STAGE_H / 2, STAGE_H - PITCH.bottomMargin]) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(STAGE_W, y); ctx.stroke();
    }
    ctx.restore();
  }

  redraw() {
    this.clear();
    this.drawGuides();
    const stage = this.getStage();
    const tracks = this.getTracks();
    for (const t of tracks) for (const s of t.store.strokes) drawStroke(this.ctx, s, colorOf(stage, t, s));
    // 연주 순서 번호 (그린 순서) — 작품 하나일 때만
    if (tracks.length === 1) {
      const t = tracks[0];
      t.store.strokes.forEach((s, i) => drawOrderBadge(this.ctx, s.points[0], i + 1, colorOf(stage, t, s)));
    }
  }
}
