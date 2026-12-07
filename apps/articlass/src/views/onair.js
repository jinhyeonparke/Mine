// 뉴스 방송(보도) 화면 — 기사 데이터는 한 번만 읽고, 실시간 연결은 열지 않음
import { once } from '../fb.js';
import { S, go, store } from '../main.js';
import { $, el, html, toast } from '../ui.js';

export const ANCHOR_SVG = `<svg class="anchor" viewBox="0 0 400 440" aria-label="뉴스 앵커 그림" role="img">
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
</svg>`;

export function onair(root) {
  const st = store.sget('articlass.onair');
  if (!st?.queue?.length) { toast('보도할 기사를 먼저 골라 주세요.'); go('board', true); return; }
  const { queue } = st;
  let idx = Math.min(st.idx || 0, queue.length); // queue.length = 마지막 인사 화면
  const cache = {};
  const cls = S.meta?.className || '우리반';
  document.body.classList.add('onair-mode');

  const view = el(html`<div class="onair">
    <div class="stage" id="stage">
      <div class="studio-bg"><i class="beam b1"></i><i class="beam b2"></i><i class="beam b3"></i><div class="grid-floor"></div></div>
      <div class="oa-logo"><span class="oa-cls">${cls}</span><span class="oa-news">NEWS</span><span class="oa-live">● LIVE</span></div>
      <div class="oa-clock"><b id="clk"></b><small id="cday"></small></div>
      <div class="oa-wall"><div class="wall-in" id="wall"></div></div>
      <div class="oa-anchor">${{ __raw: ANCHOR_SVG }}</div>
      <div class="oa-desk"><span>${cls} 뉴스</span></div>
      <div class="lower" id="lower"></div>
      <div class="crawl"><span class="cr-tag">${cls} 뉴스</span><div class="cr-view"><div class="cr-track" id="crawl"></div></div></div>
    </div>
    <div class="oa-ctrl" id="ctrl">
      <button class="oc" data-a="prev">◀ 이전 기사</button><span class="oc-n" id="cnt"></span><button class="oc" data-a="next">다음 기사 ▶</button>
      <button class="oc" data-a="restart" title="처음부터">↺ 처음부터</button>
      <button class="oc" data-a="fs" title="전체 화면">⛶ 전체 화면</button><button class="oc" data-a="qr">▣ QR</button>
      <button class="oc home" data-a="home">게시판으로 →</button>
    </div>
  </div>`);
  root.append(view);

  const stage = $('#stage', view);
  const fit = () => { const s = Math.min(innerWidth / 1600, innerHeight / 900); stage.style.transform = `translate(-50%,-50%) scale(${s})`; };
  fit(); addEventListener('resize', fit);
  const clock = () => {
    const d = new Date();
    $('#clk', view).textContent = d.toLocaleTimeString('ko-KR', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hour12: false });
    $('#cday', view).textContent = d.toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', weekday: 'short' });
  };
  clock(); const ct = setInterval(clock, 10000);

  const load = async (i) => {
    const q = queue[i];
    if (!q) return null;
    const k = q.d + '/' + q.id;
    if (!(k in cache)) cache[k] = await once(`classes/${S.code}/days/${q.d}/${q.id}`).catch(() => null);
    return cache[k];
  };
  Promise.all(queue.map((_, i) => load(i))).then(() => {
    const t = queue.map((q) => cache[q.d + '/' + q.id]).filter(Boolean).map((a) => html`<span>◆ ${a.title} <em>${a.authorName} 기자</em></span>`).join('');
    $('#crawl', view).innerHTML = t + t;
  });

  const show = async () => {
    store.sset('articlass.onair', { queue, idx });
    $('#cnt', view).textContent = idx < queue.length ? `${idx + 1} / ${queue.length}` : '끝';
    const lower = $('#lower', view), wall = $('#wall', view);
    lower.classList.remove('in'); wall.classList.remove('in');
    if (idx >= queue.length) {
      await new Promise((r) => setTimeout(r, 250));
      wall.innerHTML = html`<div class="wall-end"><div class="we-k">${cls} 뉴스</div><div class="we-t">오늘 뉴스는<br>여기까지입니다</div><div class="we-s">시청해 주셔서 고맙습니다</div></div>`;
      lower.innerHTML = html`<div class="lw-tag">마침</div><div class="lw-main"><div class="lw-h">지금까지 ${cls} 뉴스였습니다. 다음 시간에 만나요!</div><div class="lw-sub">국장 ${S.meta?.nick || ''} · 기자단 일동</div></div>`;
      requestAnimationFrame(() => { lower.classList.add('in'); wall.classList.add('in'); });
      return;
    }
    const a = await load(idx);
    await new Promise((r) => setTimeout(r, 250));
    const q = queue[idx];
    if (!a) {
      wall.innerHTML = '<div class="wall-end"><div class="we-t">지워진 기사예요</div><div class="we-s">다음 기사로 넘어가 주세요</div></div>';
      lower.innerHTML = '<div class="lw-tag">알림</div><div class="lw-main"><div class="lw-h">이 기사는 지워졌어요</div></div>';
    } else {
      const [, m, dd] = q.d.split('-').map(Number);
      wall.innerHTML = html`<div class="wall-k">NEWS ${String(idx + 1).padStart(2, '0')}</div>
        <div class="wall-rep"><div class="wr-ava">${a.authorName.slice(-2)}</div><div><small>현장 기자</small><b>${a.authorName}</b></div></div>
        <div class="wall-src">취재: ${a.source || '기자 직접 취재'}</div>`;
      lower.innerHTML = html`<div class="lw-tag">뉴스 ${idx + 1}</div><div class="lw-main"><div class="lw-h">${a.title}</div>
        <div class="lw-sub"><b>${a.authorName} 기자</b><span>|</span>${m}월 ${dd}일 ${cls} 뉴스</div></div>`;
    }
    requestAnimationFrame(() => { lower.classList.add('in'); wall.classList.add('in'); });
  };
  show();

  const act = async (a) => {
    if (a === 'prev' && idx > 0) { idx--; show(); }
    if (a === 'next' && idx < queue.length) { idx++; show(); }
    if (a === 'restart') { idx = 0; show(); }
    if (a === 'fs') { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); else document.exitFullscreen?.(); }
    if (a === 'qr') (await import('./qr.js')).showQR();
    if (a === 'home') go('board');
  };
  view.addEventListener('click', (e) => { const a = e.target.closest('[data-a]')?.dataset.a; if (a) act(a); });
  const key = (e) => {
    if (document.querySelector('.modal-back')) return;
    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); act('next'); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') act('prev');
    if (e.key === 'f' || e.key === 'F') act('fs');
  };
  addEventListener('keydown', key);
  // 마우스를 가만히 두면 조작 버튼 흐리게
  let idle;
  const wake = () => { view.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => view.classList.add('idle'), 3000); };
  view.addEventListener('mousemove', wake); wake();
  return () => {
    removeEventListener('resize', fit); removeEventListener('keydown', key); clearInterval(ct); clearTimeout(idle);
    document.body.classList.remove('onair-mode');
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  };
}
