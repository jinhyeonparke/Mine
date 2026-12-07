// 교사용 스톱워치/타이머 (기기 안에서만 동작, DB 사용 안 함)
import { el, $ } from '../ui.js';
let box = null, timer = null, startAt = 0, acc = 0, running = false, countdown = 0;
const fmt = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
function elapsed() { return acc + (running ? Date.now() - startAt : 0); }
function tick() {
  const e = elapsed();
  const show = countdown ? countdown - e : e;
  $('.sw-time', box).textContent = fmt(show);
  box.classList.toggle('done', !!countdown && show <= 0);
  if (countdown && show <= 0 && running) { acc = countdown; running = false; draw(); }
}
function draw() { $('[data-k=go]', box).textContent = running ? '⏸ 멈춤' : '▶ 시작'; tick(); }
export function toggleStopwatch() {
  if (box) { clearInterval(timer); box.remove(); box = null; return; }
  box = el(`<div class="stopwatch" role="timer"><div class="sw-head"><span>⏱ ${'스톱워치'}</span><button data-k="x" aria-label="닫기">✕</button></div>
    <div class="sw-time">00:00</div>
    <div class="sw-row"><button data-k="go">▶ 시작</button><button data-k="reset">↺ 초기화</button></div>
    <div class="sw-row small"><button data-k="m3">3분</button><button data-k="m5">5분</button><button data-k="m10">10분</button><button data-k="m0">재기</button></div></div>`);
  document.body.append(box);
  box.addEventListener('click', (e) => {
    const k = e.target.closest('[data-k]')?.dataset.k;
    if (k === 'x') return toggleStopwatch();
    if (k === 'go') { if (running) { acc = elapsed(); running = false; } else { if (countdown && elapsed() >= countdown) acc = 0; startAt = Date.now(); running = true; } }
    if (k === 'reset') { acc = 0; running = false; }
    if (k && k[0] === 'm') { countdown = +k.slice(1) * 60000; acc = 0; running = false; box.querySelector('.sw-head span').textContent = countdown ? `⏳ ${k.slice(1)}분 타이머` : '⏱ 스톱워치'; }
    draw();
  });
  timer = setInterval(tick, 250);
  draw();
}
