import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { get, onValue, push, set, update, serverTimestamp } from 'firebase/database';
import { Check, Delete, Undo2 } from 'lucide-react';
import { S } from '../firebase';
import { parseDoc, type Para, type Target, type KeyItem } from '../lib/text';
import {
  emptyAns, encodeAns, decodeAns, fixDone, cleanName, badNameChar, END_STEP,
  type Ans, type RespDoc, type FixAns,
} from '../lib/answers';
import { FixDoc, type FixMode } from './FixDoc';
import { heatLevel, type Summary } from '../lib/stats';
import { TopBar, Stopwatch, StatusBand, useConfirm, useConnected, type SW } from '../ui/common';
import { TextView } from '../ui/TextView';
import { FitBox } from '../ui/FitBox';
import { answerParts, targetParts, onlySentences } from '../ui/Answer';

const { r, hold, ensureAnon } = S;
type Control = { stage: number; reveal: boolean; ansTopic?: boolean; ansFix?: boolean; showRevised?: boolean; status: 'open' | 'closed'; sw?: SW };
type Meta = { title: string; owner: string };
type Phase = 'code' | 'name' | 'loading' | 'work';
type Send = 'idle' | 'pending' | 'sent' | 'error';
type Session = { code: string; rid: string; name: string };

const SKEY = 'dasi:s3';
const akey = (c: string, rid: string) => `dasi:a3:${c}:${rid}`;
const ls = {
  get<T>(k: string): T | null { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } },
  set(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장 공간 없음 */ } },
  del(k: string) { try { localStorage.removeItem(k); } catch { /* 무시 */ } },
};
const STEP_NAMES = ['주제 찾기', '벗어난 문장 찾기', '고쳐 쓰기'];
const AUTOSAVE_MS = 900;

export default function Student() {
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const { ask, ui: confirmUi } = useConfirm();

  const [phase, setPhase] = useState<Phase>('loading');
  const [code, setCode] = useState('');
  const [sess, setSess] = useState<Session | null>(null);
  const [uid, setUid] = useState('');
  const [nameIn, setNameIn] = useState('');
  const [msg, setMsg] = useState('');
  const [meta, setMeta] = useState<Meta | null>(null);
  const [doc, setDoc] = useState('');
  const [control, setControl] = useState<Control | null>(null);
  const [ans, setAnsState] = useState<Ans>(emptyAns());
  const [send, setSend] = useState<Send>('idle');
  const [summary, setSummary] = useState<Summary | null>(null);
  const [keyTopic, setKeyTopic] = useState<number | null>(null);
  const [targets, setTargets] = useState<Target[] | null>(null);
  const [keyA, setKeyA] = useState<KeyItem[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [fixMode, setFixMode] = useState<FixMode>(null);
  const [history, setHistory] = useState<Record<string, FixAns>[]>([]);
  const [endPick, setEndView] = useState<'mine' | 'class' | 'ans' | null>(null);
  const sendSeq = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const online = useConnected(phase === 'work', S.db);

  const paras: Para[] = useMemo(() => parseDoc(doc), [doc]);

  // ── 저장/전송: 누르는 즉시 기기에 저장, 1초 안에 자동 전송(‘다음’·‘다 했어요’는 바로 전송) ──
  const pushAns = useCallback((s: Session, u: string, a: Ans) => {
    clearTimeout(timer.current);
    ls.set(akey(s.code, s.rid), { ans: a, dirty: true });
    setSend('pending');
    const seq = ++sendSeq.current;
    set(r(`rooms/${s.code}/resp/${s.rid}`), { ...encodeAns(a, u, s.name), updatedAt: serverTimestamp() })
      .then(() => {
        if (seq !== sendSeq.current) return; // 그 사이 더 새 답이 나감
        const cur = ls.get<{ ans: Ans }>(akey(s.code, s.rid));
        ls.set(akey(s.code, s.rid), { ans: cur?.ans || a, dirty: false });
        setSend('sent');
      })
      .catch(() => { if (seq === sendSeq.current) setSend('error'); });
  }, []);
  const setAns = (a: Ans, mode: 'auto' | 'now' = 'auto') => {
    setAnsState(a);
    if (!sess) return;
    ls.set(akey(sess.code, sess.rid), { ans: a, dirty: true });
    if (mode === 'now') { pushAns(sess, uid, a); return; }
    setSend('pending');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => pushAns(sess, uid, a), AUTOSAVE_MS);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  const enterRoom = useCallback(async (c: string, u: string, rid: string) => {
    const [docSnap, respSnap] = await Promise.all([get(r(`rooms/${c}/doc`)), get(r(`rooms/${c}/resp/${rid}`))]);
    const server = respSnap.val() as RespDoc | null;
    const s: Session = { code: c, rid, name: server?.name || '' };
    setDoc(docSnap.val() || '');
    const local = ls.get<{ ans: Ans; dirty?: boolean }>(akey(c, rid));
    const a: Ans = local?.ans ? { ...emptyAns(), ...local.ans, step: Math.min(END_STEP, local.ans.step) } : decodeAns(server);
    setSess(s); setCode(c); setAnsState(a);
    ls.set(SKEY, s);
    setPhase('work');
    if (local?.dirty) pushAns(s, u, a); // 지난번에 못 보낸 답이 있으면 다시 보냄
    else setSend(server ? 'sent' : 'idle');
  }, [pushAns]);

  const openRoom = useCallback(async (c: string, auto = false) => {
    setBusy(true); setMsg('');
    const rel = hold();
    try {
      const u = await ensureAnon();
      setUid(u.uid);
      const [m, ctl] = await Promise.all([get(r(`rooms/${c}/meta`)), get(r(`rooms/${c}/control`))]);
      if (!m.exists()) {
        ls.del(SKEY);
        setMsg(auto ? '지난 수업방이 없어졌어요. 새 방 코드를 눌러 주세요.' : '그런 방이 없어요. 방 코드를 다시 확인해 주세요.');
        setPhase('code'); return;
      }
      setMeta(m.val()); setControl(ctl.val());
      const who = await get(r(`rooms/${c}/who/${u.uid}`));
      if (who.exists()) { await enterRoom(c, u.uid, String(who.val())); return; }
      const saved = ls.get<Session>(SKEY);
      if (saved?.code === c) { ls.del(akey(c, saved.rid)); ls.del(SKEY); }
      if (ctl.val()?.status !== 'open') { setMsg('이 수업은 끝났어요. 선생님께 여쭈어 보세요.'); setPhase('code'); return; }
      setCode(c);
      setPhase('name');
    } catch {
      setMsg('인터넷이 잠깐 끊겼어요. 와이파이를 확인하고 다시 눌러 주세요.');
      setPhase('code');
    } finally { rel(); setBusy(false); }
  }, [enterRoom]);

  useEffect(() => {
    const c = sp.get('c');
    const saved = ls.get<Session>(SKEY);
    if (saved?.code && (!c || c === saved.code)) { void openRoom(saved.code, true); return; }
    if (c && /^\d{6}$/.test(c)) { setCode(c); void openRoom(c); return; }
    setPhase('code');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 활동 화면: 진행 상태 + 내 입장 기록만 구독
  useEffect(() => {
    if (phase !== 'work' || !sess || !uid) return;
    const rel = hold();
    const offs = [
      onValue(r(`rooms/${sess.code}/control`), (s) => { if (s.exists()) setControl(s.val()); }),
      onValue(r(`rooms/${sess.code}/who/${uid}`), (s) => {
        if (s.val() !== sess.rid) {
          clearTimeout(timer.current);
          ls.del(akey(sess.code, sess.rid)); ls.del(SKEY);
          setSess(null); setAnsState(emptyAns()); setSend('idle'); setNameIn('');
          setMsg('선생님이 초기화했어요. 이름을 다시 넣어 주세요.');
          setPhase('name');
        }
      }, () => 0),
    ];
    return () => { offs.forEach((f) => f()); rel(); };
  }, [phase, sess, uid]);

  // 정답·고칠 곳은 선생님이 알려 줄 때만 읽는다
  const room = sess?.code;
  useEffect(() => {
    if (!room || !control?.ansTopic) { setKeyTopic(null); return; }
    get(r(`rooms/${room}/keyTopic`)).then((s) => setKeyTopic(Number(s.val()) || null)).catch(() => 0);
  }, [room, control?.ansTopic]);
  useEffect(() => {
    if (!room || !control?.ansFix) { setTargets(null); return; }
    get(r(`rooms/${room}/keyT`)).then((s) => { try { setTargets(onlySentences(JSON.parse(s.val() || '[]'))); } catch { setTargets([]); } }).catch(() => 0);
  }, [room, control?.ansFix]);
  const atEnd = phase === 'work' && ans.step >= END_STEP;
  useEffect(() => {
    if (!room || !control?.showRevised || !atEnd) { setKeyA(null); return; }
    get(r(`rooms/${room}/keyA`)).then((s) => { try { setKeyA(JSON.parse(s.val() || '[]')); } catch { setKeyA([]); } }).catch(() => 0);
  }, [room, control?.showRevised, atEnd]);
  const showClass = atEnd && !!control?.reveal;
  useEffect(() => {
    if (!showClass || !room) { setSummary(null); return; }
    const rel = hold();
    const off = onValue(r(`rooms/${room}/summary`), (s) => {
      try { setSummary(s.exists() ? JSON.parse(s.val()) : null); } catch { setSummary(null); }
    }, () => setSummary(null));
    return () => { off(); rel(); };
  }, [showClass, room]);

  async function joinWithName() {
    const name = cleanName(nameIn);
    if (!name) { setMsg('이름을 써 주세요.'); return; }
    if (badNameChar(name)) { setMsg('이름에는 . # $ [ ] / 를 쓸 수 없어요.'); return; }
    if (!(await ask(<><b>{name}</b> 맞아요?</>, '네, 맞아요'))) return;
    setBusy(true); setMsg('');
    const rel = hold();
    try {
      const u = await ensureAnon();
      const rid = push(r(`rooms/${code}/resp`)).key!;
      await update(r(`rooms/${code}`), {
        [`names/${name}`]: rid, [`who/${u.uid}`]: rid,
        [`resp/${rid}`]: { ...encodeAns(emptyAns(), u.uid, name), updatedAt: serverTimestamp() },
      });
      await enterRoom(code, u.uid, rid);
    } catch {
      setMsg('이미 들어온 이름이에요. 선생님께 말해 주세요.');
    } finally { rel(); setBusy(false); }
  }

  // ── 단계 이동 ──
  const stage = control?.stage || 1;
  const tlist = targets || [];
  const onFix = (f: Record<string, FixAns>) => { setHistory((h) => [...h.slice(-30), ans.fix]); setAns({ ...ans, fix: f }); };
  const undoFix = () => { const prev = history[history.length - 1]; if (!prev) return; setHistory((h) => h.slice(0, -1)); setFixMode(null); setAns({ ...ans, fix: prev }); };
  type Btn = { label: string; ok: boolean; why?: string; act?: () => void };
  function bottom(): Btn {
    const k = ans.step;
    if (k === 1 && !ans.topic) return { label: '다음', ok: false, why: '문장을 하나 골라 주세요.' };
    if (k === 3) {
      if (!targets) return { label: '다 했어요', ok: false, why: '선생님이 고칠 곳을 알려 주시면 시작해요.' };
      const left = tlist.filter((t) => !fixDone(t, ans.fix[t.id])).length;
      if (left) return { label: '다 했어요', ok: false, why: `빨간 곳을 눌러 고쳐요. 남은 곳 ${left}개` };
      return { label: '다 했어요', ok: true, act: () => { setFixMode(null); setAns({ ...ans, sub: 3, step: END_STEP }, 'now'); } };
    }
    if (stage >= k + 1) return { label: '다음', ok: true, act: () => setAns({ ...ans, sub: Math.max(ans.sub, k), step: k + 1 }, 'now') };
    if (ans.sub < k) return { label: '다 했어요', ok: true, act: () => setAns({ ...ans, sub: k }, 'now') };
    return { label: '보냈어요', ok: false, why: '선생님이 열어 주시면 다음으로 넘어가요.' };
  }
  async function goBack() {
    if (phase === 'name') { setPhase('code'); setMsg(''); return; }
    if (phase !== 'work') { nav('/'); return; }
    if (await ask('수업방에서 나갈까요? 내 답은 남아 있어서, 다시 들어오면 이어서 할 수 있어요.', '나가기')) {
      ls.del(SKEY); setPhase('code'); setCode(''); setSess(null);
    }
  }
  // ── 화면 ──
  if (phase === 'loading') return <div className="page"><TopBar title="다시쓰담!" onBack={() => nav('/')} /><p className="pad big-text">수업방에 들어가는 중이에요…</p></div>;

  if (phase === 'code') {
    const press = (d: string) => { setMsg(''); setCode((c) => (d === 'del' ? c.slice(0, -1) : (c + d).slice(0, 6))); };
    return (
      <div className="page">
        <TopBar title="방 코드" onBack={() => nav('/')} onReset={() => { setCode(''); setMsg(''); }} resetLabel="지우기" />
        <main className="center-col">
          <p className="instruction">선생님 화면의 방 코드 6자리를 눌러요.</p>
          <div className="code-boxes" aria-label={`입력한 방 코드 ${code.split('').join(' ')}`}>
            {Array.from({ length: 6 }, (_, i) => <span key={i} className={`code-box ${code[i] ? 'filled' : ''}`}>{code[i] || ''}</span>)}
          </div>
          <div className="keypad">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0'].map((d) => (
              <button key={d} className="btn key" onClick={() => press(d)} aria-label={d === 'del' ? '한 칸 지우기' : d}>
                {d === 'del' ? <Delete size={26} aria-hidden="true" /> : d}
              </button>
            ))}
            <button className="btn key primary" disabled={code.length !== 6 || busy} onClick={() => openRoom(code)}>{busy ? '…' : '들어가기'}</button>
          </div>
        </main>
        {msg && <StatusBand tone="warn">{msg}</StatusBand>}
        {confirmUi}
      </div>
    );
  }

  if (phase === 'name') {
    return (
      <div className="page">
        <TopBar title={meta?.title || '이름 쓰기'} onBack={goBack} onReset={() => { setNameIn(''); setMsg(''); }} resetLabel="지우기" />
        <main className="center-col">
          <p className="instruction">내 이름을 써요.</p>
          <form onSubmit={(e) => { e.preventDefault(); void joinWithName(); }}>
            <input className="name-input" value={nameIn} maxLength={10} autoFocus autoComplete="off" aria-label="내 이름 (최대 10자)"
              onChange={(e) => { setMsg(''); setNameIn(e.target.value); }} placeholder="이름" />
            <div className="muted small">{cleanName(nameIn).length}/10</div>
            <button className="btn primary big full" disabled={busy || !cleanName(nameIn)} type="submit">들어가기</button>
          </form>
        </main>
        {msg && <StatusBand tone="warn">{msg}</StatusBand>}
        {confirmUi}
      </div>
    );
  }

  // phase === 'work'
  const btn = bottom();
  const view = endPick === 'ans' && keyA ? 'ans' : endPick === 'class' && showClass && summary ? 'class' : endPick === 'mine' ? 'mine' : keyA ? 'ans' : showClass && summary && summary.n > 0 ? 'class' : 'mine';
  const endView = view;
  const closed = control?.status === 'closed';
  const showTopicAns = !!keyTopic && ans.sub >= 1;
  const tp = targets && ans.sub >= 2 ? targetParts(targets) : null;
  const instruction = ans.step === 1 ? '주제가 가장 잘 드러난 문장을 하나 골라요.'
    : ans.step === 2 ? '이 문장은 글의 주제와 이어질까?'
      : ans.step === 3 ? (!targets ? '선생님이 고칠 곳을 알려 주실 거예요.' : tlist.length ? '빨간 곳을 눌러 고쳐 써요.' : '고칠 곳이 없어요.')
        : view === 'ans' ? '선생님이 생각한 고쳐쓰기예요. (파란색)' : view === 'class' ? '우리 반은 이렇게 생각했어요.' : '잘했어요! 선생님 화면을 함께 봐요.';
  const band = !online ? <StatusBand tone="warn">인터넷이 잠깐 끊겼어요. 누른 내용은 저장해 두었다가 자동으로 보낼게요.</StatusBand>
    : closed ? <StatusBand tone="info">선생님이 수업을 닫았어요. 내 답은 이 기기에 남아 있어요.</StatusBand>
      : send === 'error' ? <StatusBand tone="bad">답을 보내지 못했어요. 선생님께 말해 주세요.</StatusBand>
        : send === 'pending' ? <StatusBand tone="warn">보내는 중…</StatusBand>
          : send === 'sent' ? <StatusBand tone="ok"><Check size={16} aria-hidden="true" /> 선생님께 보냈어요</StatusBand> : null;
  const fitKey = `${doc.length}|${ans.step}|${showTopicAns}|${!!tp}|${ans.step === 3 ? JSON.stringify(ans.fix).length : 0}|${fixMode?.k === 'move'}|${!!targets}`;

  return (
    <div className="page student app-h">
      <TopBar
        title={sess?.name}
        noBack
        right={<>
          {(control?.sw?.running || (control?.sw?.acc || 0) > 0) && <Stopwatch sw={control?.sw} />}
          {ans.step === 3 && <button className="btn icon-btn undo-btn" disabled={!history.length} onClick={undoFix} aria-label="고치기 취소"><Undo2 size={20} aria-hidden="true" /> 고치기 취소</button>}
        </>}
      />
      <div className="step-head">
        <ol className="step-dots" aria-label="활동 단계">
          {STEP_NAMES.map((s, i) => {
            const n = i + 1;
            const st = ans.step === n ? 'cur' : ans.step > n ? 'past' : stage < n ? 'locked' : '';
            return (
              <li key={s} className={`dot ${st}`} aria-current={ans.step === n ? 'step' : undefined}>
                <span className="dot-n">{ans.step > n ? <Check size={16} aria-hidden="true" /> : n}</span>
                <span className="dot-label">{s}</span>
              </li>
            );
          })}
        </ol>
        <p className="instruction" aria-live="polite">{instruction}</p>
      </div>

      <main className="work fit-area">
        {ans.step === 1 && (
          <FitBox min={17} max={30} fitKey={fitKey}>
            <TextView paras={paras}
              stateOf={(sid) => (ans.topic === sid ? 'topic' : showTopicAns && keyTopic === sid ? 'ans-topic' : '')}
              after={(sid) => (showTopicAns && keyTopic === sid ? <span className="ans-tag">중심 문장</span> : null)}
              onPick={(sid) => setAns({ ...ans, topic: ans.topic === sid ? null : sid })} />
          </FitBox>
        )}

        {ans.step === 2 && (
          <FitBox min={17} max={30} fitKey={fitKey}>
            <TextView paras={paras}
              stateOf={(sid) => (ans.flags.includes(sid) ? 'flag' : tp?.isTarget(sid) ? 'ans-target' : '')}
              onPick={(sid) => setAns({ ...ans, flags: ans.flags.includes(sid) ? ans.flags.filter((x) => x !== sid) : [...ans.flags, sid] })} />
          </FitBox>
        )}

        {ans.step === 3 && targets && (
          <FitBox min={17} max={30} fitKey={fitKey}>
            <FixDoc paras={paras} targets={tlist} fix={ans.fix} onChange={onFix} mode={fixMode} setMode={setFixMode} />
          </FitBox>
        )}

        {ans.step >= END_STEP && (
          <>
            <div className="end-tabs seg-group" role="tablist" aria-label="보기">
              <button role="tab" aria-selected={endView === 'mine'} className={`seg ${endView === 'mine' ? 'cur' : ''}`} onClick={() => setEndView('mine')}>내 답</button>
              {showClass && summary && summary.n > 0 && <button role="tab" aria-selected={endView === 'class'} className={`seg ${endView === 'class' ? 'cur' : ''}`} onClick={() => setEndView('class')}>우리 반 결과</button>}
              {keyA && <button role="tab" aria-selected={endView === 'ans'} className={`seg ${endView === 'ans' ? 'cur' : ''}`} onClick={() => setEndView('ans')}>선생님 정답</button>}
            </div>
            {view === 'mine' && (
              <p className="end-line">주제 문장 <b>{ans.topic ? `${ans.topic}번` : '없음'}</b> · 벗어난 문장 <b>{ans.flags.length ? ans.flags.slice().sort((a, b) => a - b).map((x) => `${x}번`).join(', ') : '없음'}</b></p>
            )}
            <FitBox min={13} max={28} fitKey={`end|${view}|${doc.length}|${!!keyA}|${summary?.n}`}>
              {view === 'ans' && keyA ? <AnswerText paras={paras} items={keyA} />
                : view === 'class' && summary ? (
                  <TextView paras={paras}
                    stateOf={(sid) => (ans.flags.includes(sid) ? 'flag' : '')}
                    level={(sid) => heatLevel(summary.f[sid], summary.n)}
                    badge={(sid) => `${Math.round(((summary.f[sid] || 0) / summary.n) * 100)}%`} />
                ) : targets ? (
                  <FixDoc paras={paras} targets={tlist} fix={ans.fix} onChange={() => 0} mode={null} setMode={() => 0} readOnly />
                ) : <TextView paras={paras} stateOf={(sid) => (ans.flags.includes(sid) ? 'flag' : ans.topic === sid ? 'topic' : '')} />}
            </FitBox>
          </>
        )}
      </main>

      <footer className="bottom">
        {band}
        {ans.step < END_STEP && (
          <div className="bottom-bar">
            {btn.why && <span className="gate">{btn.why}</span>}
            <button className="btn primary big" disabled={!btn.ok} onClick={btn.act} aria-label={btn.label}>
              {btn.label === '보냈어요' && <Check size={20} aria-hidden="true" />}{btn.label}
            </button>
          </div>
        )}
      </footer>
      {confirmUi}
    </div>
  );
}

export function AnswerText({ paras, items }: { paras: Para[]; items: KeyItem[] }) {
  const ap = answerParts(items, paras);
  return <TextView paras={paras} struck={ap.struck} stateOf={(sid) => (ap.isTarget(sid) ? 'ans-target' : '')} after={ap.after} atStart={ap.atStart} />;
}
