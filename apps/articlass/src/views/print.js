// 학기말 학급 신문 PDF 모음집 — 브라우저 인쇄 기능으로 PDF 저장 (추가 라이브러리 없음, 실시간 연결 안 씀)
import { onceRange, today } from '../fb.js';
import { S, topbar, store } from '../main.js';
import { $, el, html, raw, esc, count, longDate, newsTime, toast, errMsg, ICON } from '../ui.js';
import { score } from './board.js';

function semester(which, y) {
  return which === 1 ? [`${y}-03-01`, `${y}-08-31`] : [`${y}-09-01`, `${y + 1}-02-29`];
}
function currentSemester() {
  const [y, m] = today().split('-').map(Number);
  if (m >= 3 && m <= 8) return { y, s: 1 };
  return { y: m <= 2 ? y - 1 : y, s: 2 };
}
const dot = (d) => d.replaceAll('-', '.');

export function print(root) {
  const bar = topbar({ back: 't/settings', title: 'PDF 모음집' });
  root.append(bar);
  const cur = currentSemester();
  const pre = store.sget('articlass.print');
  const [f0, t0] = pre ? [pre.from, pre.to] : semester(cur.s, cur.y);
  const page = el(html`<div class="page print-page">
    <div class="page-head no-print"><div><div class="kicker">학기말 정리</div><h1 class="ph-title">학급 신문 PDF 모음집</h1></div></div>
    <section class="panel print-panel no-print">
      <p class="muted">기간을 고르고 <b>미리보기 만들기</b>를 누른 뒤 <b>PDF로 저장</b>을 누르세요. 인쇄 창이 열리면 <b>대상(프린터)</b>을 <b>“PDF로 저장”</b>으로 바꾸면 돼요. 기사를 정리(삭제)하기 전에 먼저 저장해 두세요.</p>
      <div class="row wrap">
        <select class="inp sm" id="py">${raw([cur.y - 1, cur.y, cur.y + 1].map((y) => `<option value="${y}" ${y === cur.y ? 'selected' : ''}>${y}학년도</option>`).join(''))}</select>
        <button class="btn sm ghost" data-sem="1">1학기 (3~8월)</button><button class="btn sm ghost" data-sem="2">2학기 (9월~이듬해 2월)</button>
      </div>
      <div class="row wrap">
        <label class="inline">시작 <input type="date" class="inp sm" id="pf" value="${f0}"></label>
        <label class="inline">끝 <input type="date" class="inp sm" id="pt" value="${t0}"></label>
        <label class="inline chk"><input type="checkbox" id="pc"> 댓글도 넣기</label>
        <label class="inline chk"><input type="checkbox" id="pcover" checked> 표지 넣기</label>
      </div>
      <div class="row"><button class="btn dark" data-a="build">미리보기 만들기</button><button class="btn primary" data-a="print" disabled>${raw(ICON.print)} PDF로 저장</button><span class="muted" id="pinfo"></span></div>
    </section>
    <div class="paper-wrap"><div class="paper" id="paper"><p class="muted center">미리보기를 만들면 여기에 신문이 보여요.</p></div></div>
  </div>`);
  root.append(page);

  const build = async () => {
    const from = $('#pf', page).value, to = $('#pt', page).value;
    if (!from || !to || from > to) return toast('시작과 끝 날짜를 확인해 주세요.');
    const withC = $('#pc', page).checked, cover = $('#pcover', page).checked;
    $('#pinfo', page).textContent = '불러오는 중…';
    $('[data-a=print]', page).disabled = true;
    try {
      const c = `classes/${S.code}`;
      const [days, likes, views, comments] = await Promise.all(['days', 'likes', 'views', 'comments'].map((k) => onceRange(`${c}/${k}`, from, to).then((v) => v || {})));
      const dates = Object.keys(days).sort();
      const all = [];
      const byDate = dates.map((d) => {
        const list = Object.entries(days[d] || {}).map(([id, a]) => {
          const v = count(views[d]?.[id]), l = count(likes[d]?.[id]), cm = comments[d]?.[id] || {};
          const r = { d, id, a, v, l, c: count(cm), cm, s: score(v, l, count(cm)) };
          all.push(r);
          return r;
        }).sort((x, y) => y.s - x.s || (x.a.createdAt || 0) - (y.a.createdAt || 0));
        return [d, list];
      });
      if (!all.length) {
        $('#paper', page).innerHTML = '<p class="muted center">이 기간에는 기사가 없어요.</p>';
        $('#pinfo', page).textContent = '';
        return;
      }
      const cls = S.meta.className;
      const reps = {};
      all.forEach((r) => { (reps[r.a.authorName] ||= 0); reps[r.a.authorName]++; });
      const totalC = all.reduce((s, r) => s + r.c, 0);
      const top5 = [...all].sort((a, b) => b.s - a.s).slice(0, 5);
      const [fy, fm] = from.split('-').map(Number);
      const term = fm >= 3 && fm <= 8 ? `${fy}학년도 1학기` : `${fm <= 2 ? fy - 1 : fy}학년도 2학기`;
      const coverHtml = html`<section class="pp-cover">
        <div class="pp-top"><span>${term}</span><span>학급 신문 모음집</span><span>${dot(from)} ~ ${dot(to)}</span></div>
        <h1 class="pp-title">${cls} <em>뉴스</em></h1>
        <p class="pp-sub">우리 반 기자단이 직접 취재하고 쓴 기사를 모았습니다</p>
        <div class="pp-stats"><div><b>${all.length}</b>기사</div><div><b>${Object.keys(reps).length}</b>기자</div><div><b>${dates.length}</b>발행일</div><div><b>${totalC}</b>댓글</div></div>
        <div class="pp-cols">
          <div><h3>이 기간 인기 기사</h3><ol class="pp-top5">${raw(top5.map((r) => html`<li><b>${r.a.title}</b><span>${r.a.authorName} 기자 · ${dot(r.d)} · 좋아요 ${r.l} · 댓글 ${r.c} · 조회 ${r.v}</span></li>`).join(''))}</ol></div>
          <div><h3>기자단</h3><ul class="pp-reps">${raw(Object.entries(reps).sort((a, b) => b[1] - a[1]).map(([n, k]) => html`<li>${n} <small>${k}건</small></li>`).join(''))}</ul>
            <h3>발행</h3><p class="pp-pub">국장 ${S.meta.nick}<br>만든 날 ${dot(today())}</p></div>
        </div>
      </section>`;
      const body = byDate.map(([d, list]) => html`<section class="pp-day">
        <div class="pp-dayhead"><b>${longDate(d)}</b><span>기사 ${list.length}건</span></div>
        <div class="pp-arts">${raw(list.map((r, i) => html`<article class="pp-art ${i === 0 ? 'lead' : ''}">
          ${raw(i === 0 ? '<span class="pp-badge">이날의 헤드라인</span>' : '')}
          <h2>${r.a.title}</h2>
          <div class="pp-by">${r.a.authorName} 기자 · 입력 ${newsTime(r.a.createdAt)}</div>
          ${raw(esc(r.a.body).split(/\n+/).map((p) => `<p>${p}</p>`).join(''))}
          <div class="pp-src">출처: ${r.a.source || '기자 직접 취재'}</div>
          <div class="pp-meta">좋아요 ${r.l} · 댓글 ${r.c} · 조회 ${r.v}</div>
          ${raw(withC && r.c ? `<ul class="pp-cm">${Object.values(r.cm).sort((a, b) => (a.at || 0) - (b.at || 0)).map((x) => html`<li><b>${x.name}${x.by === '_t' ? ' 국장' : ''}</b> ${x.text}</li>`).join('')}</ul>` : '')}
        </article>`).join(''))}</div></section>`).join('');
      $('#paper', page).innerHTML = (cover ? coverHtml : '') + `<div class="pp-mast"><b>${esc(cls)} 뉴스</b><span>${term} 모음집 · ${dot(from)} ~ ${dot(to)}</span></div>` + body
        + `<footer class="pp-end">${esc(cls)} 뉴스 · 국장 ${esc(S.meta.nick)} · 이 신문은 ${esc(cls)} 학생 기자단이 만들었습니다.</footer>`;
      $('#pinfo', page).textContent = `기사 ${all.length}건 · ${dates.length}일`;
      $('[data-a=print]', page).disabled = false;
      store.sset('articlass.print', { from, to });
    } catch (x) { $('#pinfo', page).textContent = ''; toast(errMsg(x)); }
  };

  page.addEventListener('click', (e) => {
    const sem = e.target.closest('[data-sem]')?.dataset.sem;
    if (sem) {
      const [a, b] = semester(+sem, +$('#py', page).value);
      $('#pf', page).value = a; $('#pt', page).value = b;
      build();
    }
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'build') build();
    if (a === 'print') {
      const old = document.title;
      document.title = `${S.meta.className} 뉴스 모음집 ${$('#pf', page).value}~${$('#pt', page).value}`;
      window.print();
      setTimeout(() => (document.title = old), 1000);
    }
  });
  document.body.classList.add('printing-page');
  if (pre) build();
  return () => { bar._off(); document.body.classList.remove('printing-page'); };
}
