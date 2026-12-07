// 샘플 악기 불러오기와 연주 (음원: VSCO 2 Community Edition, CC0 — README 참고)
import * as Tone from 'tone';
import { getMaster, VoiceLimiter } from './engine.js';
import { POLYPHONY, TIMING } from '../config/sound-rules.js';

// 각 악기 폴더에 있는 음 (실제 음높이 기준 파일 이름)
const SAMPLE_MAP = {
  'violin-pizz': ['G3', 'A3', 'B3', 'D4', 'F#4', 'A4', 'C5', 'E5', 'G5', 'B5', 'D6'],
  'cello-pizz': ['C2', 'E2', 'G2', 'B2', 'D3', 'F3', 'A3', 'C4', 'E4', 'G4', 'B4', 'D5', 'F5'],
  'violin-legato': ['G3', 'A3', 'B3', 'D4', 'F#4', 'A4', 'C5', 'E5', 'G5', 'B5', 'D6'],
  'cello-legato': ['C2', 'E2', 'G2', 'B2', 'D3', 'F3', 'A3', 'C4', 'E4', 'G4', 'B4', 'D5', 'F5'],
  horn: ['C2', 'D#2', 'G2', 'A#2', 'D3', 'F3', 'A3', 'C4', 'D5', 'F5'],
  celesta: ['G5', 'C6', 'G6', 'C7', 'G7'], // 첼레스타 대신 부드럽게 다듬은 글로켄슈필
  harp: ['D2', 'F2', 'A2', 'C3', 'E3', 'G3', 'B3', 'D4', 'F4', 'A4', 'C5', 'E5', 'G5', 'B5', 'D6', 'F6', 'A6', 'B6', 'D7', 'F7'],
};
// 타악기는 음높이가 없어서 가짜 음 이름에 하나씩 붙여 둬요.
const PERC_MAP = {
  'kick-strong': 'C2', 'kick-soft': 'D2', 'tamb-strong': 'E2', 'tamb-soft': 'F2',
  triangle: 'G2', 'triangle-high': 'A2', 'tamb-hit2': 'B2', 'tamb-shake': 'C3',
};

// 악기별 기본 음량(dB)과 소리 모양
const SETTINGS = {
  'violin-pizz': { volume: -6, release: 0.4, reverb: true },
  'cello-pizz': { volume: -5, release: 0.5, reverb: true },
  'violin-legato': { volume: -9, attack: 0.08, release: 0.7, reverb: true },
  'cello-legato': { volume: -9, attack: 0.08, release: 0.7, reverb: true },
  horn: { volume: -6, attack: 0.12, release: 0.9, reverb: true },
  celesta: { volume: -9, release: 1.2, reverb: true },
  harp: { volume: -8, release: 1.2, reverb: true },
  perc: { volume: -8, release: 0.3, reverb: false },
};

const inst = {};
let melodyLimiter, harpLimiter, previewLimiter, sparkleLimiter;
let loadedAll = false;
/** 확인용 통계 (몇 음이 울렸고 몇 음을 건너뛰었는지) */
export const stats = { harp: 0, pizz: 0, legato: 0, celesta: 0, horn: 0, perc: 0, skipped: 0 };

const urlsFor = (notes) => Object.fromEntries(notes.map((n) => [n, n.replace('#', 's') + '.mp3']));

/** 모든 악기를 불러와요. onProgress(0~1) */
export function loadInstruments(onProgress = () => {}) {
  if (loadedAll) { onProgress(1); return Promise.resolve(); }
  const master = getMaster();
  const base = import.meta.env.BASE_URL + 'samples/';
  const jobs = [...Object.keys(SAMPLE_MAP), 'perc'];
  let done = 0;
  melodyLimiter = new VoiceLimiter(POLYPHONY.melody);
  harpLimiter = new VoiceLimiter(POLYPHONY.harp);
  sparkleLimiter = new VoiceLimiter(6);
  previewLimiter = new VoiceLimiter(4); // 그리는 동안 미리 듣기는 따로 (공연 소리를 방해하지 않게)

  // 와이파이가 붐비면 파일이 중간에 끊길 수 있어요 → 악기마다 3번까지 다시 받아요
  const loadOne = (name, attempt = 1) => new Promise((resolve, reject) => {
    const s = SETTINGS[name];
    const urls = name === 'perc'
      ? Object.fromEntries(Object.entries(PERC_MAP).map(([file, note]) => [note, file + '.mp3']))
      : urlsFor(SAMPLE_MAP[name]);
    let settled = false;
    const retry = (e) => {
      if (settled) return;
      settled = true;
      try { sampler.dispose(); } catch { /* 무시 */ }
      if (attempt >= 3) { reject(e); return; }
      setTimeout(() => loadOne(name, attempt + 1).then(resolve, reject), 800 * attempt);
    };
    const sampler = new Tone.Sampler({
      urls,
      baseUrl: base + name + '/',
      attack: s.attack ?? 0,
      release: s.release ?? 0.5,
      volume: s.volume,
      onload: () => {
        if (settled) return;
        settled = true;
        sampler.connect(master.out);
        if (s.reverb) sampler.connect(master.reverbSend);
        inst[name] = sampler;
        done++; onProgress(done / jobs.length); resolve();
      },
      onerror: retry,
    });
    setTimeout(() => retry(new Error('시간 초과: ' + name)), 60000); // 한 악기가 1분 넘게 걸리면 다시
  });
  const all = Promise.all(jobs.map((name) => loadOne(name))).then(() => { loadedAll = true; });
  // 전체가 너무 오래 걸릴 때 (느린 교실 와이파이 고려해 3분)
  const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('음원 불러오기 시간 초과')), 180000));
  return Promise.race([all, timeout]);
}

const noteName = (midi) => Tone.Frequency(midi, 'midi').toNote();

/**
 * 한 음을 연주해요.
 * ev = { kind: 'pizz'|'legato'|'harp'|'celesta'|'horn'|'perc', midi, dur(박), vel, sample(타악기), short }
 */
export function playEvent(ev, time, secPerBeat, preview = false) {
  if (!loadedAll) return;
  try { playEventUnsafe(ev, time, secPerBeat, preview); } catch (e) { console.warn('소리 하나를 건너뛰었어요', e); }
}

function playEventUnsafe(ev, time, secPerBeat, preview) {
  const melodyLim = preview ? previewLimiter : melodyLimiter;
  const n = ev.midi != null ? noteName(ev.midi) : null;
  const vel = ev.vel ?? 0.7;
  switch (ev.kind) {
    case 'harp': {
      if (!harpLimiter.acquire(time, time + 0.5)) { stats.skipped++; return; }
      stats.harp++;
      inst.harp.triggerAttackRelease(n, TIMING.harpRingSec, time, vel);
      break;
    }
    case 'pizz': {
      if (!melodyLim.acquire(time, time + 0.45)) { stats.skipped++; return; }
      stats.pizz++;
      const s = ev.midi < 55 ? inst['cello-pizz'] : inst['violin-pizz'];
      s.triggerAttackRelease(n, ev.short ? 0.18 : 0.6, time, vel);
      break;
    }
    case 'legato': {
      const dur = Math.max(0.15, ev.dur * secPerBeat);
      const withHorn = !preview && ev.midi >= 41 && ev.midi <= 79;
      if (!melodyLim.acquire(time, time + dur + 0.15, withHorn ? 1.5 : 1)) { stats.skipped++; return; }
      stats.legato++;
      const s = ev.midi < 55 ? inst['cello-legato'] : inst['violin-legato'];
      s.triggerAttackRelease(n, dur, time, vel);
      if (withHorn) inst.horn.triggerAttackRelease(n, dur, time, vel * 0.36); // 은은하게 겹치기
      break;
    }
    case 'celesta': {
      if (!sparkleLimiter.acquire(time, time + 0.4)) { stats.skipped++; return; }
      stats.celesta++;
      inst.celesta.triggerAttackRelease(n, 1.0, time, vel);
      break;
    }
    case 'horn': { // 호른 독주: 길고 따뜻하게
      const dur = Math.max(0.3, ev.dur * secPerBeat);
      if (!melodyLimiter.acquire(time, time + dur + 0.2)) { stats.skipped++; return; }
      stats.horn++;
      inst.horn.triggerAttackRelease(n, dur, time, vel);
      break;
    }
    case 'perc': {
      stats.perc++;
      inst.perc.triggerAttackRelease(PERC_MAP[ev.sample], ev.sample.startsWith('triangle') ? 2.5 : 0.8, time, vel);
      break;
    }
    default:
  }
}

/** 배경 박자 소리 (강박/약박) */
export function playBeat(beatCfg, time) {
  if (!loadedAll) return;
  try { playBeatUnsafe(beatCfg, time); } catch (e) { console.warn('박자 소리를 건너뛰었어요', e); }
}

function playBeatUnsafe(beatCfg, time) {
  if (beatCfg.perc) inst.perc.triggerAttackRelease(PERC_MAP[beatCfg.perc], 0.8, time, beatCfg.percVel);
  if (beatCfg.bass) inst['cello-pizz'].triggerAttackRelease(noteName(beatCfg.bass), 0.6, time, beatCfg.bassVel);
  if (beatCfg.chord) for (const m of beatCfg.chord) inst['violin-pizz'].triggerAttackRelease(noteName(m), 0.4, time, beatCfg.chordVel);
}

/** 그리는 동안 들려주는 미리 듣기 소리 */
export function playPreview(stage, midi) {
  if (!loadedAll) return;
  const t = Tone.now();
  if (stage.timbre === 'pizz') playEvent({ kind: 'pizz', midi, vel: 0.5 }, t, 0.4, true);
  else playEvent({ kind: 'legato', midi, dur: 0.5, vel: 0.45 }, t, 0.6, true);
}

export function resetVoices() {
  melodyLimiter?.reset();
  harpLimiter?.reset();
}
