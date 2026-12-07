// 떠나보자 세계일주 — 화면 흐름과 상호작용
import { COUNTRIES, byId, photoPath, allItems, heroPhoto } from './data.js';
import { store, subscribe, initStore, api, DEMO, ROOM } from './store.js';
import { createGlobe } from './globe.js';

const qs = new URLSearchParams(location.search);
const isStudent = qs.has('s');
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const idStore = DEMO ? sessionStorage : localStorage;
const LS = {
  get(k, d) { try { return JSON.parse(idStore.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { idStore.setItem(k, JSON.stringify(v)); } catch { /* 저장 불가 환경 */ } },
  del(k) { try { idStore.removeItem(k); } catch { /* noop */ } },
};
const ROLE = isStudent ? 's' : 't';
const K = { me: 'worldrive-me-' + ROOM, visited: `worldrive-visited-${ROLE}-${ROOM}`, nav: `worldrive-nav-${ROLE}-${ROOM}`, draft: 'worldrive-draft-' + ROOM };
// 새로고침해도 보던 화면이 유지되도록 탭마다 기억합니다
const SS = {
  get(k, d) { try { return JSON.parse(sessionStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* noop */ } },
};
const saveNav = () => SS.set(K.nav, stack);
const flagSrc = (c) => `img/flags/${c.flag}.svg`;
const short = (c) => c.name.split(' · ')[0];
// 받침에 따라 '로/으로' 붙이기
const ro = (w) => { const ch = w.replace(/\(.*?\)|[^가-힣]/g, '').slice(-1); const j = ch ? (ch.charCodeAt(0) - 0xac00) % 28 : 0; return w + (j && j !== 8 ? '으로' : '로'); };

let me = isStudent ? LS.get(K.me, null) : { id: 'teacher', name: '선생님' };
let visited = new Set(LS.get(K.visited, []));
document.body.classList.add(isStudent ? 'is-student' : 'is-teacher');

/* ---------- 토스트 · 모달 ---------- */
let toastTimer;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false; t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
}
let modalKind = null, modalOnClose = null;
function openModal(html, { kind = '', cls = '', onClose } = {}) {
  // 창을 열 때마다 창 틀을 새것으로 바꿔, 예전 창에 걸어 둔 버튼 동작이 남지 않게 합니다
  const old = $('#modalBox'), box = old.cloneNode(false); old.replaceWith(box);
  box.className = 'modal-box ' + cls; box.innerHTML = html;
  $('#modal').hidden = false; modalKind = kind; modalOnClose = onClose || null;
  return box;
}
function closeModal() {
  if ($('#modal').hidden) return;
  $('#modal').hidden = true; $('#modalBox').innerHTML = '';
  const f = modalOnClose; modalKind = null; modalOnClose = null; f?.();
}
$('#modal').addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeModal(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
function confirmBox({ icon = '❓', title, body, yes = '확인', no = '취소', danger }) {
  return new Promise((res) => {
    let answered = false;
    const box = openModal(`<div class="confirm"><i>${icon}</i><h3>${title}</h3><p>${body}</p>
      <div class="row"><button class="btn ghost" data-a="n">${no}</button><button class="btn ${danger ? 'danger' : ''}" data-a="y">${yes}</button></div></div>`,
      { kind: 'confirm', cls: 'narrow', onClose: () => { if (!answered) res(false); } });
    box.addEventListener('click', (e) => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; answered = true; closeModal(); res(a === 'y'); });
  });
}

/* ---------- 화면 전환 ---------- */
const stack = [];
let current = null;
const screens = {};
function render() {
  const next = stack.at(-1), prev = current;
  if (prev && prev !== next) screens[prev.name]?.leave?.(next);
  current = next;
  $$('.screen').forEach((el) => el.classList.toggle('active', el.dataset.screen === next.name));
  document.body.dataset.screen = next.name;
  closeModal();
  screens[next.name]?.enter?.(next.params || {}, prev);
  updateChrome(); saveNav();
}
const go = (name, params) => { stack.push({ name, params }); render(); };
const back = () => { if (stack.length > 1) { stack.pop(); render(); } };
const resetTo = (name, params) => { stack.length = 0; go(name, params); };
function toGlobe() {
  const i = stack.findIndex((s) => s.name === 'globe');
  if (i >= 0) stack.length = i + 1; else stack.push({ name: 'globe' });
  render();
}

const myPlan = () => (isStudent && me ? store.plans.find((p) => p.sid === me.id) : null);
function updateChrome() {
  if (!current) return;
  const s = current.name;
  $('#btnBack').disabled = stack.length <= 1;
  $('#credit').hidden = s !== 'start';
  const who = $('#whoami');
  who.hidden = !(isStudent && me && s !== 'join');
  if (!who.hidden) who.innerHTML = `<i>🧳</i>${esc(me.name)}`;
  const fz = $('#btnFreeze');
  fz.hidden = !(!isStudent && s === 'board');
  fz.setAttribute('aria-pressed', store.frozen ? 'true' : 'false');
  fz.querySelector('.lbl').textContent = store.frozen ? '얼리기 해제' : '학생들 얼리기';

  const fb = (act, label, icon, cls = '') => `<button class="fabbtn ${cls}" data-act="${act}">${label}<i>${icon}</i></button>`;
  let html = '';
  if (s === 'globe') html = isStudent ? (myPlan() ? fb('board', '우리반 여행계획표', '→') : fb('planner', '나만의 여행 계획표 세우기', '✏️')) : fb('board', '다음', '→');
  else if (s === 'flight' || s === 'country') html = fb('globe', '지구본으로 돌아가기', '🌍', 'globe');
  else if (s === 'planner') html = fb('submit', '제출하기', '✈', 'go');
  else if (s === 'board') html = isStudent ? fb('globe', '지구본으로 돌아가기', '🌍', 'globe') : fb('wrap', '마무리하기', '→');
  else if (s === 'wrap' && !isStudent) html = fb('reset', '초기화', '↺', 'danger');
  const fab = $('#fab'); if (fab.dataset.html !== html) { fab.innerHTML = html; fab.dataset.html = html; }
}
$('#fab').addEventListener('click', (e) => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'board') go('board');
  else if (act === 'planner') go('planner');
  else if (act === 'globe') toGlobe();
  else if (act === 'submit') submitPlan();
  else if (act === 'wrap') go('wrap');
  else if (act === 'reset') doReset();
});
$('#btnBack').addEventListener('click', back);

/* ---------- 초기화 ---------- */
async function doReset() {
  if (isStudent) {
    if (!await confirmBox({ icon: '↺', title: '처음으로 돌아갈까요?', body: '내 이름을 지우고 이름 적는 화면으로 돌아가요.<br>이미 제출한 여행 계획표는 그대로 남아요.', yes: '처음으로' })) return;
    clearMe(); resetTo('join');
    return;
  }
  if (!await confirmBox({ icon: '🧹', title: '수업을 초기화할까요?', body: '참여한 학생, 여행 계획표, 좋아요와 댓글이 <b>모두 지워지고</b><br>학생 화면도 처음으로 돌아가요.', yes: '모두 초기화', danger: true })) return;
  try { await api.resetAll(); } catch (e) { console.error(e); toast('초기화하지 못했어요. 연결을 확인해 주세요'); return; }
  visited = new Set(); LS.del(K.visited); seenPlans.clear();
  resetTo('start'); toast('초기화했어요. 새 여행을 시작해 보세요!');
}
function clearMe() { me = null; LS.del(K.me); visited = new Set(); LS.del(K.visited); draft = newDraft(); SS.set(K.draft, draft); }
$('#btnReset').addEventListener('click', doReset);

/* ---------- QR ---------- */
const studentUrl = () => `${location.origin}${location.pathname}?s=1&room=${ROOM}${DEMO ? '&demo' : ''}`;
function studentChips() {
  if (isStudent) return '';
  const list = store.students;
  return `<div class="qr-students"><h4>탑승한 학생 <b>${list.length}</b>명</h4><div class="chips">${list.length ? list.map((s) => `<span>${esc(s.name)}</span>`).join('') : '<em>아직 아무도 들어오지 않았어요</em>'}</div></div>`;
}
$('#btnQR').addEventListener('click', () => {
  const url = studentUrl();
  const qr = window.qrcode(0, 'M'); qr.addData(url); qr.make();
  openModal(`<button class="x" data-close aria-label="닫기">×</button>
    <div class="qr"><div class="qr-left"><small>STUDENT BOARDING</small><h3>카메라로 QR 코드를 찍고<br>이름을 적어 탑승해요</h3>
      <div class="qr-code">${qr.createSvgTag({ cellSize: 8, margin: 2, scalable: true })}</div>
      <p class="qr-room">우리 반 코드 <b>${esc(ROOM)}</b></p><p class="qr-url">${esc(url)}</p></div><div id="qrStudents">${studentChips()}</div></div>`, { kind: 'qr', cls: isStudent ? 'narrow' : 'wide' });
});

/* ---------- 사진 출처 ---------- */
let creditsP = null;
const credits = () => (creditsP ||= fetch('credits.json').then((r) => r.json()).catch(() => ({})));
$('#btnCredits').addEventListener('click', async () => {
  const cr = await credits();
  const rows = COUNTRIES.flatMap((c) => allItems(c).map((it) => {
    const k = cr[`${c.id}/${it.id}`]; if (!k) return '';
    return `<li><b>${esc(c.name)} · ${esc(it.title)}</b><span>${esc(k.author)}${k.license ? ' · ' + esc(k.license) : ''} · <a href="${esc(k.source)}" target="_blank" rel="noopener">Wikimedia Commons</a></span></li>`;
  })).join('');
  openModal(`<button class="x" data-close aria-label="닫기">×</button><div class="credits"><h3>사진 출처</h3><p>이 앱의 사진은 위키미디어 공용(Wikimedia Commons)의 자유 이용 저작물이며, 지구 표면 이미지는 NASA Blue Marble입니다.</p><ul>${rows}</ul></div>`, { cls: 'wide' });
});

/* ---------- 1. 시작 / 2. 비행기 ---------- */
$('#btnStart').addEventListener('click', () => go('intro'));
$('#btnIntroNext').addEventListener('click', () => go('globe'));
screens.intro = {
  enter() {
    const sec = $('[data-screen="intro"]'); sec.classList.remove('play'); void sec.offsetWidth; sec.classList.add('play');
    $('#introLine').innerHTML = [...'우리 함께 전 세계를 여행해보자!'].map((ch, i) => `<span style="--i:${i}">${ch === ' ' ? '&nbsp;' : ch}</span>`).join('');
  },
};

/* ---------- 학생 입장 ---------- */
$('#joinForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = $('#joinName').value.trim().slice(0, 10);
  if (!name) return;
  const btn = $('#joinForm button'); btn.disabled = true;
  try {
    const id = await api.join(name);
    me = { id, name, epoch: store.meta.epoch || 0 }; LS.set(K.me, me);
    $('#joinName').value = '';
    resetTo('globe'); toast(`${name} 님, 탑승을 환영해요! ✈`);
  } catch (err) { console.error(err); toast('탑승하지 못했어요. 인터넷 연결을 확인해 주세요'); }
  btn.disabled = false;
});

/* ---------- 3. 지구본 ---------- */
let globe = null, bubbleFor = null;
const bubble = $('#bubble');
function ensureGlobe() {
  if (globe) return;
  globe = createGlobe({
    wrap: $('#globeWrap'), canvas: $('#globeCanvas'), pinLayer: $('#pins'), places: COUNTRIES,
    onSelect(c) {
      bubbleFor = c;
      $('#bPhoto').src = heroPhoto(c); $('#bPhoto').alt = c.landmark;
      $('#bPhotoCap').textContent = c.tabs[0].items[0].title;
      $('#bFlag').src = flagSrc(c); $('#bName').textContent = c.name; $('#bEn').textContent = c.en;
      $('#bCont').textContent = c.continent; $('#bFood').textContent = c.food; $('#bLand').textContent = c.landmark;
      $('#bOver').textContent = c.overview;
      bubble.hidden = false; bubble.classList.remove('in'); void bubble.offsetWidth; bubble.classList.add('in');
      $('[data-screen="globe"]').classList.add('picked'); document.body.classList.add('picked');
    },
    onDeselect() { bubbleFor = null; bubble.hidden = true; $('[data-screen="globe"]').classList.remove('picked'); document.body.classList.remove('picked'); },
    onAnchor(x, y, vis) {
      if (bubble.hidden || innerWidth < 760) { bubble.style.transform = ''; return; }
      const W = innerWidth, H = innerHeight, w = bubble.offsetWidth, h = bubble.offsetHeight;
      const right = x + 40 + w < W - 14;
      const left = right ? x + 40 : Math.max(14, x - 40 - w);
      const top = Math.max(84, Math.min(H - h - 96, y - h * 0.38));
      bubble.style.transform = `translate3d(${left.toFixed(1)}px,${top.toFixed(1)}px,0)`;
      bubble.classList.toggle('flip', !right);
      bubble.classList.toggle('notail', !vis);
      bubble.style.setProperty('--tail', Math.max(30, Math.min(h - 30, y - top)).toFixed(1) + 'px');
    },
  });
}
$('#bubbleClose').addEventListener('click', () => globe.deselect());
$('#btnTravel').addEventListener('click', () => bubbleFor && go('flight', { id: bubbleFor.id }));
screens.globe = {
  enter() { ensureGlobe(); globe.setVisited(seenCountries()); globe.setActive(true); },
  leave() { globe?.setActive(false); },
};
const seenCountries = () => new Set([...visited, ...(store.meta.visited || [])]);

/* ---------- 4. 비행 ---------- */
let landing = null;
screens.flight = {
  enter({ id }) {
    const c = byId[id], sec = $('[data-screen="flight"]');
    sec.classList.remove('landing');
    $('#fCode').textContent = c.code; $('#fName').textContent = c.name; $('#fFlag').src = flagSrc(c);
    $('#fLandmark').textContent = c.landmark; $('#fPassenger').textContent = isStudent && me ? me.name : '우리 반 모두';
    $('#fFlightNo').textContent = 'WR ' + String(COUNTRIES.indexOf(c) + 1).padStart(3, '0');
    $('#fMsg').textContent = `${ro(short(c))} 가는 구름 위를 날고 있어요…`;
    $('#btnLand').disabled = false;
  },
  leave() { clearTimeout(landing); },
};
$('#btnLand').addEventListener('click', () => {
  const id = current.params.id, c = byId[id];
  $('#btnLand').disabled = true;
  $('[data-screen="flight"]').classList.add('landing');
  $('#fMsg').textContent = `곧 ${short(c)}에 착륙합니다. 안전벨트를 매 주세요!`;
  landing = setTimeout(() => {
    visited.add(id); LS.set(K.visited, [...visited]);
    if (!isStudent) api?.markVisited(id).catch(() => {});
    stack.pop(); go('country', { id });
  }, 1500);
});

/* ---------- 5. 나라 상세 ---------- */
function itemHTML(c, it, big) {
  return `<article class="item ${big ? 'big' : ''}"><button class="ph" data-zoom="${c.id}/${it.id}" aria-label="${esc(it.title)} 사진 크게 보기"><img loading="lazy" src="${photoPath(c.id, it.id)}" alt="${esc(it.title)}"><span>🔍</span></button><div class="tx"><h3>${esc(it.title)}</h3><p>${esc(it.text)}</p></div></article>`;
}
function tabHTML(c, tab) {
  let html = '';
  if (tab.facts) {
    html += `<section class="facts"><div class="facts-flag"><img src="${flagSrc(c)}" alt="국기"><div class="hello"><small>인사말</small><b>${esc(c.greeting[0])}</b><span>${esc(c.greeting[1])}</span></div></div>
      <div class="facts-main"><p class="lead">${esc(c.overview)}</p><dl>
        <div><dt>🌏 대륙</dt><dd>${esc(c.continent)}</dd></div><div><dt>🏙️ 수도</dt><dd>${esc(c.capital)}</dd></div>
        <div><dt>🗣️ 언어</dt><dd>${esc(c.language)}</dd></div><div><dt>💰 화폐</dt><dd>${esc(c.currency)}</dd></div></dl></div></section>`;
  }
  html += `<div class="items n${Math.min(tab.items.length, 4)}">${tab.items.map((it, i) => itemHTML(c, it, i === 0 && tab.items.length !== 2 && tab.items.length !== 4)).join('')}</div>`;
  return html;
}
function showTab(c, key) {
  const tab = c.tabs.find((t) => t.key === key) || c.tabs[0];
  $$('#cTabs button').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === tab.key ? 'true' : 'false'));
  const body = $('#cBody'); body.innerHTML = `<div class="tabpane"><h2 class="tab-title"><i>${tab.icon}</i>${esc(short(c))}의 ${esc(tab.label)}</h2>${tabHTML(c, tab)}</div>`;
  body.scrollTop = 0; current.params.tab = tab.key; saveNav();
}
screens.country = {
  enter({ id, tab }) {
    const c = byId[id];
    $('#cHeroBg').style.backgroundImage = `url('${heroPhoto(c)}')`;
    $('#cFlag').src = flagSrc(c); $('#cName').textContent = c.name; $('#cEn').textContent = c.en;
    $('#cCont').textContent = `${c.continent} · ${c.polar ? '대한민국 극지 과학기지' : '수도 ' + c.capital}`; $('#cCode').textContent = c.code;
    $('#cTabs').innerHTML = c.tabs.map((t) => `<button role="tab" data-tab="${t.key}"><i>${t.icon}</i>${t.label}</button>`).join('');
    showTab(c, tab);
  },
};
$('#cTabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) showTab(byId[current.params.id], b.dataset.tab); });
$('#cBody').addEventListener('click', async (e) => {
  const z = e.target.closest('[data-zoom]'); if (!z) return;
  const [cid, iid] = z.dataset.zoom.split('/'); const c = byId[cid], it = allItems(c).find((x) => x.id === iid);
  const k = (await credits())[z.dataset.zoom];
  openModal(`<button class="x" data-close aria-label="닫기">×</button><figure class="zoom"><img src="${photoPath(cid, iid)}" alt="${esc(it.title)}"><figcaption><b>${esc(it.title)}</b>${k ? `<small>사진: ${esc(k.author)}${k.license ? ' · ' + esc(k.license) : ''} · Wikimedia Commons</small>` : ''}</figcaption></figure>`, { cls: 'photo' });
});

/* ---------- 여행 계획표 만들기 (학생) ---------- */
const MAX_PHOTOS = 6;
const newDraft = () => ({ cid: null, photos: [], title: '', courses: ['', '', '', ''] });
let draft = { ...newDraft(), ...SS.get(K.draft, {}) };
if (!Array.isArray(draft.photos)) draft.photos = draft.photo ? [draft.photo] : [];
delete draft.photo;
// 예전에 한 장으로 제출한 계획표도 함께 보여 주기
const planPhotos = (p) => (Array.isArray(p.photos) && p.photos.length ? p.photos : [p.photo]).filter(Boolean);
function markPlannerPhotos() {
  $$('#plPhotos .pp').forEach((b) => {
    const n = draft.photos.indexOf(b.dataset.photo) + 1;
    b.classList.toggle('on', n > 0); b.setAttribute('aria-pressed', n > 0 ? 'true' : 'false');
    if (n) b.dataset.n = n; else delete b.dataset.n;
  });
  $('#plPhotoCount').innerHTML = draft.cid ? `<b>${draft.photos.length}</b> / ${MAX_PHOTOS}장 골랐어요 · 누른 순서대로 보여요 · 다시 누르면 빠져요` : '';
}
function renderPlannerPhotos() {
  const c = byId[draft.cid];
  if (c) draft.photos = draft.photos.filter((id) => allItems(c).some((it) => it.id === id));
  $('#plPhotos').innerHTML = c ? allItems(c).map((it) => `<button class="pp" data-photo="${it.id}" aria-pressed="false"><img loading="lazy" src="${photoPath(c.id, it.id)}" alt=""><span>${esc(it.title)}</span></button>`).join('') : '<p class="pl-empty">먼저 나라를 골라 주세요</p>';
  markPlannerPhotos();
}
screens.planner = {
  enter() {
    const seen = seenCountries();
    const list = seen.size ? COUNTRIES.filter((c) => seen.has(c.id)) : COUNTRIES;
    $('#plNote').textContent = seen.size ? '지금까지 다녀온 나라 중에서 한 곳을 골라요.' : '아직 착륙해 본 나라가 없어서 모든 나라를 보여 줄게요.';
    if (draft.cid && !list.some((c) => c.id === draft.cid)) { draft.cid = null; draft.photos = []; }
    $('#plCountries').innerHTML = list.map((c) => `<button class="pc ${draft.cid === c.id ? 'on' : ''}" data-cid="${c.id}"><img src="${flagSrc(c)}" alt=""><span>${esc(short(c))}</span></button>`).join('');
    renderPlannerPhotos();
    $('#plTitle').value = draft.title;
    $$('#plRoute input').forEach((inp, i) => { inp.value = draft.courses[i]; });
  },
};
$('#plCountries').addEventListener('click', (e) => {
  const b = e.target.closest('[data-cid]'); if (!b) return;
  if (draft.cid !== b.dataset.cid) draft.photos = [byId[b.dataset.cid].tabs[0].items[0].id];
  draft.cid = b.dataset.cid;
  $$('#plCountries .pc').forEach((x) => x.classList.toggle('on', x === b));
  renderPlannerPhotos(); SS.set(K.draft, draft);
  const c = byId[draft.cid]; if (!$('#plTitle').value) $('#plTitle').placeholder = `예: 나만의 ${ro(short(c).replace(/\(.*\)/, ''))} 슝`;
});
$('#plPhotos').addEventListener('click', (e) => {
  const b = e.target.closest('[data-photo]'); if (!b) return;
  const id = b.dataset.photo, i = draft.photos.indexOf(id);
  if (i >= 0) draft.photos.splice(i, 1);
  else if (draft.photos.length >= MAX_PHOTOS) return toast(`사진은 ${MAX_PHOTOS}장까지 고를 수 있어요`);
  else draft.photos.push(id);
  markPlannerPhotos(); SS.set(K.draft, draft);
});
$('[data-screen="planner"]').addEventListener('input', () => {
  draft.title = $('#plTitle').value; draft.courses = $$('#plRoute input').map((i) => i.value); SS.set(K.draft, draft);
});
let submitting = false;
async function submitPlan() {
  if (submitting) return;
  const title = draft.title.trim(), courses = draft.courses.map((s) => s.trim());
  if (!draft.cid) return toast('1번: 여행할 나라를 골라 주세요');
  if (!draft.photos.length) return toast('2번: 여행 사진을 한 장 이상 골라 주세요');
  if (!title) { $('#plTitle').focus(); return toast('내 여행의 이름을 지어 주세요'); }
  const miss = courses.findIndex((s) => !s);
  if (miss >= 0) { $$('#plRoute input')[miss].focus(); return toast(`코스 ${miss + 1}을(를) 적어 주세요`); }
  if (myPlan()) return go('board');
  if (!await confirmBox({ icon: '✈', title: '여행 계획표를 제출할까요?', body: `<b>${esc(title)}</b><br>제출하면 우리 반 친구들이 모두 볼 수 있어요.`, yes: '제출하기', no: '조금 더 고칠래요' })) return;
  submitting = true;
  try {
    await api.submitPlan({ sid: me.id, name: me.name, cid: draft.cid, photos: draft.photos.slice(0, MAX_PHOTOS), photo: draft.photos[0], title, courses });
    draft = newDraft(); SS.set(K.draft, draft);
    stack.length = 0; stack.push({ name: 'globe' }); go('board'); toast('제출 완료! 친구들의 계획표도 구경해 보세요 💛');
  } catch (e) { console.error(e); toast('제출하지 못했어요. 인터넷 연결을 확인해 주세요'); }
  submitting = false;
}

/* ---------- 6. 우리반 여행계획표 ---------- */
const seenPlans = new Set(); let boardPrimed = false, detailId = null;
const likeWho = () => me?.id;
const commentsOf = (id) => store.comments.filter((c) => c.planId === id);
function cardHTML(p) {
  const c = byId[p.cid]; if (!c) return '';
  const liked = (p.likes || []).includes(likeWho()), isNew = boardPrimed && !seenPlans.has(p.id), ph = planPhotos(p);
  seenPlans.add(p.id);
  return `<article class="card ${isNew ? 'new' : ''} ${p.sid === me?.id ? 'mine' : ''}" data-plan="${p.id}" tabindex="0">
    <div class="card-ph"><img loading="lazy" src="${photoPath(p.cid, ph[0])}" alt="">${ph.length > 1 ? `<div class="strip">${ph.slice(1, 4).map((x) => `<img loading="lazy" src="${photoPath(p.cid, x)}" alt="">`).join('')}${ph.length > 4 ? `<b>+${ph.length - 4}</b>` : ''}</div>` : ''}<span class="chip"><img src="${flagSrc(c)}" alt="">${esc(short(c))}</span>${p.sid === me?.id ? '<span class="minetag">내 계획표</span>' : ''}</div>
    <div class="card-tx"><h3>${esc(p.title)}</h3><p class="by">✍️ ${esc(p.name)}</p>
      <ol>${p.courses.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
      <footer><button class="like ${liked ? 'on' : ''}" data-like="${p.id}" aria-label="좋아요"><i>${liked ? '♥' : '♡'}</i>${(p.likes || []).length}</button><span class="cm">💬 ${commentsOf(p.id).length}</span><span class="more">자세히 보기 →</span></footer></div></article>`;
}
function renderBoard() {
  const plans = store.plans;
  $('#cards').innerHTML = plans.map(cardHTML).join('');
  $('#boardEmpty').hidden = plans.length > 0;
  $('#boardEmptyMsg').textContent = isStudent ? '친구들이 제출하면 이곳에 바로 나타나요.' : 'QR 코드로 학생들을 초대하면, 제출하는 순간 이곳에 바로 나타나요.';
  $('#boardCount').innerHTML = `지금까지 <b>${plans.length}</b>개의 여행 계획이 도착했어요${isStudent ? '' : ` · 탑승한 학생 <b>${store.students.length}</b>명`}`;
  boardPrimed = true;
}
screens.board = { enter() { renderBoard(); } };
async function toggleLike(id) {
  const p = store.plans.find((x) => x.id === id); if (!p || !likeWho()) return;
  try { await api.toggleLike(id, likeWho(), !(p.likes || []).includes(likeWho())); } catch (e) { console.error(e); toast('잠시 후 다시 눌러 주세요'); }
}
$('#cards').addEventListener('click', (e) => {
  const l = e.target.closest('[data-like]'); if (l) { e.stopPropagation(); return toggleLike(l.dataset.like); }
  const card = e.target.closest('[data-plan]'); if (card) openDetail(card.dataset.plan);
});
$('#cards').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('[data-plan]')) openDetail(e.target.dataset.plan); });

function detailLive(p) {
  const liked = (p.likes || []).includes(likeWho()), cs = commentsOf(p.id);
  return `<div class="d-acts"><button class="like big ${liked ? 'on' : ''}" data-dlike><i>${liked ? '♥' : '♡'}</i>좋아요 <b>${(p.likes || []).length}</b></button><span class="cm">💬 댓글 <b>${cs.length}</b></span>${isStudent ? '' : '<button class="del" data-delplan>🗑 계획표 삭제</button>'}</div>
    <ul class="comments">${cs.length ? cs.map((c) => `<li class="${c.sid === 'teacher' ? 'teacher' : ''}"><b>${esc(c.name)}</b><p>${esc(c.text)}</p>${isStudent ? '' : `<button data-delc="${c.id}" aria-label="댓글 삭제">×</button>`}</li>`).join('') : '<li class="none">첫 번째 댓글을 남겨 보세요!</li>'}</ul>`;
}
function openDetail(id) {
  const p = store.plans.find((x) => x.id === id); if (!p) return;
  const c = byId[p.cid], ph = planPhotos(p); detailId = id;
  const titleOf = (x) => allItems(c).find((it) => it.id === x)?.title || '';
  const box = openModal(`<button class="x" data-close aria-label="닫기">×</button>
    <div class="detail"><div class="d-photo"><img id="dMain" src="${photoPath(p.cid, ph[0])}" alt="${esc(titleOf(ph[0]))}"><span class="chip"><img src="${flagSrc(c)}" alt="">${esc(c.name)}</span>
      ${ph.length > 1 ? `<span class="d-count" id="dCount">1 / ${ph.length}</span><div class="d-thumbs">${ph.map((x, i) => `<button class="${i ? '' : 'on'}" data-dph="${i}" aria-label="${esc(titleOf(x))}"><img src="${photoPath(p.cid, x)}" alt=""></button>`).join('')}</div>` : ''}</div>
    <div class="d-main"><small>TRAVEL PLAN · ${esc(c.en)}</small><h2>${esc(p.title)}</h2><p class="by">✍️ ${esc(p.name)}의 여행 계획</p>
      <ol class="route view">${p.courses.map((s, i) => `<li><i>${i + 1}</i><div><span>코스 ${i + 1}</span><b>${esc(s)}</b></div></li>`).join('')}</ol>
      <div id="dLive">${detailLive(p)}</div>
      <form id="dForm"><input maxlength="80" placeholder="친구의 여행 계획에 따뜻한 한마디를 남겨요" autocomplete="off"><button class="btn">보내기</button></form></div></div>`,
    { kind: 'detail', cls: 'wide detail-box', onClose: () => { detailId = null; } });
  box.addEventListener('click', async (e) => {
    const th = e.target.closest('[data-dph]');
    if (th) {
      const i = +th.dataset.dph; $('#dMain').src = photoPath(p.cid, ph[i]); $('#dMain').alt = titleOf(ph[i]);
      $$('.d-thumbs button', box).forEach((x) => x.classList.toggle('on', x === th)); $('#dCount').textContent = `${i + 1} / ${ph.length}`;
      return;
    }
    if (e.target.closest('[data-dlike]')) return toggleLike(id);
    const dc = e.target.closest('[data-delc]'); if (dc) return api.removeComment(dc.dataset.delc);
    if (e.target.closest('[data-delplan]')) {
      const live = $('#dLive'), old = live.innerHTML;
      live.innerHTML = `<div class="d-acts"><span>이 계획표를 정말 삭제할까요?</span><button class="del" data-yesdel>삭제</button><button class="btn ghost" data-nodel>취소</button></div>`;
      live.querySelector('[data-nodel]').onclick = () => { live.innerHTML = old; };
      live.querySelector('[data-yesdel]').onclick = () => api.removePlan(id);
    }
  });
  $('#dForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const inp = $('#dForm input'), text = inp.value.trim(); if (!text) return;
    inp.value = '';
    try { await api.addComment({ planId: id, sid: me.id, name: me.name, text }); } catch (err) { console.error(err); inp.value = text; toast('댓글을 보내지 못했어요'); }
  });
}
function refreshDetail() {
  if (!detailId || modalKind !== 'detail') return;
  const p = store.plans.find((x) => x.id === detailId);
  if (!p) { closeModal(); return; }
  const live = $('#dLive'); if (live && !live.querySelector('[data-yesdel]')) { live.innerHTML = detailLive(p); const ul = live.querySelector('.comments'); ul.scrollTop = ul.scrollHeight; }
}

/* ---------- 얼리기 / 7. 마무리 ---------- */
$('#btnFreeze').addEventListener('click', async () => {
  const on = !store.frozen;
  try { await api.setFrozen(on); toast(on ? '❄️ 학생 화면을 얼렸어요' : '학생 화면을 다시 풀었어요'); } catch (e) { console.error(e); toast('연결을 확인해 주세요'); }
});
(function flakes() { $('.flakes').innerHTML = Array.from({ length: 26 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--d:${5 + (i * 7) % 6}s;--w:${-(i * 13) % 9}s;--s:${0.7 + ((i * 5) % 9) / 6}">❄</i>`).join(''); })();
function applyFrozen() {
  const on = isStudent && !!store.frozen;
  if ($('#frozen').hidden === !on) return;
  $('#frozen').hidden = !on;
  // 얼어 있는 동안에는 3D 지구본 그리기를 멈춰 기기 부담을 줄입니다
  if (globe) globe.setActive(!on && current?.name === 'globe');
  $('#app').inert = on; $('#modal').inert = on;
  if (on) document.activeElement?.blur?.();
}
screens.wrap = {
  enter(_, prev) {
    const seen = seenCountries();
    $('#wrapStat').innerHTML = `오늘 우리 반은 <b>${seen.size}</b>곳에 착륙하고, <b>${store.plans.length}</b>개의 여행 계획을 세웠어요`;
    $('#wrapFlags').innerHTML = COUNTRIES.filter((c) => seen.has(c.id)).map((c) => `<span><img src="${flagSrc(c)}" alt="">${esc(short(c))}</span>`).join('');
    if (!isStudent && prev?.name !== 'wrap') api?.setMeta({ phase: 'wrap' }).catch(() => {});
  },
  leave() { if (!isStudent && store.meta.phase === 'wrap') api?.setMeta({ phase: 'live' }).catch(() => {}); },
};

/* ---------- 실시간 반영 ---------- */
let booted = false;
function boot() {
  if (booted) return; booted = true;
  $('#loading').hidden = true;
  if (isStudent && me && store.ready && (me.epoch || 0) !== (store.meta.epoch || 0)) clearMe();
  // 새로고침 전에 보던 화면 복원
  const ok = (s) => s && $(`[data-screen="${s.name}"]`) && (!['flight', 'country'].includes(s.name) || byId[s.params?.id]);
  let saved = SS.get(K.nav, []); saved = Array.isArray(saved) && saved.every(ok) ? saved : [];
  if (isStudent) saved = me ? saved.filter((s) => !['start', 'intro', 'join'].includes(s.name) && (s.name !== 'wrap' || store.meta.phase === 'wrap')) : [];
  if (saved.at(-1)?.name === 'planner' && myPlan()) saved = [];
  if (!saved.length) return resetTo(isStudent ? (me ? 'globe' : 'join') : 'start');
  stack.length = 0; stack.push(...saved); render();
}
subscribe((what) => {
  if (what === 'error') {
    const b = $('#banner'); b.hidden = !store.error;
    if (store.error) { b.textContent = '⚠️ Firebase에 연결하지 못했어요. Firestore 데이터베이스 생성과 보안 규칙 배포를 확인해 주세요.'; console.error(store.error); boot(); }
    return;
  }
  if (!store.ready) return;
  boot();
  if (what === 'meta') {
    applyFrozen();
    if (isStudent && me && (me.epoch || 0) !== (store.meta.epoch || 0)) { clearMe(); resetTo('join'); toast('새로운 여행이 시작됐어요. 이름을 다시 적어 주세요'); return; }
    if (isStudent && me) {
      if (store.meta.phase === 'wrap' && current?.name !== 'wrap') go('wrap');
      else if (store.meta.phase !== 'wrap' && current?.name === 'wrap') back();
    }
    if (current?.name === 'globe') globe?.setVisited(seenCountries());
  }
  if (what === 'freeze') { applyFrozen(); updateChrome(); return; }
  if (current?.name === 'board' && ['plans', 'comments', 'students'].includes(what)) renderBoard();
  if (what === 'plans' || what === 'comments') refreshDetail();
  if (what === 'students' && modalKind === 'qr' && $('#qrStudents')) $('#qrStudents').innerHTML = studentChips();
  updateChrome();
});

if (isStudent && !ROOM) {
  // 반 코드 없이 들어온 학생
  $('#loading').hidden = true; resetTo('join');
  $('#joinForm').innerHTML = '<div class="pass-main"><div class="pass-head"><b>BOARDING PASS</b><span>떠나보자 세계일주</span></div><h2>선생님 화면의 QR 코드로 들어와 주세요</h2><p style="margin-top:8px">QR 코드 안에 우리 반 주소가 들어 있어요. 카메라로 QR 코드를 다시 찍어 주세요.</p></div>';
} else {
  initStore().catch(() => {});
  if (!isStudent) boot();
}
