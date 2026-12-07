import { getStore, newRoomCode, cleanRoomCode, isRoomCode } from './store.js';
import { earthSVG, thermoHTML, setThermo, oceanSceneHTML, startFireworks, iconHTML } from './art.js';
import { QUESTIONS } from './questions.js';

const $ = (s) => document.querySelector(s);
const STEP_KEY = 'ets_teacher_step';

/* ── 우리 반 방 코드: 반마다 따로 수업할 수 있게 해요 ──
   주소에 ?room=코드 가 있으면 그 코드, 없으면 이 기기에 저장된 코드, 그것도 없으면 새로 만들어요. */
const ROOM_KEY = 'ets_teacher_room';
let roomId = cleanRoomCode(new URLSearchParams(location.search).get('room'));
if (!isRoomCode(roomId)) { try { roomId = localStorage.getItem(ROOM_KEY); } catch {} }
if (!isRoomCode(roomId)) roomId = newRoomCode();
try { localStorage.setItem(ROOM_KEY, roomId); } catch {}
document.querySelectorAll('.room-code').forEach((el) => (el.textContent = roomId));
const SCREENS = ['title', 'story', 'sick', 'rules', 'qr', 'monitor', 'review', 'results', 'thanks', 'ending'];

let store, room = null, players = [], results = [], stats = [];
let storyStep = 0, stopFw = null;

/* ── 그림 배치 ── */
$('#titleEarth').innerHTML = earthSVG({ mood: 'happy' });
$('#oceanHost').innerHTML = oceanSceneHTML();
$('#sickThermo').innerHTML = thermoHTML();
setThermo($('#sickThermo'), 20);
$('#sickEarth').innerHTML = earthSVG({ mood: 'sick', ice: true, heat: true, sweat: true });
$('#monitorEarth').innerHTML = earthSVG({ mood: 'happy' });
$('#thanksEarth').innerHTML = earthSVG({ mood: 'happy' });

/* ── 화면 전환 ── */
let currentScreen = 'title';
function show(name) {
  currentScreen = name;
  SCREENS.forEach((s) => $('#' + s).classList.toggle('active', s === name));
  $('#btnBack').classList.toggle('hidden', name === 'title');
  $('#btnReset').classList.toggle('hidden', name === 'title');
  $('#qrModal').classList.add('hidden');
  try { localStorage.setItem(STEP_KEY, name); } catch {}
  if (name === 'story') renderStory();
  if (name === 'qr') makeQR();
  if (name === 'review') renderReview();
  if (name === 'results') { renderResults(); if (!stopFw) stopFw = startFireworks($('#fwCanvas')); }
  else if (stopFw) { stopFw(); stopFw = null; }
}

function renderStory() {
  const b = $('#storyBubble');
  b.classList.remove('pop', 'earth-voice');
  void b.offsetWidth;
  if (storyStep === 0) {
    b.textContent = '으...으으.. 아파..';
    b.classList.add('earth-voice');
    $('#kid').classList.add('hidden');
  } else {
    b.textContent = '어..? 무슨 소리지?';
    b.classList.add('pop');
    $('#kid').classList.remove('hidden');
  }
}

function studentURL() {
  const u = new URL('student.html', location.href);
  u.search = '?room=' + roomId; u.hash = '';
  return u.href;
}
const qrDone = new Set();
function makeQR(box = '#qrcode', urlBox = '#qrUrl') {
  if (qrDone.has(box)) return;
  const url = studentURL();
  $(urlBox).textContent = url;
  if (window.QRCode) {
    new QRCode($(box), { text: url, width: 512, height: 512, correctLevel: QRCode.CorrectLevel.M });
    qrDone.add(box);
  } else {
    $(box).textContent = 'QR 라이브러리를 불러오지 못했어요. 아래 주소로 접속하세요.';
  }
}

/* ── 실시간 데이터 표시 ── */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cur = (list) => list.filter((x) => room && x.sessionId === room.sessionId);

function renderLive() {
  const ps = cur(players), rs = cur(results);
  $('#joinCount').textContent = ps.length;
  $('#joinChips').innerHTML = ps.sort((a, b) => a.joinedAt - b.joinedAt).map((p) => `<span class="chip">${esc(p.name)}</span>`).join('');
  $('#statJoined').textContent = ps.length;
  $('#statDone').textContent = rs.length;
  if ($('#results').classList.contains('active')) renderResults();
}

/* ── 가장 많이 틀린 문제 1·2위 ──
   마감하고 1.5초 동안 막 도착하는 답을 기다린 뒤, 그 순간의 순위를 고정해요.
   (늦게 들어온 기록 때문에 화면이 다시 그려지지 않아요) */
let reviewFrozen = null, reviewTimer = null;
function renderReview() {
  if (reviewFrozen) { if (!$('#reviewCards').dataset.drawn) drawReview(reviewFrozen); return; }
  $('#reviewCards').dataset.drawn = '';
  $('#reviewCards').innerHTML = '<div class="empty-msg dark">📊 학생들의 답을 모으는 중이에요<span class="dots"></span></div>';
  clearTimeout(reviewTimer);
  reviewTimer = setTimeout(() => {
    const sum = (field, i) => cur(stats).reduce((a, x) => a + (((x[field] || {})['q' + i]) || 0), 0);
    reviewFrozen = QUESTIONS.map((q, i) => ({ q, i, wrong: sum('wrong', i), total: sum('total', i) }))
      .filter((x) => x.wrong > 0)
      .sort((a, b) => b.wrong - a.wrong || a.i - b.i)
      .slice(0, 2);
    if ($('#review').classList.contains('active')) drawReview(reviewFrozen);
  }, 1500);
}
function unfreezeReview() { reviewFrozen = null; clearTimeout(reviewTimer); $('#reviewCards').dataset.drawn = ''; }
function drawReview(ranked) {
  $('#reviewCards').dataset.drawn = '1';
  $('#reviewCards').innerHTML = ranked.length
    ? ranked.map((r, k) => `
      <div class="rv-card" style="animation-delay:${k * 0.25}s">
        <div class="rv-rank r${k + 1}">${k === 0 ? '🥇 1위' : '🥈 2위'}</div>
        <div class="rv-head">
          <div class="rv-icon">${iconHTML(r.q.icon)}</div>
          <div>
            <div class="rv-no">${r.i + 1}번 문제</div>
            <h3 class="rv-item">${esc(r.q.item)}</h3>
            <div class="rv-count">❌ ${r.wrong}번 틀렸어요 <small>(전체 ${r.total}번 풀이 중)</small></div>
          </div>
        </div>
        <button class="btn orange small rv-reveal">정답 확인하기 👀</button>
        <div class="rv-answer hidden">
          <div class="rv-correct">⭕ ${esc(r.q.correct)}</div>
          <p class="rv-tip">💡 ${esc(r.q.tip)}</p>
        </div>
      </div>`).join('')
    : '<div class="empty-msg dark">🎉 틀린 문제가 하나도 없어요! 모두 분리배출 박사예요!</div>';
  $('#reviewCards').querySelectorAll('.rv-reveal').forEach((b) => (b.onclick = () => {
    b.classList.add('hidden');
    b.nextElementSibling.classList.remove('hidden');
  }));
}

function renderResults() {
  const rs = cur(results).sort((a, b) =>
    (a.ending === 'saved' ? 0 : 1) - (b.ending === 'saved' ? 0 : 1) || a.temp - b.temp || a.submittedAt - b.submittedAt);
  $('#winners').innerHTML = rs.length
    ? rs.map((r, i) => `<div class="winner" style="animation-delay:${Math.min(i, 30) * 0.08}s">🌏 ${esc(r.name)}
        <small class="${r.ending === 'saved' ? '' : 'p'}">${r.ending === 'saved' ? '지구 구출' : '지켜냄'} ${r.temp}℃</small></div>`).join('')
    : '<div class="empty-msg">아직 결과를 제출한 친구가 없어요.</div>';
}

/* ── 버튼 ── */
$('#btnStart').onclick = () => { storyStep = 0; show('story'); };
$('#btnNewCode').onclick = () => {
  if (!confirm(`방 코드를 새로 만들까요?\n지금 코드(${roomId})로 들어온 학생들과는 연결이 끊겨요.`)) return;
  roomId = newRoomCode();
  try { localStorage.setItem(ROOM_KEY, roomId); localStorage.removeItem(STEP_KEY); } catch {}
  location.href = location.pathname;   // 새 코드로 다시 시작
};
$('#btnStoryNext').onclick = () => {
  if (storyStep === 0) { storyStep = 1; renderStory(); }
  else show('sick');
};
$('#btnGoSave').onclick = () => show('rules');
$('#btnOpenGame').onclick = async () => {
  await store.setRoom({ status: 'open', openedAt: Date.now() });
  show('qr');
};
$('#btnToMonitor').onclick = () => show('monitor');
$('#btnClose').onclick = async () => {
  if (!confirm('최종 결과를 마감할까요? 마감 후에는 학생들이 더 이상 게임을 할 수 없어요.')) return;
  await store.setRoom({ status: 'closed', closedAt: Date.now() });
  unfreezeReview();
  show('review');
};
$('#btnToResults').onclick = () => show('results');
$('#btnToThanks').onclick = () => show('thanks');
$('#btnShowQR').onclick = () => { makeQR('#qrcode2', '#qrUrl2'); $('#qrModal').classList.remove('hidden'); };
$('#btnHideQR').onclick = () => $('#qrModal').classList.add('hidden');
$('#qrModal').onclick = (e) => { if (e.target.id === 'qrModal') $('#qrModal').classList.add('hidden'); };

/* 뒤로가기 */
$('#btnBack').onclick = async () => {
  const i = SCREENS.indexOf(currentScreen);
  if (currentScreen === 'story' && storyStep === 1) { storyStep = 0; renderStory(); return; }
  if (currentScreen === 'sick') { storyStep = 1; show('story'); return; }
  if (currentScreen === 'review') {
    if (!confirm('마감을 취소하고 이전 화면으로 돌아갈까요?\n학생들이 다시 게임을 할 수 있게 돼요.')) return;
    await store.setRoom({ status: 'open' });
    unfreezeReview();
  }
  if (i > 0) show(SCREENS[i - 1]);
};
$('#btnToEnding').onclick = () => show('ending');
$('#btnReset').onclick = async () => {
  if (!confirm('전체 초기화할까요? 학생 참여 기록과 결과가 모두 지워지고 첫 화면으로 돌아가요.')) return;
  $('#btnReset').disabled = true;
  try { await store.resetAll(); } finally { $('#btnReset').disabled = false; }
  $('#timerReset').click();
  unfreezeReview();
  storyStep = 0;
  show('title');
};

/* ── 시작 ── */
(async () => {
  let saved = 'title';
  try { saved = localStorage.getItem(STEP_KEY) || 'title'; } catch {}
  show(SCREENS.includes(saved) ? saved : 'title');

  store = await getStore(roomId);
  if (store.mode === 'local') $('#modeBadge').classList.remove('hidden');
  try {
    await store.ensureRoom();
  } catch (e) {
    console.error(e);
    const b = $('#modeBadge');
    b.textContent = '⚠️ Firestore 연결 오류: 데이터베이스가 만들어졌는지, 규칙이 게시됐는지 확인하세요';
    b.classList.remove('hidden');
    return;
  }
  store.watchRoom((r) => { room = r; renderLive(); });
  store.watchPlayers((p) => { players = p; renderLive(); });
  store.watchResults((r) => { results = r; renderLive(); });
  store.watchStats((x) => { stats = x; renderLive(); });
})();

/* ── 타이머: 시간이 0이 되면 글자만 빨갛게 (게임은 마감하지 않아요) ── */
const TIMER_KEY = 'ets_timer';
const RING = 2 * Math.PI * 96;
let tm = { running: false, endAt: 0, remain: 0, total: 0, done: false };
try { tm = { ...tm, ...JSON.parse(localStorage.getItem(TIMER_KEY)) }; } catch {}
const saveTimer = () => { try { localStorage.setItem(TIMER_KEY, JSON.stringify(tm)); } catch {} };
const remainMs = () => (tm.running ? Math.max(0, tm.endAt - Date.now()) : tm.remain);

function drawTimer() {
  let r = remainMs();
  if (tm.running && r <= 0) { tm.running = false; tm.remain = 0; tm.done = true; saveTimer(); r = 0; }
  const sec = Math.ceil(r / 1000);
  $('#timerMin').textContent = String(Math.floor(sec / 60)).padStart(2, '0');
  $('#timerSec').textContent = String(sec % 60).padStart(2, '0');
  $('#timer').classList.toggle('done', tm.done && r <= 0);
  $('#timer').classList.toggle('running', tm.running);
  $('#timerArc').style.strokeDasharray = RING;
  $('#timerArc').style.strokeDashoffset = tm.total > 0 ? RING * (1 - r / tm.total) : RING;
  $('#timerStart').textContent = tm.running ? '⏸ 일시정지' : '▶ 시작';
}
function addTime(s) {
  const r = remainMs();
  const next = Math.max(0, r + s * 1000);
  if (tm.running) { tm.endAt = Date.now() + next; if (next === 0) { tm.running = false; tm.remain = 0; tm.done = true; } }
  else tm.remain = next;
  tm.total = next > 0 ? Math.max(next, tm.total + Math.max(0, s * 1000)) : 0;
  if (r === 0 && s > 0) tm.total = next;
  if (next > 0) tm.done = false;
  saveTimer(); drawTimer();
}
document.querySelectorAll('#timer .tbtn').forEach((b) => (b.onclick = () => addTime(+b.dataset.t)));
$('#timerStart').onclick = () => {
  if (tm.running) { tm.remain = remainMs(); tm.running = false; }
  else if (tm.remain > 0) { tm.endAt = Date.now() + tm.remain; tm.running = true; tm.done = false; }
  saveTimer(); drawTimer();
};
$('#timerReset').onclick = () => { tm = { running: false, endAt: 0, remain: 0, total: 0, done: false }; saveTimer(); drawTimer(); };
setInterval(drawTimer, 250);
drawTimer();
