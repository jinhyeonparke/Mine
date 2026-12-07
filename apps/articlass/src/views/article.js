import { listen, put, del, patch, newKey, TS, now } from '../fb.js';
import { S, go, topbar } from '../main.js';
import { $, el, html, raw, esc, count, longDate, newsTime, toast, ask, errMsg, ICON } from '../ui.js';
import { kebab, closeMenu } from './actions.js';

export function article(root, { d, id }) {
  const T = S.mode === 't';
  const bar = topbar({ back: 'board' });
  root.append(bar);
  const page = el('<div class="page article-page"><p class="loading">기사를 불러오는 중…</p></div>');
  root.append(page);
  const c = `classes/${S.code}`;
  let art, likes = {}, views = {}, comments = {}, seen = false, viewSent = false;

  let built = false, sortNew = false;
  const FS = ['', 'fs-l', 'fs-xl'];
  let fs = +(localStorage.getItem('articlass.fs') || 0) % 3;
  const build = () => {
    built = true;
    page.innerHTML = html`<article class="art" id="artBox"></article>
    <section class="cmts">
      <div class="cmts-head"><h2>댓글 <b id="cc">0</b></h2>
        <div class="cmt-sort"><button data-sort="old" class="on">등록순</button><button data-sort="new">최신순</button></div></div>
      <form class="cmt-form" novalidate>
        <div class="cmt-box"><div class="cmt-who">${T ? S.meta.nick + ' 국장' : S.me.name}</div>
          <textarea id="cmtIn" maxlength="200" rows="3" placeholder="${T ? '국장 한마디를 남겨 주세요' : '바르고 고운 말로 응원의 댓글을 남겨요. 친구가 상처받는 말은 쓰지 않아요.'}"></textarea>
          <div class="cmt-bottom"><span id="cmtCnt">0/200</span><button class="btn primary sm" type="submit">등록</button></div></div></form>
      <ul class="cmt-list" id="cl"></ul></section>
    <div class="art-foot"><a class="btn ghost" href="#/board">${raw(ICON.back)} 목록으로</a></div>`;
  };
  const drawAll = () => {
    if (art === undefined) return;
    if (art === null) {
      built = false;
      page.innerHTML = '<div class="center-card"><h2>지워진 기사예요</h2><p>선생님이 이 기사를 지웠거나 정리했어요.</p><a class="btn primary" href="#/board">게시판으로</a></div>';
      return;
    }
    if (!built) build();
    const v = count(views), l = count(likes), cc = count(comments);
    const liked = !!(S.sid && likes[S.sid]);
    const paras = esc(art.body).split(/\n+/).map((p) => `<p>${p}</p>`).join('');
    const cl = Object.entries(comments).sort((a, b) => ((a[1].at || 0) - (b[1].at || 0)) * (sortNew ? -1 : 1));
    const cls = S.meta?.className || '';
    $('#artBox', page).innerHTML = html`
      <div class="art-sec"><span class="press-logo sm" aria-hidden="true">${cls.charAt(0)}</span><b class="art-press">${cls} 뉴스</b><span class="art-day">${longDate(d)}</span>
        ${raw(T ? '<button class="kebab" data-kebab aria-label="기사 메뉴">⋮</button>' : '')}</div>
      <h1 class="art-h">${art.title}</h1>
      <div class="art-info">
        <div class="art-dates"><span>입력 <b>${newsTime(art.createdAt)}</b></span>${raw(art.editedAt ? `<span>수정 <b>${newsTime(art.editedAt)}</b></span>` : '')}</div>
        <div class="art-stats"><span title="좋아요">${raw(ICON.heart)} <span class="sr">좋아요</span>${l}</span><span title="댓글">${raw(ICON.cmt)} <span class="sr">댓글</span>${cc}</span><span title="조회수">${raw(ICON.eye)} <span class="sr">조회</span>${v}</span>
          <button class="font-btn" data-a="font" title="글자 크기">${raw(ICON.font)}</button></div>
      </div>
      <div class="art-byline">${art.authorName} 기자</div>
      <div class="art-body ${FS[fs]}">${raw(paras)}</div>
      <div class="art-src"><b>출처</b><span>${art.source || '기자 직접 취재'}</span></div>
      <p class="art-oath">이 기사를 쓴 기자는 허위 사실이 아님을 확인했습니다. © ${cls} 뉴스</p>
      <div class="reporter-card"><span class="rep-ava big">${art.authorName.slice(-2)}</span><div><b>${art.authorName} 기자</b><small>${cls} 뉴스 기자단</small></div></div>
      <div class="art-like"><p>이 기사가 마음에 들었다면?</p><button class="like-btn ${liked ? 'on' : ''}" data-a="like" ${S.sid ? '' : 'disabled'} aria-pressed="${liked}">
        <span class="heart">${raw(liked ? ICON.heartFill : ICON.heart)}</span> 좋아요 <b>${l}</b></button>${raw(T ? '<small class="muted">선생님 화면에서는 좋아요 수만 볼 수 있어요</small>' : '')}</div>`;
    $('#cc', page).textContent = cc;
    $('#cl', page).innerHTML = cl.length ? cl.map(([cid, x]) => html`<li class="${x.by === '_t' ? 'chief' : ''} ${x.by === S.sid ? 'mine' : ''}">
          <div class="cm-head"><b>${x.name}</b>${raw(x.by === '_t' ? '<span class="cm-tag">국장</span>' : x.by === S.sid ? '<span class="cm-tag me">나</span>' : '')}
          ${raw(T || x.by === S.sid ? `<button class="cm-del" data-cdel="${cid}" aria-label="댓글 지우기">${T && x.by !== '_t' ? '삭제' : '지우기'}</button>` : '')}</div>
          <p>${x.text}</p><small class="cm-time">${newsTime(x.at)}</small></li>`).join('') : '<li class="empty">첫 댓글을 남겨 보세요!</li>';
  };

  // 조회수: 학생이 처음 열었을 때 딱 한 번만 (글쓴이 본인은 제외)
  const maybeView = () => {
    if (!S.sid || viewSent || !seen || !art) return;
    viewSent = true;
    if (art.author === S.sid) return; // 내가 쓴 기사는 조회수에 넣지 않음
    if (!views[S.sid]) put(`${c}/views/${d}/${id}/${S.sid}`, true).catch(() => {});
  };
  const offs = [
    listen(`${c}/days/${d}/${id}`, (v) => { art = v; drawAll(); maybeView(); }),
    listen(`${c}/likes/${d}/${id}`, (v) => { likes = v || {}; drawAll(); }),
    listen(`${c}/views/${d}/${id}`, (v) => { views = v || {}; seen = true; drawAll(); maybeView(); }),
    listen(`${c}/comments/${d}/${id}`, (v) => { comments = v || {}; drawAll(); }),
  ];

  page.addEventListener('input', (e) => { if (e.target.id === 'cmtIn') { $('#cmtCnt', page).textContent = `${e.target.value.length}/200`; } });
  page.addEventListener('submit', async (e) => {
    e.preventDefault();
    const ta = $('#cmtIn', page), text = ta.value.trim();
    if (!text) return toast('댓글 내용을 써 주세요.');
    const btn = e.target.querySelector('button'); btn.disabled = true;
    const cid = newKey(`${c}/comments/${d}/${id}`);
    const up = {};
    if (T) up[`comments/${d}/${id}/${cid}`] = { by: '_t', name: S.meta.nick, text, at: TS() };
    else {
      up[`comments/${d}/${id}/${cid}`] = { by: S.sid, name: S.me.name, text, at: TS() };
      up[`my/${S.sid}/c/${cid}`] = { d, a: id, t: text, at: now() };
    }
    try { await patch(c, up); ta.value = ''; $('#cmtCnt', page).textContent = '0/200'; } catch (x) { toast(errMsg(x)); }
    btn.disabled = false;
  });
  page.addEventListener('click', async (e) => {
    const t = e.target;
    if (t.closest('[data-kebab]')) return kebab(t.closest('[data-kebab]'), d, id, () => art, () => go('board'));
    if (t.closest('[data-a=like]') && S.sid) {
      const on = !likes[S.sid];
      try {
        await patch(c, { [`likes/${d}/${id}/${S.sid}`]: on || null, [`my/${S.sid}/l/${id}`]: on ? { d, t: art.title } : null });
      } catch (x) { toast(errMsg(x)); }
    }
    const so = t.closest('[data-sort]');
    if (so) { sortNew = so.dataset.sort === 'new'; page.querySelectorAll('[data-sort]').forEach((b) => b.classList.toggle('on', b === so)); drawAll(); }
    if (t.closest('[data-a=font]')) { fs = (fs + 1) % 3; try { localStorage.setItem('articlass.fs', fs); } catch {} drawAll(); toast(['기본 글자 크기', '큰 글자', '아주 큰 글자'][fs]); }
    const cd = t.closest('[data-cdel]')?.dataset.cdel;
    if (cd) {
      const x = comments[cd];
      if (!(await ask('댓글 지우기', `“${x.text.slice(0, 40)}” 댓글을 지울까요?`, { ok: '지우기', danger: true }))) return;
      const up = { [`comments/${d}/${id}/${cd}`]: null };
      if (x.by !== '_t' && (T || x.by === S.sid)) up[`my/${x.by}/c/${cd}`] = null;
      try { await patch(c, up); toast('댓글을 지웠어요.'); } catch (err) { toast(errMsg(err)); }
    }
  });
  return () => { offs.forEach((f) => f()); bar._off(); closeMenu(); };
}
