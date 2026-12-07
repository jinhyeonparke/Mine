import { listen, today } from '../fb.js';
import { S, topbar, store, on } from '../main.js';
import { $, el, html, raw, longDate, shortDate, addDays, count, hhmm, toast, tile, ICON } from '../ui.js';
import { kebab, closeMenu, startOnAir } from './actions.js';

const DKEY = 'articlass.date';
export const score = (v, l, c) => v + l * 2 + c * 3;

export function board(root) {
  const T = S.mode === 't';
  const bar = topbar({ back: T ? 't/students' : 'start' });
  root.append(bar);
  let date = store.sget(DKEY) || today();
  let days = {}, likes = {}, views = {}, comments = {}, dates = {};
  let selecting = false, picked = store.sget('articlass.pick') || [];
  let prevRank = {}, moved = {};
  const cls = S.meta?.className || '';

  const page = el(html`<div class="board">
    <section class="press">
      <div class="press-logo" aria-hidden="true">${cls.charAt(0)}</div>
      <div class="press-info">
        <h1 class="mast-title">${cls} <em>뉴스</em></h1>
        <p class="press-sub"><span id="mDate"></span><span class="live"><i></i>실시간</span></p>
      </div>
      <div class="mast-side"><div class="chief">국장: <b>${S.meta?.nick || ''}</b></div>
        ${raw(T ? `<button class="btn sm onair-btn" data-a="select">${ICON.tv} 보도 선택</button>` : '')}</div>
    </section>
    <div class="ticker" aria-hidden="true"><span class="tk-label">속보</span><div class="tk-view"><div class="tk-track" id="tk"></div></div></div>
    <div class="datebar">
      <div class="datenav">
        <button class="dn-arrow" data-a="prev" aria-label="전날">${raw(ICON.back)}</button>
        <label class="dn-date">${raw(ICON.cal)}<span id="dLabel"></span><input type="date" id="dateIn" aria-label="날짜 고르기"></label>
        <button class="dn-arrow next" data-a="next" aria-label="다음날">${raw(ICON.back)}</button>
        <button class="btn sm ghost" data-a="today">오늘</button>
      </div>
      <div class="chips" id="chips"></div>
    </div>
    <div class="board-grid">
      <main>
        <div class="sec-head"><h2 id="lh"></h2><span class="sort" title="점수 = 조회수 + 좋아요 수 × 2 + 댓글 수 × 3">랭킹순 ${raw(ICON.info)}<span class="sort-tip">조회 + 좋아요×2 + 댓글×3</span></span></div>
        <ol class="news" id="news"></ol>
      </main>
      <aside class="side">
        <div class="side-box"><h3>많이 본 뉴스</h3><ol class="rank-list" id="mostViewed"></ol></div>
        <div class="side-box"><h3>댓글 많은 뉴스</h3><ol class="rank-list" id="mostTalked"></ol></div>
        <div class="side-box"><h3>오늘의 기자</h3><ul class="rep-list" id="reps"></ul></div>
        <div class="side-box note"><b>기사 순서는 어떻게 정해지나요?</b><p>조회수 + 좋아요 × 2 + 댓글 × 3 점수가 높은 기사가 위로 올라가요. 친구 기사를 읽고 응원해 주세요!</p></div>
      </aside>
    </div>
    <a class="fab write" href="#/write" id="fabWrite" hidden>${raw(ICON.pen)} 새로 쓰기</a>
    <div class="selbar" id="selbar" hidden></div>
  </div>`);
  root.append(page);

  const syncRole = () => { if (!T) $('#fabWrite', page).hidden = S.me?.role !== 'reporter'; };
  syncRole();
  const offMe = on('me', syncRole);

  // ---------- 실시간 연결 (날짜마다) ----------
  let offs = [];
  const offDates = listen(`classes/${S.code}/dates`, (v) => { dates = v || {}; drawChips(); });
  const subscribe = () => {
    offs.forEach((f) => f());
    days = {}; likes = {}; views = {}; comments = {};
    prevRank = {}; moved = {};
    const c = `classes/${S.code}`;
    offs = [
      listen(`${c}/days/${date}`, (v) => { days = v || {}; draw(); }),
      listen(`${c}/likes/${date}`, (v) => { likes = v || {}; draw(); }),
      listen(`${c}/views/${date}`, (v) => { views = v || {}; draw(); }),
      listen(`${c}/comments/${date}`, (v) => { comments = v || {}; draw(); }),
    ];
  };
  const setDate = (d) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return;
    date = d; store.sset(DKEY, d);
    $('#dateIn', page).value = d;
    $('#dLabel', page).textContent = shortDate(d);
    $('#mDate', page).textContent = longDate(today());
    $('#lh', page).textContent = d === today() ? '오늘의 기사' : `${longDate(d)}`;
    $('#news', page).innerHTML = '<li class="empty">불러오는 중…</li>';
    subscribe();
    drawChips();
  };

  const rows = () => Object.entries(days).map(([id, a]) => {
    const v = count(views[id]), l = count(likes[id]), c = count(comments[id]);
    return { id, a, v, l, c, s: score(v, l, c), liked: !!(S.sid && likes[id]?.[S.sid]) };
  }).sort((x, y) => y.s - x.s || (y.a.createdAt || 0) - (x.a.createdAt || 0));

  function drawChips() {
    const ds = Object.keys(dates).sort().reverse().slice(0, 10);
    $('#chips', page).innerHTML = ds.length ? '<span class="chips-label">기사 있는 날</span>' + ds.map((d) => `<button class="chip ${d === date ? 'on' : ''}" data-d="${d}">${+d.slice(5, 7)}.${+d.slice(8)}</button>`).join('') : '';
  }

  const stats = (r) => `<span class="st" title="댓글">${ICON.cmt}<span class="sr">댓글</span> ${r.c}</span><span class="st ${r.liked ? 'liked' : ''}" title="좋아요">${r.liked ? ICON.heartFill : ICON.heart}<span class="sr">좋아요</span> ${r.l}</span><span class="st" title="조회수">${ICON.eye}<span class="sr">조회</span> ${r.v}</span>`;

  function draw() {
    const list = rows();
    const box = $('#news', page);
    const old = {};
    box.querySelectorAll('[data-id]').forEach((n) => (old[n.dataset.id] = n.getBoundingClientRect().top));
    const t = Date.now();
    list.forEach((r, i) => {
      if (prevRank[r.id] !== undefined && prevRank[r.id] > i) moved[r.id] = { up: prevRank[r.id] - i, t };
      prevRank[r.id] = i;
    });
    if (!list.length) {
      box.innerHTML = html`<li class="empty"><div class="empty-ico">${raw(ICON.pen)}</div><b>${date === today() ? '오늘은 아직 기사가 없어요.' : '이 날에는 기사가 없어요.'}</b>${raw(!T && S.me?.role === 'reporter' ? '<br><a href="#/write" class="btn primary sm">첫 기사 쓰기</a>' : '')}</li>`;
    } else {
      box.innerHTML = list.map((r, i) => {
        const mv = moved[r.id] && t - moved[r.id].t < 5000 ? `<span class="up">▲${moved[r.id].up}</span>` : '';
        const pi = picked.findIndex((p) => p.d === date && p.id === r.id);
        const top = i === 0;
        return html`<li class="item ${top ? 'top' : ''} ${selecting ? 'selecting' : ''} ${pi >= 0 ? 'picked' : ''}" data-id="${r.id}">
          ${raw(selecting ? `<span class="pick">${pi >= 0 ? pi + 1 : ''}</span>` : '')}
          <a class="item-body" href="#/a/${date}/${r.id}">
            ${raw(top ? tile(r.a.title, r.id, 'big') : `<span class="rank">${i + 1}</span>`)}
            <div class="it-text">
              ${raw(top ? '<span class="hl-badge">헤드라인</span>' : '')}
              <h3 class="hl">${r.a.title}</h3>
              <p class="snip">${r.a.body.slice(0, top ? 160 : 90)}</p>
              <div class="meta"><span class="by">${r.a.authorName} 기자</span><span class="time">${hhmm(r.a.createdAt)}</span>${raw(stats(r))}${raw(mv)}</div>
            </div>
            ${raw(top ? '' : tile(r.a.title, r.id))}
          </a>
          ${raw(T && !selecting ? `<button class="kebab" data-kebab="${r.id}" aria-label="기사 메뉴">⋮</button>` : '')}
        </li>`;
      }).join('');
      box.querySelectorAll('[data-id]').forEach((n) => {
        const o = old[n.dataset.id];
        if (o === undefined) return;
        const dy = o - n.getBoundingClientRect().top;
        if (Math.abs(dy) < 2) return;
        n.style.transform = `translateY(${dy}px)`; n.style.transition = 'none';
        requestAnimationFrame(() => { n.style.transition = 'transform .5s cubic-bezier(.2,.7,.2,1)'; n.style.transform = ''; });
      });
    }
    const side = (arr, key, unit) => arr.length ? arr.slice(0, 5).map((r, i) => html`<li><a href="#/a/${date}/${r.id}"><b>${i + 1}</b><span>${r.a.title}</span><em>${r[key]}${unit}</em></a></li>`).join('') : '<li class="none">아직 없어요</li>';
    $('#mostViewed', page).innerHTML = side([...list].sort((a, b) => b.v - a.v).filter((r) => r.v), 'v', '회');
    $('#mostTalked', page).innerHTML = side([...list].sort((a, b) => b.c - a.c).filter((r) => r.c), 'c', '개');
    const reps = {};
    list.forEach((r) => { (reps[r.a.authorName] ||= { n: 0, s: 0 }); reps[r.a.authorName].n++; reps[r.a.authorName].s += r.s; });
    const rl = Object.entries(reps).sort((a, b) => b[1].s - a[1].s).slice(0, 5);
    $('#reps', page).innerHTML = rl.length ? rl.map(([nm, x]) => html`<li><span class="rep-ava">${nm.slice(-2)}</span><b>${nm} 기자</b><em>기사 ${x.n}건</em></li>`).join('') : '<li class="none">아직 없어요</li>';
    const latest = [...list].sort((a, b) => (b.a.createdAt || 0) - (a.a.createdAt || 0)).slice(0, 5);
    const tk = latest.length ? latest.map((r) => html`<span>${r.a.title} <small>${r.a.authorName} 기자 · ${hhmm(r.a.createdAt)}</small></span>`).join('') : `<span>${cls} 뉴스 · ${longDate(date)} · 새 기사를 기다리고 있어요</span>`;
    $('#tk', page).innerHTML = tk + tk;
    drawSel();
  }

  function drawSel() {
    const sb = $('#selbar', page);
    sb.hidden = !selecting;
    if (!selecting) return;
    sb.innerHTML = html`<div class="sb-in"><span><b>${picked.length}</b>개 골랐어요 <small>(누른 순서대로 보도해요)</small></span>
      <div class="row"><button class="btn sm ghost" data-a="pickAll">이 날 랭킹순으로 모두</button><button class="btn sm ghost" data-a="pickClear">↺ 비우기</button>
      <button class="btn sm ghost" data-a="select">취소</button><button class="btn sm red" data-a="go" ${picked.length ? '' : 'disabled'}>▶ 보도 시작</button></div></div>`;
  }

  page.addEventListener('click', (e) => {
    const t = e.target;
    const kb = t.closest('[data-kebab]');
    if (kb) { e.preventDefault(); const id = kb.dataset.kebab; return kebab(kb, date, id, () => days[id]); }
    if (selecting) {
      const it = t.closest('.item');
      if (it) {
        e.preventDefault();
        const id = it.dataset.id, i = picked.findIndex((p) => p.d === date && p.id === id);
        i >= 0 ? picked.splice(i, 1) : picked.push({ d: date, id });
        store.sset('articlass.pick', picked);
        return draw();
      }
    }
    const chip = t.closest('[data-d]');
    if (chip) return setDate(chip.dataset.d);
    const a = t.closest('[data-a]')?.dataset.a;
    if (a === 'prev') setDate(addDays(date, -1));
    if (a === 'next') setDate(addDays(date, 1));
    if (a === 'today') setDate(today());
    if (a === 'select') { selecting = !selecting; closeMenu(); draw(); }
    if (a === 'pickAll') { picked = picked.filter((p) => p.d !== date).concat(rows().map((r) => ({ d: date, id: r.id }))); store.sset('articlass.pick', picked); draw(); }
    if (a === 'pickClear') { picked = []; store.sset('articlass.pick', picked); draw(); }
    if (a === 'go') { if (!picked.length) return toast('보도할 기사를 골라 주세요.'); startOnAir(picked.slice()); }
  });
  const di = $('#dateIn', page);
  di.addEventListener('change', (e) => setDate(e.target.value || today()));
  $('.dn-date', page).addEventListener('click', () => { try { di.showPicker(); } catch {} });

  setDate(date);
  const tick = setInterval(() => { if (Object.keys(moved).length) draw(); moved = Object.fromEntries(Object.entries(moved).filter(([, m]) => Date.now() - m.t < 5000)); }, 5000);
  return () => { offs.forEach((f) => f()); offDates(); offMe(); bar._off(); clearInterval(tick); closeMenu(); };
}
