import { listen, once, patch } from '../fb.js';
import { S, topbar } from '../main.js';
import { $, el, html, raw, dotDate, mdhm } from '../ui.js';

const KINDS = {
  articles: { k: 'a', title: '내가 쓴 기사', empty: '아직 쓴 기사가 없어요.', icon: '✍️' },
  comments: { k: 'c', title: '내가 쓴 댓글', empty: '아직 쓴 댓글이 없어요.', icon: '💬' },
  likes: { k: 'l', title: '내가 좋아요한 기사', empty: '아직 좋아요한 기사가 없어요.', icon: '♥' },
};

export function my(root, { kind }) {
  const K = KINDS[kind] || KINDS.articles;
  const bar = topbar({ back: 'board', title: K.title });
  root.append(bar);
  const page = el(html`<div class="page narrow"><div class="page-head"><div><div class="kicker">${S.me.name} · ${S.sid}@wooleeban.news</div><h1 class="ph-title">${K.title}</h1></div></div>
    <nav class="tabs">${raw(Object.entries(KINDS).map(([k, v]) => `<a href="#/my/${k}" class="${v === K ? 'on' : ''}">${v.title}</a>`).join(''))}</nav>
    <ul class="mylist" id="ml"><li class="empty">불러오는 중…</li></ul>
    <div class="row"><a class="btn ghost" href="#/board">← 돌아가기</a></div></div>`);
  root.append(page);

  let cleaned = false;
  const off = listen(`classes/${S.code}/my/${S.sid}/${K.k}`, async (v) => {
    let items = Object.entries(v || {});
    // 선생님이 날짜별로 정리한 기사는 목록에서도 정리
    if (!cleaned && items.length) {
      cleaned = true;
      const dates = (await once(`classes/${S.code}/dates`).catch(() => null)) || {};
      const stale = items.filter(([, x]) => !dates[x.d]);
      if (stale.length) {
        const up = {};
        stale.forEach(([key]) => (up[`${K.k}/${key}`] = null));
        patch(`classes/${S.code}/my/${S.sid}`, up).catch(() => {});
        items = items.filter(([, x]) => dates[x.d]);
      }
    }
    items.sort((a, b) => (b[1].at || 0) - (a[1].at || 0) || b[1].d.localeCompare(a[1].d) || b[0].localeCompare(a[0]));
    $('#ml', page).innerHTML = items.length ? items.map(([key, x]) => {
      const aid = K.k === 'c' ? x.a : key;
      return html`<li><a href="#/a/${x.d}/${aid}"><span class="ml-date">${dotDate(x.d)}</span>
        <span class="ml-t">${K.k === 'c' ? `“${x.t}”` : x.t}</span>${raw(K.k === 'c' ? html`<small>${mdhm(x.at)}에 쓴 댓글 · 기사 보러 가기 →</small>` : '')}</a></li>`;
    }).join('') : `<li class="empty">${K.empty}</li>`;
  });
  return () => { off(); bar._off(); };
}
