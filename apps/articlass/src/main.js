import { auth, configOk, onAuthStateChanged, once, listen, onConn, activeSubs } from './fb.js';
import { $, el, html, raw, toast, ICON } from './ui.js';

// ---------- 상태 ----------
export const S = {
  user: null, mode: null, // 't' 교사, 's' 학생
  code: null, teacher: null, meta: null,
  sid: null, me: null, // 학생 정보 {name,email,role}
};
const LS_S = 'articlass.student', LS_JOIN = 'articlass.join';
export const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  sget(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } },
  sset(k, v) { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
export const LS = { S: LS_S, JOIN: LS_JOIN };

// 아주 작은 이벤트 버스 (역할 변경 등)
const bus = {};
export const on = (n, f) => { (bus[n] ||= new Set()).add(f); return () => bus[n].delete(f); };
export const emit = (n, v) => bus[n]?.forEach((f) => f(v));

// ---------- 주소(QR)에서 반 코드 읽기 ----------
(() => {
  const u = new URL(location.href);
  const c = (u.searchParams.get('c') || '').toUpperCase();
  if (/^[A-Z0-9]{6}$/.test(c)) {
    store.set(LS_JOIN, c);
    u.searchParams.delete('c');
    history.replaceState(null, '', u.pathname + u.search + (u.hash || ''));
  }
})();
export const joinCode = () => store.get(LS_JOIN);

// ---------- 화면 이동 ----------
const routes = [
  ['start', 'any', () => import('./views/start.js').then((m) => m.start)],
  ['join', 'any', () => import('./views/start.js').then((m) => m.join)],
  ['t/setup', 't0', () => import('./views/teacher.js').then((m) => m.setup)],
  ['t/students', 't', () => import('./views/teacher.js').then((m) => m.students)],
  ['t/settings', 't', () => import('./views/teacher.js').then((m) => m.settings)],
  ['t/onair', 't', () => import('./views/onair.js').then((m) => m.onair)],
  ['t/print', 't', () => import('./views/print.js').then((m) => m.print)],
  ['board', 'ts', () => import('./views/board.js').then((m) => m.board)],
  ['a/:d/:id', 'ts', () => import('./views/article.js').then((m) => m.article)],
  ['write', 's', () => import('./views/write.js').then((m) => m.write)],
  ['edit/:d/:id', 't', () => import('./views/write.js').then((m) => m.edit)],
  ['my/:kind', 's', () => import('./views/my.js').then((m) => m.my)],
];
export const go = (path, replace = false) => {
  const h = '#/' + path;
  if (location.hash === h) return render();
  replace ? location.replace(h) : (location.hash = h);
};
export const home = () => (S.mode === 't' ? (S.teacher ? 't/students' : 't/setup')
  : S.mode === 's' && S.sid ? 'board' : (joinCode() || store.get(LS_S)?.code) ? 'join' : 'start');

let cleanup = null, renderSeq = 0;
async function render() {
  const seq = ++renderSeq;
  const path = location.hash.replace(/^#\/?/, '');
  if (!path) return go(home(), true);
  let hit = null, params = {};
  for (const [pat, need, load] of routes) {
    const a = pat.split('/'), b = path.split('?')[0].split('/');
    if (a.length !== b.length) continue;
    const p = {};
    if (a.every((x, i) => (x[0] === ':' ? ((p[x.slice(1)] = decodeURIComponent(b[i])), true) : x === b[i]))) { hit = { need, load }; params = p; break; }
  }
  if (!hit) return go(home(), true);
  const ok = hit.need === 'any' || (hit.need === 't0' && S.mode === 't') || (hit.need === 't' && S.mode === 't' && S.teacher)
    || (hit.need === 's' && S.mode === 's' && S.sid) || (hit.need === 'ts' && ((S.mode === 't' && S.teacher) || (S.mode === 's' && S.sid)));
  if (!ok) return go(home() === path ? 'start' : home(), true);
  const view = await hit.load();
  if (seq !== renderSeq) return;
  if (cleanup) { try { cleanup(); } catch (e) { console.warn(e); } cleanup = null; }
  document.querySelectorAll('.modal-back,.drawer-wrap').forEach((m) => m.remove());
  const root = $('#app');
  root.innerHTML = '';
  root.className = 'route-' + path.split('/')[0];
  window.scrollTo(0, 0);
  cleanup = (await view(root, params)) || null;
}
window.addEventListener('hashchange', render);

// ---------- 공통 윗줄(뒤로/메뉴/QR) ----------
export function topbar({ back, title = '' } = {}) {
  const t = S.mode === 't';
  const cur = location.hash.replace(/^#\/?/, '');
  const tabs = t && S.teacher ? [['board', '뉴스홈'], ['t/students', '기자단 관리'], ['t/print', 'PDF 모음집'], ['t/settings', '설정']]
    : S.mode === 's' && S.sid ? [['board', '뉴스홈'], ['my/articles', '내가 쓴 기사'], ['my/comments', '내 댓글'], ['my/likes', '좋아요한 기사']] : [];
  const isOn = (p) => (p === 'board' ? /^(board|a\/|write|edit\/)/.test(cur) : cur.startsWith(p));
  const bar = el(html`<header class="topbar">
    <div class="gnb">
      <div class="tb-left">
        ${raw(S.mode === 's' && S.sid ? `<button class="tb-btn icon" data-act="drawer" aria-label="메뉴 열기">${ICON.menu}</button>` : '')}
        ${raw(back ? `<button class="tb-btn back" data-act="back" aria-label="뒤로 가기">${ICON.back}<span>뒤로</span></button>` : '')}
      </div>
      ${raw(S.meta ? `<a class="logo" href="#/${tabs.length ? 'board' : 'start'}"><b>${esc2(S.meta.className)}</b><span>뉴스</span></a>` : '<span class="logo"><b>우리반</b><span>뉴스</span></span>')}
      ${title ? raw(`<span class="tb-title">${esc2(title)}</span>`) : ''}
      <div class="tb-right">
        ${raw(t ? `<button class="tb-btn" data-act="qr" title="학생 입장 QR">${ICON.qr}<span>QR</span></button>
          <button class="tb-btn hide-s" data-act="sw" title="스톱워치">${ICON.timer}</button>` : '')}
        ${raw(S.mode === 's' && S.me ? `<span class="tb-chip ${S.me.role === 'reporter' ? 'rep' : ''}" data-role-chip>${esc2(S.me.name)} · ${S.me.role === 'reporter' ? '기자' : '일반'}</span>` : '')}
      </div>
    </div>
    ${raw(tabs.length ? `<nav class="lnb" aria-label="메뉴">${tabs.map(([p, n]) => `<a href="#/${p}" class="${isOn(p) ? 'on' : ''}">${n}</a>`).join('')}</nav>` : '')}
  </header>`);
  bar.addEventListener('click', async (e) => {
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (a === 'back') go(typeof back === 'function' ? back() : back);
    if (a === 'qr') (await import('./views/qr.js')).showQR();
    if (a === 'sw') (await import('./views/stopwatch.js')).toggleStopwatch();
    if (a === 'drawer') (await import('./views/drawer.js')).openDrawer();
  });
  const off = on('me', () => {
    const c = $('[data-role-chip]', bar);
    if (c && S.me) { c.textContent = `${S.me.name} · ${S.me.role === 'reporter' ? '기자' : '일반'}`; c.classList.toggle('rep', S.me.role === 'reporter'); }
  });
  bar._off = off;
  return bar;
}
function esc2(s) { return String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`); }

// ---------- 학생: 내 정보 실시간 ----------
let meOff = null;
export function watchMe() {
  meOff && meOff();
  meOff = listen(`classes/${S.code}/students/${S.sid}`, (v) => {
    if (!v) return kicked();
    const before = S.me?.role;
    S.me = v;
    emit('me', v);
    if (before && before !== v.role) toast(v.role === 'reporter' ? '📰 기자가 되었어요! 이제 기사를 쓸 수 있어요.' : '기자 역할이 끝났어요. 지금은 일반 독자예요.');
  }, () => kicked());
}
function kicked() {
  meOff && meOff(); meOff = null;
  S.sid = null; S.me = null;
  const saved = store.get(LS_S);
  if (saved) store.set(LS_JOIN, saved.code);
  store.set(LS_S, { ...(saved || {}), sid: null });
  toast('우리 반 명단에서 내 이름이 없어졌어요. 다시 들어와 주세요.');
  go('join', true);
}
export function stopMe() { meOff && meOff(); meOff = null; }

// ---------- 로그인 상태가 정리될 때까지 기다리기 ----------
let processed;
const waiters = new Set();
function settle(u) { processed = u ? u.uid : null; waiters.forEach((f) => f()); }
export function authSettled() {
  return new Promise((res) => {
    const f = () => { if (processed === (auth.currentUser ? auth.currentUser.uid : null)) { waiters.delete(f); res(); } };
    waiters.add(f); f();
  });
}

// ---------- 처음 시작 ----------
export async function resolveStudent(code) {
  const m = await once(`classes/${code}/members/${S.user.uid}`).catch(() => null);
  if (!m) return false;
  const me = await once(`classes/${code}/students/${m.sid}`).catch(() => null);
  if (!me) return false;
  S.code = code; S.sid = m.sid; S.me = me;
  S.meta = await once(`classes/${code}/meta`).catch(() => null);
  store.set(LS_S, { code, sid: m.sid, name: me.name });
  watchMe();
  return true;
}
export async function resolveUser(user) {
  S.user = user; S.mode = null; S.teacher = null; S.sid = null; S.me = null; S.code = null; S.meta = null;
  stopMe();
  if (!user) return;
  if (!user.isAnonymous) {
    S.mode = 't';
    const t = await once(`teachers/${user.uid}`).catch(() => null);
    if (t) { S.teacher = t; S.code = t.code; S.meta = { className: t.className, nick: t.nick }; }
    return;
  }
  S.mode = 's';
  const saved = store.get(LS_S);
  const jc = joinCode();
  const code = jc || saved?.code;
  if (code && (await resolveStudent(code))) { if (jc === code) store.set(LS_JOIN, null); }
}

function connBanner() {
  const b = el('<div id="conn" hidden>📡 인터넷 연결이 끊겼어요. 다시 연결하는 중이에요…</div>');
  document.body.append(b);
  let t;
  onConn((c) => {
    clearTimeout(t);
    if (c) b.hidden = true;
    else t = setTimeout(() => { b.hidden = !(activeSubs() > 0 && !document.hidden); }, 2500);
  });
}

if (!configOk) {
  $('#app').innerHTML = '<div class="fatal"><h2>설정이 필요해요</h2><p><code>public/firebase-config.js</code> 파일의 <b>apiKey</b> 칸에 Firebase 웹 API 키 전체를 붙여 넣은 뒤 다시 배포해 주세요.</p></div>';
} else {
  connBanner();
  let first = true;
  onAuthStateChanged(auth, async (u) => {
    if (!first && u?.uid === S.user?.uid) { settle(u); return; }
    await resolveUser(u);
    settle(u);
    if (first) { first = false; $('#boot')?.remove(); render(); }
    else if (!S.holdRoute) go(home(), true);
  });
}
