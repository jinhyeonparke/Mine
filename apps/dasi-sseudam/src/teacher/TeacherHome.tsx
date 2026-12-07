import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, signOut,
} from 'firebase/auth';
import { get, remove, query, orderByChild, limitToFirst } from 'firebase/database';
import { auth, r, withConn, ROOM_TTL, serverNow } from '../firebase';
import { useTeacher } from './useTeacher';
import { TopBar, QrButton, useConfirm, AUTHOR } from '../ui/common';
import { Plus, Trash2, Eraser, LogOut } from 'lucide-react';

type RoomRow = { code: string; title: string; createdAt: number; status?: string; gone?: boolean };

const errMsg = (e: unknown) => {
  const c = (e as { code?: string })?.code || '';
  if (c.includes('invalid-credential') || c.includes('wrong-password') || c.includes('user-not-found')) return '이메일 또는 비밀번호가 맞지 않아요.';
  if (c.includes('email-already-in-use')) return '이미 가입된 이메일이에요. 로그인해 주세요.';
  if (c.includes('weak-password')) return '비밀번호는 6자 이상이어야 해요.';
  if (c.includes('invalid-email')) return '이메일 형식을 확인해 주세요.';
  if (c.includes('network')) return '인터넷 연결을 확인해 주세요.';
  if (c.includes('too-many-requests')) return '시도가 너무 많아요. 잠시 뒤 다시 해 주세요.';
  return '문제가 생겼어요. 다시 시도해 주세요. (' + c + ')';
};

/** 3일 지난 수업 데이터 정리: 내 방 + 공용 인덱스의 가장 오래된 20개 */
export async function cleanupOld(uid: string) {
  const limit = serverNow() - ROOM_TTL;
  const mine = (await get(r(`teachers/${uid}/rooms`))).val() || {};
  const jobs: Promise<unknown>[] = [];
  for (const [code, v] of Object.entries<{ createdAt: number }>(mine)) {
    if (v.createdAt < limit) {
      jobs.push(remove(r(`rooms/${code}`)).catch(() => 0));
      jobs.push(remove(r(`roomIndex/${code}`)).catch(() => 0));
      jobs.push(remove(r(`teachers/${uid}/rooms/${code}`)).catch(() => 0));
    }
  }
  try {
    const idx = (await get(query(r('roomIndex'), orderByChild('createdAt'), limitToFirst(20)))).val() || {};
    for (const [code, v] of Object.entries<{ createdAt: number }>(idx)) {
      if (v.createdAt < limit) {
        jobs.push(remove(r(`rooms/${code}`)).catch(() => 0).then(() => remove(r(`roomIndex/${code}`)).catch(() => 0)));
      }
    }
  } catch { /* 무시 */ }
  await Promise.all(jobs);
}

export async function deleteRoom(uid: string, code: string) {
  await Promise.allSettled([
    remove(r(`rooms/${code}`)), remove(r(`roomIndex/${code}`)), remove(r(`teachers/${uid}/rooms/${code}`)),
  ]);
}

export default function TeacherHome() {
  const nav = useNavigate();
  const user = useTeacher();
  const { ask, ui: confirmUi } = useConfirm();
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [rooms, setRooms] = useState<RoomRow[] | null>(null);

  async function load(uid: string) {
    setRooms(null);
    await withConn(async () => {
      if (!sessionStorage.getItem('dasi:cleaned')) {
        await cleanupOld(uid).catch(() => 0);
        try { sessionStorage.setItem('dasi:cleaned', '1'); } catch { /* 무시 */ }
      }
      const v = (await get(r(`teachers/${uid}/rooms`))).val() || {};
      const list: RoomRow[] = Object.entries<{ title: string; createdAt: number }>(v)
        .map(([code, x]) => ({ code, ...x }))
        .sort((a, b) => b.createdAt - a.createdAt);
      await Promise.all(list.map(async (row) => {
        const s = await get(r(`rooms/${row.code}/control/status`)).catch(() => null);
        if (!s || !s.exists()) row.gone = true; else row.status = s.val();
      }));
      setRooms(list);
    }).catch(() => { setRooms([]); setMsg('목록을 불러오지 못했어요. 인터넷을 확인해 주세요.'); });
  }
  useEffect(() => { if (user) void load(user.uid); }, [user?.uid]);

  async function doAuth(kind: 'in' | 'up' | 'reset') {
    setMsg(''); setBusy(true);
    try {
      if (kind === 'in') await signInWithEmailAndPassword(auth, email.trim(), pw);
      else if (kind === 'up') await createUserWithEmailAndPassword(auth, email.trim(), pw);
      else { await sendPasswordResetEmail(auth, email.trim()); setMsg('비밀번호 재설정 메일을 보냈어요. 메일함을 확인해 주세요.'); }
    } catch (e) { setMsg(errMsg(e)); } finally { setBusy(false); }
  }

  async function del(row: RoomRow) {
    if (!user || !(await ask(`‘${row.title}’(${row.code}) 수업과 학생 답을 모두 지울까요? 되돌릴 수 없어요.`, '지우기'))) return;
    await withConn(() => deleteRoom(user.uid, row.code));
    setRooms((rs) => rs?.filter((x) => x.code !== row.code) || null);
  }
  async function delClosed() {
    if (!user || !rooms) return;
    const targets = rooms.filter((x) => x.status === 'closed' || x.gone);
    if (!targets.length) { setMsg('지울 끝난 수업이 없어요.'); return; }
    if (!(await ask(`끝난 수업 ${targets.length}개와 그 학생 답을 모두 지울까요?`, '모두 지우기'))) return;
    await withConn(() => Promise.all(targets.map((t) => deleteRoom(user.uid, t.code))));
    void load(user.uid);
  }

  if (user === undefined) return <div className="page"><TopBar title="선생님" onBack={() => nav('/')} /><p className="pad">확인 중이에요…</p></div>;

  if (!user) {
    return (
      <div className="page">
        <TopBar title="선생님 로그인" onBack={() => nav('/')} onReset={() => { setEmail(''); setPw(''); setMsg(''); }} resetLabel="지우기" />
        <main className="center-col narrow">
          <p className="muted">{AUTHOR}</p>
          <p>선생님은 <b>이메일과 비밀번호</b>로 들어와요. 처음이면 ‘가입하기’를 눌러요.<br />
            <span className="muted small">학생은 로그인 없이 방 코드와 번호만 눌러요.</span></p>
          <form className="card form" onSubmit={(e) => { e.preventDefault(); void doAuth('in'); }}>
            <label className="field"><span>이메일</span>
              <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
            <label className="field"><span>비밀번호 (6자 이상)</span>
              <input type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} required minLength={6} /></label>
            {msg && <p className="note" role="alert">{msg}</p>}
            <div className="row wrap">
              <button className="btn primary" disabled={busy} type="submit">로그인</button>
              <button className="btn" disabled={busy} type="button" onClick={() => doAuth('up')}>가입하기</button>
              <button className="btn ghost" disabled={busy || !email} type="button" onClick={() => doAuth('reset')}>비밀번호를 잊었어요</button>
            </div>
          </form>
        </main>
      </div>
    );
  }

  return (
    <div className="page">
      <TopBar title="내 수업방" onBack={() => nav('/')}
        right={<button className="btn ghost icon-btn" onClick={() => signOut(auth)} aria-label="로그아웃"><LogOut size={20} aria-hidden="true" /> <span className="hide-sm">로그아웃</span></button>} />
      <main className="pad">
        <div className="row wrap between">
          <p className="muted">{user.email} 선생님 · 수업방은 만든 지 3일이 지나면 자동으로 지워져요.</p>
          <div className="row wrap">
            <button className="btn icon-btn" onClick={delClosed}><Eraser size={18} aria-hidden="true" /> 끝난 수업 모두 지우기</button>
            <button className="btn primary big icon-btn" onClick={() => nav('/t/new')}><Plus size={22} aria-hidden="true" /> 새 수업 만들기</button>
          </div>
        </div>
        {msg && <p className="note" role="status">{msg}</p>}
        {rooms === null ? <p>불러오는 중이에요…</p> : rooms.length === 0 ? (
          <div className="card center"><p className="big-text">아직 수업방이 없어요.</p><p>‘새 수업 만들기’를 눌러 시작해요.</p></div>
        ) : (
          <div className="room-list">
            {rooms.map((row) => (
              <div key={row.code} className="card room-row">
                <div className="grow">
                  <div className="room-title">{row.title}</div>
                  <div className="muted small">
                    코드 <b className="mono">{row.code}</b> · {new Date(row.createdAt).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })} ·{' '}
                    <span className={`state ${row.gone ? 'gone' : row.status}`}>{row.gone ? '지워짐' : row.status === 'open' ? '진행 중' : '닫힘'}</span>
                  </div>
                </div>
                {!row.gone && <QrButton code={row.code} />}
                {!row.gone && <button className="btn primary" onClick={() => nav(`/t/room/${row.code}`)}>수업 열기</button>}
                <button className="btn ghost icon-only" onClick={() => del(row)} aria-label={`${row.title} 지우기`}><Trash2 size={20} aria-hidden="true" /></button>
              </div>
            ))}
          </div>
        )}
      </main>
      {confirmUi}
    </div>
  );
}

