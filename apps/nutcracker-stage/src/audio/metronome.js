// 배경 박자 "쿵-짝" / "쿵-짝-짝" — 강박은 크게, 약박은 작게
import { playBeat } from './instruments.js';

export const metronome = {
  enabled: true,
  /** beatInBar: 0 = 강박(첫 박) */
  tick(stage, beatInBar, time) {
    if (!this.enabled) return;
    playBeat(beatInBar === 0 ? stage.beat.strong : stage.beat.weak, time);
  },
};
