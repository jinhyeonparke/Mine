// 우리 반 발레 공연장(갤러리): 작품 카드, 감상, 모둠 합주 고르기, 교사 관리
import { STAGES } from '../config/stages.js';
import { STAGE_W, STAGE_H } from '../config/sound-rules.js';
import { strokeColor, traceStroke } from '../draw/renderer.js';

const $ = (id) => document.getElementById(id);

export const ENSEMBLE = [
  { color: '#e63946', name: '빨강', dot: '🔴' },
  { color: '#1c7ed6', name: '파랑', dot: '🔵' },
  { color: '#2b8a3e', name: '초록', dot: '🟢' },
  { color: '#f59f00', name: '노랑', dot: '🟡' },
];

const parsed = new Map(); // 작품 id → 획 목록
export function parseWork(work) {
  if (!parsed.has(work.id)) {
    let list = [];
    try { list = JSON.parse(work.strokes) || []; } catch { list = []; }
    parsed.set(work.id, list);
  }
  return parsed.get(work.id);
}

/** 작은 미리보기 그림 */
function drawThumb(canvas, work) {
  const stage = STAGES[work.stage] || STAGES.russian;
  const w = 320, h = 200, dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = w * dpr; canvas.height = h * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale((w * dpr) / STAGE_W, (h * dpr) / STAGE_H);
  ctx.fillStyle = stage.id === 'russian' ? '#1d3a75' : '#ffe3ef';
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const s of parseWork(work)) {
    const pts = s.points.map(([x, y]) => ({ x, y }));
    const color = strokeColor(stage, s);
    if (pts.length < 2) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(pts[0].x, pts[0].y, 22, 0, Math.PI * 2); ctx.fill(); continue; }
    traceStroke(ctx, pts);
    ctx.strokeStyle = color; ctx.lineWidth = 26; ctx.stroke();
  }
}

export class Gallery {
  constructor({ onPlay, onEnsemble, onQuiz, onBack, onHide, onDelete, onReset, onQr }) {
    Object.assign(this, { onPlay, onEnsemble, onQuiz });
    this.works = [];
    this.picked = []; // 합주로 고른 작품 id (최대 4)
    this.isTeacher = false;
    $('gal-back').onclick = onBack;
    $('gal-quiz').onclick = () => onQuiz(this.works.filter((w) => !w.hidden));
    $('gal-ensemble').onclick = () => {
      const list = this.picked.map((id) => this.works.find((w) => w.id === id)).filter(Boolean);
      if (list.length) onEnsemble(list);
    };
    $('gal-board').onclick = () => toggleBoard();
    $('gal-qr').onclick = onQr;
    $('gal-reset').onclick = onReset;
    this.onHide = onHide;
    this.onDelete = onDelete;
  }

  /** 공연장 이름: 윗줄에 반 이름, 아랫줄에 '발레 공연장' */
  setTitle(className) { $('gal-class').textContent = className; }

  setWorks(list) {
    this.works = list;
    this.picked = this.picked.filter((id) => list.some((w) => w.id === id && !w.hidden));
    this.render();
  }

  togglePick(id) {
    const i = this.picked.indexOf(id);
    if (i >= 0) this.picked.splice(i, 1);
    else if (this.picked.length < 4) this.picked.push(id);
    this.render();
  }

  render() {
    const n = this.picked.length;
    $('gal-ensemble').textContent = `👯 모둠 합주 (${n}/4)`;
    $('gal-ensemble').disabled = n === 0;
    $('gal-quiz').disabled = !this.works.some((w) => !w.hidden);
    // 러시아 춤 / 꽃의 왈츠로 나누어 게시
    for (const id of ['russian', 'waltz']) {
      const list = this.works.filter((w) => (w.stage === 'waltz' ? 'waltz' : 'russian') === id);
      const box = $(`gal-list-${id}`);
      $(`gal-count-${id}`).textContent = `${list.length}작품`;
      box.innerHTML = '';
      if (!list.length) {
        box.innerHTML = `<div class="gal-empty">아직 작품이 없어요.<br>${STAGES[id].emoji} ${STAGES[id].name}에서 그리고<br><b>📤 공연장에 올리기</b>를 눌러 보세요!</div>`;
        continue;
      }
      for (const w of list) box.appendChild(this.card(w));
    }
  }

  card(w) {
    const stage = STAGES[w.stage] || STAGES.russian;
    const pickIndex = this.picked.indexOf(w.id);
    const pick = pickIndex >= 0 ? ENSEMBLE[pickIndex] : null;
    const card = document.createElement('div');
    card.className = 'card' + (pick ? ' picked' : '') + (w.hidden ? ' hidden-work' : '');
    if (pick) card.style.setProperty('--pick', pick.color);
    card.innerHTML = `
      <canvas></canvas>
      <span class="card-stage" title="${stage.name}">${stage.emoji}</span>
      ${pick ? `<span class="card-pick-badge">${pick.dot} ${pick.name}</span>` : ''}
      <div class="card-body"><div class="card-title"></div><div class="card-by"></div></div>
      <div class="card-btns">
        <button class="play">▶ 보기</button>
        <button class="pick ${pick ? 'on' : ''}">${pick ? '★ 합주' : '☆ 합주'}</button>
        ${this.isTeacher ? `<button class="t-hide" title="숨기기">${w.hidden ? '👁️' : '🙈'}</button><button class="t-del" title="삭제">🗑️</button>` : ''}
      </div>`;
    card.querySelector('.card-title').textContent = w.title;
    card.querySelector('.card-by').textContent = `${w.authorName}${w.hidden ? ' · 숨김' : ''}`;
    drawThumb(card.querySelector('canvas'), w);
    card.querySelector('.play').onclick = () => this.onPlay(w);
    const pickBtn = card.querySelector('.pick');
    pickBtn.disabled = w.hidden;
    pickBtn.onclick = () => this.togglePick(w.id);
    if (this.isTeacher) {
      card.querySelector('.t-hide').onclick = () => this.onHide(w);
      card.querySelector('.t-del').onclick = () => this.onDelete(w);
    }
    return card;
  }
}

/** 전자칠판용 크게 보기 (전체 화면) */
export function toggleBoard(force) {
  const on = force ?? !document.body.classList.contains('board');
  document.body.classList.toggle('board', on);
  try {
    if (on && !document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
    if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
  } catch { /* 무시 */ }
}

/** QR 코드 그리기 (앱 안에서 직접 만들어요 — 외부 사이트로 주소를 보내지 않아요) */
export async function drawQr(canvas, text, size = 600) {
  const QR = await import('qrcode');
  await QR.toCanvas(canvas, text, { width: size, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#111111', light: '#ffffff' } });
  canvas.style.width = ''; // 화면 크기는 CSS가 정해요 (라이브러리가 넣는 고정 크기 지우기)
  canvas.style.height = '';
}

let toastTimer;
export function toast(text, ms = 2600) {
  const el = $('toast');
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, ms);
}
