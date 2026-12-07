import { S, on, go } from '../main.js';
import { el, html, raw, $, ICON } from '../ui.js';

export function openDrawer() {
  if ($('.drawer-wrap')) return;
  const w = el(html`<div class="drawer-wrap"><aside class="drawer" role="dialog" aria-label="내 메뉴">
    <div class="dr-head"><span class="dr-brand">${S.meta?.className || ''} <em>뉴스</em></span><button class="dr-x" aria-label="메뉴 닫기">✕</button></div>
    <div class="dr-me"><div class="dr-ava">${S.me.name.slice(-2)}</div><div><b>${S.me.name}</b><small>${S.sid}@wooleeban.news</small></div></div>
    <div class="dr-role" data-role></div>
    <nav class="dr-nav">
      <a href="#/board">${raw(ICON.menu)}뉴스 게시판</a>
      <a href="#/my/articles">${raw(ICON.pen)}내가 쓴 기사</a>
      <a href="#/my/comments">${raw(ICON.cmt)}내가 쓴 댓글</a>
      <a href="#/my/likes">${raw(ICON.heart)}내가 좋아요한 기사</a>
      <a href="#/write" data-write hidden>${raw(ICON.pen)}새 기사 쓰기</a>
    </nav>
    <div class="dr-foot"><a href="#/start">처음 화면</a></div>
  </aside></div>`);
  const role = () => {
    const r = S.me?.role === 'reporter';
    $('[data-role]', w).innerHTML = r ? '<span class="badge red">기자</span> 기사를 쓸 수 있어요' : '<span class="badge">일반</span> 기사를 읽고 응원해요';
    $('[data-write]', w).hidden = !r;
  };
  role();
  const off = on('me', role);
  const close = () => { off(); w.classList.remove('open'); setTimeout(() => w.remove(), 250); document.removeEventListener('keydown', key); };
  const key = (e) => { if (e.key === 'Escape') close(); };
  w.addEventListener('click', (e) => { if (e.target === w || e.target.closest('.dr-x') || e.target.closest('a')) close(); });
  document.addEventListener('keydown', key);
  document.body.append(w);
  requestAnimationFrame(() => w.classList.add('open'));
}
