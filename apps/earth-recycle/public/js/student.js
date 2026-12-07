import { getStore, uid, cleanRoomCode, isRoomCode } from './store.js';
import { QUESTIONS, RULES } from './questions.js';
import { earthSVG, thermoHTML, setThermo, iconHTML, explosionHTML, startFireworks } from './art.js';

const $ = (s) => document.querySelector(s);
// QR 주소의 ?room=코드 로 우리 반 방에 들어가요
const ROOM = cleanRoomCode(new URLSearchParams(location.search).get('room'));
const ME_KEY = 'ets_student_' + ROOM;
const SCREENS = ['sCode', 'sWait', 'sJoin', 'sGame', 'sEnd', 'sClosed'];

let store, room = null, current = 'sWait';
let me = null;            // { playerId, name, sessionId }
let game = null;          // { idx, temp, order:[shuffled choices], ending }
let submitted = false, stopFw = null;

$('#waitEarth').innerHTML = earthSVG({ mood: 'happy' });
$('#joinEarth').innerHTML = earthSVG({ mood: 'happy' });
$('#closedEarth').innerHTML = earthSVG({ mood: 'happy' });
$('#codeEarth').innerHTML = earthSVG({ mood: 'happy' });
$('#joinRoom').textContent = ROOM;
$('#gThermo').innerHTML = thermoHTML();

function show(name) {
  current = name;
  SCREENS.forEach((s) => $('#' + s).classList.toggle('active', s === name));
  if (name !== 'sEnd' && stopFw) { stopFw(); stopFw = null; }
}
const loadMe = () => { try { return JSON.parse(localStorage.getItem(ME_KEY)); } catch { return null; } };
const saveMe = () => { try { me ? localStorage.setItem(ME_KEY, JSON.stringify(me)) : localStorage.removeItem(ME_KEY); } catch {} };
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ── 방 상태에 따라 화면 결정 ── */
function onRoom(r) {
  room = r;
  if (!r) { waitMsg('선생님이 게임을 준비하고 있어요'); return; }

  // 교사가 전체 초기화 → 모두 내보내기
  if (me && me.sessionId !== r.sessionId) {
    me = null; game = null; submitted = false; saveMe();
    $('#waitNotice').textContent = '선생님이 게임을 초기화했어요. 다시 시작하면 이름을 입력해 주세요.';
    $('#waitNotice').classList.remove('hidden');
    $('#feedback').classList.add('hidden');
  }

  if (r.status === 'waiting') { waitMsg('선생님이 게임을 시작할 때까지 기다려 주세요'); return; }
  if (r.status === 'closed') {
    if (current === 'sEnd' && submitted) {
      showNote('게임이 마감되었어요. 선생님 화면을 함께 봐요! 👀');
      $('#btnRetry').classList.add('hidden');
    } else if (current !== 'sClosed') show('sClosed');
    return;
  }
  // open
  if (!me) { if (current !== 'sJoin') { show('sJoin'); setTimeout(() => $('#nameInput').focus(), 100); } return; }
  if (current === 'sWait' || current === 'sClosed' || current === 'sJoin') startGame();
}
function waitMsg(t) { $('#waitMsg').innerHTML = t + '<span class="dots"></span>'; show('sWait'); }

/* ── 이름 입력 ── */
$('#joinForm').onsubmit = async (e) => {
  e.preventDefault();
  const name = $('#nameInput').value.trim().slice(0, 12);
  if (!name || !room || room.status !== 'open') return;
  me = { playerId: uid(), name, sessionId: room.sessionId };
  saveMe();
  $('#waitNotice').classList.add('hidden');
  try { await store.join(me.playerId, { name, sessionId: me.sessionId }); } catch (err) { console.error(err); }
  startGame();
};

/* ── 게임 ── */
function startGame() {
  game = { idx: 0, temp: RULES.START, ending: null };
  submitted = false;
  $('#gName').textContent = me.name;
  setThermo($('#gThermo'), game.temp);
  show('sGame');
  renderQuestion();
}

function renderQuestion() {
  const q = QUESTIONS[game.idx];
  game.order = shuffle([{ t: q.correct, ok: true }, ...q.wrong.map((t) => ({ t, ok: false }))]);
  $('#gProgress').textContent = `${game.idx + 1} / ${QUESTIONS.length}`;
  $('#gBar').style.width = (game.idx / QUESTIONS.length) * 100 + '%';
  const icon = $('#qIcon');
  icon.innerHTML = iconHTML(q.icon);
  icon.style.animation = 'none'; void icon.offsetWidth; icon.style.animation = '';
  $('#qItem').textContent = q.item;
  const box = $('#choices');
  box.classList.remove('locked');
  box.innerHTML = '';
  game.order.forEach((c, i) => {
    const b = document.createElement('button');
    b.className = 'choice';
    b.innerHTML = `<span class="letter">${'ABCD'[i]}</span><span></span>`;
    b.lastChild.textContent = c.t;
    b.onclick = () => answer(i, b);
    box.appendChild(b);
  });
  $('#sGame .g-main').scrollTop = 0;
}

function answer(i, btn) {
  if (!room || room.status !== 'open') { show('sClosed'); return; }
  const q = QUESTIONS[game.idx];
  const ok = game.order[i].ok;
  const box = $('#choices');
  box.classList.add('locked');
  btn.classList.add(ok ? 'right' : 'wrong');
  if (!ok) box.children[game.order.findIndex((c) => c.ok)].classList.add('right');

  // 문항별 정답/오답 기록 (교사 화면의 '가장 많이 틀린 문제'에 쓰여요)
  store.recordAnswer(me.sessionId, me.playerId, game.idx, ok).catch((e) => console.error(e));

  const before = game.temp;
  game.temp += ok ? RULES.CORRECT : RULES.WRONG;
  setThermo($('#gThermo'), game.temp);
  game.idx++;
  $('#gBar').style.width = (game.idx / QUESTIONS.length) * 100 + '%';

  // 엔딩 판정
  if (game.temp >= RULES.BOOM) game.ending = 'boom';
  else if (game.temp <= RULES.SAVED) game.ending = 'saved';
  else if (game.idx >= QUESTIONS.length) game.ending = game.temp <= RULES.PROTECT ? 'protected' : 'more';

  $('#fbMark').textContent = ok ? '⭕' : '❌';
  $('#fbTitle').textContent = ok ? '정답이에요!' : '아쉬워요!';
  $('#fbTitle').className = 'fb-title ' + (ok ? 'ok' : 'no');
  $('#fbTemp').innerHTML = `지구 온도 ${before}℃ → <span style="color:${ok ? '#1f8a4c' : '#e53935'}">${game.temp}℃ (${ok ? '-1' : '+2'}℃)</span>`;
  $('#fbAnswer').textContent = ok ? '' : '정답: ' + q.correct;
  $('#fbTip').textContent = '💡 ' + q.tip;
  $('#fbNext').textContent = game.ending ? '결과 보기 ▶' : '다음 문제 ▶';
  setTimeout(() => $('#feedback').classList.remove('hidden'), 450);
}

$('#fbNext').onclick = () => {
  $('#feedback').classList.add('hidden');
  if (!room || room.status !== 'open') { show('sClosed'); return; }
  if (game.ending) showEnding(game.ending);
  else renderQuestion();
};

/* ── 엔딩 ── */
const ENDINGS = {
  boom: {
    cls: 'boomed', title: '펑! 지구가 너무 뜨거워져서 터져 버렸어…',
    msg: '지구 온도가 25℃를 넘었어요. 분리배출 방법을 다시 떠올리며 도전해 봐요!',
    submit: false, retry: '다시 해보기 ⟳'
  },
  saved: {
    cls: 'good', title: '🎉 지구를 구했어! 정말 고마워!',
    msg: '지구 온도가 10℃까지 내려갔어요. 너는 진짜 분리배출 박사야!',
    submit: true, retry: null
  },
  protected: {
    cls: 'good', title: '그래도 이 정도면..? 지구를 지켜냈어!',
    msg: '14문제를 모두 풀고 지구 온도를 15℃ 이하로 지켰어요. 더 도전하면 지구를 완전히 구할 수 있어요!',
    submit: true, retry: '다시 풀어보기 ⟳'
  },
  more: {
    cls: 'bad', title: '날 구하기 위해 더 노력해줘…',
    msg: '지구가 아직 뜨거워요. 헷갈렸던 문제를 떠올리며 다시 풀어 볼까요?',
    submit: false, retry: '다시 풀어보기 ⟳'
  }
};

function showEnding(kind) {
  const e = ENDINGS[kind];
  const end = $('#sEnd');
  end.className = 'screen ' + e.cls;
  $('#endArt').innerHTML = kind === 'boom'
    ? explosionHTML()
    : earthSVG(kind === 'more' ? { mood: 'sick', ice: true, heat: true, sweat: true } : { mood: 'happy' });
  $('#endTitle').textContent = e.title;
  $('#endMsg').textContent = `${e.msg} (최종 온도 ${game.temp}℃)`;
  const sub = $('#btnSubmit');
  sub.classList.toggle('hidden', !e.submit);
  sub.disabled = false;
  sub.textContent = '결과 제출하기 📮';
  const re = $('#btnRetry');
  re.classList.toggle('hidden', !e.retry);
  if (e.retry) re.textContent = e.retry;
  $('#endNote').classList.add('hidden');
  submitted = false;
  show('sEnd');
  if (kind === 'saved' || kind === 'protected') stopFw = startFireworks($('#endFw'), { duration: kind === 'saved' ? 6000 : 2500 });
}
function showNote(t) { $('#endNote').textContent = t; $('#endNote').classList.remove('hidden'); }

$('#btnSubmit').onclick = async () => {
  if (!room || room.status !== 'open') { showNote('게임이 이미 마감되어 제출할 수 없어요.'); return; }
  const btn = $('#btnSubmit');
  btn.disabled = true; btn.textContent = '제출하는 중…';
  try {
    await store.submitResult(me.playerId, { name: me.name, temp: game.temp, ending: game.ending, sessionId: me.sessionId });
    submitted = true;
    btn.textContent = '제출 완료! ✅';
    showNote('선생님 화면에 내 이름이 올라가요!');
  } catch (err) {
    console.error(err);
    btn.disabled = false; btn.textContent = '결과 제출하기 📮';
    showNote('제출에 실패했어요. 다시 눌러 주세요.');
  }
};
$('#btnRetry').onclick = () => {
  if (!room || room.status !== 'open') { show('sClosed'); return; }
  startGame();
};

/* ── 시작 ── */
$('#codeForm').onsubmit = (e) => {
  e.preventDefault();
  const code = cleanRoomCode($('#codeInput').value);
  if (!isRoomCode(code)) { $('#codeInput').focus(); return; }
  const q = new URLSearchParams(location.search); q.set('room', code);
  location.search = q.toString();
};
(async () => {
  if (!isRoomCode(ROOM)) { show('sCode'); setTimeout(() => $('#codeInput').focus(), 100); return; }
  store = await getStore(ROOM);
  me = loadMe();
  store.watchRoom(onRoom);
})();
