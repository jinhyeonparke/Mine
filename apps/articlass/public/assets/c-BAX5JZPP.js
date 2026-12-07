import{q as d,t as m}from"./c-RP2OQJ5D.js";import{a as t,c as l,d as r,e as c,p as s}from"./c-LR7H3OMI.js";function b(){if(t(".drawer-wrap"))return;let e=c(l`<div class="drawer-wrap"><aside class="drawer" role="dialog" aria-label="내 메뉴">
    <div class="dr-head"><span class="dr-brand">${d.meta?.className||""} <em>뉴스</em></span><button class="dr-x" aria-label="메뉴 닫기">✕</button></div>
    <div class="dr-me"><div class="dr-ava">${d.me.name.slice(-2)}</div><div><b>${d.me.name}</b><small>${d.sid}@wooleeban.news</small></div></div>
    <div class="dr-role" data-role></div>
    <nav class="dr-nav">
      <a href="#/board">${r(s.menu)}뉴스 게시판</a>
      <a href="#/my/articles">${r(s.pen)}내가 쓴 기사</a>
      <a href="#/my/comments">${r(s.cmt)}내가 쓴 댓글</a>
      <a href="#/my/likes">${r(s.heart)}내가 좋아요한 기사</a>
      <a href="#/write" data-write hidden>${r(s.pen)}새 기사 쓰기</a>
    </nav>
    <div class="dr-foot"><a href="#/start">처음 화면</a></div>
  </aside></div>`),n=()=>{let a=d.me?.role==="reporter";t("[data-role]",e).innerHTML=a?'<span class="badge red">\uAE30\uC790</span> \uAE30\uC0AC\uB97C \uC4F8 \uC218 \uC788\uC5B4\uC694':'<span class="badge">\uC77C\uBC18</span> \uAE30\uC0AC\uB97C \uC77D\uACE0 \uC751\uC6D0\uD574\uC694',t("[data-write]",e).hidden=!a};n();let v=m("me",n),o=()=>{v(),e.classList.remove("open"),setTimeout(()=>e.remove(),250),document.removeEventListener("keydown",i)},i=a=>{a.key==="Escape"&&o()};e.addEventListener("click",a=>{(a.target===e||a.target.closest(".dr-x")||a.target.closest("a"))&&o()}),document.addEventListener("keydown",i),document.body.append(e),requestAnimationFrame(()=>e.classList.add("open"))}export{b as openDrawer};
