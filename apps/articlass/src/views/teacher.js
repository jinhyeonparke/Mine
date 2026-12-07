import { auth, signOut, sendPasswordResetEmail, once, patch, listen, TS } from '../fb.js';
import { S, go, topbar, store } from '../main.js';
import { $, el, html, raw, toast, ask, modal, errMsg, longDate } from '../ui.js';

const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const genCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => ABC[b % ABC.length]).join('');

// ================= 처음 가입: 닉네임 + 반 이름 =================
export function setup(root) {
  root.append(topbar({ back: 'start', compact: false, title: '신문사 만들기' }));
  root.append(el(html`<div class="center-card setup">
    <div class="kicker">창간 준비</div><h2>우리 반 신문사를 만들어요</h2>
    <p>선생님 이름(닉네임)과 반 이름을 정하면 <b>“(반 이름) 뉴스”</b>가 만들어져요. 나중에 설정에서 바꿀 수 있어요.</p>
    <form novalidate>
      <label>교사 닉네임 <small>게시판에 “국장: ○○”으로 보여요 (12자까지)</small><input class="inp big" name="nick" maxlength="12" placeholder="예: 김진현 선생님" required></label>
      <label>우리 반 이름 <small>12자까지</small><input class="inp big" name="cls" maxlength="12" placeholder="예: 꿈나무반" required></label>
      <div class="preview"><span id="pv">꿈나무반</span> 뉴스</div>
      <p class="form-err"></p>
      <button class="btn primary wide" type="submit">신문사 열기</button>
    </form></div>`));
  const f = $('form', root);
  f.cls.oninput = () => ($('#pv', root).textContent = f.cls.value.trim() || '꿈나무반');
  f.onsubmit = async (e) => {
    e.preventDefault();
    const nick = f.nick.value.trim(), className = f.cls.value.trim().replace(/\s*뉴스$/, '');
    const err = $('.form-err', f);
    if (!nick || !className) return (err.textContent = '두 칸을 모두 채워 주세요.');
    f.querySelector('button').disabled = true;
    const uid = auth.currentUser.uid;
    for (let i = 0; i < 6; i++) {
      const code = genCode();
      try {
        await patch('', {
          [`teachers/${uid}`]: { nick, className, code },
          [`classes/${code}/meta`]: { owner: uid, className, nick, createdAt: TS() },
        });
        S.teacher = { nick, className, code }; S.code = code; S.meta = { className, nick };
        toast(`“${className} 뉴스” 창간을 축하해요!`);
        return go('t/students', true);
      } catch (x) { if (!/PERMISSION/i.test(x.code || '')) { err.textContent = errMsg(x); break; } }
    }
    f.querySelector('button').disabled = false;
  };
}

// ================= 학생 관리 =================
export function students(root) {
  const bar = topbar({ back: 'start' });
  root.append(bar);
  const code = S.code;
  const url = `${location.origin}/?c=${code}`;
  const page = el(html`<div class="page">
    <div class="page-head"><div><div class="kicker">편집국</div><h1 class="ph-title">기자단 · 학생 관리</h1></div>
      <div class="ph-stats" id="stats"></div></div>
    <section class="code-card">
      <div class="cc-qr" id="miniQR" role="button" tabindex="0" title="크게 보기"></div>
      <div class="cc-info"><div class="cc-label">학생 입장 코드</div><div class="cc-code">${code}</div>
        <div class="cc-url">${url}</div>
        <div class="row"><button class="btn primary" data-a="qr">▣ QR 크게 띄우기</button><button class="btn ghost" data-a="copy">링크 복사</button></div></div>
      <p class="cc-tip">학생은 QR을 찍거나, 처음 화면에서 반 코드를 입력해 들어와요. 다른 선생님 반과는 코드가 달라서 절대 섞이지 않아요.</p>
    </section>
    <section class="roster">
      <div class="roster-head"><h2>들어온 학생</h2>
        <div class="row"><button class="btn sm ghost" data-a="allRep">모두 기자로</button><button class="btn sm ghost" data-a="allNor">모두 일반으로</button><button class="btn sm danger-ghost" data-a="reset">↺ 명단 초기화</button></div></div>
      <ul class="roster-list" id="list"><li class="empty">불러오는 중…</li></ul>
    </section>
    <a class="fab" href="#/board">학급 뉴스 게시판 <span aria-hidden="true">→</span></a>
  </div>`);
  root.append(page);
  import('./qr.js').then((m) => m.qrInto($('#miniQR', page), url, 4));

  let list = {};
  const draw = () => {
    const arr = Object.entries(list).sort((a, b) => (b[1].role === 'reporter') - (a[1].role === 'reporter') || a[1].name.localeCompare(b[1].name, 'ko'));
    const reps = arr.filter(([, v]) => v.role === 'reporter').length;
    $('#stats', page).innerHTML = html`<span><b>${arr.length}</b>명 입장</span><span class="rep"><b>${reps}</b>명 기자</span>`;
    $('#list', page).innerHTML = arr.length ? arr.map(([sid, v]) => html`<li class="${v.role === 'reporter' ? 'is-rep' : ''}">
        <div class="r-ava" aria-hidden="true">${v.name.slice(-2)}</div>
        <div class="r-info"><b>${v.name}</b><small>${sid}@wooleeban.news</small></div>
        <span class="badge ${v.role === 'reporter' ? 'red' : ''}">${v.role === 'reporter' ? '기자' : '일반'}</span>
        <button class="btn sm ${v.role === 'reporter' ? 'ghost' : 'dark'}" data-role="${sid}">${v.role === 'reporter' ? '기자 해제' : '기자로 임명'}</button>
        <button class="icon-btn" data-del="${sid}" aria-label="${v.name} 명단에서 빼기" title="명단에서 빼기">✕</button></li>`).join('')
      : '<li class="empty">아직 들어온 학생이 없어요. QR을 띄워 주세요.</li>';
  };
  const off = listen(`classes/${code}/students`, (v) => { list = v || {}; draw(); });

  page.addEventListener('click', async (e) => {
    const t = e.target;
    const role = t.closest('[data-role]')?.dataset.role;
    if (role) {
      const next = list[role].role === 'reporter' ? 'normal' : 'reporter';
      try { await patch(`classes/${code}/students/${role}`, { role: next }); } catch (x) { toast(errMsg(x)); }
      return;
    }
    const d = t.closest('[data-del]')?.dataset.del;
    if (d) {
      if (!(await ask('명단에서 빼기', `${list[d].name} 학생을 명단에서 뺄까요?\n쓴 기사와 댓글은 남아 있어요. 학생은 다시 입장해야 해요.`, { ok: '빼기', danger: true }))) return;
      const mem = (await once(`classes/${code}/members`)) || {};
      const up = { [`students/${d}`]: null, [`my/${d}`]: null };
      for (const [uid, m] of Object.entries(mem)) if (m.sid === d) up[`members/${uid}`] = null;
      try { await patch(`classes/${code}`, up); toast('명단에서 뺐어요.'); } catch (x) { toast(errMsg(x)); }
      return;
    }
    const a = t.closest('[data-a]')?.dataset.a;
    if (a === 'qr' || t.closest('#miniQR')) (await import('./qr.js')).showQR();
    if (a === 'copy') navigator.clipboard?.writeText(url).then(() => toast('링크를 복사했어요.'), () => toast(url));
    if (a === 'allRep' || a === 'allNor') {
      const r = a === 'allRep' ? 'reporter' : 'normal';
      const up = {};
      Object.keys(list).forEach((sid) => (up[`${sid}/role`] = r));
      if (Object.keys(up).length) await patch(`classes/${code}/students`, up).catch((x) => toast(errMsg(x)));
    }
    if (a === 'reset') {
      if (!(await ask('학생 명단 초기화', '들어온 학생 명단을 모두 지울까요?\n기사·댓글은 남고, 학생들은 다시 입장해야 해요.', { ok: '초기화', danger: true }))) return;
      await patch(`classes/${code}`, { students: null, members: null, my: null }).then(() => toast('명단을 초기화했어요.'), (x) => toast(errMsg(x)));
    }
  });
  $('#miniQR', page).addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.click(); });
  return () => { off(); bar._off(); };
}

// ================= 설정 (이름 바꾸기, 기사 정리, 초기화) =================
export async function settings(root) {
  const bar = topbar({ back: 't/students', title: '설정' });
  root.append(bar);
  const code = S.code;
  const page = el(html`<div class="page narrow">
    <div class="page-head"><div><div class="kicker">편집국</div><h1 class="ph-title">설정</h1></div></div>
    <section class="panel"><h2>신문사 정보</h2>
      <form id="prof" class="grid2" novalidate>
        <label>교사 닉네임<input class="inp" name="nick" maxlength="12" value="${S.teacher.nick}"></label>
        <label>우리 반 이름<input class="inp" name="cls" maxlength="12" value="${S.teacher.className}"></label>
        <div class="span2 row"><button class="btn primary" type="submit">저장</button><span class="muted">반 코드: <b>${code}</b> · ${S.user.email}</span></div>
      </form></section>
    <section class="panel"><h2>기사 정리 <small>(오래된 기사 지우기)</small></h2>
      <p class="muted">기사는 자동으로 지워지지 않아요. 학기가 끝나면 날짜나 학기를 골라 정리해 주세요. 지운 기사는 되살릴 수 없어요.</p>
      <div class="row wrap"><select class="inp sm" id="yr"></select>
        <button class="btn sm ghost" data-sem="1">1학기 (3~8월) 고르기</button>
        <button class="btn sm ghost" data-sem="2">2학기·겨울 (9~이듬해 2월) 고르기</button></div>
      <div class="row wrap"><label class="inline">시작 <input type="date" class="inp sm" id="from"></label><label class="inline">끝 <input type="date" class="inp sm" id="to"></label>
        <button class="btn sm ghost" data-a="range">기간으로 고르기</button><button class="btn sm ghost" data-a="none">고르기 취소</button></div>
      <div class="date-grid" id="dates"><p class="muted">불러오는 중…</p></div>
      <div class="row"><button class="btn dark" data-a="pdfSel">고른 기간 PDF로 먼저 저장</button><button class="btn danger" data-a="delDates">고른 날짜의 기사 지우기</button><span id="selInfo" class="muted"></span></div>
    </section>
    <section class="panel danger-zone"><h2>초기화</h2>
      <div class="dz-row"><div><b>기사 모두 지우기</b><p class="muted">학생 명단은 그대로 두고, 모든 기사·댓글·좋아요·조회 기록을 지워요.</p></div><button class="btn danger-ghost" data-a="wipeNews">기사 모두 지우기</button></div>
      <div class="dz-row"><div><b>반 전체 초기화</b><p class="muted">학생 명단까지 모두 지우고 처음 상태로 돌아가요. 반 코드는 그대로예요.</p></div><button class="btn danger" data-a="wipeAll">반 전체 초기화</button></div>
    </section>
    <section class="panel"><h2>계정</h2>
      <div class="row wrap"><button class="btn ghost" data-a="pw">비밀번호 바꾸기 메일 받기</button><button class="btn dark" data-a="out">로그아웃</button></div></section>
  </div>`);
  root.append(page);

  // 이름 바꾸기
  $('#prof', page).onsubmit = async (e) => {
    e.preventDefault();
    const nick = e.target.nick.value.trim(), className = e.target.cls.value.trim().replace(/\s*뉴스$/, '');
    if (!nick || !className) return toast('두 칸을 모두 채워 주세요.');
    try {
      await patch('', {
        [`teachers/${S.user.uid}/nick`]: nick, [`teachers/${S.user.uid}/className`]: className,
        [`classes/${code}/meta/nick`]: nick, [`classes/${code}/meta/className`]: className,
      });
      Object.assign(S.teacher, { nick, className }); S.meta = { className, nick };
      toast('저장했어요. 학생 화면은 다음에 들어올 때 바뀌어요.');
      bar.replaceWith(Object.assign(topbar({ back: 't/students', title: '설정' })));
    } catch (x) { toast(errMsg(x)); }
  };

  // 날짜 목록
  let dates = [];
  const sel = new Set();
  const loadDates = async () => {
    dates = Object.keys((await once(`classes/${code}/dates`)) || {}).sort();
    const years = [...new Set(dates.map((d) => +d.slice(0, 4)))];
    const ny = new Date().getFullYear();
    if (!years.includes(ny)) years.push(ny);
    $('#yr', page).innerHTML = years.sort().map((y) => `<option ${y === ny ? 'selected' : ''}>${y}</option>`).join('');
    drawDates();
  };
  const drawDates = () => {
    const g = $('#dates', page);
    if (!dates.length) { g.innerHTML = '<p class="muted">기사가 있는 날이 없어요.</p>'; $('#selInfo', page).textContent = ''; return; }
    const byM = {};
    dates.forEach((d) => (byM[d.slice(0, 7)] ||= []).push(d));
    g.innerHTML = Object.entries(byM).map(([m, ds]) => html`<div class="dg-month"><div class="dg-m">${m.replace('-', '년 ')}월</div><div class="dg-days">${raw(ds.map((d) =>
      html`<button class="dg-d ${sel.has(d) ? 'on' : ''}" data-d="${d}" title="${longDate(d)}">${+d.slice(8)}</button>`).join(''))}</div></div>`).join('');
    $('#selInfo', page).textContent = sel.size ? `${sel.size}일 골랐어요` : '';
  };
  await loadDates().catch((x) => toast(errMsg(x)));

  page.addEventListener('click', async (e) => {
    const t = e.target;
    const d = t.closest('[data-d]')?.dataset.d;
    if (d) { sel.has(d) ? sel.delete(d) : sel.add(d); return drawDates(); }
    const sem = t.closest('[data-sem]')?.dataset.sem;
    if (sem) {
      const y = +$('#yr', page).value;
      const [a, b] = sem === '1' ? [`${y}-03-01`, `${y}-08-31`] : [`${y}-09-01`, `${y + 1}-02-29`];
      dates.filter((x) => x >= a && x <= b).forEach((x) => sel.add(x));
      return drawDates();
    }
    const a = t.closest('[data-a]')?.dataset.a;
    if (a === 'range') {
      const f = $('#from', page).value, to = $('#to', page).value;
      if (!f || !to) return toast('시작과 끝 날짜를 골라 주세요.');
      dates.filter((x) => x >= f && x <= to).forEach((x) => sel.add(x));
      drawDates();
    }
    if (a === 'none') { sel.clear(); drawDates(); }
    if (a === 'pdfSel') {
      if (!sel.size) return toast('PDF로 저장할 날짜를 먼저 골라 주세요.');
      const l = [...sel].sort();
      store.sset('articlass.print', { from: l[0], to: l[l.length - 1] });
      go('t/print');
    }
    if (a === 'delDates') {
      if (!sel.size) return toast('지울 날짜를 먼저 골라 주세요.');
      const list = [...sel].sort();
      if (!(await ask('기사 정리', `${list[0]} ~ ${list[list.length - 1]} 사이 ${list.length}일의 기사를 모두 지울까요?\n댓글·좋아요·조회 기록도 함께 지워지고 되살릴 수 없어요.`, { ok: '지우기', danger: true }))) return;
      const up = {};
      list.forEach((x) => ['days', 'likes', 'views', 'comments', 'dates'].forEach((k) => (up[`${k}/${x}`] = null)));
      try { await patch(`classes/${code}`, up); sel.clear(); toast(`${list.length}일의 기사를 정리했어요.`); await loadDates(); } catch (x) { toast(errMsg(x)); }
    }
    if (a === 'wipeNews') {
      if (!(await ask('기사 모두 지우기', '모든 날짜의 기사·댓글·좋아요·조회 기록을 지울까요?\n학생 명단은 남아요. 되살릴 수 없어요.', { ok: '모두 지우기', danger: true }))) return;
      await patch(`classes/${code}`, { days: null, likes: null, views: null, comments: null, dates: null, my: null })
        .then(() => { toast('기사를 모두 지웠어요.'); sel.clear(); return loadDates(); }, (x) => toast(errMsg(x)));
    }
    if (a === 'wipeAll') {
      if (!(await ask('반 전체 초기화', '정말 반 전체를 초기화할까요?\n학생 명단, 기사, 댓글, 좋아요가 모두 사라져요.', { ok: '다음', danger: true }))) return;
      const m = modal(html`<h3 class="m-title">마지막 확인</h3><p class="m-msg">아래 칸에 반 이름 <b>${S.teacher.className}</b> 을(를) 똑같이 적어 주세요.</p>
        <input class="inp" id="cf"><div class="m-actions"><button class="btn danger" id="cfGo">반 전체 초기화</button></div>`);
      $('#cfGo', m.body).onclick = async () => {
        if ($('#cf', m.body).value.trim() !== S.teacher.className) return toast('반 이름이 달라요.');
        try {
          await patch(`classes/${code}`, { days: null, likes: null, views: null, comments: null, dates: null, my: null, students: null, members: null });
          m.close(); toast('반을 초기화했어요.'); sel.clear(); loadDates();
        } catch (x) { toast(errMsg(x)); }
      };
    }
    if (a === 'pw') {
      try { await sendPasswordResetEmail(auth, S.user.email, { url: location.origin + '/' }); }
      catch { await sendPasswordResetEmail(auth, S.user.email).catch(() => {}); }
      toast('비밀번호 재설정 메일을 보냈어요.');
    }
    if (a === 'out') { if (await ask('로그아웃', '로그아웃할까요?')) signOut(auth); }
  });
  return () => bar._off();
}
