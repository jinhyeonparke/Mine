import { once, patch, newKey, TS, today } from '../fb.js';
import { S, go, topbar, store, on } from '../main.js';
import { $, el, html, raw, longDate, toast, ask, errMsg, ICON } from '../ui.js';

const DRAFT = 'articlass.draft';

function form({ title = '', body = '', source = '', dateText, isEdit }) {
  return html`<form class="write-form" novalidate>
    <div class="wf-row"><label for="wTitle">① 헤드라인 <small>기사 내용을 한 줄로 요약해요</small></label>
      <input id="wTitle" name="title" class="inp hl-inp" maxlength="60" value="${title}" placeholder="예: 3학년 2반, 학교 텃밭에서 첫 상추를 거두다" required>
      <div class="cnt" data-cnt="title">0/60</div></div>
    <div class="wf-row"><label>② 날짜 <small>${isEdit ? '처음 등록한 날짜예요' : '등록하는 오늘 날짜로 자동으로 정해져요'}</small></label>
      <div class="date-fixed">${raw(ICON.cal)} ${dateText}</div></div>
    <div class="wf-row"><label for="wBody">③ 내용 <small>누가, 언제, 어디서, 무엇을, 어떻게, 왜 — 육하원칙을 떠올려요</small></label>
      <textarea id="wBody" name="body" class="inp" maxlength="2000" rows="10" placeholder="있었던 일을 사실대로, 읽는 사람이 이해하기 쉽게 써요." required>${body}</textarea>
      <div class="cnt" data-cnt="body">0/2000</div></div>
    <div class="wf-row"><label for="wSrc">④ 출처 <small>어디에서 알게 되었나요?</small></label>
      <input id="wSrc" name="source" class="inp" maxlength="200" value="${source}" placeholder="예: 직접 취재, 담임 선생님 인터뷰, 학교 누리집"></div>
    ${raw(isEdit ? '' : `<label class="oath"><input type="checkbox" name="oath"><span>⑤ <b>허위 사실이 아님을 인정합니까?</b><br><small>네, 이 기사는 거짓이 아니라 사실이에요. 친구를 놀리거나 상처 주는 내용도 없어요.</small></span></label>`)}
    <p class="form-err" aria-live="polite"></p>
    <div class="row"><button type="button" class="btn ghost" data-reset>↺ ${isEdit ? '처음대로' : '모두 지우기'}</button>
      <button type="submit" class="btn primary grow">${isEdit ? '고친 내용 저장' : '⑥ 제출하기'}</button></div>
  </form>`;
}
function counters(f) {
  const upd = () => {
    f.querySelector('[data-cnt=title]').textContent = `${f.title.value.length}/60`;
    f.querySelector('[data-cnt=body]').textContent = `${f.body.value.length}/2000`;
  };
  f.addEventListener('input', upd); upd();
}

// ================= 기자: 새 기사 쓰기 =================
export function write(root) {
  const bar = topbar({ back: 'board', title: '새 기사 쓰기' });
  root.append(bar);
  const dr = store.get(DRAFT) || {};
  const page = el(html`<div class="page narrow"><div class="page-head"><div><div class="kicker red">기자 수첩</div><h1 class="ph-title">새 기사 쓰기</h1></div>
    <div class="byline-chip">${S.me.name} 기자</div></div>
    <div class="notice" id="notRep" hidden>⚠️ 지금은 기자가 아니라서 제출할 수 없어요. 선생님께 기자 임명을 부탁해 보세요. (쓰던 글은 이 기기에 저장돼요)</div>
    ${raw(form({ ...dr, dateText: longDate(today()) }))}</div>`);
  root.append(page);
  const f = $('form', page);
  counters(f);
  const sync = () => { const r = S.me?.role === 'reporter'; $('#notRep', page).hidden = r; f.querySelector('[type=submit]').disabled = !r; };
  sync();
  const offMe = on('me', sync);
  // 쓰던 글 자동 저장 (새로고침해도 남아 있음)
  f.addEventListener('input', () => store.set(DRAFT, { title: f.title.value, body: f.body.value, source: f.source.value }));
  f.querySelector('[data-reset]').onclick = async () => {
    if ((f.title.value || f.body.value) && !(await ask('모두 지우기', '쓰던 내용을 모두 지울까요?', { ok: '지우기', danger: true }))) return;
    f.reset(); f.title.value = f.body.value = f.source.value = ''; store.set(DRAFT, null); f.dispatchEvent(new Event('input'));
    store.set(DRAFT, null);
  };
  f.onsubmit = async (e) => {
    e.preventDefault();
    const err = $('.form-err', f);
    const title = f.title.value.trim(), body = f.body.value.trim(), source = f.source.value.trim();
    err.textContent = '';
    if (!title) return (err.textContent = '헤드라인을 써 주세요.');
    if (body.length < 10) return (err.textContent = '내용을 10자 이상 써 주세요.');
    if (!f.oath.checked) return (err.textContent = '“허위 사실이 아님을 인정합니까?”에 체크해야 제출할 수 있어요.');
    const btn = f.querySelector('[type=submit]'); btn.disabled = true;
    const d = today();
    const c = `classes/${S.code}`;
    const id = newKey(`${c}/days/${d}`);
    try {
      await patch(c, {
        [`days/${d}/${id}`]: { title, body, source, author: S.sid, authorName: S.me.name, createdAt: TS() },
        [`dates/${d}`]: true,
        [`my/${S.sid}/a/${id}`]: { d, t: title },
      });
      store.set(DRAFT, null);
      store.sset('articlass.date', d);
      toast('📰 기사가 등록되었어요!');
      go(`a/${d}/${id}`, true);
    } catch (x) { err.textContent = errMsg(x); btn.disabled = false; }
  };
  return () => { offMe(); bar._off(); };
}

// ================= 교사: 기사 편집 =================
export async function edit(root, { d, id }) {
  const bar = topbar({ back: `a/${d}/${id}`, title: '기사 편집' });
  root.append(bar);
  const c = `classes/${S.code}`;
  const art = await once(`${c}/days/${d}/${id}`).catch(() => null);
  if (!art) { root.append(el('<div class="center-card"><h2>기사를 찾을 수 없어요</h2><a class="btn primary" href="#/board">게시판으로</a></div>')); return () => bar._off(); }
  const page = el(html`<div class="page narrow"><div class="page-head"><div><div class="kicker">국장 편집</div><h1 class="ph-title">기사 편집</h1></div>
    <div class="byline-chip">${art.authorName} 기자</div></div>${raw(form({ ...art, dateText: longDate(d), isEdit: true }))}</div>`);
  root.append(page);
  const f = $('form', page);
  counters(f);
  f.querySelector('[data-reset]').onclick = () => { f.title.value = art.title; f.body.value = art.body; f.source.value = art.source || ''; f.dispatchEvent(new Event('input')); };
  f.onsubmit = async (e) => {
    e.preventDefault();
    const title = f.title.value.trim(), body = f.body.value.trim(), source = f.source.value.trim();
    if (!title || !body) return ($('.form-err', f).textContent = '헤드라인과 내용을 채워 주세요.');
    try {
      await patch(c, {
        [`days/${d}/${id}/title`]: title, [`days/${d}/${id}/body`]: body, [`days/${d}/${id}/source`]: source, [`days/${d}/${id}/editedAt`]: TS(),
        [`my/${art.author}/a/${id}`]: { d, t: title },
      });
      toast('고친 내용을 저장했어요.');
      go(`a/${d}/${id}`, true);
    } catch (x) { $('.form-err', f).textContent = errMsg(x); }
  };
  return () => bar._off();
}
