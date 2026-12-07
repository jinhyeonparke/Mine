// 모양별 호두까기 인형 특별 소리
import { TIMING } from '../config/sound-rules.js';
import { getScale, unitsPerBeat } from '../config/stages.js';

/** 그 박에 울리고 있는 음 */
function noteAt(notes, beat) {
  let n = notes[0];
  for (const x of notes) if (x.beat <= beat + 1e-6) n = x;
  return n;
}

/** 첼레스타 음역(G5 이상)으로 올리기 */
function up(midi, min = 79) {
  while (midi < min) midi += 12;
  return Math.min(midi, 108);
}

/**
 * 기본 소리(events)에 모양별 특별 소리를 더해서 돌려줘요.
 * beat 은 선 시작으로부터의 박 위치
 */
export function addShapeEvents(events, { notes, stroke, stage, durBeats }) {
  const shape = stroke.shape?.type;
  if (!shape) return events;
  const ev = events.slice();
  const scale = getScale(stage);

  switch (shape) {
    case 'closed': {
      // ⭕ 하프가 낮은 음부터 높은 음까지 '쫙' 훑는 아르페지오 (으뜸화음: 1·3·5음)
      const chord = scale.filter((_, i) => i % 7 === 0 || i % 7 === 2 || i % 7 === 4);
      const step = Math.min(0.09, 0.9 / chord.length);
      chord.forEach((m, i) => ev.push({ beat: i * step, kind: 'harp', midi: m, vel: 0.5 + 0.4 * (i / chord.length) }));
      // 선이 끝날 때 한 번 더 (위에서 아래로)
      if (durBeats > 2) {
        const end = Math.max(1, durBeats - 0.9);
        [...chord].reverse().forEach((m, i) => ev.push({ beat: end + i * step, kind: 'harp', midi: m, vel: 0.55 }));
      }
      break;
    }
    case 'wavy': {
      // 〰️ 선율 위에 첼레스타가 반짝반짝 (높은 옥타브로 같은 음, 너무 촘촘하지 않게)
      let last = -1;
      for (const n of notes) {
        if (n.beat - last < 0.25) continue;
        ev.push({ beat: n.beat, kind: 'celesta', midi: up(n.midi), vel: 0.6 });
        last = n.beat;
      }
      // 긴 음에서도 박마다 반짝
      for (let b = 1; b < durBeats; b += 1) {
        if (notes.some((n) => Math.abs(n.beat - b) < 0.3)) continue;
        ev.push({ beat: b, kind: 'celesta', midi: up(noteAt(notes, b).midi), vel: 0.45 });
      }
      break;
    }
    case 'zigzag': {
      // ⚡ 뾰족한 모서리마다 탬버린 '착!' + 현악기 짧게 '톡'
      ev.push({ beat: 0, kind: 'perc', sample: 'tamb-shake', vel: 0.7 });
      for (const c of stroke.shape.corners) {
        const beat = c.s / unitsPerBeat(stage);
        ev.push({ beat, kind: 'perc', sample: 'tamb-strong', vel: 0.95 });
        ev.push({ beat, kind: 'pizz', midi: noteAt(notes, beat).midi, vel: 0.95, short: true });
      }
      break;
    }
    case 'horizontal': {
      // ➖ 호른이 길고 따뜻하게 (가운데 음역으로)
      let m = notes[0].midi;
      while (m > 70) m -= 12;
      while (m < 50) m += 12;
      ev.push({ beat: 0, kind: 'horn', midi: m, dur: durBeats, vel: 0.85 });
      break;
    }
    case 'dot': {
      // • 트라이앵글 '땡~'
      ev.push({ beat: 0, kind: 'perc', sample: notes[0].deg > 10 ? 'triangle-high' : 'triangle', vel: 0.9 });
      break;
    }
    case 'rising': {
      // ↗️ 점점 크게 (크레셴도): 처음엔 작게, 끝으로 갈수록 크게
      for (const e of ev) {
        const t = Math.min(1, Math.max(0, e.beat / Math.max(0.5, durBeats)));
        e.vel = Math.min(1, (e.vel ?? 0.7) * (0.3 + 0.9 * t));
      }
      // 마지막에 하프 반짝
      const top = notes[notes.length - 1];
      ev.push({ beat: top.beat, kind: 'harp', midi: up(top.midi, 72), vel: 0.9 });
      break;
    }
    default:
  }
  return ev.sort((a, b) => a.beat - b.beat);
}
