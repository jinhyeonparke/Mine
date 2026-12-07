import{j as k,q as m,r as w,w as y}from"./c-RP2OQJ5D.js";import{a as c,c as n,e as $,f as M}from"./c-LR7H3OMI.js";var Z=`<svg class="anchor" viewBox="0 0 400 440" aria-label="\uB274\uC2A4 \uC575\uCEE4 \uADF8\uB9BC" role="img">
  <defs>
    <linearGradient id="suit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d2b4f"/><stop offset="1" stop-color="#0e1730"/></linearGradient>
    <linearGradient id="skin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd9bd"/><stop offset="1" stop-color="#f3bf98"/></linearGradient>
    <linearGradient id="hair" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2a22"/><stop offset="1" stop-color="#1f1612"/></linearGradient>
  </defs>
  <path d="M118 150 C112 80 160 44 202 44 C248 44 292 80 284 156 C282 196 286 236 296 262 L108 262 C116 232 120 196 118 150Z" fill="url(#hair)"/>
  <rect x="180" y="214" width="42" height="46" rx="14" fill="#eab28c"/>
  <path d="M40 440 C44 330 84 276 150 258 L200 300 L250 258 C316 276 356 330 360 440Z" fill="url(#suit)"/>
  <path d="M150 258 L200 300 L250 258 L238 252 L200 286 L162 252Z" fill="#fff"/>
  <path d="M200 286 L188 300 L196 312 L186 400 L200 418 L214 400 L204 312 L212 300Z" fill="#0ea5e9"/>
  <path d="M150 258 L200 300 L176 352 L136 270Z" fill="#26375f"/><path d="M250 258 L200 300 L224 352 L264 270Z" fill="#26375f"/>
  <circle cx="252" cy="318" r="5" fill="#c9d3e6"/><rect x="249" y="322" width="6" height="12" rx="2" fill="#111"/>
  <rect x="270" y="300" width="40" height="22" rx="3" fill="#0284c7"/><text x="290" y="316" font-size="12" font-weight="800" fill="#fff" text-anchor="middle" font-family="sans-serif">NEWS</text>
  <ellipse cx="136" cy="168" rx="14" ry="20" fill="#f1bd97"/><ellipse cx="266" cy="168" rx="14" ry="20" fill="#f1bd97"/>
  <ellipse cx="201" cy="160" rx="68" ry="78" fill="url(#skin)"/>
  <path d="M132 150 C128 92 168 70 204 70 C244 70 278 96 270 152 C258 120 236 104 214 100 C190 120 160 130 132 150Z" fill="url(#hair)"/>
  <g class="brows" stroke="#3a2a22" stroke-width="5" stroke-linecap="round" fill="none"><path d="M160 134 Q174 126 186 132"/><path d="M216 132 Q228 126 242 134"/></g>
  <g class="eyes" fill="#2a1d18"><ellipse cx="174" cy="158" rx="7" ry="9"/><ellipse cx="228" cy="158" rx="7" ry="9"/></g>
  <circle cx="176" cy="155" r="2.4" fill="#fff"/><circle cx="230" cy="155" r="2.4" fill="#fff"/>
  <ellipse cx="160" cy="186" rx="12" ry="7" fill="#ff9c9c" opacity=".45"/><ellipse cx="242" cy="186" rx="12" ry="7" fill="#ff9c9c" opacity=".45"/>
  <path d="M196 170 Q201 182 206 170" stroke="#d99a77" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path class="mouth" d="M182 196 Q201 214 220 196 Q201 204 182 196Z" fill="#b8323f"/>
</svg>`;function G(C){let u=w.sget("articlass.onair");if(!u?.queue?.length){M("\uBCF4\uB3C4\uD560 \uAE30\uC0AC\uB97C \uBA3C\uC800 \uACE8\uB77C \uC8FC\uC138\uC694."),y("board",!0);return}let{queue:a}=u,t=Math.min(u.idx||0,a.length),r={},o=m.meta?.className||"\uC6B0\uB9AC\uBC18";document.body.classList.add("onair-mode");let i=$(n`<div class="onair">
    <div class="stage" id="stage">
      <div class="studio-bg"><i class="beam b1"></i><i class="beam b2"></i><i class="beam b3"></i><div class="grid-floor"></div></div>
      <div class="oa-logo"><span class="oa-cls">${o}</span><span class="oa-news">NEWS</span><span class="oa-live">● LIVE</span></div>
      <div class="oa-clock"><b id="clk"></b><small id="cday"></small></div>
      <div class="oa-wall"><div class="wall-in" id="wall"></div></div>
      <div class="oa-anchor">${{__raw:Z}}</div>
      <div class="oa-desk"><span>${o} 뉴스</span></div>
      <div class="lower" id="lower"></div>
      <div class="crawl"><span class="cr-tag">${o} 뉴스</span><div class="cr-view"><div class="cr-track" id="crawl"></div></div></div>
    </div>
    <div class="oa-ctrl" id="ctrl">
      <button class="oc" data-a="prev">◀ 이전 기사</button><span class="oc-n" id="cnt"></span><button class="oc" data-a="next">다음 기사 ▶</button>
      <button class="oc" data-a="restart" title="처음부터">↺ 처음부터</button>
      <button class="oc" data-a="fs" title="전체 화면">⛶ 전체 화면</button><button class="oc" data-a="qr">▣ QR</button>
      <button class="oc home" data-a="home">게시판으로 →</button>
    </div>
  </div>`);C.append(i);let E=c("#stage",i),p=()=>{let s=Math.min(innerWidth/1600,innerHeight/900);E.style.transform=`translate(-50%,-50%) scale(${s})`};p(),addEventListener("resize",p);let L=()=>{let s=new Date;c("#clk",i).textContent=s.toLocaleTimeString("ko-KR",{timeZone:"Asia/Seoul",hour:"2-digit",minute:"2-digit",hour12:!1}),c("#cday",i).textContent=s.toLocaleDateString("ko-KR",{timeZone:"Asia/Seoul",month:"long",day:"numeric",weekday:"short"})};L();let T=setInterval(L,1e4),x=async s=>{let e=a[s];if(!e)return null;let l=e.d+"/"+e.id;return l in r||(r[l]=await k(`classes/${m.code}/days/${e.d}/${e.id}`).catch(()=>null)),r[l]};Promise.all(a.map((s,e)=>x(e))).then(()=>{let s=a.map(e=>r[e.d+"/"+e.id]).filter(Boolean).map(e=>n`<span>◆ ${e.title} <em>${e.authorName} 기자</em></span>`).join("");c("#crawl",i).innerHTML=s+s});let f=async()=>{w.sset("articlass.onair",{queue:a,idx:t}),c("#cnt",i).textContent=t<a.length?`${t+1} / ${a.length}`:"\uB05D";let s=c("#lower",i),e=c("#wall",i);if(s.classList.remove("in"),e.classList.remove("in"),t>=a.length){await new Promise(d=>setTimeout(d,250)),e.innerHTML=n`<div class="wall-end"><div class="we-k">${o} 뉴스</div><div class="we-t">오늘 뉴스는<br>여기까지입니다</div><div class="we-s">시청해 주셔서 고맙습니다</div></div>`,s.innerHTML=n`<div class="lw-tag">마침</div><div class="lw-main"><div class="lw-h">지금까지 ${o} 뉴스였습니다. 다음 시간에 만나요!</div><div class="lw-sub">국장 ${m.meta?.nick||""} · 기자단 일동</div></div>`,requestAnimationFrame(()=>{s.classList.add("in"),e.classList.add("in")});return}let l=await x(t);await new Promise(d=>setTimeout(d,250));let S=a[t];if(!l)e.innerHTML='<div class="wall-end"><div class="we-t">\uC9C0\uC6CC\uC9C4 \uAE30\uC0AC\uC608\uC694</div><div class="we-s">\uB2E4\uC74C \uAE30\uC0AC\uB85C \uB118\uC5B4\uAC00 \uC8FC\uC138\uC694</div></div>',s.innerHTML='<div class="lw-tag">\uC54C\uB9BC</div><div class="lw-main"><div class="lw-h">\uC774 \uAE30\uC0AC\uB294 \uC9C0\uC6CC\uC84C\uC5B4\uC694</div></div>';else{let[,d,N]=S.d.split("-").map(Number);e.innerHTML=n`<div class="wall-k">NEWS ${String(t+1).padStart(2,"0")}</div>
        <div class="wall-rep"><div class="wr-ava">${l.authorName.slice(-2)}</div><div><small>현장 기자</small><b>${l.authorName}</b></div></div>
        <div class="wall-src">취재: ${l.source||"\uAE30\uC790 \uC9C1\uC811 \uCDE8\uC7AC"}</div>`,s.innerHTML=n`<div class="lw-tag">뉴스 ${t+1}</div><div class="lw-main"><div class="lw-h">${l.title}</div>
        <div class="lw-sub"><b>${l.authorName} 기자</b><span>|</span>${d}월 ${N}일 ${o} 뉴스</div></div>`}requestAnimationFrame(()=>{s.classList.add("in"),e.classList.add("in")})};f();let v=async s=>{s==="prev"&&t>0&&(t--,f()),s==="next"&&t<a.length&&(t++,f()),s==="restart"&&(t=0,f()),s==="fs"&&(document.fullscreenElement?document.exitFullscreen?.():document.documentElement.requestFullscreen?.().catch(()=>{})),s==="qr"&&(await import("./c-63XOLYDS.js")).showQR(),s==="home"&&y("board")};i.addEventListener("click",s=>{let e=s.target.closest("[data-a]")?.dataset.a;e&&v(e)});let b=s=>{document.querySelector(".modal-back")||((s.key==="ArrowRight"||s.key===" "||s.key==="PageDown")&&(s.preventDefault(),v("next")),(s.key==="ArrowLeft"||s.key==="PageUp")&&v("prev"),(s.key==="f"||s.key==="F")&&v("fs"))};addEventListener("keydown",b);let h,g=()=>{i.classList.remove("idle"),clearTimeout(h),h=setTimeout(()=>i.classList.add("idle"),3e3)};return i.addEventListener("mousemove",g),g(),()=>{removeEventListener("resize",p),removeEventListener("keydown",b),clearInterval(T),clearTimeout(h),document.body.classList.remove("onair-mode"),document.fullscreenElement&&document.exitFullscreen?.().catch(()=>{})}}export{Z as ANCHOR_SVG,G as onair};
