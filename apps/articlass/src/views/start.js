import {
  auth, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, signOut,
  signInAnonymously, once, patch, put, del, TS,
} from '../fb.js';
import { S, go, store, LS, joinCode, topbar, resolveStudent, authSettled, stopMe } from '../main.js';
import { $, el, html, raw, toast, modal, errMsg } from '../ui.js';

const CREDIT = '작성자: 과학교육과 jxxngus@gmail.com';

function authErr(e) {
  const c = e?.code || '';
  return ({
    'auth/invalid-credential': '이메일 또는 비밀번호가 맞지 않아요.',
    'auth/wrong-password': '이메일 또는 비밀번호가 맞지 않아요.',
    'auth/user-not-found': '가입되지 않은 이메일이에요.',
    'auth/invalid-email': '이메일 주소 모양이 올바르지 않아요.',
    'auth/email-already-in-use': '이미 가입된 이메일이에요. 로그인해 주세요.',
    'auth/weak-password': '비밀번호는 6자 이상으로 정해 주세요.',
    'auth/too-many-requests': '시도가 너무 많아요. 잠시 뒤에 다시 해 주세요.',
    'auth/network-request-failed': '인터넷 연결을 확인해 주세요.',
    'auth/operation-not-allowed': 'Firebase 콘솔에서 이 로그인 방식이 꺼져 있어요. (Authentication 설정 필요)',
    'auth/admin-restricted-operation': 'Firebase 콘솔에서 익명 로그인이 꺼져 있어요. (Authentication 설정 필요)',
  })[c] || '문제가 생겼어요: ' + c;
}

// ================= 시작(교사 로그인) 화면 =================
export function start(root) {
  const t = S.mode === 't' && S.user;
  const s = S.mode === 's' && S.sid;
  root.append(el(html`<div class="start">
    <div class="credit">${CREDIT}</div>
    <header class="start-mast">
      <div class="sm-top"><span>제1호</span><span class="sm-dot">●</span><span>국어 쓰기 · 학급 경영</span><span class="sm-dot">●</span><span>우리 반 기자들이 만드는 신문</span></div>
      <h1 class="sm-title">우리반 <em>뉴스</em></h1>
      <p class="sm-sub">우리 반 이야기를 직접 취재하고, 쓰고, 보도해요.</p>
    </header>
    <main class="start-grid">
      <section class="lead-card">
        <div class="kicker">오늘의 머리기사</div>
        <h2 class="lead-h">“우리가 쓰면 그게 뉴스가 된다”</h2>
        <p class="lead-p">선생님이 만든 우리 반 신문사에 기자로 들어가 보세요. 기자가 된 친구는 기사를 쓰고, 모든 친구는 기사를 읽고 좋아요와 댓글로 응원할 수 있어요. 많이 읽힌 기사는 맨 위로 올라가고, 뉴스 방송 화면으로 보도도 해요.</p>
        <ul class="lead-list"><li>① 선생님이 QR 코드를 보여 줘요</li><li>② 이름과 나만의 메일을 만들어요</li><li>③ 기자로 임명되면 기사를 써요</li></ul>
        <div class="stu-entry" id="stuBox"></div>
      </section>
      <section class="login-card" id="loginBox"></section>
    </main>
  </div>`));

  // --- 학생 입장 칸 ---
  const stu = $('#stuBox', root);
  if (s) {
    stu.innerHTML = html`<p class="se-now">🙋 <b>${S.me.name}</b> 학생으로 들어와 있어요.</p>
      <div class="row"><button class="btn primary" data-go="board">뉴스 게시판으로</button><button class="btn ghost" data-other>다른 이름으로 들어가기</button></div>`;
  } else {
    stu.innerHTML = html`<label class="se-label" for="codeIn">학생이에요 · 반 코드로 들어가기</label>
      <div class="row"><input id="codeIn" class="inp code" maxlength="6" placeholder="반 코드 6자리" autocomplete="off" autocapitalize="characters" inputmode="text">
      <button class="btn dark" data-code>입장</button></div>`;
  }
  stu.addEventListener('click', async (e) => {
    if (e.target.closest('[data-go]')) go('board');
    if (e.target.closest('[data-other]')) leaveAsStudent();
    if (e.target.closest('[data-code]')) {
      const c = $('#codeIn', root).value.trim().toUpperCase();
      if (!/^[A-Z0-9]{6}$/.test(c)) return toast('반 코드 6자리를 확인해 주세요.');
      store.set(LS.JOIN, c); go('join');
    }
  });
  $('#codeIn', root)?.addEventListener('keydown', (e) => { if (e.key === 'Enter') stu.querySelector('[data-code]').click(); });

  // --- 교사 로그인 칸 ---
  const box = $('#loginBox', root);
  if (t) {
    box.innerHTML = html`<div class="lc-head">교사 로그인</div>
      <p class="lc-now">${S.teacher ? S.teacher.nick + ' 선생님' : '선생님'}<br><small>${S.user.email || ''}</small><br>(으)로 로그인되어 있어요.</p>
      <button class="btn primary wide" data-cont>계속하기</button>
      <button class="btn ghost wide" data-out>로그아웃</button>
      <span class="stamp">교사용</span>`;
    box.querySelector('[data-cont]').onclick = () => go(S.teacher ? 't/students' : 't/setup');
    box.querySelector('[data-out]').onclick = () => signOut(auth);
    return;
  }
  let modeSignup = false;
  const draw = () => {
    box.innerHTML = html`<div class="lc-tabs" role="tablist">
        <button role="tab" class="${modeSignup ? '' : 'on'}" data-tab="in">로그인</button>
        <button role="tab" class="${modeSignup ? 'on' : ''}" data-tab="up">회원가입</button></div>
      <form class="lc-form" novalidate>
        <label>이메일<input class="inp" name="email" type="email" autocomplete="email" required placeholder="teacher@school.kr"></label>
        <label>비밀번호<input class="inp" name="pw" type="password" autocomplete="${modeSignup ? 'new-password' : 'current-password'}" required placeholder="6자 이상"></label>
        ${raw(modeSignup ? '<label>비밀번호 확인<input class="inp" name="pw2" type="password" autocomplete="new-password" required></label>' : '')}
        <p class="form-err" aria-live="polite"></p>
        <button class="btn primary wide" type="submit">${modeSignup ? '가입하고 신문사 만들기' : '로그인'}</button>
        <button class="linkbtn" type="button" data-forgot>비밀번호를 잊어버렸나요?</button>
      </form>
      <span class="stamp">교사용</span>`;
  };
  draw();
  box.addEventListener('click', async (e) => {
    const tab = e.target.closest('[data-tab]');
    if (tab) { modeSignup = tab.dataset.tab === 'up'; draw(); return; }
    if (e.target.closest('[data-forgot]')) forgot($('[name=email]', box).value.trim());
  });
  box.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target, err = $('.form-err', f), btn = $('[type=submit]', f);
    const email = f.email.value.trim(), pw = f.pw.value;
    err.textContent = '';
    if (!email || !pw) return (err.textContent = '이메일과 비밀번호를 입력해 주세요.');
    if (modeSignup && pw !== f.pw2.value) return (err.textContent = '비밀번호 확인이 달라요.');
    btn.disabled = true;
    try {
      if (S.user?.isAnonymous) { stopMe(); await signOut(auth); }
      modeSignup ? await createUserWithEmailAndPassword(auth, email, pw) : await signInWithEmailAndPassword(auth, email, pw);
    } catch (x) { err.textContent = authErr(x); btn.disabled = false; }
  });
}

function forgot(prefill) {
  const m = modal(html`<h3 class="m-title">비밀번호 재설정</h3>
    <p class="m-msg">가입한 이메일을 적으면 비밀번호를 새로 정하는 메일을 보내 드려요. (스팸함도 확인해 주세요)</p>
    <input class="inp" type="email" id="fpEmail" placeholder="teacher@school.kr" value="${prefill || ''}">
    <p class="form-err"></p>
    <div class="m-actions"><button class="btn primary" id="fpGo">메일 보내기</button></div>`);
  $('#fpGo', m.body).onclick = async () => {
    const email = $('#fpEmail', m.body).value.trim();
    const err = $('.form-err', m.body);
    if (!email) return (err.textContent = '이메일을 적어 주세요.');
    try {
      try { await sendPasswordResetEmail(auth, email, { url: location.origin + '/' }); }
      catch (x) {
        // 승인된 도메인에 이 사이트가 없으면, 돌아오기 버튼 없이 보냄
        if (/unauthorized-continue-uri|invalid-continue-uri|missing-continue-uri/.test(x.code)) await sendPasswordResetEmail(auth, email);
        else throw x;
      }
      m.close(); toast('재설정 메일을 보냈어요. 메일함을 확인해 주세요.');
    } catch (x) { err.textContent = authErr(x); }
  };
}

async function leaveAsStudent() {
  const saved = store.get(LS.S);
  if (saved?.code) {
    store.set(LS.JOIN, saved.code);
    await del(`classes/${saved.code}/members/${S.user.uid}`).catch(() => {});
  }
  stopMe();
  store.set(LS.S, null);
  S.sid = null; S.me = null;
  go('join');
}

// ================= 학생 입장 화면 =================
export async function join(root) {
  const code = joinCode() || store.get(LS.S)?.code;
  if (!code) return go('start', true);
  if (S.mode === 't') {
    root.append(el(html`<div class="center-card"><h2>선생님 계정으로 로그인되어 있어요</h2>
      <p>학생 입장 화면을 보려면 먼저 로그아웃해야 해요. 학생 기기에서 QR을 찍어 주세요.</p>
      <div class="row"><button class="btn primary" data-a="home">교사 화면으로</button><button class="btn ghost" data-a="out">로그아웃</button></div></div>`));
    root.onclick = (e) => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (a === 'home') { store.set(LS.JOIN, null); go('t/students'); }
      if (a === 'out') signOut(auth);
    };
    return;
  }
  root.append(el('<div class="center-card"><p class="loading">반 정보를 불러오는 중…</p></div>'));
  S.holdRoute = true;
  try {
    if (!auth.currentUser) await signInAnonymously(auth);
    await authSettled();
  } catch (x) {
    S.holdRoute = false;
    root.innerHTML = html`<div class="center-card"><h2>들어갈 수 없어요</h2><p>${authErr(x)}</p><button class="btn ghost" onclick="location.reload()">다시 시도</button></div>`;
    return;
  }
  S.holdRoute = false;
  if (S.sid && S.code === code) return go('board', true);
  if (await resolveStudent(code)) { store.set(LS.JOIN, null); return go('board', true); }
  const meta = await once(`classes/${code}/meta`).catch(() => null);
  root.innerHTML = '';
  if (!meta) {
    root.append(el(html`<div class="center-card"><div class="credit">${CREDIT}</div><h2>반을 찾을 수 없어요</h2>
      <p>반 코드 <b>${code}</b> 가 맞는지 선생님 화면을 다시 확인해 주세요.</p>
      <button class="btn primary" data-a="back">처음 화면으로</button></div>`));
    root.querySelector('[data-a]').onclick = () => { store.set(LS.JOIN, null); go('start'); };
    return;
  }
  S.meta = meta;
  const bar = topbar({ back: () => { store.set(LS.JOIN, null); return 'start'; } });
  root.append(bar);
  let returning = false;
  const wrap = el('<div class="join"></div>');
  root.append(wrap);
  const draw = () => {
    wrap.innerHTML = html`
      <div class="credit">${CREDIT}</div>
      <header class="join-mast"><span class="kicker">우리반 뉴스 기자단 입장</span>
        <h1>${meta.className} <em>뉴스</em></h1><p>국장: ${meta.nick} · 반 코드 ${code}</p></header>
      <div class="join-card">
        <div class="lc-tabs"><button class="${returning ? '' : 'on'}" data-t="new">처음 왔어요</button><button class="${returning ? 'on' : ''}" data-t="ret">전에 들어온 적 있어요</button></div>
        <form novalidate>
          <label>내 이름 <small>꼭 <b>진짜 이름(본명)</b>을 써 주세요. 예: 김하늘</small>
            <input class="inp big" name="name" maxlength="20" autocomplete="off" required></label>
          <label>${returning ? '전에 만든 내 메일' : '나만의 메일 만들기'} <small>${returning ? '처음에 만든 메일을 그대로 써요.' : '영어 소문자와 숫자로 3~20자. 예: haneul12'}</small>
            <div class="mail-row"><input class="inp big" name="mail" maxlength="20" autocomplete="off" autocapitalize="none" spellcheck="false" required inputmode="email"><span class="mail-dom">@wooleeban.news</span></div></label>
          <p class="hint">💡 이 메일은 진짜 메일이 아니라 <b>우리 반에서만 쓰는 이름표</b>예요. 다른 기기에서 다시 들어올 때 필요하니 공책에 적어 두세요!</p>
          <p class="form-err" aria-live="polite"></p>
          <div class="row"><button type="button" class="btn ghost" data-reset>↺ 다시 쓰기</button>
            <button type="submit" class="btn primary grow">${returning ? '다시 들어가기' : '입장하기'}</button></div>
        </form>
      </div>`;
  };
  draw();
  wrap.addEventListener('click', (e) => {
    const t = e.target.closest('[data-t]');
    if (t) { returning = t.dataset.t === 'ret'; draw(); }
    if (e.target.closest('[data-reset]')) { wrap.querySelector('form').reset(); $('.form-err', wrap).textContent = ''; }
  });
  wrap.addEventListener('input', (e) => {
    if (e.target.name === 'mail') {
      const v = e.target.value.toLowerCase().replace(/@.*$/, '').replace(/[^a-z0-9._-]/g, '');
      if (v !== e.target.value) e.target.value = v;
    }
  });
  wrap.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target, err = $('.form-err', f), btn = $('[type=submit]', f);
    const name = f.name.value.trim().replace(/\s+/g, ' ');
    const sid = f.mail.value.trim().toLowerCase();
    err.textContent = '';
    if (!name) return (err.textContent = '이름을 써 주세요.');
    if (!/^[a-z0-9][a-z0-9._-]{2,19}$/.test(sid)) return (err.textContent = '메일은 영어 소문자나 숫자로 시작하고, 3~20자로 만들어 주세요.');
    btn.disabled = true;
    const uid = auth.currentUser.uid;
    try {
      if (!returning) {
        try {
          await patch('', {
            [`classes/${code}/students/${sid}`]: { name, email: sid, role: 'normal', createdAt: TS() },
            [`classes/${code}/members/${uid}`]: { sid, name },
          });
        } catch (x) {
          if (/PERMISSION/i.test(x.code || x.message)) { err.textContent = '이 메일은 이미 다른 친구가 쓰고 있어요. 다른 메일을 만들어 주세요. (전에 내가 만든 메일이라면 위에서 “전에 들어온 적 있어요”를 눌러요)'; btn.disabled = false; return; }
          throw x;
        }
      } else {
        try { await put(`classes/${code}/members/${uid}`, { sid, name }); } catch (x) {
          if (/PERMISSION/i.test(x.code || x.message)) { err.textContent = '이름이나 메일이 맞지 않아요. 띄어쓰기까지 똑같이 써 보세요. 기억나지 않으면 선생님께 여쭤보세요.'; btn.disabled = false; return; }
          throw x;
        }
      }
      if (!(await resolveStudent(code))) throw new Error('입장 확인 실패');
      store.set(LS.JOIN, null);
      go('board', true);
      if (!returning) setTimeout(() => modal(html`<div class="remember"><div class="kicker">기자증 발급 완료</div>
        <h3>${name}</h3><p class="mail-big">${sid}@wooleeban.news</p>
        <p>이 메일을 꼭 기억해 두세요! 다른 기기에서 들어올 때 <b>이름 + 메일</b>이 필요해요.</p></div>`), 300);
      else toast(`${name} 학생, 다시 왔군요! 반가워요.`);
    } catch (x) { err.textContent = errMsg(x); btn.disabled = false; }
  });
}
