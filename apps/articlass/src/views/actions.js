// 교사용 기사 동작 (삭제/편집/보도) + 점 세 개 메뉴
import { patch, once } from '../fb.js';
import { S, go, store } from '../main.js';
import { el, ask, toast, errMsg } from '../ui.js';

export async function deleteArticle(d, id, art) {
  if (!(await ask('기사 삭제', `“${art?.title || '이 기사'}”를 지울까요?\n댓글·좋아요·조회 기록도 함께 지워져요.`, { ok: '삭제', danger: true }))) return false;
  const c = `classes/${S.code}`;
  try {
    const [likes, comments, day] = await Promise.all([once(`${c}/likes/${d}/${id}`), once(`${c}/comments/${d}/${id}`), once(`${c}/days/${d}`)]);
    const up = { [`days/${d}/${id}`]: null, [`likes/${d}/${id}`]: null, [`views/${d}/${id}`]: null, [`comments/${d}/${id}`]: null };
    if (art?.author) up[`my/${art.author}/a/${id}`] = null;
    Object.keys(likes || {}).forEach((sid) => (up[`my/${sid}/l/${id}`] = null));
    Object.entries(comments || {}).forEach(([cid, v]) => { if (v.by !== '_t') up[`my/${v.by}/c/${cid}`] = null; });
    if (day && Object.keys(day).length === 1 && day[id]) up[`dates/${d}`] = null;
    await patch(c, up);
    toast('기사를 지웠어요.');
    return true;
  } catch (x) { toast(errMsg(x)); return false; }
}

export function startOnAir(queue, idx = 0) {
  store.sset('articlass.onair', { queue, idx });
  go('t/onair');
}

let openMenu = null;
export function closeMenu() { if (openMenu) { openMenu.remove(); openMenu = null; } }
document.addEventListener('click', (e) => { if (openMenu && !e.target.closest('.kebab-menu') && !e.target.closest('[data-kebab]')) closeMenu(); });

export function kebab(btn, d, id, getArt, afterDelete) {
  if (openMenu && openMenu._for === btn) return closeMenu();
  closeMenu();
  const m = el(`<div class="kebab-menu" role="menu">
    <button role="menuitem" data-k="onair">📺 보도</button>
    <button role="menuitem" data-k="edit">✎ 편집</button>
    <button role="menuitem" data-k="del" class="danger">🗑 삭제</button></div>`);
  m._for = btn;
  document.body.append(m);
  const r = btn.getBoundingClientRect();
  const w = 150;
  m.style.top = `${r.bottom + window.scrollY + 4}px`;
  m.style.left = `${Math.max(8, Math.min(window.innerWidth - w - 8, r.right - w + window.scrollX))}px`;
  openMenu = m;
  m.addEventListener('click', async (e) => {
    const k = e.target.closest('[data-k]')?.dataset.k;
    if (!k) return;
    closeMenu();
    if (k === 'onair') startOnAir([{ d, id }]);
    if (k === 'edit') go(`edit/${d}/${id}`);
    if (k === 'del' && (await deleteArticle(d, id, getArt()))) afterDelete && afterDelete();
  });
}
