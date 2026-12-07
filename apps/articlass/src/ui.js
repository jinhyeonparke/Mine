// 작은 화면 도우미들
export const $ = (sel, el = document) => el.querySelector(sel);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function html(strings, ...vals) {
  return strings.reduce((a, s, i) => a + s + (i < vals.length ? (vals[i] && vals[i].__raw !== undefined ? vals[i].__raw : esc(vals[i])) : ''), '');
}
export const raw = (s) => ({ __raw: String(s) });
export function el(markup) {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  return t.content.firstElementChild;
}

let toastTimer;
export function toast(msg, kind = '') {
  let t = $('#toast');
  if (!t) { t = el('<div id="toast" role="status" aria-live="polite"></div>'); document.body.append(t); }
  t.textContent = msg; t.className = 'show ' + kind;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.className = ''), 2600);
}

export function modal(inner, { wide = false, onClose } = {}) {
  const m = el(`<div class="modal-back"><div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true"><button class="modal-x" aria-label="닫기">✕</button><div class="modal-body"></div></div></div>`);
  const body = $('.modal-body', m);
  if (typeof inner === 'string') body.innerHTML = inner; else body.append(inner);
  const close = () => { m.remove(); document.removeEventListener('keydown', key); onClose && onClose(); };
  const key = (e) => { if (e.key === 'Escape') close(); };
  m.addEventListener('click', (e) => { if (e.target === m) close(); });
  $('.modal-x', m).onclick = close;
  document.addEventListener('keydown', key);
  document.body.append(m);
  return { el: m, body, close };
}

export function ask(title, msg, { ok = '확인', cancel = '취소', danger = false } = {}) {
  return new Promise((res) => {
    const m = modal(html`<h3 class="m-title">${title}</h3><p class="m-msg">${raw(esc(msg).replace(/\n/g, '<br>'))}</p>
      <div class="m-actions"><button class="btn ghost" data-a="no">${cancel}</button><button class="btn ${danger ? 'danger' : 'primary'}" data-a="yes">${ok}</button></div>`,
    { onClose: () => res(false) });
    m.body.addEventListener('click', (e) => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (!a) return;
      m.el.remove(); res(a === 'yes');
    });
    $('[data-a=yes]', m.body).focus();
  });
}

const W = ['일', '월', '화', '수', '목', '금', '토'];
export function longDate(d) { // '2026-11-14' → 2026년 11월 14일 토요일
  const [y, m, dd] = d.split('-').map(Number);
  const w = W[new Date(Date.UTC(y, m - 1, dd)).getUTCDay()];
  return `${y}년 ${m}월 ${dd}일 ${w}요일`;
}
export const dotDate = (d) => d.replaceAll('-', '.');
const tf = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hour12: false });
const dtf = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
export const hhmm = (t) => (t ? tf.format(new Date(t)) : '');
export const mdhm = (t) => (t ? dtf.format(new Date(t)) : '');
export function addDays(d, n) {
  const [y, m, dd] = d.split('-').map(Number);
  const x = new Date(Date.UTC(y, m - 1, dd + n));
  return x.toISOString().slice(0, 10);
}
export const count = (o) => (o ? Object.keys(o).length : 0);
export const errMsg = (e) => {
  const c = e?.code || e?.message || '';
  if (/PERMISSION|permission/.test(c)) return '권한이 없어요. 선생님께 물어보세요.';
  if (/network|offline|unavailable/i.test(c)) return '인터넷 연결을 확인해 주세요.';
  return '잠시 후 다시 해 보세요. (' + c + ')';
};

// ---------- 아이콘 (이모지 대신 선 아이콘) ----------
const sv = (d, extra = '') => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"${extra}>${d}</svg>`;
export const ICON = {
  menu: sv('<path d="M4 6h16M4 12h16M4 18h16"/>'),
  back: sv('<path d="M15 5l-7 7 7 7"/>'),
  qr: sv('<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 18v2"/>'),
  timer: sv('<circle cx="12" cy="13" r="7"/><path d="M12 13V9.5M10 3h4"/>'),
  cmt: sv('<path d="M20 15a2 2 0 0 1-2 2H8l-4 3V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2z"/>'),
  heart: sv('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>'),
  heartFill: sv('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill="currentColor"/>'),
  eye: sv('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  pen: sv('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'),
  cal: sv('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>'),
  info: sv('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'),
  print: sv('<path d="M7 9V4h10v5"/><rect x="4" y="9" width="16" height="8" rx="2"/><path d="M7 14h10v6H7z"/>'),
  font: sv('<path d="M4 19l5-14 5 14M6 14h6M15 19l3-8 3 8M16 16.5h4"/>'),
  tv: sv('<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M8 3l4 3 4-3"/>'),
};

// ---------- 기사 그림 칸 (사진 대신 글자 타일) ----------
const PAL = [['#e0f2fe', '#0369a1'], ['#ffecef', '#c8264b'], ['#e5f5ec', '#16804d'], ['#fff3df', '#b05c00'], ['#efeaff', '#5a3cc0'], ['#e3f4f6', '#0b7285']];
export function tile(title, id, size = '') {
  let h = 7;
  for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const [bg, fg] = PAL[h % PAL.length];
  const ch = String(title || '뉴').trim().charAt(0) || '뉴';
  return `<div class="tile ${size}" style="--tb:${bg};--tf:${fg}" aria-hidden="true"><span>${esc(ch)}</span><i>NEWS</i></div>`;
}
// 2026.11.14. 오후 7:03
const nf = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: 'numeric', minute: '2-digit', hour12: true });
const df = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' });
export const newsTime = (t) => (t ? `${df.format(new Date(t)).replaceAll('-', '.')}. ${nf.format(new Date(t))}` : '');
export function shortDate(d) {
  const [y, m, dd] = d.split('-').map(Number);
  return `${y}.${String(m).padStart(2, '0')}.${String(dd).padStart(2, '0')}.(${W[new Date(Date.UTC(y, m - 1, dd)).getUTCDay()]})`;
}
