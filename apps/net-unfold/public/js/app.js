import { initBackend, DEMO } from './backend.js';
import { NetViewer, makeThumbnails } from './unfold.js';
import { SHAPES, CATEGORIES, shapeById, INFO } from './shapes.js';
import { roomSVG, ROOM_ITEMS } from './scene-art.js';
import { PAINTERS } from './textures.js';

// 픽셀 블록 텍스처를 CSS 변수로 등록 (버튼·타일·배경에 사용)
const BLOCKS = ['grassSide', 'grassTop', 'dirt', 'stone', 'cobble', 'planks', 'diamond', 'gold', 'sand', 'brick'];
(function registerBlockTextures() {
  const root = document.documentElement.style;
  BLOCKS.forEach(k => {
    const c = document.createElement('canvas'); c.width = c.height = 16;
    PAINTERS[k](c.getContext('2d'), 16, 16);
    root.setProperty('--tex-' + k, `url(${c.toDataURL()})`);
  });
})();
const TILE_TEX = ['grassSide', 'diamond', 'planks', 'gold', 'stone', 'brick', 'sand', 'cobble', 'dirt'];
const CAT_TEX = { cube: 'diamond', cuboid: 'planks', cylinder: 'gold', prism: 'brick' };

// ═════════════════════════════════════════════════════════════
//  전개도를 전개해보자~  ·  교사 / 학생 화면
// ═════════════════════════════════════════════════════════════
const AUTHOR = '작성자: 과학교육과 jxxngus@gmail.com';
const STALE_MS = 12 * 60 * 60 * 1000;           // 12시간 지난 수업 데이터는 자동 삭제
const app = document.getElementById('app');
const ovRoot = document.getElementById('overlay-root');
const params = new URLSearchParams(location.search);
const JOIN = (params.get('join') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
const ROLE = JOIN ? 'student' : 'teacher';

let b = null;
let viewer = null;
let timers = [];
let pageActs = {};
let connected = true;
let students = {};
let thumbs = null;
const ctl = { frozen: false, status: 'live', sw: { running: false, startAt: 0, acc: 0 } };

// ───────────── 저장소 ─────────────
const ls = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장 불가 환경 */ } },
  del(k) { try { localStorage.removeItem(k); } catch { } }
};
const T_KEY = 'netapp-teacher';
let T = ls.get(T_KEY, {});                       // 교사: { code, page, shape, works }
const saveT = () => ls.set(T_KEY, T);
const S_KEY = 'netapp-student-' + JOIN;
let S = ls.get(S_KEY, null);                     // 학생: { name, page, shape, works, done }
const saveS = () => S && ls.set(S_KEY, S);
const ME = () => (ROLE === 'teacher' ? T : S);

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const joinURL = (code) => `${location.origin}${location.pathname}?join=${code}${new URLSearchParams(location.search).has('emu') ? '&emu' : ''}`;

// ───────────── 시작 ─────────────
boot();
async function boot() {
  app.innerHTML = `<div class="boot"><div class="boot-cube"></div><p>불러오는 중…</p></div>`;
  try {
    b = await initBackend();
  } catch (e) {
    console.error(e);
    app.innerHTML = `<div class="boot"><h2>연결에 실패했어요</h2><p>${esc(e.message || e)}</p><p class="muted">Firebase 설정(익명 로그인 사용 설정, databaseURL)을 확인해 주세요.</p><button class="btn primary" onclick="location.reload()">다시 시도</button></div>`;
    return;
  }
  b.onConnected(c => { connected = c; updateConn(); if (c && ROLE === 'student' && S?.joined) markOnline(); });
  setInterval(tickStopwatch, 250);
  document.addEventListener('click', onAct);
  if (ROLE === 'teacher') bootTeacher(); else bootStudent();
}

function onAct(e) {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const a = el.dataset.act;
  const fn = pageActs[a] || globalActs[a];
  if (fn) { e.preventDefault(); unlockAudio(); fn(el, e); }
}

function mount(html, acts = {}) {
  if (viewer) { viewer.dispose(); viewer = null; }
  timers.forEach(clearInterval); timers = [];
  pageActs = acts;
  app.innerHTML = html;
  app.scrollTop = 0; window.scrollTo(0, 0);
  updateConn(); updateControlUI(); updateStudentsUI(); tickStopwatch();
}

// ═════════════════════════════ 공통 UI 조각 ═════════════════════════════
function topbar({ back, title, tools = '' }) {
  return `<header class="topbar">
    <div class="tb-left">
      ${back ? `<button class="btn icon back" data-act="back" title="뒤로 가기" aria-label="뒤로 가기"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg><span>${esc(back)}</span></button>` : ''}
      <div class="tb-title">${title}</div>
    </div>
    <div class="tb-tools">${tools}</div>
  </header>`;
}
const connChip = () => `<span class="chip conn" data-conn title="실시간 연결 상태"><i></i><span>연결됨</span></span>`;
const swHTML = (teacher) => `<div class="sw ${teacher ? 'sw-t' : 'sw-s'}" data-sw>
  <svg viewBox="0 0 24 24" class="sw-ico"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/></svg>
  <span class="sw-time">00:00</span>
  ${teacher ? `<button class="sw-btn" data-act="sw-toggle" title="시작/멈춤"><svg viewBox="0 0 24 24" class="i-play"><path d="M8 5l11 7-11 7z"/></svg><svg viewBox="0 0 24 24" class="i-pause"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg></button>
  <button class="sw-btn" data-act="sw-reset" title="스톱워치 초기화"><svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4"/></svg></button>` : ''}
</div>`;
const freezeBtn = () => `<button class="btn freeze" data-act="freeze" data-freeze><span class="fz-ico">❄</span><span class="fz-txt">얼리기</span></button>`;
const studentsChip = () => `<button class="chip people" data-act="students" title="학생 현황"><svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><circle cx="17" cy="9" r="2.6"/><path d="M16 14.6c2.6 0 4.6 1.6 5.4 4.4"/></svg><b data-count>0</b></button>`;
const qrMini = () => T.code ? `<button class="qr-mini" data-act="qr" title="학생 접속 QR 크게 보기">${qrSVG(joinURL(T.code))}<span><small>접속 코드</small>${T.code}</span></button>` : '';
const resetBtn = () => `<button class="btn ghost danger" data-act="reset" title="수업 초기화"><svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4"/></svg><span>초기화</span></button>`;
const nameChip = () => `<span class="chip me"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.4 4.2-6.5 8-6.5s7 2.1 8 6.5"/></svg>${esc(S?.name)}</span>`;

function teacherTools({ sw = false, freeze = false, finish = false } = {}) {
  return `${connChip()}${sw ? swHTML(true) : ''}${freeze ? freezeBtn() : ''}${studentsChip()}${qrMini()}${finish ? `<button class="btn finish" data-act="finish">마무리</button>` : ''}${resetBtn()}`;
}
function studentTools() { return `${connChip()}${swHTML(false)}${nameChip()}`; }

function qrSVG(text, cell = 4) {
  try {
    const q = window.qrcode(0, 'M'); q.addData(text); q.make();
    return q.createSvgTag({ cellSize: cell, margin: 1, scalable: true });
  } catch { return ''; }
}

function updateConn() {
  document.querySelectorAll('[data-conn]').forEach(el => {
    el.classList.toggle('off', !connected);
    el.querySelector('span').textContent = connected ? (b?.demo ? '데모 모드' : '실시간 연결') : '다시 연결 중…';
  });
}

function swElapsed() {
  const s = ctl.sw || {};
  return (s.acc || 0) + (s.running && s.startAt ? Math.max(0, b.now() - s.startAt) : 0);
}
function tickStopwatch() {
  if (!b) return;
  const ms = swElapsed(), sec = Math.floor(ms / 1000);
  const txt = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
  document.querySelectorAll('.sw-time').forEach(el => { if (el.textContent !== txt) el.textContent = txt; });
  document.querySelectorAll('[data-sw]').forEach(el => {
    el.classList.toggle('running', !!ctl.sw?.running);
    if (el.classList.contains('sw-s')) el.hidden = !ctl.sw?.running && !ms;
  });
}

function updateControlUI() {
  document.querySelectorAll('[data-freeze]').forEach(el => {
    el.classList.toggle('on', !!ctl.frozen);
    el.querySelector('.fz-txt').textContent = ctl.frozen ? '녹이기' : '얼리기';
    el.querySelector('.fz-ico').textContent = ctl.frozen ? '☀' : '❄';
  });
  document.body.classList.toggle('t-frozen', ROLE === 'teacher' && !!ctl.frozen);
  if (ROLE === 'student') {
    let ov = document.getElementById('freeze-ov');
    if (ctl.frozen && S?.joined && ctl.status === 'live') {
      if (!ov) {
        ov = document.createElement('div'); ov.id = 'freeze-ov'; ov.className = 'freeze-ov';
        ov.innerHTML = `<div class="freeze-card"><div class="flakes">${'<i>❄</i>'.repeat(14)}</div><div class="eyes">👀</div><h2>잠깐! 선생님을 바라봐요</h2><p>선생님이 화면을 잠시 얼렸어요.<br>지금까지 한 활동은 그대로 저장되어 있어요.</p></div>`;
        ovRoot.appendChild(ov);
        requestAnimationFrame(() => ov.classList.add('show'));
      }
    } else if (ov) { ov.classList.remove('show'); setTimeout(() => ov.remove(), 300); }
  }
}

function updateStudentsUI() {
  if (ROLE !== 'teacher') return;
  const list = Object.values(students || {});
  const on = list.filter(s => s.online).length;
  document.querySelectorAll('[data-count]').forEach(el => { el.textContent = on; el.parentElement.title = `접속 ${on}명 / 전체 ${list.length}명`; });
  document.querySelectorAll('[data-donecount]').forEach(el => {
    const n = list.filter(s => s.done && s.done[el.dataset.donecount]).length;
    el.textContent = n ? `✓ ${n}명 완성` : ''; el.hidden = !n;
  });
  const big = document.querySelector('[data-bigcount]');
  if (big) big.innerHTML = `<b>${on}</b>명 접속 중 <span>· 전체 ${list.length}명</span>`;
  const drawer = document.getElementById('students-list');
  if (drawer) drawer.innerHTML = studentsListHTML();
}

function studentsListHTML() {
  const list = Object.entries(students || {}).map(([id, s]) => ({ id, ...s })).sort((a, b) => (b.online - a.online) || String(a.name).localeCompare(b.name, 'ko'));
  if (!list.length) return `<p class="empty">아직 접속한 학생이 없어요.<br>QR 코드로 들어오게 해 주세요.</p>`;
  const st = { idle: ['고르는 중', 'idle'], working: ['전개 중', 'working'], failed: ['분리됨', 'failed'], done: ['완성!', 'done'] };
  return list.map(s => {
    const sh = shapeById(s.shape); const [lbl, cls] = st[s.state] || st.idle;
    const doneN = s.done ? Object.keys(s.done).length : 0;
    return `<div class="st-row ${s.online ? '' : 'offline'}">
      <i class="dot"></i><b>${esc(s.name)}</b>
      <span class="st-shape">${sh ? esc(sh.emoji + ' ' + sh.name) : '—'}</span>
      <span class="st-badge ${cls}">${sh ? lbl : '선택 화면'}</span>
      <span class="st-done" title="완성한 전개도 수">🏅 ${doneN}</span>
    </div>`;
  }).join('');
}

// ───────────── 모달 / 토스트 / 소리 / 축하 ─────────────
function openModal(html, cls = '') {
  closeModal();
  const m = document.createElement('div');
  m.className = 'modal-bg'; m.id = 'modal';
  m.innerHTML = `<div class="modal ${cls}" role="dialog">${html}</div>`;
  m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-close]')) closeModal(); });
  ovRoot.appendChild(m);
  requestAnimationFrame(() => m.classList.add('show'));
  return m;
}
function closeModal() { const m = document.getElementById('modal'); if (m) m.remove(); }
function confirmBox(title, text, ok = '확인', danger = false) {
  return new Promise(res => {
    const m = openModal(`<h3>${title}</h3><p>${text}</p><div class="modal-actions"><button class="btn ghost" data-no>취소</button><button class="btn ${danger ? 'danger-fill' : 'primary'}" data-yes>${ok}</button></div>`, 'confirm');
    m.querySelector('[data-no]').onclick = () => { closeModal(); res(false); };
    m.querySelector('[data-yes]').onclick = () => { closeModal(); res(true); };
  });
}
let toastT;
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2400);
}
let actx;
function unlockAudio() { try { actx ||= new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch { } }
function snipSound() {
  if (!actx) return;
  const t = actx.currentTime;
  [0, 0.06].forEach((d, i) => {
    const len = 0.05, buf = actx.createBuffer(1, actx.sampleRate * len, actx.sampleRate), ch = buf.getChannelData(0);
    for (let k = 0; k < ch.length; k++) ch[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / ch.length, 3);
    const src = actx.createBufferSource(); src.buffer = buf;
    const f = actx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = i ? 2600 : 1800;
    const g = actx.createGain(); g.gain.value = 0.35;
    src.connect(f).connect(g).connect(actx.destination); src.start(t + d);
  });
}
function chime(ok = true) {
  if (!actx) return;
  const t = actx.currentTime, notes = ok ? [523.25, 659.25, 783.99, 1046.5] : [392, 311.1];
  notes.forEach((fr, i) => {
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = ok ? 'triangle' : 'sine'; o.frequency.value = fr;
    g.gain.setValueAtTime(0, t + i * 0.09); g.gain.linearRampToValueAtTime(0.18, t + i * 0.09 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.09 + 0.5);
    o.connect(g).connect(actx.destination); o.start(t + i * 0.09); o.stop(t + i * 0.09 + 0.55);
  });
}
function confetti() {
  const box = document.createElement('div'); box.className = 'confetti';
  const cols = ['#ffb703', '#f08a5d', '#5b7cfa', '#3fb6a8', '#b56cf0', '#ff4d6d'];
  for (let i = 0; i < 90; i++) {
    const p = document.createElement('i');
    p.style.cssText = `left:${Math.random() * 100}%;background:${cols[i % cols.length]};animation-delay:${Math.random() * .4}s;animation-duration:${1.8 + Math.random() * 1.4}s;--r:${Math.random() * 720 - 360}deg;--x:${Math.random() * 200 - 100}px;width:${6 + Math.random() * 8}px;height:${8 + Math.random() * 10}px`;
    box.appendChild(p);
  }
  ovRoot.appendChild(box); setTimeout(() => box.remove(), 3600);
}

// 공통 버튼 동작
const globalActs = {
  qr: () => {
    if (!T.code) return;
    const url = joinURL(T.code);
    openModal(`<button class="modal-x" data-close aria-label="닫기">✕</button>
      <div class="qr-big">${qrSVG(url, 8)}</div>
      <div class="qr-info"><div class="eyebrow">카메라로 QR을 찍어 들어와요</div>
      <div class="code-big">${T.code.split('').map(c => `<span>${c}</span>`).join('')}</div>
      <p class="url">${esc(url)}</p>
      <p class="muted small">화면이 꺼지거나 새로고침해도 같은 QR로 다시 들어오면 하던 활동이 그대로 이어져요.</p>
      <button class="btn ghost" data-act="copy-url">주소 복사</button></div>`, 'qr-modal');
  },
  'copy-url': async () => { try { await navigator.clipboard.writeText(joinURL(T.code)); toast('주소를 복사했어요'); } catch { toast('복사하지 못했어요'); } },
  students: () => {
    openModal(`<button class="modal-x" data-close aria-label="닫기">✕</button><h3>학생 현황</h3><p class="muted small" data-bigcount></p><div id="students-list" class="students-list">${studentsListHTML()}</div>`, 'drawer');
    updateStudentsUI();
  },
  freeze: () => setControl({ frozen: !ctl.frozen }),
  'sw-toggle': () => {
    const s = ctl.sw || {};
    if (s.running) setControl({ sw: { running: false, startAt: 0, acc: swElapsed() } });
    else setControl({ sw: { running: true, startAt: b.TS, acc: s.acc || 0 } });
  },
  'sw-reset': () => setControl({ sw: { running: false, startAt: 0, acc: 0 } }),
  reset: async () => {
    if (!await confirmBox('수업을 초기화할까요?', '학생 접속 정보와 활동 기록이 <b>모두 지워지고</b>, 처음 화면으로 돌아가요.<br>(Firebase 저장 공간도 함께 정리돼요)', '초기화', true)) return;
    await teacherResetAll();
  },
  finish: async () => {
    if (!await confirmBox('수업을 마무리할까요?', '학생들의 화면이 닫히고 마무리 화면으로 넘어가요.', '마무리')) return;
    await setControl({ status: 'ended', frozen: false, sw: { running: false, startAt: 0, acc: swElapsed() } });
    goT('end');
  }
};

function setControl(patch) {
  Object.assign(ctl, patch);
  if (patch.sw && patch.sw.startAt === b.TS) ctl.sw = { ...patch.sw, startAt: b.now() };
  updateControlUI(); tickStopwatch();
  if (!T.code) return Promise.resolve();
  return b.update(`sessions/${T.code}/control`, patch).catch(err => { console.error(err); toast('저장에 실패했어요. 연결을 확인해 주세요.'); });
}

// ═════════════════════════════ 교사 ═════════════════════════════
let teacherSubs = [];
async function bootTeacher() {
  if (T.code) {
    const meta = await b.get(`sessions/${T.code}/meta`).catch(() => null);
    if (!meta || meta.owner !== b.uid) { T = { works: T.works || {} }; saveT(); }
  }
  if (T.code) watchTeacher();
  cleanupStale();
  goT(T.code ? (T.page || 'select') : 'title', T.shape, true);
}

function watchTeacher() {
  teacherSubs.forEach(f => f && f()); teacherSubs = [];
  const code = T.code;
  teacherSubs.push(b.on(`sessions/${code}/control`, c => {
    if (!c) return;
    ctl.frozen = !!c.frozen; ctl.status = c.status || 'live'; ctl.sw = c.sw || { running: false, startAt: 0, acc: 0 };
    updateControlUI(); tickStopwatch();
  }));
  teacherSubs.push(b.on(`sessions/${code}/students`, s => { students = s || {}; updateStudentsUI(); }));
}

function genCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = ''; const r = crypto.getRandomValues(new Uint32Array(6));
  r.forEach(x => s += A[x % A.length]);
  return s;
}

async function createSession() {
  if (T.code) await deleteSession(T.code);
  for (let i = 0; i < 6; i++) {
    const code = genCode();
    try {
      await b.update('', {
        [`sessions/${code}`]: { meta: { owner: b.uid, createdAt: b.TS }, control: { frozen: false, status: 'live', sw: { running: false, startAt: 0, acc: 0 } } },
        [`sessionIndex/${code}`]: { owner: b.uid, createdAt: b.TS }
      });
      T.code = code; T.works = {}; saveT();
      Object.assign(ctl, { frozen: false, status: 'live', sw: { running: false, startAt: 0, acc: 0 } });
      students = {};
      watchTeacher();
      return code;
    } catch (e) { console.warn('code retry', e); }
  }
  throw new Error('수업을 만들지 못했어요');
}

async function deleteSession(code) {
  // 경로마다 따로 지워야, 한쪽이 이미 없어도 나머지가 확실히 지워져요
  for (const p of [`sessions/${code}`, `sessionIndex/${code}`]) {
    try { await b.remove(p); } catch (e) { /* 이미 없음 */ }
  }
}

// 오래된(12시간 이상) 수업 데이터 자동 정리 → Firebase 무료 용량 절약
async function cleanupStale() {
  try {
    const old = await b.queryOld('sessionIndex', 'createdAt', b.now() - STALE_MS - 10 * 60 * 1000, 20);
    if (!old) return;
    for (const c of Object.keys(old)) await deleteSession(c);
  } catch (e) { /* 정리는 실패해도 수업에는 영향 없음 */ }
}

async function teacherResetAll() {
  const code = T.code;
  teacherSubs.forEach(f => f && f()); teacherSubs = [];
  if (code) await deleteSession(code);
  T = {}; saveT(); students = {};
  Object.assign(ctl, { frozen: false, status: 'live', sw: { running: false, startAt: 0, acc: 0 } });
  closeModal();
  toast('초기화했어요');
  goT('title');
}

function goT(page, shape, restoring) {
  T.page = page; if (shape !== undefined) T.shape = shape; saveT();
  if (page !== 'end' && page !== 'title' && ctl.status === 'ended' && !restoring) setControl({ status: 'live' });
  ({ title: tTitle, life: tLife, intro: tIntro, select: () => pSelect(), shape: () => pShape(T.shape), end: tEnd }[page] || tTitle)();
}

// ── 1. 첫 화면 ──
function titleTiles(text, offset = 0) {
  return [...text].map((ch, i) => ch === '~'
    ? `<span class="tilde" style="--i:${i + offset}">~</span>`
    : `<span class="tile" style="--i:${i + offset};--tex:var(--tex-${TILE_TEX[(i + offset) % TILE_TEX.length]})"><b>${ch}</b></span>`).join('');
}
function tTitle() {
  mount(`<section class="page title-page">
    <div class="author">${esc(AUTHOR)}</div>
    ${T.code ? `<div class="title-tools">${connChip()}${qrMini()}${resetBtn()}</div>` : ''}
    <div class="fold-deco" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
    <div class="title-grid">
      <div class="title-copy">
        <div class="eyebrow">초등 5·6학년 수학 · 입체도형의 전개도</div>
        <h1 class="tiles"><span class="row">${titleTiles('전개도를')}</span><span class="row">${titleTiles('전개해보자~', 4)}</span></h1>
        <p class="lead">모서리를 하나씩 <em>싹둑!</em> 잘라<br>입체도형을 평면으로 활짝 펼쳐 보아요.</p>
        <div class="title-cta">
          <button class="btn primary xl" data-act="start">${T.code ? '수업 이어가기' : '시작하기'} <svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
          ${T.code ? `<button class="btn ghost" data-act="newclass">새 수업 시작</button>` : ''}
        </div>
        ${DEMO ? `<p class="demo-note">⚙️ Firebase 설정 전 <b>데모 모드</b>예요. 같은 브라우저의 다른 탭에서만 학생 화면을 시험해 볼 수 있어요.</p>` : ''}
      </div>
      <div class="title-stage"><div class="stage-ring"></div><div class="title-3d" id="title3d"></div></div>
    </div>
    <div class="ground"></div>
  </section>`, {
    start: async (el) => {
      el.disabled = true;
      try { if (!T.code) await createSession(); goT('life'); }
      catch (e) { el.disabled = false; toast(e.message); }
    },
    newclass: async () => {
      if (!await confirmBox('새 수업을 시작할까요?', '지금 수업의 학생 기록은 지워지고 새 QR 코드가 만들어져요.', '새로 시작')) return;
      await createSession(); goT('life');
    }
  });
  viewer = demoViewer(document.getElementById('title3d'), 'grass');
}

function demoViewer(el, shapeId) {
  const v = new NetViewer(el, { autoRotate: true, autoFlip: false, tubes: false, fitScale: 1.25 });
  v.controls.enabled = false;
  v.controls.autoRotateSpeed = 1.6;
  v.load(shapeById(shapeId));
  v.autoSolve(); v.recompute(true); v._fitNow(); v.userZoomed = true;
  // 접힘 → 펼치기 → 뒤집어 겉면 보기 → 다시 뒤집기 → 접기 (9초 반복)
  const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  const t0 = performance.now();
  timers.push(setInterval(() => {
    const t = ((performance.now() - t0) / 1000) % 9;
    v.fold = t < 4.5 ? ease((t - 0.6) / 2.4) : 1 - ease((t - 6.6) / 2.2);
    v.flipTarget = t > 3.3 && t < 5.9 ? 1 : 0;
  }, 40));
  return v;
}

// ── 2. 실생활 속 입체도형 ──
function tLife() {
  mount(`${topbar({ back: '처음으로', title: '실생활 속 입체도형', tools: teacherTools() })}
  <section class="page life-page">
    <div class="life-head">
      <h2 class="headline">우리 생활엔 다양한 <em>입체도형</em>으로<br class="br-m"> 가득 차 있네~</h2>
      <p class="sub">집 안의 물건을 눌러 보세요. 어떤 입체도형일까요?</p>
    </div>
    <div class="room-wrap"><canvas class="room-px" width="330" height="192"></canvas>${roomSVG()}<div class="room-tags">${ROOM_ITEMS.map(it => `
      <div class="room-tag" data-tag="${it.id}" style="left:${it.x / 12}%;top:${it.y / 7}%"><b>${it.shape}</b><span>${it.name}</span>${it.note ? `<em>${it.note}</em>` : ''}</div>`).join('')}</div></div>
    <div class="page-actions">
      <button class="btn ghost" data-act="reveal">모두 보기</button>
      <button class="btn primary" data-act="next">다음 <svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
    </div>
  </section>`, {
    back: () => goT('title'),
    next: () => goT('intro'),
    reveal: (el) => {
      const all = document.querySelectorAll('.room-tag');
      const on = ![...all].every(t => t.classList.contains('show'));
      all.forEach((t, i) => setTimeout(() => t.classList.toggle('show', on), on ? i * 90 : 0));
      el.textContent = on ? '모두 숨기기' : '모두 보기';
    }
  });
  pixelateRoom();
  document.querySelectorAll('.room-svg .obj').forEach(o => {
    const tag = () => document.querySelector(`[data-tag="${o.dataset.item}"]`);
    o.addEventListener('mouseenter', () => tag().classList.add('peek'));
    o.addEventListener('mouseleave', () => tag().classList.remove('peek'));
    o.addEventListener('click', () => {
      const t = document.querySelector(`[data-tag="${o.dataset.item}"]`);
      t.classList.toggle('show'); o.classList.add('pop'); setTimeout(() => o.classList.remove('pop'), 400);
    });
  });
}

// SVG 그림을 낮은 해상도 캔버스에 그린 뒤 확대 → 픽셀 아트 느낌 (원본 SVG는 투명하게 남겨 클릭 영역으로 사용)
function pixelateRoom() {
  const svg = document.querySelector('.room-svg'), cv = document.querySelector('.room-px');
  if (!svg || !cv) return;
  let src = new XMLSerializer().serializeToString(svg);
  src = src.replace('<svg ', `<svg ${src.includes('xmlns=') ? '' : 'xmlns="http://www.w3.org/2000/svg" '}width="1200" height="700" `);
  const img = new Image();
  img.onload = () => {
    const x = cv.getContext('2d'); x.imageSmoothingEnabled = true;
    x.drawImage(img, 0, 0, cv.width, cv.height);
    document.querySelector('.room-wrap')?.classList.add('px-ready');
  };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src);
}

// ── 3. 전개도 알아보기 안내 ──
function tIntro() {
  mount(`${topbar({ back: '실생활 속 입체도형', title: '전개도 알아보기', tools: teacherTools() })}
  <section class="page intro-page">
    <div class="intro-copy">
      <div class="eyebrow">Let's unfold!</div>
      <h2 class="headline">우리 실생활 속 입체도형을 바탕으로<br><em>전개도</em>를 알아볼까?</h2>
      <div class="def-card">
        <div class="def-term">전개도</div>
        <p>입체도형의 <b>모서리를 잘라서</b> 평면 위에 <b>펼쳐 놓은 그림</b></p>
      </div>
      <ol class="steps">
        <li><i>1</i><div><b>모서리를 눌러 싹둑!</b><span>반짝이는 주황색 모서리를 누르면 잘려요</span></div></li>
        <li><i>2</i><div><b>360° 돌려 보기</b><span>손가락이나 마우스로 끌어서 이리저리 살펴봐요</span></div></li>
        <li><i>3</i><div><b>한 덩어리로 펼치면 완성!</b><span>조각이 떨어지면 다시 도전해요</span></div></li>
      </ol>
      <button class="btn primary xl" data-act="next">도형 고르러 가기 <svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
    </div>
    <div class="intro-stage"><div class="stage-ring"></div><div id="intro3d" class="title-3d"></div><div class="intro-caption">텀블러(원기둥)를 펼치면?</div></div>
  </section>`, {
    back: () => goT('life'),
    next: () => goT('select')
  });
  viewer = demoViewer(document.getElementById('intro3d'), 'tumbler');
}

// ── 마무리 ──
function tEnd() {
  const list = Object.values(students || {});
  const doneTotal = list.reduce((a, s) => a + (s.done ? Object.keys(s.done).length : 0), 0);
  mount(`${topbar({ back: '수업으로 돌아가기', title: '마무리', tools: `${connChip()}${resetBtn()}` })}
  <section class="page end-page">
    <div class="end-deco" aria-hidden="true">${['grassSide', 'diamond', 'gold', 'planks', 'brick'].map((k, i) => `<span style="--tex:var(--tex-${k});--i:${i}"></span>`).join('')}</div>
    <div class="end-card">
      <div class="eyebrow">오늘의 수업을 돌아봐요</div>
      <h2 class="end-title">지금까지 <em>나만의 전개도</em>를<br>잘 알아보았나요?</h2>
      <div class="end-stats">
        <div><b>${list.length}</b><span>함께한 친구</span></div>
        <div><b>${doneTotal}</b><span>완성한 전개도</span></div>
        <div><b class="sw-time">00:00</b><span>활동 시간</span></div>
      </div>
      <div class="end-q">
        <p>💬 정육면체의 전개도는 몇 가지나 만들 수 있을까요?</p>
        <p>💬 원기둥 옆면의 가로 길이는 무엇과 같았나요?</p>
        <p>💬 각기둥의 옆면은 어떤 도형으로 펼쳐졌나요?</p>
      </div>
      <button class="btn danger-fill xl" data-act="reset">초기화 <svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4"/></svg></button>
    </div>
    <div class="ground"></div>
  </section>`, {
    back: async () => { await setControl({ status: 'live' }); goT('select'); }
  });
}

// ═════════════════════════════ 선택 화면 (교사·학생 공통) ═════════════════════════════
function pSelect() {
  const teacher = ROLE === 'teacher';
  const me = ME();
  const cards = CATEGORIES.map(cat => `
    <section class="cat" style="--cat:${cat.color}">
      <header class="cat-head"><i style="--tex:var(--tex-${CAT_TEX[cat.id]})"></i><h3>${cat.name}</h3><span>${cat.desc}</span></header>
      <div class="cards">${SHAPES.filter(s => s.cat === cat.id).map((s, i) => `
        <button class="shape-card" data-act="open" data-id="${s.id}" style="--d:${i}">
          <div class="thumb">${thumbs ? `<img src="${thumbs[s.id]}" alt="">` : `<div class="thumb-sk">${s.emoji}</div>`}</div>
          <div class="sc-body"><b>${s.name}</b><span>${s.sub || cat.name}</span></div>
          ${teacher ? `<em class="done-badge" data-donecount="${s.id}" hidden></em>` : (me.done && me.done[s.id] ? `<em class="done-badge mine">✓ 완성</em>` : '')}
        </button>`).join('')}</div>
    </section>`).join('');

  mount(`${topbar({
    back: teacher ? '전개도 알아보기' : '',
    title: teacher ? '도형 고르기' : '어떤 물건을 펼쳐 볼까?',
    tools: teacher ? teacherTools({ sw: true, freeze: true, finish: true }) : studentTools()
  })}
  <section class="page select-page ${teacher ? 'with-aside' : ''}">
    <div class="select-main">
      <div class="select-head">
        <h2 class="headline">펼쳐 보고 싶은 <em>물건</em>을 골라요</h2>
        <p class="sub">${teacher ? '학생들은 이 화면부터 함께해요. 학생도 스스로 골라 활동할 수 있어요.' : '모서리를 잘라 나만의 전개도를 만들어 보세요!'}</p>
      </div>
      ${cards}
    </div>
    ${teacher ? `<aside class="join-aside">
      <div class="join-card">
        <div class="eyebrow">학생 참여</div>
        <div class="join-qr" data-act="qr" title="크게 보기">${qrSVG(joinURL(T.code), 6)}</div>
        <div class="code-big sm">${T.code.split('').map(c => `<span>${c}</span>`).join('')}</div>
        <p class="join-count" data-bigcount></p>
        <button class="btn ghost sm" data-act="qr">QR 크게 보기</button>
      </div>
      <div class="sw-card">
        <div class="eyebrow">활동 시간</div>
        ${swHTML(true)}
      </div>
    </aside>` : ''}
  </section>`, {
    back: () => goT('intro'),
    open: (el) => teacher ? goT('shape', el.dataset.id) : goS('shape', el.dataset.id)
  });
  if (!thumbs) loadThumbs();
}

async function loadThumbs() {
  try {
    const cached = sessionStorage.getItem('netapp-thumbs-v2');
    if (cached) thumbs = JSON.parse(cached);
  } catch { }
  if (!thumbs) {
    await new Promise(r => setTimeout(r, 60));
    thumbs = await makeThumbnails(SHAPES);
    try { sessionStorage.setItem('netapp-thumbs-v2', JSON.stringify(thumbs)); } catch { }
  }
  document.querySelectorAll('.shape-card').forEach(c => {
    const th = c.querySelector('.thumb'); if (th && thumbs[c.dataset.id]) th.innerHTML = `<img src="${thumbs[c.dataset.id]}" alt="">`;
  });
}

// ═════════════════════════════ 전개 활동 화면 (교사·학생 공통) ═════════════════════════════
function pShape(id) {
  const shape = shapeById(id);
  if (!shape) return ROLE === 'teacher' ? goT('select') : goS('select');
  const teacher = ROLE === 'teacher';
  const me = ME();
  me.works ||= {};
  const cat = CATEGORIES.find(c => c.id === shape.cat);
  const info = INFO[shape.cat];

  mount(`${topbar({
    back: '도형 선택',
    title: `<span class="crumb-dot" style="--c:${cat.color}"></span>${esc(shape.name)}`,
    tools: teacher ? teacherTools({ sw: true, freeze: true }) : studentTools()
  })}
  <section class="page shape-page" style="--cat:${cat.color}">
    <div class="stage">
      <div class="viewer" id="viewer"></div>
      <div class="stage-hint"><span><i class="dot-amber"></i>주황색 모서리를 눌러 잘라요</span><span>✋ 끌어서 360° 돌려 보기</span></div>
      <div class="stage-tools">
        <button class="tool" data-act="undo" title="한 번 되돌리기"><svg viewBox="0 0 24 24"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg><span>되돌리기</span></button>
        <button class="tool" data-act="flip" title="뒤집어 보기"><svg viewBox="0 0 24 24"><path d="M12 3v18M7 7l-4 5 4 5M17 7l4 5-4 5"/></svg><span>뒤집기</span></button>
        <button class="tool" data-act="fit" title="화면에 맞추기"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg><span>맞추기</span></button>
        ${teacher ? `<button class="tool" data-act="auto" title="교사 시연: 자동으로 펼치기"><svg viewBox="0 0 24 24"><path d="M12 2l2.4 6.6L21 9l-5.2 4.3L17.5 20 12 16.3 6.5 20l1.7-6.7L3 9l6.6-.4z"/></svg><span>시연</span></button>` : ''}
        <button class="tool strong" data-act="retry" title="처음부터 다시하기"><svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4"/></svg><span>다시하기</span></button>
      </div>
      <div class="result" id="result" hidden></div>
    </div>
    <aside class="panel">
      <div class="cat-badge" style="--c:${cat.color}">${cat.name}${shape.sub ? ' · ' + shape.sub : ''}</div>
      <h2 class="panel-title"><span>${shape.emoji}</span>${esc(shape.name)}</h2>
      <p class="facts">${prismFacts(shape) || info.facts}</p>
      <div class="meter">
        <div class="meter-top"><span>${shape.cat === 'cylinder' ? '자른 선' : '자른 모서리'}</span><b><span data-cuts>0</span> / <span data-need>0</span></b></div>
        <div class="bar"><i data-bar></i></div>
        <p class="meter-msg" data-msg>모서리를 눌러 잘라 보세요!</p>
      </div>
      <div class="goal">💡 <span data-goal>${info.goal}</span></div>
      <div class="fold-ctl" data-fold hidden>
        <div class="fold-top"><span>📦 접기</span><span>펼치기 📄</span></div>
        <input type="range" min="0" max="100" value="100" data-foldrange aria-label="접기 펼치기">
        <p class="muted small">밀어서 다시 접었다 펼쳐 보세요</p>
      </div>
    </aside>
  </section>`, {
    back: () => teacher ? goT('select') : goS('select'),
    undo: () => viewer.undo(),
    retry: () => { viewer.reset(); toast('처음부터 다시 해 볼까요?'); },
    flip: () => { viewer.toggleFlip(); },
    fit: () => viewer.refit(),
    auto: () => { viewer.reset(); setTimeout(() => viewer.autoSolve(), 350); },
    'go-select': () => teacher ? goT('select') : goS('select')
  });

  viewer = new NetViewer(document.getElementById('viewer'), { interactive: true, autoRotate: true });
  let last = null;
  viewer.on('change', (inf) => {
    me.works[id] = inf.state;
    if (inf.status === 'done') { me.done ||= {}; me.done[id] = true; }
    if (teacher) saveT(); else { S.status = inf.status; saveS(); syncMe(); }
    renderShapeStatus(shape, inf, last);
    last = inf.status;
  });
  viewer.on('cut', ({ status }) => { snipSound(); if (status === 'failed') setTimeout(() => chime(false), 150); });
  viewer.load(shape, me.works[id]);
  const fr = document.querySelector('[data-foldrange]');
  fr.addEventListener('input', () => viewer.setFold(fr.value / 100));
  fr.addEventListener('change', () => { if (+fr.value === 100) viewer.flipTarget = 1; });
}

function prismFacts(shape) {
  if (shape.cat !== 'prism') return '';
  const n = { 삼각기둥: 3, 오각기둥: 5, 육각기둥: 6 }[shape.sub] || 3;
  return `면 ${n + 2}개 · 모서리 ${n * 3}개 · 꼭짓점 ${n * 2}개`;
}

function renderShapeStatus(shape, inf, prev) {
  const curved = inf.kind !== 'poly';
  document.querySelector('[data-cuts]').textContent = inf.cuts;
  document.querySelector('[data-need]').textContent = inf.need;
  const bar = document.querySelector('[data-bar]');
  bar.style.width = Math.min(100, inf.cuts / inf.need * 100) + '%';
  bar.classList.toggle('over', inf.status === 'failed');
  if (shape.cat === 'prism') {
    const goal = document.querySelector('[data-goal]');
    goal.textContent = `모서리 ${inf.need}개를 자르면 전개도 완성!`;
  }
  const msg = document.querySelector('[data-msg]');
  msg.textContent = inf.status === 'failed' ? '조각이 떨어져 나갔어요!'
    : inf.status === 'done' ? '전개도 완성! 🎉'
      : inf.cuts === 0 ? (curved ? '선을 눌러 잘라 보세요!' : '모서리를 눌러 잘라 보세요!')
        : `좋아요! ${Math.max(0, inf.need - inf.cuts)}${curved ? '개 선' : '개'} 더 잘라 볼까요?`;
  document.querySelector('[data-fold]').hidden = inf.status !== 'done';
  if (inf.status !== 'done') { const fr = document.querySelector('[data-foldrange]'); fr.value = 100; }
  const undo = document.querySelector('[data-act="undo"]'); if (undo) undo.disabled = inf.cuts === 0;

  const r = document.getElementById('result');
  if (inf.status === 'failed') {
    r.hidden = false; r.className = 'result fail';
    r.innerHTML = `<div class="r-ico">✂️</div><div class="r-body"><h3>앗! 조각이 떨어져 나갔어요</h3>
      <p>전개도는 모든 면이 <b>한 덩어리로 이어져</b> 있어야 해요.${curved ? ' 옆면은 한 줄만 잘라야 해요!' : ''}</p></div>
      <div class="r-actions"><button class="btn ghost" data-act="undo">되돌리기</button><button class="btn primary" data-act="retry">다시하기</button></div>`;
  } else if (inf.status === 'done') {
    r.hidden = false; r.className = 'result done';
    r.innerHTML = `<div class="r-ico">🎉</div><div class="r-body"><h3>전개도 완성!</h3><p>${INFO[shape.cat].done}</p></div>
      <div class="r-actions"><button class="btn ghost" data-act="flip">뒤집어 보기</button><button class="btn ghost" data-act="retry">다시하기</button><button class="btn primary" data-act="go-select">다른 도형 고르기</button></div>`;
    if (prev && prev !== 'done') { confetti(); chime(true); }
  } else { r.hidden = true; }
}

// ═════════════════════════════ 학생 ═════════════════════════════
async function bootStudent() {
  const meta = await b.get(`sessions/${JOIN}/meta`).catch(() => null);
  if (!meta) { ls.del(S_KEY); return sNoSession(); }
  // 새로고침/재접속: 로컬 기록이 없으면 서버 기록에서 복원
  if (!S) {
    const mine = await b.get(`sessions/${JOIN}/students/${b.uid}`).catch(() => null);
    if (mine && mine.name) {
      S = { name: mine.name, joined: true, page: mine.shape ? 'shape' : 'select', shape: mine.shape || null, works: {}, done: mine.done || {} };
      if (mine.shape && mine.cuts) {
        const hinges = {}; (mine.hinges || '').split(',').filter(Boolean).forEach(p => { const [k, v] = p.split(':'); hinges[k] = +v; });
        S.works[mine.shape] = { cuts: mine.cuts.split(',').map(Number), hinges };
      }
      saveS();
    }
  }
  b.on(`sessions/${JOIN}/control`, c => {
    if (!c) return;
    const wasEnded = ctl.status === 'ended';
    ctl.frozen = !!c.frozen; ctl.status = c.status || 'live'; ctl.sw = c.sw || ctl.sw;
    tickStopwatch();
    if (ctl.status === 'ended' && S?.joined) sEnded();
    else if (wasEnded && ctl.status === 'live' && S?.joined) goS('select');
    updateControlUI();
  });
  b.on(`sessions/${JOIN}/meta`, m => { if (!m && S?.joined) { ls.del(S_KEY); S = null; sEnded(true); } });
  if (S?.name) { await joinAs(S.name, true); }
  else sJoin();
}

function sJoin() {
  mount(`<section class="page join-page">
    <div class="join-box">
      <div class="mini-net" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>
      <h1 class="tiles small"><span class="row">${titleTiles('전개도를')}</span><span class="row">${titleTiles('전개해보자~', 4)}</span></h1>
      <p class="muted">수업 코드 <b class="code-inline">${JOIN}</b></p>
      <form class="join-form" id="joinForm">
        <label for="nm">이름(또는 번호)을 적어 주세요</label>
        <input id="nm" maxlength="12" autocomplete="off" placeholder="예) 3번 김하늘" required>
        <button class="btn primary xl" type="submit">입장하기 <svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
      </form>
    </div>
    <div class="ground"></div>
  </section>`);
  const f = document.getElementById('joinForm');
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); unlockAudio();
    const name = document.getElementById('nm').value.trim().slice(0, 12);
    if (!name) return;
    f.querySelector('button').disabled = true;
    await joinAs(name);
  });
}

async function joinAs(name, restoring) {
  S = S && S.name === name ? S : { name, page: 'select', shape: null, works: {}, done: {} };
  if (ctl.status === 'ended') { S.joined = true; saveS(); return sEnded(); }
  try {
    await b.update(`sessions/${JOIN}/students/${b.uid}`, { name, online: true, state: 'idle', shape: '', updatedAt: b.TS });
    b.onDisconnectSet(`sessions/${JOIN}/students/${b.uid}/online`, false);
  } catch (e) {
    console.error(e);
    if (!restoring) { toast('입장하지 못했어요. 다시 시도해 주세요.'); return sJoin(); }
  }
  S.joined = true; saveS();
  goS(S.page || 'select', S.shape);
  updateControlUI();
}

function markOnline() {
  b.update(`sessions/${JOIN}/students/${b.uid}`, { online: true, updatedAt: b.TS }).catch(() => { });
  b.onDisconnectSet(`sessions/${JOIN}/students/${b.uid}/online`, false);
}

let syncT;
function syncMe() {
  clearTimeout(syncT);
  syncT = setTimeout(() => {
    if (!S?.joined || ctl.status !== 'live') return;
    const w = S.page === 'shape' && S.shape ? S.works?.[S.shape] : null;
    const upd = {
      name: S.name, online: true,
      shape: S.page === 'shape' ? (S.shape || '') : '',
      cuts: w ? w.cuts.join(',') : '',
      hinges: w ? Object.entries(w.hinges || {}).map(([k, v]) => `${k}:${v}`).join(',') : '',
      state: S.page === 'shape' ? (S.status || 'working') : 'idle',
      updatedAt: b.TS
    };
    Object.keys(S.done || {}).forEach(k => { upd[`done/${k}`] = true; });
    b.update(`sessions/${JOIN}/students/${b.uid}`, upd).catch(() => { });
  }, 350);
}

function goS(page, shape) {
  if (!S) return;
  S.page = page; if (shape !== undefined) S.shape = shape; saveS();
  if (page === 'shape') pShape(S.shape); else pSelect();
  syncMe();
}

function sEnded(deleted) {
  if (viewer) { viewer.dispose(); viewer = null; }
  if (S) { S.page = 'select'; S.shape = null; S.works = {}; saveS(); }
  mount(`<section class="page ended-page">
    <div class="ended-card">
      <div class="ended-ico">👏</div>
      <h2>${deleted ? '수업이 종료되었어요' : '수업이 끝났어요!'}</h2>
      <p>오늘 펼쳐 본 전개도들을 떠올려 보세요.<br>모두 정말 수고했어요!</p>
      <p class="muted small">선생님 화면을 바라봐 주세요.</p>
    </div>
    <div class="ground"></div>
  </section>`);
  const ov = document.getElementById('freeze-ov'); if (ov) ov.remove();
}

function sNoSession() {
  mount(`<section class="page ended-page">
    <div class="ended-card">
      <div class="ended-ico">🔍</div>
      <h2>수업을 찾을 수 없어요</h2>
      <p>선생님 화면의 QR 코드를 다시 찍거나<br>수업 코드 6자리를 입력해 주세요.</p>
      <form id="codeForm" class="join-form inline"><input id="cd" maxlength="6" placeholder="예) AB3K9Q" autocomplete="off" style="text-transform:uppercase"><button class="btn primary">들어가기</button></form>
    </div>
  </section>`);
  document.getElementById('codeForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const c = document.getElementById('cd').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (c.length === 6) location.href = joinURL(c);
  });
}

// 디버그/테스트용 (콘솔에서 __net.viewer 로 확인 가능)
window.__net = { get viewer() { return viewer; } };
