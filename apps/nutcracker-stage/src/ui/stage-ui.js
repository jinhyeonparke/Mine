// 무대 화면의 위·아래 막대: 박자 기호, 빠르기 표시, 도구 버튼
import { TEMPO } from '../config/sound-rules.js';
import { STAGES } from '../config/stages.js';

const $ = (id) => document.getElementById(id);

export function tempoWord(bpm) {
  return TEMPO.words.find((w) => bpm <= w.max);
}

export class StageUI {
  constructor({ conductor, store, metronome, onSwap, onHome, onClear }) {
    Object.assign(this, { conductor, store, metronome });
    this.tool = 'draw';
    this.lastBeat = -1;
    this.spot = document.querySelector('.spotlight');

    $('btn-play').addEventListener('click', () => conductor.toggle());
    $('btn-draw').addEventListener('click', () => this.setTool('draw'));
    $('btn-erase').addEventListener('click', () => this.setTool('erase'));
    $('btn-undo').addEventListener('click', () => store.undo());
    $('btn-clear').addEventListener('click', onClear);
    $('btn-swap').addEventListener('click', onSwap);
    $('btn-home').addEventListener('click', onHome);
    $('btn-metro').addEventListener('click', () => {
      metronome.enabled = !metronome.enabled;
      this.renderMetro();
    });

    conductor.onChange(() => this.renderTransport());
    store.onChange(() => this.renderEmpty());
  }

  setTool(t) {
    this.tool = t;
    $('btn-draw').classList.toggle('active', t === 'draw');
    $('btn-erase').classList.toggle('active', t === 'erase');
  }

  renderStage(stage) {
    document.body.dataset.stage = stage.id;
    $('stage-emoji').textContent = stage.emoji;
    $('stage-name').textContent = stage.name;
    $('stage-key').textContent = stage.keyName;
    $('meter-name').textContent = stage.meterName;
    $('beat-symbols').innerHTML = stage.symbols.map((s, i) => `<span class="${i === 0 ? 'strong' : ''}">${s}</span>`).join('');
    const other = STAGES[stage.id === 'russian' ? 'waltz' : 'russian'];
    $('btn-swap').querySelector('.ico').textContent = other.emoji;
    $('btn-swap').querySelector('.lbl').textContent = other.swapLabel;
    this.lastBeat = -1;
    this.renderTransport();
    this.renderEmpty();
  }

  renderTransport() {
    const c = this.conductor;
    const play = $('btn-play');
    play.classList.toggle('playing', c.playing);
    play.querySelector('.ico').textContent = c.playing ? '⏸️' : '▶️';
    play.querySelector('.lbl').textContent = c.playing ? '멈추기' : '공연하기';
    // 빠르기는 무대마다 정해져 있어요 (보여 주기만)
    // 빠르기 숫자는 보여 주지 않고, 무대의 느낌 말만 보여 줘요
    if (c.stage) {
      $('tempo-icon').textContent = c.stage.tempoIcon;
      $('tempo-word').textContent = c.stage.tempoLabel;
    }
    if (!c.playing) this.highlightBeat(-1);
  }

  renderMetro() {
    const on = this.metronome.enabled;
    $('btn-metro').classList.toggle('off', !on);
    $('btn-metro').querySelector('.lbl').textContent = on ? '박자 소리 켬' : '박자 소리 끔';
  }

  renderEmpty() {
    $('empty-hint').hidden = this.store.strokes.length > 0;
  }

  highlightBeat(idx) {
    const spans = $('beat-symbols').children;
    for (let i = 0; i < spans.length; i++) spans[i].classList.toggle('now', i === idx);
  }

  /** 매 화면마다 호출: 박이 바뀌면 기호 반짝, 강박이면 조명 번쩍 */
  onFrame(beat, stage, hideBeat = false) {
    if (hideBeat) beat = null; // 퀴즈: 박자 기호로 답을 알려 주지 않아요
    if (beat == null) { if (this.lastBeat !== -1) { this.lastBeat = -1; this.highlightBeat(-1); } return; }
    const b = Math.floor(beat + 1e-4);
    if (b === this.lastBeat) return;
    this.lastBeat = b;
    const idx = b % stage.meter;
    this.highlightBeat(idx);
    if (idx === 0 && this.spot.animate) {
      this.spot.animate([{ opacity: 0.9 }, { opacity: 0 }], { duration: 420, easing: 'ease-out' });
    }
  }
}
