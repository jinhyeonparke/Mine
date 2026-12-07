// 획 데이터 보관함 — 추가, 지우기, 되돌리기
//  획 = { id, points:[{x,y,t}], color(번호), createdAt }
//  좌표는 무대 논리 좌표(1600×1000), t는 획을 그리기 시작한 뒤의 ms (그린 순서)
import { DRAW } from '../config/sound-rules.js';
import { measureStroke } from '../audio/stroke-player.js';
import { recognize } from '../shapes/recognize.js';

/** 길이 재기 + 모양 알아보기 */
export function prepareStroke(stroke) {
  measureStroke(stroke);
  stroke.shape = recognize(stroke);
  return stroke;
}

let seq = 0;
export const newStrokeId = () => `s${Date.now().toString(36)}${(seq++).toString(36)}`;

/** 선과 점 사이 거리 */
function distToSegment(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  let t = len2 ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t));
}

export class StrokeStore {
  constructor() {
    this.strokes = [];
    this.history = []; // 되돌리기용 기록
    this.listeners = new Set();
    this.colorCounter = 0;
  }

  onChange(fn) { this.listeners.add(fn); }
  emit(type, data) { for (const fn of this.listeners) fn(type, data); }

  has(id) { return this.strokes.some((s) => s.id === id); }

  nextColor() { return this.colorCounter++; }

  add(stroke) {
    prepareStroke(stroke);
    if (this.strokes.length >= DRAW.maxStrokes) {
      const old = this.strokes.shift();
      this.emit('remove', old);
    }
    this.strokes.push(stroke);
    this.history.push({ type: 'add', stroke });
    this.emit('add', stroke);
  }

  remove(id) {
    const i = this.strokes.findIndex((s) => s.id === id);
    if (i < 0) return;
    const [stroke] = this.strokes.splice(i, 1);
    this.history.push({ type: 'remove', stroke, index: i });
    this.emit('remove', stroke);
  }

  clear() {
    if (!this.strokes.length) return;
    this.history.push({ type: 'clear', strokes: this.strokes.slice() });
    this.strokes = [];
    this.emit('clear');
  }

  undo() {
    const h = this.history.pop();
    if (!h) return false;
    if (h.type === 'add') this.strokes = this.strokes.filter((s) => s !== h.stroke);
    else if (h.type === 'remove') this.strokes.splice(Math.min(h.index, this.strokes.length), 0, h.stroke);
    else if (h.type === 'clear') this.strokes = h.strokes;
    this.emit('undo');
    return true;
  }

  /** (x,y) 근처의 가장 위(최근) 획 */
  hitTest(x, y, r = DRAW.eraserRadius) {
    const p = { x, y };
    for (let i = this.strokes.length - 1; i >= 0; i--) {
      const s = this.strokes[i];
      const pts = s.points;
      if (pts.length === 1) { if (Math.hypot(pts[0].x - x, pts[0].y - y) < r + 6) return s; continue; }
      for (let k = 1; k < pts.length; k++) if (distToSegment(p, pts[k - 1], pts[k]) < r) return s;
    }
    return null;
  }

  /** 저장·공유용 JSON (3단계에서 사용) */
  toJSON() {
    return this.strokes.map((s) => ({
      id: s.id, color: s.color,
      points: s.points.map((p) => [Math.round(p.x), Math.round(p.y), Math.round(p.t)]),
    }));
  }

  loadJSON(list) {
    this.strokes = list.map((s) => prepareStroke({ id: s.id, color: s.color, points: s.points.map(([x, y, t]) => ({ x, y, t })) }));
    this.history = [];
    this.colorCounter = this.strokes.length;
    this.emit('load');
  }
}
