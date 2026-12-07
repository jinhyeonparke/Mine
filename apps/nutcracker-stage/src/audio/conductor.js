// 지휘자: 선을 '그린 순서대로' 하나씩 연주해요.
//  - 공연을 시작하면 한 마디 동안 "쿵-짝(-짝)"으로 박자를 들려준 뒤 첫 번째 선부터 연주
//  - 선 하나가 끝나면 다음 박에서 다음 선이 시작돼요 (박자에 딱 맞게)
//  - 빠르기는 무대마다 정해진 기본 빠르기 그대로
//  - 마지막 선이 끝나고 한 마디 뒤에 공연이 끝나요
//  - 모둠 합주: 작품(트랙) 여러 개가 동시에 시작해서 각자 그린 순서대로 연주해요
import * as Tone from 'tone';
import { PERFORMANCE } from '../config/sound-rules.js';
import { planStroke } from './stroke-player.js';
import { playEvent, resetVoices } from './instruments.js';
import { metronome } from './metronome.js';
import { setReverb, resumeAudio } from './engine.js';

export class Conductor {
  /** @param {{ store: import('../draw/strokes.js').StrokeStore }} opts  기본 트랙(내 그림) */
  constructor({ store }) {
    this.tracks = [{ store }];
    this.stage = null;
    this.playing = false;
    this.planCache = new WeakMap(); // 선 → { 무대id: 계획 }
    this.bpm = 120;
    this.listeners = new Set();
    this.isDrawing = () => false;
  }

  get transport() { return Tone.getTransport(); }
  get ppq() { return this.transport.PPQ; }

  onChange(fn) { this.listeners.add(fn); }
  emit() { for (const fn of this.listeners) fn(this); }

  /** 연주할 트랙들 바꾸기: [{ store, color?, label? }] */
  setTracks(tracks) {
    if (this.playing) this.stop();
    this.tracks = tracks.map((t) => ({ ...t, timeline: [], cursor: 0 }));
    this.emit();
  }

  setStage(stage) {
    if (this.stage?.id === stage.id) { this.emit(); return; } // 같은 무대면 공연을 끊지 않아요
    const wasPlaying = this.playing;
    if (wasPlaying) this.stop();
    this.stage = stage;
    this.bpm = stage.defaultBpm;
    this.transport.bpm.value = this.bpm;
    this.transport.timeSignature = stage.meter;
    setReverb(stage.reverb);
    if (wasPlaying) this.play();
    this.emit();
  }

  plan(stroke) {
    let byStage = this.planCache.get(stroke);
    if (!byStage) { byStage = {}; this.planCache.set(stroke, byStage); }
    if (!byStage[this.stage.id]) byStage[this.stage.id] = planStroke(stroke, this.stage);
    return byStage[this.stage.id];
  }

  play() {
    if (this.playing || !this.stage) return;
    resumeAudio(); // 멈춰 있던 오디오가 있으면 다시 켜요
    const tr = this.transport;
    tr.cancel(0);
    tr.position = 0;
    tr.bpm.value = this.bpm;
    resetVoices();
    const ppq = this.ppq;

    // 매 박: 배경 박자 + 공연이 끝났는지 확인
    tr.scheduleRepeat((time) => {
      const beat = Math.round(tr.getTicksAtTime(time) / ppq);
      metronome.tick(this.stage, beat % this.stage.meter, time);
      const end = this.endBeat();
      if (end != null && beat >= end && !this.isDrawing()) {
        Tone.getDraw().schedule(() => this.stop(), time);
      }
    }, ppq + 'i', 0);

    this.playing = true; // append 가 '지금 위치'를 보지 않도록 순서 주의 (아래에서 시작)
    for (const track of this.tracks) {
      track.timeline = [];
      track.cursor = this.stage.meter * PERFORMANCE.countInBars; // 먼저 박자를 들려줘요
      for (const stroke of track.store.strokes) this.append(stroke, track, false);
    }
    tr.start('+0.05');
    this.emit();
  }

  /** 마지막 선이 끝나고 한 마디 뒤 (선이 하나도 없으면 null = 박자만 계속) */
  endBeat() {
    const withLines = this.tracks.filter((t) => t.timeline?.length);
    if (!withLines.length) return null;
    const m = this.stage.meter;
    const last = Math.max(...withLines.map((t) => t.cursor));
    return Math.ceil(last / m) * m + m * PERFORMANCE.tailBars;
  }

  /** 선 하나를 그 트랙의 공연 순서 맨 뒤에 붙여요 */
  append(stroke, track = this.tracks[0], live = true) {
    const tr = this.transport;
    const ppq = this.ppq;
    const p = this.plan(stroke);
    if (live) { // 공연 중에 새로 그린 선: 지금보다 앞이면 바로 다음 박부터
      const nowBeat = tr.getTicksAtTime(Tone.now()) / ppq;
      track.cursor = Math.max(track.cursor, Math.ceil(nowBeat + 0.25));
    }
    const startBeat = track.cursor;
    track.timeline.push({ stroke, startBeat, durBeats: p.durBeats });
    for (const ev of p.events) {
      const tick = Math.round((startBeat + ev.beat) * ppq);
      tr.scheduleOnce((t) => {
        if (!track.store.has(stroke.id)) return; // 공연 중에 지운 선은 소리 안 남
        playEvent(ev, t, 60 / tr.bpm.value);
      }, tick + 'i');
    }
    // 다음 선은 이 선이 끝난 뒤 다음 박에서
    track.cursor = Math.ceil(startBeat + p.durBeats + PERFORMANCE.gapBeats - 1e-6);
  }

  /** 공연 중에 내 그림에 새 선이 생기면 */
  strokeAdded(stroke) {
    if (!this.playing) return;
    const track = this.tracks.find((t) => t.store.strokes.includes(stroke));
    if (track) this.append(stroke, track, true);
  }

  stop() {
    if (!this.playing) return;
    const tr = this.transport;
    tr.stop();
    tr.cancel(0);
    tr.position = 0;
    this.playing = false;
    for (const t of this.tracks) t.timeline = [];
    this.emit();
  }

  toggle() { this.playing ? this.stop() : this.play(); }

  /** 지금 들리는 소리의 박 위치 (화면 그리기용). 멈춰 있으면 null */
  beatNow() {
    if (!this.playing) return null;
    const tr = this.transport;
    if (tr.state !== 'started') return null;
    return tr.getTicksAtTime(Tone.immediate()) / this.ppq;
  }

  /**
   * 트랙마다 발레리나가 있을 곳: 지금 연주 중인 선, 없으면 다음 선의 시작점에서 기다리기
   * 반환: [{ track, trackIndex, stroke, local, progress, waiting }]
   */
  dancers(beat) {
    const out = [];
    if (beat == null) return out;
    this.tracks.forEach((track, trackIndex) => {
      let found = null;
      for (const item of track.timeline) {
        if (!track.store.has(item.stroke.id)) continue;
        const local = beat - item.startBeat;
        if (local >= 0 && local <= item.durBeats) { found = { stroke: item.stroke, local, progress: local / item.durBeats, waiting: false }; break; }
        if (local < 0) { found = { stroke: item.stroke, local: 0, progress: 0, waiting: true }; break; }
      }
      if (found) out.push({ ...found, track, trackIndex });
    });
    return out;
  }

  forget() { /* 계획은 선 객체에 묶여 있어서 따로 지울 필요 없음 */ }
}
