// 선(획) → 음표로 바꾸기
//  - 세로 위치 → 음계 음 (양자화)
//  - 선 길이 → 시간 (재생 막대와 같은 속도)
//  - 음이 바뀔 때는 지나가는 음계 음을 하나하나 튕겨요 (하프 글리산도)
import { STAGE_H, PITCH, TIMING } from '../config/sound-rules.js';
import { getScale, unitsPerBeat } from '../config/stages.js';
import { addShapeEvents } from '../shapes/shape-sounds.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** y 좌표 → 음 칸 번호(실수). 0 = 가장 낮은 음 */
export function yToDegree(y, scaleLen) {
  const span = STAGE_H - PITCH.topMargin - PITCH.bottomMargin;
  return clamp(((STAGE_H - PITCH.bottomMargin - y) / span) * (scaleLen - 1), 0, scaleLen - 1);
}

/** 시간 계산용 길이: 가로는 그대로, 세로는 덜 계산해요(크게 오르내리면 빠르게 훑기) */
export function segmentLength(a, b) {
  const dx = b.x - a.x;
  const dy = (b.y - a.y) * TIMING.verticalWeight;
  return Math.hypot(dx, dy);
}

/** 획의 누적 길이 배열을 만들어 붙여요 (획을 다 그린 뒤 한 번) */
export function measureStroke(stroke) {
  const cum = [0];
  let geo = 0;
  for (let i = 1; i < stroke.points.length; i++) {
    const a = stroke.points[i - 1], b = stroke.points[i];
    cum.push(cum[i - 1] + segmentLength(a, b));
    geo += Math.hypot(b.x - a.x, b.y - a.y);
  }
  stroke.cum = cum;
  stroke.timeLength = cum[cum.length - 1];
  stroke.length = geo; // 실제 그림 길이 (도형 판단용)
  return stroke;
}

/** 손떨림 여유(히스테리시스)를 둔 음 칸 추적기 — 그리는 동안 미리 듣기에도 사용 */
export function makeDegreeTracker(scaleLen, startY) {
  let cur = Math.round(yToDegree(startY, scaleLen));
  return {
    get current() { return cur; },
    /** 새 y로 갔을 때 거쳐 가는 음 칸들을 차례로 반환 */
    step(y) {
      const v = yToDegree(y, scaleLen);
      const passed = [];
      while (v > cur + 0.5 + PITCH.hysteresis || v < cur - 0.5 - PITCH.hysteresis) {
        cur += v > cur ? 1 : -1;
        passed.push(cur);
      }
      return passed;
    },
  };
}

/**
 * 획 하나의 연주 계획을 만들어요.
 * 반환: { durBeats, notes:[{deg,midi,beat,dur}], events:[{beat,kind,midi,dur,vel}] }
 *   beat 은 선 시작으로부터의 박 위치
 */
export function planStroke(stroke, stage) {
  const scale = getScale(stage);
  const N = scale.length;
  const upb = unitsPerBeat(stage);
  const pts = stroke.points;
  const startBeat = 0; // 선은 언제나 박의 시작에서 출발해요 (공연 순서는 conductor.js)

  let notes;
  let durBeats;
  if (stroke.length < TIMING.tapLength || pts.length < 2) {
    const deg = Math.round(yToDegree(pts[0].y, N));
    durBeats = TIMING.tapBeats;
    notes = [{ deg, midi: scale[deg], beat: 0, dur: durBeats }];
  } else {
    const cum = stroke.cum;
    const total = stroke.timeLength;
    const tracker = makeDegreeTracker(N, pts[0].y);
    const onsets = [{ deg: tracker.current, s: 0 }];
    for (let i = 1; i < pts.length; i++) {
      const v0 = yToDegree(pts[i - 1].y, N);
      const v1 = yToDegree(pts[i].y, N);
      const passed = tracker.step(pts[i].y);
      for (const deg of passed) {
        // 두 음 칸의 경계를 지나는 지점에서 새 음이 시작돼요
        const prevDeg = deg - Math.sign(v1 - v0 || 1);
        const boundary = (deg + prevDeg) / 2;
        const t = v1 === v0 ? 1 : clamp((boundary - v0) / (v1 - v0), 0, 1);
        const last = onsets[onsets.length - 1];
        const s = Math.max(last.s, cum[i - 1] + t * (cum[i] - cum[i - 1]));
        if (s - last.s < 0.5 && onsets.length === 1) last.deg = deg; // 시작하자마자 바뀐 음은 하나로
        else onsets.push({ deg, s });
      }
    }
    durBeats = Math.max(total / upb, TIMING.minNoteBeats);
    notes = onsets.map((o, k) => {
      const end = k + 1 < onsets.length ? onsets[k + 1].s : total;
      const beat = o.s / upb;
      let dur = (end - o.s) / upb;
      if (k === onsets.length - 1) dur = Math.max(dur, TIMING.minNoteBeats);
      return { deg: o.deg, midi: scale[o.deg], beat, dur };
    });
    durBeats = Math.max(durBeats, notes[notes.length - 1].beat + notes[notes.length - 1].dur);
  }

  const events = addShapeEvents(notesToEvents(notes, stage, startBeat), { notes, stroke, stage, durBeats });
  return { durBeats, notes, events };
}

/** 음표 → 실제로 울릴 소리(악기별) */
function notesToEvents(notes, stage, startBeat) {
  const ev = [];
  const glissBeats = (TIMING.glissMaxSec * stage.defaultBpm) / 60;
  notes.forEach((n, k) => {
    // 짧게 지나가는 음(훑기 구간)은 하프로 튕겨요. 선의 마지막 음은 무대 음색으로 마무리.
    const glide = n.dur < glissBeats && k < notes.length - 1;
    if (glide) {
      ev.push({ beat: n.beat, kind: 'harp', midi: n.midi, dur: n.dur, vel: 0.62 });
      return;
    }
    if (stage.timbre === 'pizz') {
      // 피치카토: 길게 이어지는 음은 8분음표 박자에 맞춰 계속 튕겨요 (쿵짝 리듬감)
      const step = TIMING.pizzRepeatBeats;
      ev.push({ beat: n.beat, kind: 'pizz', midi: n.midi, dur: n.dur, vel: 0.85 });
      const absStart = startBeat + n.beat;
      let g = Math.ceil((absStart + step * 0.5) / step) * step; // 다음 8분음표 격자
      while (g < absStart + n.dur - 0.08) {
        const onBeat = Math.abs(g - Math.round(g)) < 1e-6;
        ev.push({ beat: g - startBeat, kind: 'pizz', midi: n.midi, dur: step, vel: onBeat ? 0.72 : 0.55 });
        g += step;
      }
    } else {
      // 레가토: 하나로 길게 이어지는 소리. 아주 길면 활을 바꾸듯 다시 켜요.
      const chunk = TIMING.legatoChunkBeats;
      let b = 0;
      while (b < n.dur - 1e-6) {
        const d = Math.min(chunk, n.dur - b);
        ev.push({ beat: n.beat + b, kind: 'legato', midi: n.midi, dur: d + (b + d < n.dur ? 0.25 : 0), vel: b === 0 ? 0.75 : 0.6 });
        b += chunk;
      }
    }
  });
  return ev;
}

/** 획 위에서 '시간 길이 s' 지점의 실제 좌표 (발레리나 위치) */
export function pointAt(stroke, s) {
  const { cum, points } = stroke;
  if (points.length === 1 || s <= 0) return { x: points[0].x, y: points[0].y, dx: 1, dy: 0 };
  if (s >= stroke.timeLength) {
    const a = points[points.length - 2], b = points[points.length - 1];
    return { x: b.x, y: b.y, dx: b.x - a.x, dy: b.y - a.y };
  }
  let lo = 0, hi = cum.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (cum[mid] <= s) lo = mid; else hi = mid; }
  const a = points[lo], b = points[hi];
  const t = (s - cum[lo]) / (cum[hi] - cum[lo] || 1);
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, dx: b.x - a.x, dy: b.y - a.y };
}
