// 앱 시작: 화면 전환과 각 부분 연결
//  모드: draw(내 그림 그리기) · view(작품 감상) · ensemble(모둠 합주) · quiz(어느 무대일까?)
import './style.css';
import { STAGES, getScale } from './config/stages.js';
import { STAGE_W, STAGE_H, TIMING } from './config/sound-rules.js';
import { SHAPE_INFO } from './config/shapes.js';
import { unlockAudio, watchAudio, resumeAudio } from './audio/engine.js';
import { loadInstruments, playPreview, playEvent, stats } from './audio/instruments.js';
import { Conductor } from './audio/conductor.js';
import { metronome } from './audio/metronome.js';
import { makeDegreeTracker } from './audio/stroke-player.js';
import { StrokeStore, newStrokeId } from './draw/strokes.js';
import { StageView, attachInput, lockPageGestures } from './draw/canvas.js';
import { StrokeRenderer, QUIZ_PALETTE } from './draw/renderer.js';
import { FxLayer } from './draw/playhead.js';
import { renderScene, createParticles } from './scenes/scenes.js';
import { StageUI } from './ui/stage-ui.js';
import { showScreen, setLoading, initLoadingDancer, confirmBox, showError } from './ui/screens.js';
import { Gallery, ENSEMBLE, parseWork, drawQr, toast, toggleBoard } from './ui/gallery.js';
import * as cls from './firebase/classroom.js';
import { EXAMPLES } from './config/examples.js';
import { TEXTBOOK_TRACKS } from './config/textbook-audio.js';

lockPageGestures();
initLoadingDancer();

// 소리가 멈추면(다른 앱 다녀오기·화면 잠금 등) 다시 켜기 버튼
watchAudio((stuck) => { document.getElementById('sound-fix').hidden = !stuck; });
document.getElementById('sound-fix').onclick = async () => {
  const ok = await resumeAudio();
  document.getElementById('sound-fix').hidden = ok;
};
const $ = (id) => document.getElementById(id);

// ── 무대 ────────────────────────────────────────────────────
const frame = document.querySelector('.stage-frame');
const myStore = new StrokeStore(); // 내 그림
const myTrack = { store: myStore };
const conductor = new Conductor({ store: myStore });
let stage = STAGES.russian;
let mode = 'draw';
let tracks = [myTrack];
const getStage = () => stage;

const view = new StageView(frame);
const renderer = new StrokeRenderer(frame.querySelector('.strokes-layer'), () => tracks, getStage);
const fx = new FxLayer(frame.querySelector('.fx-layer'), { conductor, store: myStore, renderer, getStage, particles: null });
view.onResize(() => renderer.redraw());
conductor.isDrawing = () => renderer.drafts.size > 0;
myStore.onChange((type, s) => {
  if (mode !== 'draw') return;
  if (type === 'add') {
    conductor.strokeAdded(s); // 공연 중에 그린 선은 순서 맨 뒤에
    const info = SHAPE_INFO[s.shape?.type];
    if (info) { const e = s.points[s.points.length - 1]; fx.popup(e.x, e.y, `${info.icon} ${info.label}`); }
  }
  renderer.redraw();
});

const ui = new StageUI({
  conductor, store: myStore, metronome,
  onSwap: () => {
    const other = stage.id === 'russian' ? 'waltz' : 'russian';
    if (viewingExample) showExample(other); else enterStage(other);
  },
  onHome: () => { conductor.stop(); if (mode !== 'draw') setMode('draw'); showSelect(); },
  onClear: async () => { if (myStore.strokes.length && await confirmBox('정말 다 지울까요?')) myStore.clear(); },
});

function enterStage(id) {
  stage = STAGES[id];
  const scene = frame.querySelector('.scene');
  scene.classList.toggle('neutral', mode === 'quiz' && !quiz.revealed);
  if (mode === 'quiz' && !quiz.revealed) scene.innerHTML = '';
  else renderScene(scene, stage);
  fx.particles = mode === 'quiz' && !quiz.revealed ? null : createParticles(stage);
  ui.renderStage(stage);
  if (mode === 'quiz' && !quiz.revealed) {
    $('stage-emoji').textContent = '❓';
    $('stage-name').textContent = '어느 무대일까요?';
    $('stage-key').textContent = '';
  }
  conductor.setStage(stage); // 무대마다 정해진 빠르기로 (연주 중이면 새 무대로 처음부터 다시)
  showScreen('screen-stage');
  requestAnimationFrame(() => { view.resize(); renderer.redraw(); });
}

/** 모드 바꾸기 */
function setMode(next, { trackList = [myTrack], stageId = stage.id, legend = [] } = {}) {
  conductor.stop();
  viewingExample = false;
  mode = next;
  document.body.dataset.mode = next;
  if (next !== 'quiz') document.body.classList.remove('revealed');
  tracks = trackList;
  conductor.setTracks(tracks);
  ui.setTool('draw');
  const lg = $('legend');
  lg.hidden = !legend.length;
  lg.innerHTML = '';
  for (const l of legend) {
    const span = document.createElement('span');
    span.style.setProperty('--c', l.color || '#888');
    span.textContent = l.text;
    lg.appendChild(span);
  }
  $('quiz-panel').hidden = next !== 'quiz';
  enterStage(stageId);
}
document.body.dataset.mode = 'draw';

/** 작품(JSON) → 연주용 트랙 */
function workTrack(work, color) {
  const store = new StrokeStore();
  store.loadJSON(parseWork(work));
  return { store, color, label: work.title };
}

// ── 그리기 입력 (내 그림 모드에서만) ─────────────────────────
const clampPt = (p) => ({ x: Math.max(0, Math.min(STAGE_W, p.x)), y: Math.max(0, Math.min(STAGE_H, p.y)) });
let lastPreview = 0;
function preview(deg) {
  const now = performance.now();
  if (now - lastPreview < TIMING.previewThrottleMs) return;
  lastPreview = now;
  playPreview(stage, getScale(stage)[deg]);
}

attachInput(view, frame.querySelector('.fx-layer'), {
  getTool: () => (mode === 'draw' ? ui.tool : 'none'),
  onStart(pid, p) {
    if (mode !== 'draw') return;
    p = clampPt(p);
    const draft = {
      id: newStrokeId(), color: myStore.nextColor(), t0: performance.now(),
      points: [{ x: p.x, y: p.y, t: 0 }],
      tracker: makeDegreeTracker(getScale(stage).length, p.y),
    };
    renderer.drafts.set(pid, draft);
    preview(draft.tracker.current);
  },
  onMove(pid, p) {
    const d = renderer.drafts.get(pid);
    if (!d) return;
    p = clampPt(p);
    d.points.push({ x: p.x, y: p.y, t: Math.round(performance.now() - d.t0) });
    const passed = d.tracker.step(p.y);
    if (passed.length) preview(passed[passed.length - 1]);
  },
  onEnd(pid) {
    const d = renderer.drafts.get(pid);
    if (!d) return;
    renderer.drafts.delete(pid);
    myStore.add({ id: d.id, color: d.color, points: d.points, createdAt: Date.now() });
  },
  onErase(p) {
    if (mode !== 'draw' || ui.tool !== 'erase') return;
    const s = myStore.hitTest(p.x, p.y);
    if (s) myStore.remove(s.id);
  },
});

// ── 화면 그리기 반복 ────────────────────────────────────────
let lastT = performance.now();
function loop(t) {
  const dt = Math.min(0.1, (t - lastT) / 1000);
  lastT = t;
  if ($('screen-stage').classList.contains('active')) {
    const beat = conductor.beatNow();
    fx.frame(dt, beat);
    ui.onFrame(beat, stage, mode === 'quiz' && !quiz.revealed);
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
document.addEventListener('visibilitychange', () => { if (document.hidden) conductor.stop(); });

// ── 반(클래스) 상태 ─────────────────────────────────────────
const params = new URLSearchParams(location.search);
const classParam = cls.normalizeCode(params.get('class'));
// 들어온 주소로 역할을 정해요
//  - 학생 링크(QR, ?class=코드) → 무조건 학생. 이 기기는 '학생 전용'으로 기억해요.
//  - 기본 주소 → 선생님 화면. 단, 학생 전용 기기라면 그 반 학생 화면으로 가요.
if (classParam) cls.studentLock.set(classParam);
const lockedCode = cls.studentLock.get();
let teacherParam = !classParam && !lockedCode;
let current = null; // { code, className, role, nickname }
let unwatch = null;
let latestWorks = [];

function setCurrent(c) {
  current = c;
  document.body.classList.toggle('in-class', !!c);
  document.body.classList.toggle('is-teacher', c?.role === 'teacher');
  if (c) cls.session.set(c);
  gallery.isTeacher = c?.role === 'teacher';
  renderSelectClass();
}

function renderSelectClass() {
  const el = $('select-class');
  el.hidden = !current;
  if (!current) return;
  el.innerHTML = '';
  el.append(`🏫 ${current.className} · ${current.role === 'teacher' ? '선생님' : current.nickname}(으)로 들어왔어요 `);
  const b = document.createElement('button');
  b.className = 'btn-small';
  b.textContent = current.role === 'teacher' ? '선생님 화면' : '바꾸기';
  b.onclick = () => (current.role === 'teacher' ? showTeacher() : showJoin(current.code));
  el.append(b);
  const g = document.createElement('button');
  g.className = 'btn-small';
  g.textContent = '🎭 공연장';
  g.onclick = () => openGallery();
  el.append(g);
}

function showSelect() { showScreen('screen-select'); }

// ── 갤러리 ─────────────────────────────────────────────────
const gallery = new Gallery({
  onBack: () => {
    stopWatching();
    if (current?.role === 'teacher') { toggleBoard(false); showTeacher(); return; } // 선생님: 뒤로 → 선생님 화면
    setMode('draw');
  },
  onPlay: (w) => {
    stopWatching();
    setMode('view', { trackList: [workTrack(w)], stageId: w.stage, legend: [{ text: `「${w.title}」 · ${w.authorName}`, color: '#ffd166' }] });
    conductor.play();
  },
  onEnsemble: (list) => {
    stopWatching();
    const trackList = list.map((w, i) => workTrack(w, ENSEMBLE[i].color));
    setMode('ensemble', {
      trackList, stageId: list[0].stage,
      legend: list.map((w, i) => ({ text: `${ENSEMBLE[i].dot} ${w.title} · ${w.authorName}`, color: ENSEMBLE[i].color })),
    });
    conductor.play();
  },
  onQuiz: (list) => startQuiz(list),
  onHide: async (w) => { try { await cls.setWorkHidden(current.code, w.id, !w.hidden); } catch (e) { fail(e); } },
  onDelete: async (w) => {
    if (!await confirmBox(`「${w.title}」을(를) 지울까요?`)) return;
    try { await cls.deleteWork(current.code, w.id); toast('지웠어요'); } catch (e) { fail(e); }
  },
  onReset: async () => {
    if (!await confirmBox('우리 반 작품을 모두 지울까요? 되돌릴 수 없어요!')) return;
    try { const n = await cls.resetWorks(current.code); toast(`작품 ${n}개를 지웠어요`); } catch (e) { fail(e); }
  },
  onQr: () => showQr(current.code, current.className),
});

async function openGallery() {
  if (!current) return;
  conductor.stop();
  gallery.setTitle(current.className);
  gallery.isTeacher = current.role === 'teacher';
  const back = $('gal-back');
  back.querySelector('.ico').textContent = gallery.isTeacher ? '⬅️' : '✏️';
  back.querySelector('.lbl').textContent = gallery.isTeacher ? '뒤로' : '내 그림';
  gallery.setWorks(latestWorks);
  showScreen('screen-gallery');
  stopWatching();
  try {
    unwatch = await cls.watchWorks(current.code, current.role === 'teacher', (list) => { latestWorks = list; gallery.setWorks(list); }, fail);
  } catch (e) { fail(e); }
}
function stopWatching() { if (unwatch) { unwatch(); unwatch = null; } }

$('btn-gallery').onclick = () => openGallery();
// 선생님: 그리기 무대에서 선생님 화면으로 돌아가기
$('btn-teacher').onclick = () => { conductor.stop(); if (mode !== 'draw') setMode('draw'); showTeacher(); };
$('btn-mine').onclick = () => { if (viewingExample || !current) setMode('draw'); else openGallery(); };

// ── 교사: 교과서 음원 재생 바 (공연장 위) ─────────────────────
{
  const sel = $('tb-track');
  const audio = $('tb-audio');
  TEXTBOOK_TRACKS.forEach((t, i) => sel.add(new Option(t.title, String(i))));
  const pick = () => { const t = TEXTBOOK_TRACKS[+sel.value]; if (t) { audio.src = t.url; audio.load(); } };
  sel.onchange = () => { pick(); audio.play().catch(() => {}); };
  pick();
  // 무대 공연이 시작되면 교과서 음원은 잠깐 멈춰요 (소리가 겹치지 않게)
  conductor.onChange(() => { if (conductor.playing && !audio.paused) audio.pause(); });
  audio.addEventListener('play', () => conductor.stop());
  audio.addEventListener('error', () => { if (audio.src && !audio.src.startsWith('blob:')) toast('교과서 음원을 불러오지 못했어요. 인터넷 연결을 확인하거나 📁 내 파일 열기를 써 주세요.', 4500); });
  // 선생님 컴퓨터에 있는 음원 파일 열기 (인터넷에 올리지 않고 이 기기에서만 재생)
  $('tb-file').onchange = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const opt = new Option(`📁 ${f.name}`, 'file');
    sel.add(opt); sel.value = 'file';
    audio.src = URL.createObjectURL(f);
    audio.play().catch(() => {});
  };
}

// ── 예시 작품 ───────────────────────────────────────────────
//  무대에 처음 들어가면 그 무대의 예시 작품을 먼저 보여 주고 연주해요.
let viewingExample = false;
const seenExample = new Set();
function showExample(stageId) {
  const ex = EXAMPLES[stageId];
  const store = new StrokeStore();
  store.loadJSON(ex.strokes);
  seenExample.add(stageId);
  setMode('view', { trackList: [{ store }], stageId, legend: [{ text: `✨ 예시 작품 「${ex.title}」 — 들어 보고 ✏️ 내 그림으로 그려 봐요!`, color: '#ffd166' }] });
  viewingExample = true;
  conductor.play();
}
$('btn-example').onclick = () => showExample(stage.id);

// ── 작품 올리기 ─────────────────────────────────────────────
$('btn-upload').onclick = () => {
  if (!current) return;
  if (!myStore.strokes.length) { toast('먼저 선을 그려 주세요 ✏️'); return; }
  $('upload-title').value = '';
  $('upload-title').placeholder = `예: ${current.nickname}의 ${stage.id === 'russian' ? '눈송이' : '꽃잎'} 춤`;
  $('upload-stage').textContent = `${stage.emoji} ${stage.name}으로 올라가요`;
  $('upload-modal').hidden = false;
  setTimeout(() => $('upload-title').focus(), 50);
};
$('upload-no').onclick = () => { $('upload-modal').hidden = true; };
$('upload-yes').onclick = async () => {
  const title = $('upload-title').value.trim() || $('upload-title').placeholder.replace(/^예: /, '');
  const btn = $('upload-yes');
  btn.disabled = true;
  try {
    await cls.uploadWork(current.code, { title: title.slice(0, 30), stage: stage.id, strokes: myStore.toJSON(), authorName: current.nickname });
    $('upload-modal').hidden = true;
    toast('🎉 공연장에 올렸어요!');
  } catch (e) {
    fail(e, e.message === 'TOO_BIG' ? '그림이 너무 커요. 선을 조금 지우고 다시 올려 주세요.' : null);
  } finally { btn.disabled = false; }
};

// ── 어느 무대일까? 퀴즈 ─────────────────────────────────────
const quiz = { revealed: false, work: null, pool: [] };
function startQuiz(pool) {
  if (!pool.length) { toast('아직 퀴즈로 낼 작품이 없어요'); return; }
  stopWatching();
  quiz.pool = pool;
  nextQuiz();
}
function nextQuiz() {
  const others = quiz.pool.filter((w) => w !== quiz.work);
  quiz.work = (others.length ? others : quiz.pool)[Math.floor(Math.random() * (others.length || quiz.pool.length))];
  quiz.revealed = false;
  document.body.classList.remove('revealed');
  $('quiz-ask').hidden = false;
  $('quiz-result').hidden = true;
  // 무대 정보를 가린 채로 (제목도 가려요)
  // 무대 정보를 숨기려고 배경은 하늘색, 선 색도 무대와 상관없는 색으로 통일해요
  const t = workTrack(quiz.work);
  t.palette = QUIZ_PALETTE;
  setMode('quiz', { trackList: [t], stageId: quiz.work.stage, legend: [] });
  conductor.play();
}
for (const b of document.querySelectorAll('.quiz-choice')) {
  b.onclick = () => {
    const answer = quiz.work.stage;
    const right = b.dataset.answer === answer;
    const st = STAGES[answer];
    quiz.revealed = true;
    document.body.classList.add('revealed');
    for (const t of [...tracks, ...conductor.tracks]) delete t.palette; // 정답 공개: 원래 무대 색으로
    $('quiz-ask').hidden = true;
    $('quiz-result').hidden = false;
    $('quiz-mark').textContent = right ? '🎉 정답이에요!' : '🤔 아쉬워요!';
    $('quiz-answer').innerHTML = `정답은 <b>${st.emoji} ${st.name}</b><br>
      <b>${st.meterName}</b> <span class="sym">${st.symbols.join('')}</span> · ${st.feel} · ${st.tempoIcon} ${st.tempoLabel}<br>
      <small>「${quiz.work.title}」 · ${quiz.work.authorName}</small>`;
    const playing = conductor.playing;
    enterStage(answer); // 무대·박자 기호·빠르기를 보여 줘요
    if (playing) conductor.play();
  };
}
$('quiz-again').onclick = () => { conductor.stop(); conductor.play(); };
$('quiz-next').onclick = () => nextQuiz();

// ── 학생: 반에 들어가기 ──────────────────────────────────────
async function showJoin(code) {
  let info;
  try { info = await cls.getClass(code); } catch (e) { fail(e); showSelect(); return; }
  if (!info) { toast(`반 코드 ${code}를 찾을 수 없어요`); showSelect(); return; }
  $('join-title').textContent = `🏫 ${info.name} (${code})에 들어가요`;
  $('join-nick').value = '';
  const go = async (name) => {
    try {
      const role = await cls.joinAsStudent(code, name);
      setCurrent({ code, className: info.name, role, nickname: role === 'teacher' ? '선생님' : name });
      toast(`${name}, 반가워요! 🎉`);
      showSelect();
    } catch (e) {
      fail(e, info.open ? null : '지금은 반 입장이 잠겨 있어요. 선생님께 말씀드려요.');
    }
  };
  const submit = () => {
    const name = $('join-nick').value.trim().replace(/\s+/g, ' ').slice(0, 10);
    if (!name) { toast('내 이름을 써 주세요'); return; }
    go(name);
  };
  $('join-nick-btn').onclick = submit;
  $('join-nick').onkeydown = (e) => { if (e.key === 'Enter') submit(); };
  $('join-skip').onclick = () => { setCurrent(null); cls.session.clear(); showSelect(); };
  showScreen('screen-join');
}

// ── 교사 화면 ───────────────────────────────────────────────
let openClass = null;
async function showTeacher() {
  showScreen('screen-teacher');
  if (!cls.firebaseReady()) { $('teacher-noconfig').hidden = false; $('teacher-main').hidden = true; return; }
  await refreshMyClasses();
  const s = cls.session.get();
  if (s?.role === 'teacher' && !openClass) openTeacherClass(s.code);
}

async function refreshMyClasses() {
  const box = $('my-classes');
  try {
    const list = await cls.listMyClasses();
    box.innerHTML = list.length ? '' : '<p class="hint small">아직 만든 반이 없어요.</p>';
    for (const c of list) {
      const item = document.createElement('div');
      item.className = 'my-class-item';
      const b = document.createElement('button');
      b.innerHTML = `<b>${c.code}</b>`;
      b.append(c.name);
      b.onclick = () => openTeacherClass(c.code);
      const del = document.createElement('button');
      del.className = 'my-class-del';
      del.title = '반 삭제';
      del.textContent = '🗑️';
      del.onclick = () => removeClass(c.code, c.name);
      item.append(b, del);
      box.appendChild(item);
    }
  } catch (e) { box.textContent = '반 목록을 불러오지 못했어요.'; console.error(e); }
}

async function openTeacherClass(code) {
  try {
    const info = await cls.getClass(code);
    if (!info || (await cls.myRole(code)) !== 'teacher') { toast('이 반의 선생님이 아니에요'); return; }
    openClass = info;
    setCurrent({ code, className: info.name, role: 'teacher', nickname: '선생님' });
    $('class-panel').hidden = false;
    $('cp-name').textContent = info.name;
    $('cp-code').textContent = code;
    const link = cls.studentLink(code);
    $('cp-link').textContent = link;
    $('cp-open').textContent = info.open ? '🔓 입장 열림' : '🔒 입장 잠김';
    await drawQr($('cp-qrcanvas'), link, 300);
  } catch (e) { fail(e); }
}

$('new-create').onclick = async () => {
  const name = $('new-name').value.trim();
  const pin = $('new-pin').value.trim();
  if (!name) { toast('반 이름을 써 주세요'); return; }
  if (!/^[0-9]{4,8}$/.test(pin)) { toast('비밀번호는 숫자 4~8자리로 해 주세요'); return; }
  $('new-create').disabled = true;
  try {
    const code = await cls.createClass(name, pin);
    $('new-name').value = ''; $('new-pin').value = '';
    toast(`반을 만들었어요! 반 코드: ${code}`);
    await refreshMyClasses();
    await openTeacherClass(code);
  } catch (e) { fail(e); } finally { $('new-create').disabled = false; }
};
$('tj-go').onclick = async () => {
  const code = cls.normalizeCode($('tj-code').value);
  const pin = $('tj-pin').value.trim();
  try {
    if (!(await cls.getClass(code))) { toast('반 코드를 찾을 수 없어요'); return; }
    await cls.joinAsTeacher(code, pin);
    $('tj-pin').value = '';
    await refreshMyClasses();
    await openTeacherClass(code);
  } catch (e) { fail(e, '반 코드나 비밀번호가 맞지 않아요'); }
};
$('cp-copy').onclick = async () => {
  try { await navigator.clipboard.writeText($('cp-link').textContent); toast('링크를 복사했어요'); } catch { toast('복사하지 못했어요. 링크를 길게 눌러 복사해 주세요'); }
};
$('cp-qr').onclick = () => showQr(openClass.code, openClass.name);
$('cp-gallery').onclick = () => { toggleBoard(true); openGallery(); };
$('cp-open').onclick = async () => {
  try {
    await cls.setClassOpen(openClass.code, !openClass.open);
    openClass.open = !openClass.open;
    $('cp-open').textContent = openClass.open ? '🔓 입장 열림' : '🔒 입장 잠김';
    toast(openClass.open ? '학생들이 들어올 수 있어요' : '새 학생이 들어올 수 없게 잠갔어요');
  } catch (e) { fail(e); }
};
$('teacher-to-stage').onclick = () => showSelect();
$('cp-delete').onclick = () => openClass && removeClass(openClass.code, openClass.name);

/** 반 삭제: 작품과 학생 기록이 모두 지워져요 (되돌릴 수 없음) */
async function removeClass(code, name) {
  if (!await confirmBox(`「${name}」(${code}) 반을 삭제할까요?\n작품과 학생 기록이 모두 지워지고 되돌릴 수 없어요.`)) return;
  try {
    stopWatching();
    await cls.deleteClass(code);
    if (current?.code === code) setCurrent(null);
    if (openClass?.code === code) { openClass = null; $('class-panel').hidden = true; }
    latestWorks = [];
    toast(`「${name}」 반을 삭제했어요`);
    await refreshMyClasses();
  } catch (e) { fail(e, '반을 삭제하지 못했어요. 이 반의 선생님인지 확인해 주세요.'); }
}

async function showQr(code, name) {
  $('qr-title').textContent = name;
  $('qr-code').textContent = code;
  const link = cls.studentLink(code);
  $('qr-link').textContent = link;
  $('qr-modal').hidden = false;
  await drawQr($('qr-canvas'), link, 800);
}
$('qr-close').onclick = () => { $('qr-modal').hidden = true; };

function fail(e, msg) {
  console.error(e);
  const code = e?.code || '';
  toast(msg || (code.includes('permission') ? '권한이 없어요' : code.includes('unavailable') ? '인터넷 연결을 확인해 주세요' : '잠시 후 다시 해 주세요'), 3500);
}

// ── 시작 화면 ───────────────────────────────────────────────
function renderStartChip() {
  $('start-chip').hidden = false;
  $('start-chip').textContent = teacherParam ? '👩‍🏫 선생님 화면으로 가요' : `🏫 반 코드 ${classParam || lockedCode}`;
  // 학생 전용 기기를 선생님 기기로 바꾸기 (기본 주소로 열었을 때만, 교사 비밀번호 필요)
  $('teacher-unlock').hidden = teacherParam || !!classParam;
}
renderStartChip();
$('teacher-unlock').onclick = async () => {
  const code = cls.normalizeCode(prompt('선생님 확인: 반 코드를 입력하세요') || '');
  if (!code) return;
  const pin = (prompt('선생님 비밀번호를 입력하세요') || '').trim();
  if (!pin) return;
  try {
    if (!(await cls.getClass(code))) { toast('반 코드를 찾을 수 없어요'); return; }
    await cls.joinAsTeacher(code, pin);
    cls.studentLock.clear();
    teacherParam = true;
    renderStartChip();
    toast('이 기기를 선생님 기기로 바꿨어요. 공연 시작하기를 누르세요.');
  } catch (e) { fail(e, '반 코드나 비밀번호가 맞지 않아요'); }
};

$('btn-start').addEventListener('click', async () => {
  try {
    await unlockAudio();
    showScreen('screen-loading');
    await loadInstruments(setLoading);
  } catch (e) {
    console.error(e);
    showError('소리를 준비하지 못했어요. 인터넷 연결을 확인하고 다시 시작해 주세요.');
    return;
  }
  await afterLoad();
});

async function afterLoad() {
  if (teacherParam) return showTeacher();
  const saved = cls.session.get();
  const code = classParam || lockedCode || saved?.code;
  if (!code) return showSelect();
  if (!cls.firebaseReady()) { toast('반 기능 설정이 아직 안 되어 있어요. 혼자 연습할 수 있어요.', 4000); return showSelect(); }
  try {
    if (saved?.code === code) {
      const role = await cls.myRole(code);
      if (role) { setCurrent({ ...saved, role }); return showSelect(); }
    }
  } catch (e) { console.error(e); }
  return showJoin(code);
}

for (const card of document.querySelectorAll('.stage-card')) {
  card.addEventListener('click', () => {
    const id = card.dataset.stage;
    // 처음 들어가는 무대이고 아직 그린 것이 없으면 예시 작품부터
    if (!seenExample.has(id) && !myStore.strokes.length) return showExample(id);
    if (mode !== 'draw') setMode('draw', { stageId: id }); else enterStage(id);
  });
}

// 개발·시험용 (브라우저 콘솔에서 확인)
if (import.meta.env.DEV) window.__app = { store: myStore, conductor, getStage, playEvent, enterStage, stats, cls, getMode: () => mode };
