// ─────────────────────────────────────────────────────────────
//  무대 설정 — 조, 박자, 빠르기, 음색, 색깔
// ─────────────────────────────────────────────────────────────
import { PITCH } from './sound-rules.js';

const MAJOR = [0, 2, 4, 5, 7, 9, 11];

export const STAGES = {
  russian: {
    id: 'russian',
    emoji: '❄️',
    name: '러시아 춤 무대',
    short: '러시아 춤',
    swapLabel: '러시아 춤으로 바꾸기',
    keyName: '사장조',
    tonicMidi: 55,           // G3 ~ G6 (3옥타브)
    meter: 2,                // 2/4박자
    meterName: '2박자',
    symbols: ['◎', '○'],
    feel: '쿵-짝',
    // 박자 빠르기: 교과서(지학사 3학년) 감상 음원을 측정한 값 — 4분음표 1분에 약 170번 (화면에는 숫자를 보여 주지 않아요)
    defaultBpm: 170,
    // 발레리나가 선을 따라가는 속도 (무대 좌표/초) — 박자 빠르기와 따로 정해요
    ballerinaSpeed: 380,
    tempoIcon: '🐇',
    tempoLabel: '빠르고 힘차게',
    timbre: 'pizz',          // 현악기를 짧게 튕기는 소리
    timbreName: '현악기 튕기기(피치카토)',
    reverb: 0.12,
    // 반주(배경 박자): 강박 '쿵'과 약박 '짝'
    beat: {
      strong: { perc: 'kick-strong', percVel: 0.9, bass: 43, bassVel: 0.95 },           // G2
      weak: { perc: 'tamb-soft', percVel: 0.5, chord: [59, 62], chordVel: 0.32 },        // B3 D4
    },
    strokeColors: ['#e63946', '#ffd166', '#4cc9f0', '#ffffff', '#f77f00', '#b5e48c'],
    theme: { accent: '#e63946', bg: '#13264d', text: '#ffffff' },
  },
  waltz: {
    id: 'waltz',
    emoji: '🌸',
    name: '꽃의 왈츠 무대',
    short: '꽃의 왈츠',
    swapLabel: '꽃의 왈츠로 바꾸기',
    keyName: '라장조',
    tonicMidi: 50,           // D3 ~ D6 (3옥타브)
    meter: 3,                // 3/4박자
    meterName: '3박자',
    symbols: ['◎', '○', '○'],
    feel: '쿵-짝-짝',
    // 박자 빠르기: 교과서 감상 음원을 측정한 값 — 4분음표 1분에 약 178번 = '쿵'(한 마디)은 1분에 약 59번
    defaultBpm: 178,
    ballerinaSpeed: 240,
    tempoIcon: '💃',
    tempoLabel: '부드럽게 흐르듯',
    timbre: 'legato',        // 호른 + 현악기 부드럽게 이어지는 소리
    timbreName: '호른과 현악기(레가토)',
    reverb: 0.28,
    beat: {
      strong: { perc: 'kick-soft', percVel: 0.55, bass: 38, bassVel: 0.85 },             // D2
      weak: { perc: null, percVel: 0, chord: [66, 69], chordVel: 0.28 },                 // F#4 A4
    },
    strokeColors: ['#d6336c', '#7048e8', '#f59f00', '#2b8a3e', '#1c7ed6', '#e8590c'],
    theme: { accent: '#d6336c', bg: '#ffe3ef', text: '#5c1a33' },
  },
};

export const STAGE_ORDER = ['russian', 'waltz'];

const scaleCache = new Map();
/** 무대의 음계 음(MIDI 번호)을 낮은 음부터 반환 — 3옥타브면 22개 */
export function getScale(stage) {
  if (scaleCache.has(stage.id)) return scaleCache.get(stage.id);
  const notes = [];
  for (let o = 0; o < PITCH.octaves; o++) for (const s of MAJOR) notes.push(stage.tonicMidi + o * 12 + s);
  notes.push(stage.tonicMidi + PITCH.octaves * 12);
  scaleCache.set(stage.id, notes);
  return notes;
}

/** 선 길이 몇이 1박인지 (발레리나 속도 ÷ 박자 빠르기) */
export function unitsPerBeat(stage) {
  return (stage.ballerinaSpeed * 60) / stage.defaultBpm;
}

/** 박 수가 마디로 딱 떨어지도록 한 바퀴(재생 막대가 무대를 한 번 지나가는) 길이(박) */
export function loopBeats(stage, widthBeats) {
  return Math.ceil(widthBeats / stage.meter) * stage.meter;
}
