import { JOURNEYS } from './data.js';
import { sceneSVG, charSVG } from './art.js';

const $ = (s) => document.querySelector(s);
const KEY = 'trash_journey_state';
const SCREENS = ['start', 'intro', 'select', 'journey', 'ending'];

// QR로 들어온 학생 화면: 쓰레기 고르기부터 시작하고, QR·타이머 버튼은 숨겨요
const STUDENT = new URLSearchParams(location.search).get('go') === 'select';
document.body.classList.toggle('student', STUDENT);
const HOME = STUDENT ? 'select' : 'start';

// 상태: { screen, j, s }  /  history: 이전 상태들  /  visited: 여행을 끝낸 쓰레기 id
let state = { screen: HOME, j: 0, s: 0 };
let history = [];
let visited = [];
let introTimers = [];

function save() { try { localStorage.setItem(KEY, JSON.stringify({ state, history, visited, student: STUDENT })); } catch {} }
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && d.student === STUDENT && SCREENS.includes(d.state.screen)) { state = d.state; history = d.history || []; visited = d.visited || []; }
  } catch {}
}

function go(next, push = true) {
  if (push) history.push({ ...state });
  state = { ...state, ...next };
  save();
  render();
}

function render() {
  SCREENS.forEach((s) => $('#' + s).classList.toggle('active', s === state.screen));
  $('#btnBack').disabled = history.length === 0;
  ['#choice', '#qrModal', '#timerModal'].forEach((m) => $(m).classList.add('hidden'));
  introTimers.forEach(clearTimeout); introTimers = [];
  ({ start: renderStart, intro: renderIntro, select: renderSelect, journey: renderJourney, ending: renderEnding })[state.screen]();
}
const swap = (host, html) => { host.innerHTML = html; host.classList.remove('swap'); void host.offsetWidth; host.classList.add('swap'); };
const plate = (j, mood) => `<div class="plate">${charSVG(j.type, mood)}</div>`;

/* ── 시작 ── */
function renderStart() {
  $('#startScene').innerHTML = sceneSVG('town');
  $('#startChars').innerHTML = JOURNEYS.map((j) => charSVG(j.type, 'happy')).join('');
  $('#startChars').querySelectorAll('.char-svg').forEach((el, i) => { el.style.animationDelay = `${i * 0.15}s`; });
}

/* ── 소개: 8개가 하나씩 등장 ── */
function renderIntro() {
  $('#introGrid').innerHTML = JOURNEYS.map((j) => `<div class="intro-item">${plate(j, 'happy')}<div class="nm">${j.name}</div></div>`).join('');
  const items = [...document.querySelectorAll('.intro-item')];
  $('#introQ').classList.remove('show');
  items.forEach((el, i) => introTimers.push(setTimeout(() => el.classList.add('show'), 300 + i * 450)));
  introTimers.push(setTimeout(() => $('#introQ').classList.add('show'), 300 + items.length * 450 + 300));
}

/* ── 고르기 ── */
function renderSelect() {
  if (!$('#bgGood').innerHTML) { $('#bgGood').innerHTML = sceneSVG('bins'); $('#bgBad').innerHTML = sceneSVG('sea'); }
  const card = (j, i) => `<button class="card ${visited.includes(j.id) ? 'done' : ''}" data-j="${i}">${plate(j, j.side === 'good' ? 'happy' : 'worried')}
    <div class="nm">${j.name}</div><div class="from">출발: ${j.stops[0].title}</div></button>`;
  $('#cardsGood').innerHTML = JOURNEYS.map((j, i) => (j.side === 'good' ? card(j, i) : '')).join('');
  $('#cardsBad').innerHTML = JOURNEYS.map((j, i) => (j.side === 'bad' ? card(j, i) : '')).join('');
  document.querySelectorAll('.card').forEach((c) => (c.onclick = () => go({ screen: 'journey', j: +c.dataset.j, s: 0 })));
}

/* ── 여행 ── */
function renderJourney() {
  const J = JOURNEYS[state.j];
  const st = J.stops[state.s];
  $('#journey').classList.toggle('good-trip', J.side === 'good');
  swap($('#journeyScene'), sceneSVG(st.scene, st.opts || {}, st.end ? null : { type: J.type, mood: st.mood || 'happy', at: st.at }));
  $('#hudName').textContent = `${J.side === 'good' ? '♻️' : '🌊'} ${J.name}의 여행`;
  $('#route').innerHTML = J.stops.map((_, i) => `${i ? `<b class="${i <= state.s ? 'done' : ''}"></b>` : ''}<i class="${i < state.s ? 'done' : i === state.s ? 'now' : ''}">${i + 1}</i>`).join('');
  const cap = $('#caption');
  cap.classList.toggle('end', !!st.end);
  cap.style.animation = 'none'; void cap.offsetWidth; cap.style.animation = '';
  $('#capStep').textContent = `${state.s + 1}단계 · ${st.stage}`;
  $('#capTitle').textContent = st.title;
  $('#capText').textContent = st.text;
  // 마지막 장소: 지나온 길 한눈에 보기
  const path = $('#capPath');
  path.classList.toggle('hidden', !st.end);
  if (st.end) path.innerHTML = J.stops.map((x, i) => `${i ? '<em>›</em>' : ''}<span>${i === J.stops.length - 1 ? '우리에게' : x.title}</span>`).join('');
  const btn = $('#btnNext');
  if (st.end) {
    btn.textContent = '메뉴로 ▶'; btn.className = 'btn orange';
    if (!visited.includes(J.id)) { visited.push(J.id); save(); }
  } else {
    btn.textContent = '다음 행선지는? ▶'; btn.className = 'btn';
  }
}

function openChoice() {
  const st = JOURNEYS[state.j].stops[state.s];
  const opts = [{ icon: st.next.ok[0], text: st.next.ok[1], ok: true }, { icon: st.next.no[0], text: st.next.no[1], ok: false }];
  if (Math.random() < 0.5) opts.reverse();
  $('#choiceQ').textContent = st.next.q || '🧭 다음 행선지는 어디일까요?';
  $('#options').classList.remove('locked');
  $('#options').innerHTML = opts.map((o, i) => `<button class="opt" data-ok="${o.ok}"><span class="letter">${'AB'[i]}</span><span class="ico">${o.icon}</span><span class="tx">${o.text}</span></button>`).join('');
  $('#result').classList.add('hidden');
  document.querySelectorAll('.opt').forEach((b) => (b.onclick = () => choose(b, st)));
  $('#choice').classList.remove('hidden');
}

function choose(btn, st) {
  const ok = btn.dataset.ok === 'true';
  $('#options').classList.add('locked');
  document.querySelectorAll('.opt').forEach((b) => {
    if (b.dataset.ok === 'true') b.classList.add('right');
    else if (b === btn) b.classList.add('wrong');
    else b.classList.add('dim');
  });
  const t = $('#resultTitle');
  t.textContent = ok ? '정답이에요! 🎉' : '오답이에요! 😢';
  t.className = 'result-title ' + (ok ? 'ok' : 'no');
  $('#resultWhy').textContent = (ok ? '' : `정답은 "${st.next.ok[1]}"! `) + st.next.why;
  $('#result').classList.remove('hidden');
}

/* ── 결말 ── */
function renderEnding() {
  $('#endScene').innerHTML = sceneSVG('town', { end: true });
  document.querySelectorAll('.ending-main, .ending-cols').forEach((el) => { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; });
}

/* ── QR: 학생들이 같은 앱을 자기 기기로 열어요 ── */
let qrMade = false;
function showQR() {
  const u = new URL(location.href); u.search = '?go=select'; u.hash = '';
  $('#qrUrl').textContent = u.href;
  if (!qrMade && window.QRCode) { new QRCode($('#qrcode'), { text: u.href, width: 640, height: 640, correctLevel: QRCode.CorrectLevel.M }); qrMade = true; }
  $('#qrModal').classList.remove('hidden');
}

/* ── 타이머: 0이 되면 숫자만 빨갛게 (아무것도 닫지 않아요) ── */
const TIMER_KEY = 'tj_timer';
const RING = 2 * Math.PI * 96;
let tm = { running: false, endAt: 0, remain: 0, total: 0, done: false };
try { tm = { ...tm, ...JSON.parse(localStorage.getItem(TIMER_KEY)) }; } catch {}
const saveTimer = () => { try { localStorage.setItem(TIMER_KEY, JSON.stringify(tm)); } catch {} };
const remainMs = () => (tm.running ? Math.max(0, tm.endAt - Date.now()) : tm.remain);
function drawTimer() {
  let r = remainMs();
  if (tm.running && r <= 0) { tm.running = false; tm.remain = 0; tm.done = true; saveTimer(); r = 0; }
  const sec = Math.ceil(r / 1000);
  const mm = String(Math.floor(sec / 60)).padStart(2, '0'), ss = String(sec % 60).padStart(2, '0');
  $('#timerMin').textContent = mm; $('#timerSec').textContent = ss;
  const done = tm.done && r <= 0;
  $('#timer').classList.toggle('done', done);
  $('#timerArc').style.strokeDasharray = RING;
  $('#timerArc').style.strokeDashoffset = tm.total > 0 ? RING * (1 - r / tm.total) : RING;
  $('#timerStart').textContent = tm.running ? '⏸ 일시정지' : '▶ 시작';
  // 창을 닫아도 버튼에 남은 시간이 보여요
  $('#timerMini').textContent = tm.total > 0 || done ? `${mm}:${ss}` : '타이머';
  $('#btnTimer').classList.toggle('running', tm.running);
  $('#btnTimer').classList.toggle('done', done);
}
function addTime(s) {
  const r = remainMs();
  const next = Math.max(0, r + s * 1000);
  if (tm.running) { tm.endAt = Date.now() + next; if (next === 0) { tm.running = false; tm.remain = 0; tm.done = true; } }
  else tm.remain = next;
  tm.total = next === 0 ? 0 : r === 0 ? next : Math.max(next, tm.total + Math.max(0, s * 1000));
  if (next > 0) tm.done = false;
  saveTimer(); drawTimer();
}
const resetTimer = () => { tm = { running: false, endAt: 0, remain: 0, total: 0, done: false }; saveTimer(); drawTimer(); };
document.querySelectorAll('#timer .tbtn').forEach((b) => (b.onclick = () => addTime(+b.dataset.t)));
$('#timerStart').onclick = () => {
  if (tm.running) { tm.remain = remainMs(); tm.running = false; }
  else if (tm.remain > 0) { tm.endAt = Date.now() + tm.remain; tm.running = true; tm.done = false; }
  saveTimer(); drawTimer();
};
$('#timerReset').onclick = resetTimer;
$('#timerClose').onclick = () => $('#timerModal').classList.add('hidden');
$('#btnTimer').onclick = () => $('#timerModal').classList.remove('hidden');
$('#btnQR').onclick = showQR;
$('#btnQRClose').onclick = () => $('#qrModal').classList.add('hidden');
['#qrModal', '#timerModal'].forEach((m) => ($(m).onclick = (e) => { if (e.target === $(m)) $(m).classList.add('hidden'); }));
setInterval(drawTimer, 250);

/* ── 버튼 ── */
const openModal = () => ['#choice', '#qrModal', '#timerModal'].find((m) => !$(m).classList.contains('hidden'));
$('#btnStart').onclick = () => go({ screen: 'intro' });
$('#btnToSelect').onclick = () => go({ screen: 'select' });
$('#btnToEnding').onclick = () => go({ screen: 'ending' });
$('#btnNext').onclick = () => {
  const st = JOURNEYS[state.j].stops[state.s];
  if (st.end) go({ screen: 'select' });
  else openChoice();
};
$('#btnGo').onclick = () => go({ s: state.s + 1 });
$('#btnBack').onclick = () => {
  const m = openModal();
  if (m) { $(m).classList.add('hidden'); return; }
  if (!history.length) return;
  state = history.pop();
  save();
  render();
};
$('#btnReset').onclick = () => {
  if (!confirm('전체 초기화할까요? 여행 기록이 지워지고 처음 화면으로 돌아가요.')) return;
  state = { screen: HOME, j: 0, s: 0 }; history = []; visited = [];
  resetTimer();
  save();
  render();
};
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { const m = openModal(); if (m) $(m).classList.add('hidden'); } });

load();
render();
drawTimer();
