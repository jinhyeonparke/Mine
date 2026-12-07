import { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { get, onValue, serverTimestamp, set, update } from 'firebase/database';
import {
  ArrowLeft, Check, CheckCircle2, Download, Eye, EyeOff, Lock, LockOpen, Minus, MoreHorizontal, Pause, Play,
  Plus, Presentation, QrCode, RotateCcw, Square, Users, X,
} from 'lucide-react';
import { T } from '../firebase';
import { serverNow } from '../firebase';
import { useTeacher } from './useTeacher';
import { QrOverlay, QrImage, joinUrl, Stopwatch, Modal, StatusBand, useConfirm, useConnected, useStored, downloadText, fmtCode, type SW } from '../ui/common';
import { TextView, Bars } from '../ui/TextView';
import { FitBox } from '../ui/FitBox';
import { answerParts, targetParts, onlySentences } from '../ui/Answer';
import { parseDoc, toTargets, posLabel, type KeyItem, type Pos } from '../lib/text';
import { decodeAns, FIXES, fixInfo, END_STEP, type RespDoc } from '../lib/answers';
import { aggregate, summaryOf, ratio, isSplit, heatLevel, respondedFor, rankPositions } from '../lib/stats';

const { r, hold } = T;
type Control = { stage: number; reveal: boolean; ansTopic?: boolean; ansFix?: boolean; showRevised?: boolean; status: 'open' | 'closed'; sw?: SW };
type Meta = { title: string; owner: string; createdAt: number };
const STAGES = ['주제 찾기', '벗어난 문장 찾기', '고쳐 쓰기'];
const SHORT = ['주제', '벗어남', '고쳐 쓴 결과'];

export default function Room() {
  const { code = '' } = useParams();
  const nav = useNavigate();
  const user = useTeacher();
  const { ask, ui: confirmUi } = useConfirm();

  const [meta, setMeta] = useState<Meta | null>(null);
  const [doc, setDoc] = useState('');
  const [keyTopic, setKeyTopic] = useState<number | null>(null);
  const [keyA, setKeyA] = useState<KeyItem[]>([]);
  const [control, setControl] = useState<Control | null>(null);
  const [resp, setResp] = useState<Record<string, RespDoc>>({});
  const [err, setErr] = useState('');
  const [panel, setPanel] = useState(false);
  const [board, setBoard] = useStored('dasi:board', false);
  const [manual, setManual] = useState<number | null>(null);
  const fitted = useRef(28);
  const [viewPick, setViewPick] = useState<number | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const [person, setPerson] = useState<string | null>(null);
  const [posView, setPosView] = useState<{ id: string; sel: number | null } | null>(null);
  const [textPop, setTextPop] = useState<string | null>(null);
  const menuRef = useRef<HTMLDetailsElement>(null);
  const [qr, setQr] = useState(false);
  const online = useConnected(!!user, T.db);

  // 이 화면에 있는 동안에만 실시간 구독, 나가면 모두 해제
  useEffect(() => {
    if (!user) return;
    const rel = hold();
    let alive = true;
    (async () => {
      try {
        const m = await get(r(`rooms/${code}/meta`));
        if (!alive) return;
        if (!m.exists()) { setErr('수업방이 없어요. 오래되어 지워졌을 수 있어요.'); return; }
        if (m.val().owner !== user.uid) { setErr('내가 만든 수업방이 아니에요.'); return; }
        setMeta(m.val());
        const [d, kt, ka] = await Promise.all([get(r(`rooms/${code}/doc`)), get(r(`rooms/${code}/keyTopic`)), get(r(`rooms/${code}/keyA`))]);
        setDoc(d.val() || ''); setKeyTopic(Number(kt.val()) || null);
        try { setKeyA(JSON.parse(ka.val() || '[]')); } catch { setKeyA([]); }
      } catch { setErr('수업방을 불러오지 못했어요.'); }
    })();
    const offs = [
      onValue(r(`rooms/${code}/control`), (s) => s.exists() && setControl(s.val()), () => 0),
      onValue(r(`rooms/${code}/resp`), (s) => setResp(s.val() || {}), () => setErr('학생 답을 받지 못했어요. 새로고침해 주세요.')),
    ];
    return () => { alive = false; offs.forEach((f) => f()); rel(); };
  }, [user?.uid, code]);

  const paras = useMemo(() => parseDoc(doc), [doc]);
  const agg = useMemo(() => aggregate(resp), [resp]);
  const people = useMemo(() => Object.entries(resp)
    .map(([rid, d]) => ({ rid, name: d.name || '(이름 없음)', uid: d.uid, a: decodeAns(d) }))
    .sort((x, y) => x.name.localeCompare(y.name, 'ko')), [resp]);
  const targets = useMemo(() => onlySentences(toTargets(keyA)), [keyA]);
  const keyById = useMemo(() => new Map(keyA.map((k) => [k.id, k])), [keyA]);

  // 결과 공개 중이면 학생용 요약을 (1.5초 모아서) 갱신
  const lastSummary = useRef('');
  useEffect(() => {
    if (!control?.reveal || !meta) return;
    const s = summaryOf(agg);
    if (s === lastSummary.current) return;
    const t = setTimeout(() => { lastSummary.current = s; set(r(`rooms/${code}/summary`), s).catch(() => 0); }, 1500);
    return () => clearTimeout(t);
  }, [agg, control?.reveal, meta, code]);

  if (user === undefined) return <p className="pad">확인 중이에요…</p>;
  if (!user) return <Navigate to="/t" replace />;
  if (err && !meta) return <div className="page"><header className="topbar"><button className="btn ghost icon-btn" onClick={() => nav('/t')}><ArrowLeft size={22} /> 내 수업방</button></header><p className="pad big-text">{err}</p></div>;
  if (!meta || !control) return <p className="pad">불러오는 중이에요…</p>;

  const ctl = (v: Record<string, unknown>) => update(r(`rooms/${code}/control`), v).catch(() => setErr('바꾸지 못했어요. 인터넷을 확인해 주세요.'));
  const sw = control.sw || {};
  const swStart = () => update(r(`rooms/${code}/control/sw`), { running: true, startAt: serverTimestamp() });
  const swPause = () => update(r(`rooms/${code}/control/sw`), { running: false, acc: (sw.acc || 0) + Math.max(0, serverNow() - (sw.startAt || serverNow())) });
  const swReset = () => set(r(`rooms/${code}/control/sw`), { running: false, startAt: 0, acc: 0 });
  const stage = Math.min(3, control.stage || 1);
  const view = viewPick || stage;
  const hide = board && !control.reveal; // 칠판 모드: ‘결과 공개’ 전에는 학생 결과 숨김
  // 단계를 열 때마다 ‘결과 공개’는 다시 꺼진 상태로
  const openStage = (n: number) => { setViewPick(null); setDetail(null); setPosView(null); ctl(n >= 3 ? { stage: n, ansFix: true, reveal: false } : { stage: n, reveal: false }); };

  async function resetPerson(rid: string) {
    const p = people.find((x) => x.rid === rid);
    if (!p || !(await ask(<><b>{p.name}</b> 학생을 초기화할까요? 그 학생의 답이 지워지고, 이름을 다시 넣어 들어와야 해요.</>, '초기화'))) return;
    await update(r(`rooms/${code}`), { [`names/${p.name}`]: null, [`who/${p.uid}`]: null, [`resp/${rid}`]: null }).catch(() => setErr('초기화하지 못했어요.'));
    setPerson(null);
  }
  async function resetAll() {
    if (!(await ask('모든 학생의 입장 기록과 답을 지우고 처음 상태로 돌릴까요? 되돌릴 수 없어요.', '모두 초기화'))) return;
    await update(r(`rooms/${code}`), {
      names: null, who: null, resp: null, summary: null,
      control: { stage: 1, reveal: false, ansTopic: false, ansFix: false, showRevised: false, status: 'open', sw: { running: false, startAt: 0, acc: 0 } },
    }).catch(() => setErr('초기화하지 못했어요.'));
  }
  function csv() {
    const esc = (s: unknown) => `"${String(s ?? '').replace(/"/g, '""')}"`;
    const rows = [['이름', '진행', '주제 문장', '벗어난 문장', '고쳐 쓰기(고칠 곳:방법:내용)']];
    for (const p of people) {
      const a = p.a;
      rows.push([p.name, a.step >= END_STEP ? '완료' : `${a.step}단계`, a.topic ? String(a.topic) : '', a.flags.join(' '),
        targets.map((t) => { const f = a.fix[t.id]; return f?.m ? `${t.t === 's' ? `${t.sid}번` : `${posLabel(t.pos)} 더하기`}:${fixInfo(f.m)?.label}${f.to ? `:${posLabel(f.to)}` : ''}${f.x ? `:${f.x}` : ''}` : ''; }).filter(Boolean).join(' / ')]);
    }
    downloadText(`다시쓰담_${code}_${new Date().toISOString().slice(0, 10)}.csv`, rows.map((x) => x.map(esc).join(',')).join('\r\n'));
  }

  // ── 보기별 표시 ──
  const tp = targetParts(targets);
  const ap = answerParts(keyA, paras);
  const showTopicAns = view === 1 && !!control.ansTopic && !!keyTopic;
  const showTargets = view === 2 && !!control.ansFix;
  const showFinal = view === 3 && !!control.showRevised;
  const sentOf = (sid: number) => paras.flatMap((p) => p.sents).find((x) => x.sid === sid)?.text || '';
  // 옮긴 위치 보기: 많이 고른 순서대로 위치1, 위치2 … 를 글 속 그 자리에 표시
  const posOrder = (pos: string) => (pos.startsWith('s') ? Number(pos.slice(1)) + 0.1 : (paras[Number(pos.slice(1))]?.sents[0]?.sid ?? 0) - 0.5);
  const ranks = posView ? rankPositions(agg.fix[posView.id], posOrder) : [];
  const posTarget = posView ? targets.find((t) => t.id === posView.id) : undefined;
  const posMarks = (pos: Pos) => (view === 3 && posView && !hide ? ranks.filter((r) => r.pos === pos).map((r) => (
    <span key={`p${r.rank}`}> <button className={`pos-mark ${posView.sel === r.rank ? 'on' : ''}`} onClick={() => setPosView({ ...posView, sel: posView.sel === r.rank ? null : r.rank })}>위치{r.rank} · {r.n}명</button>
      {posView.sel === r.rank && posTarget?.t === 's' && <> <span className="ghost-sent">{sentOf(posTarget.sid)}</span></>}</span>
  )) : null);
  const stateOf = (sid: number) => {
    if (view === 1) return `${!hide && agg.topic[sid] ? 'picked' : ''} ${showTopicAns && keyTopic === sid ? 'ans-topic' : ''}`; // 한 명이라도 고른 주제 문장은 주황 상자
    if (view === 2) return `${!hide && isSplit(agg.flag[sid], agg.n2) ? 'split' : ''} ${showTargets && tp.isTarget(sid) ? 'ans-target' : ''}`;
    const t = targets.find((x) => x.t === 's' && x.sid === sid);
    return t ? (detail === t.id ? 'selected fix-target' : 'fix-target') : '';
  };
  // 결과는 문장 번호 자리에(글자 크기가 줄지 않게)
  const badge = (sid: number) => {
    if (hide || view === 3) return null;
    if (view === 1) return `${agg.topic[sid] || 0}명`;
    return `${Math.round(ratio(agg.flag[sid], agg.n2) * 100)}%`;
  };
  const after = (sid: number) => {
    if (view === 1) return showTopicAns && keyTopic === sid ? <span className="ans-tag">중심 문장</span> : null;
    if (view === 2) return null;
    return <>{posMarks(`s${sid}`)}{showFinal ? ap.after(sid) : null}</>;
  };
  const atStart = (pi: number) => (view === 3 ? <>{posMarks(`p${pi}`)}{showFinal ? ap.atStart(pi) : null}</> : null);

  const done = people.filter((p) => p.a.step >= END_STEP).length;
  const pp = person ? people.find((x) => x.rid === person) : null;
  const di = detail ? targets.find((t) => t.id === detail) : null;
  const dg = detail ? agg.fix[detail] : null;
  const dk = detail ? keyById.get(detail) : null;
  const ansBtn = view === 1
    ? { on: !!control.ansTopic, label: '중심 문장 확인', act: () => ctl({ ansTopic: !control.ansTopic }), dis: !keyTopic }
    : view === 2
      ? { on: !!control.ansFix, label: '정답 확인', act: () => ctl({ ansFix: !control.ansFix }), dis: !keyA.length }
      : { on: !!control.showRevised, label: '정답 확인하기', act: () => ctl({ showRevised: !control.showRevised }), dis: !keyA.length };

  return (
    <div className={`page app-h teacher-room ${board ? 'board' : ''}`}>
      <header className="t-head">
        <div className="t-row">
          <button className="btn ghost icon-btn" onClick={() => nav('/t')} aria-label="내 수업방으로"><ArrowLeft size={22} aria-hidden="true" /> <span className="hide-md">내 수업방</span></button>
          <button className="code-chip" onClick={() => setQr(true)} aria-label={`방 코드 ${code}, 눌러서 QR 크게 보기`}>
            <span className="qr-thumb" aria-hidden="true"><QrImage text={joinUrl(code)} size={54} /></span>
            <span className="code-text"><span className="muted small">방 코드</span><b>{fmtCode(code)}</b></span>
          </button>
          <div className="band-item"><b>{agg.joined}</b>명 중 <b>{respondedFor(agg, stage)}</b>명 다 했어요</div>
          <div className="band-item sw">
            <Stopwatch sw={sw} />
            {sw.running
              ? <button className="btn ghost icon-only" onClick={swPause} aria-label="스톱워치 멈춤"><Pause size={20} aria-hidden="true" /></button>
              : <button className="btn ghost icon-only" onClick={swStart} aria-label="스톱워치 시작"><Play size={20} aria-hidden="true" /></button>}
            <button className="btn ghost icon-only" onClick={swReset} aria-label="스톱워치 초기화"><RotateCcw size={18} aria-hidden="true" /></button>
          </div>
          <div className="stage-open" role="group" aria-label="단계 열기">
            <span className="muted small hide-lg">단계 열기</span>
            {[1, 2, 3].map((n) => (
              <button key={n} className={`seg ${stage >= n ? 'on' : ''}`} aria-pressed={stage >= n} onClick={() => openStage(n)}
                aria-label={`${n}단계 ${STAGES[n - 1]} ${stage >= n ? '열림' : '열기'}`}>
                {stage >= n ? <LockOpen size={16} aria-hidden="true" /> : <Lock size={16} aria-hidden="true" />}{n}
              </button>
            ))}
          </div>
          <button className="btn icon-btn" onClick={() => setQr(true)} aria-label="학생 접속 QR 코드 크게 보기"><QrCode size={20} aria-hidden="true" /> <span className="hide-lg">QR 크게</span></button>
          <button className={`btn icon-btn ${board ? 'on' : ''}`} aria-pressed={board} onClick={() => { setBoard(!board); if (!board) setPanel(false); }}>
            <Presentation size={20} aria-hidden="true" /> <span className="hide-lg">칠판 모드</span>{board ? ' 켜짐' : ''}
          </button>
          <details className="menu" ref={menuRef} onClick={(e) => { if ((e.target as HTMLElement).closest('.menu-list button')) menuRef.current?.removeAttribute('open'); }}>
            <summary className="btn ghost icon-btn" aria-label="더 보기"><MoreHorizontal size={22} aria-hidden="true" /></summary>
            <div className="menu-list">
              <button className="btn ghost icon-btn" onClick={csv}><Download size={18} aria-hidden="true" /> CSV 내려받기</button>
              <button className="btn ghost icon-btn" onClick={() => ctl({ status: control.status === 'open' ? 'closed' : 'open' })}>
                {control.status === 'open' ? <><Square size={18} aria-hidden="true" /> 수업방 닫기</> : <><Play size={18} aria-hidden="true" /> 다시 열기</>}
              </button>
              <button className="btn ghost icon-btn danger-text" onClick={resetAll}><RotateCcw size={18} aria-hidden="true" /> 모두 초기화</button>
            </div>
          </details>
        </div>
        <div className="t-tools">
          <div className="seg-group" role="group" aria-label="보기">
            {[1, 2, 3].map((n) => (
              <button key={n} className={`seg ${view === n ? 'cur' : ''}`} aria-pressed={view === n} onClick={() => { setViewPick(n); setDetail(null); }}>{n} {SHORT[n - 1]}</button>
            ))}
          </div>
          <button className={`btn icon-btn ans-btn ${ansBtn.on ? 'on' : ''}`} aria-pressed={ansBtn.on} disabled={ansBtn.dis} onClick={ansBtn.act}>
            <CheckCircle2 size={20} aria-hidden="true" /> {ansBtn.label}{ansBtn.on ? ' (보이는 중)' : ''}
          </button>
          <button className={`btn icon-btn ${control.reveal ? 'primary' : ''}`} aria-pressed={control.reveal} onClick={() => ctl({ reveal: !control.reveal })}>
            {control.reveal ? <><Eye size={20} aria-hidden="true" /> 결과 공개 중</> : <><EyeOff size={20} aria-hidden="true" /> 결과 공개</>}
          </button>
          <span className="font-ctl" role="group" aria-label="글자 크기">
            <button className="btn icon-only" onClick={() => setManual(Math.max(16, (manual ?? fitted.current) - 2))} aria-label="글자 작게"><Minus size={16} aria-hidden="true" />가</button>
            <button className="btn icon-only" onClick={() => setManual(Math.min(60, (manual ?? fitted.current) + 2))} aria-label="글자 크게"><Plus size={16} aria-hidden="true" />가</button>
            {manual !== null && <button className="btn" onClick={() => setManual(null)}>한 화면에 맞추기</button>}
          </span>
          {view === 2 && !hide && <span className="legend-note"><span className="num res split-demo">%</span> 점선 = 의견이 갈렸어요(30~70%)</span>}
          {!board && (
            <button className={`btn icon-btn ${panel ? 'on' : ''}`} aria-pressed={panel} aria-expanded={panel} onClick={() => setPanel(!panel)}>
              <Users size={20} aria-hidden="true" /> 학생 현황 {agg.joined}
            </button>
          )}
        </div>
      </header>

      <main className={`t-main ${(panel && !board) || di ? 'with-panel' : ''}`}>
        <FitBox className="t-center" min={12} max={48} manual={manual} onFit={(s) => { if (manual === null) fitted.current = s; }}
          fitKey={`${doc.length}|${view}|${hide}|${showTopicAns}|${showTargets}|${showFinal}|${panel}|${!!di}|${board}|${posView?.id}|${posView?.sel}|${agg.joined}|${respondedFor(agg, stage)}`}>
          <TextView paras={paras} className="teacher-text"
            level={(sid) => (!hide && view === 2 ? heatLevel(agg.flag[sid], agg.n2) : 0)}
            stateOf={stateOf} badge={badge} after={after} atStart={atStart}
            struck={(sid) => showFinal && ap.struck(sid)}
            onPick={view === 3 ? (sid) => { const t = targets.find((x) => x.t === 's' && x.sid === sid); if (t) { setDetail(detail === t.id ? null : t.id); setPosView(null); } } : undefined} />
        </FitBox>
        {di ? (
          <aside className="t-panel" aria-label="고쳐 쓴 결과 자세히">
            <div className="row between"><h3>{di.t === 's' ? `${di.sid}번 문장` : ''}</h3>
              <button className="btn ghost icon-only" onClick={() => { setDetail(null); setPosView(null); }} aria-label="닫기"><X size={20} aria-hidden="true" /></button></div>
            {di.t === 's' && <p className="panel-sent">{sentOf(di.sid)}</p>}
            {hide ? <p className="muted">칠판 모드: ‘결과 공개’를 누르면 보여요.</p> : (
              <>
                <p className="muted small">고친 학생 {dg?.n || 0}명 / {agg.joined}명</p>
                {di.t === 's' ? (
                  <div className="res-list">
                    <div className="res-row"><span>빼기</span><b>{dg?.m.d || 0}명</b></div>
                    <button className={`res-row act ${posView?.id === di.id ? 'on' : ''}`} disabled={!dg?.m.m} onClick={() => setPosView(posView?.id === di.id ? null : { id: di.id, sel: 1 })}>
                      <span>옮기기 <small>{posView?.id === di.id ? '위치 숨기기' : '위치 보기'}</small></span><b>{dg?.m.m || 0}명</b></button>
                    {posView?.id === di.id && (
                      <div className="pos-list" role="group" aria-label="옮긴 위치">
                        {ranks.map((r) => (
                          <button key={r.rank} className={`pos-mark ${posView.sel === r.rank ? 'on' : ''}`} onClick={() => setPosView({ ...posView, sel: r.rank })}>
                            위치{r.rank} · {r.n}명 <small>({posLabel(r.pos)})</small>
                          </button>
                        ))}
                      </div>
                    )}
                    <button className="res-row act" disabled={!dg?.m.r} onClick={() => setTextPop(di.id)}><span>바꾸기 <small>문장 보기</small></span><b>{dg?.m.r || 0}명</b></button>
                  </div>
                ) : null}
              </>
            )}
            {control.showRevised && dk && (
              <div className="ans-box">
                <b>정답</b> {dk.t === 's' ? fixInfo(dk.m)?.label : ''}
                {dk.t === 's' && dk.m === 'm' ? ` → ${posLabel(dk.to)}` : ''}
                {(dk.t === 'a' || dk.m === 'r') && dk.text ? <p>{dk.text}</p> : null}
              </div>
            )}
          </aside>
        ) : panel && !board && (
          <aside className="t-panel" aria-label="학생 현황">
            <div className="row between"><h3>학생 현황</h3><button className="btn ghost icon-only" onClick={() => setPanel(false)} aria-label="학생 현황 닫기"><X size={20} aria-hidden="true" /></button></div>
            <p className="muted small">들어옴 {agg.joined}명 · 완료 {done}명 · 이름을 누르면 초기화할 수 있어요</p>
            {people.length === 0 ? <p className="muted">아직 아무도 들어오지 않았어요.</p> : (
              <ul className="people">
                {people.map((p) => (
                  <li key={p.rid}>
                    <button className="person" onClick={() => setPerson(p.rid)}>
                      <span className="pname">{p.name}</span>
                      {p.a.step >= END_STEP
                        ? <span className="st done"><Check size={14} aria-hidden="true" /> 완료</span>
                        : <span className={`st ${p.a.sub >= p.a.step ? 'sent' : 'doing'}`}>{p.a.step}단계{p.a.sub >= p.a.step ? ' 다 했어요' : ''}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        )}
      </main>

      <footer className="bottom">
        {!online && <StatusBand tone="warn">인터넷이 끊겼어요. 다시 연결되면 자동으로 이어져요.</StatusBand>}
        {err && <StatusBand tone="bad">{err}</StatusBand>}
        {control.status === 'closed' && <StatusBand tone="info">닫힌 수업방이에요. 학생이 들어오거나 답을 보낼 수 없어요.</StatusBand>}
        {hide && <StatusBand tone="info">칠판 모드: ‘결과 공개’를 누르기 전에는 학생 결과가 보이지 않아요.</StatusBand>}
      </footer>

      {qr && <QrOverlay code={code} onClose={() => setQr(false)} />}
      {textPop && (() => {
        const t = targets.find((x) => x.id === textPop);
        const list = agg.fix[textPop]?.texts || [];
        return (
          <Modal title={t?.t === 's' ? `${t.sid}번 문장 · 바꾼 문장 ${list.length}개` : ''} onClose={() => setTextPop(null)} wide>
            {t?.t === 's' && <p className="muted">처음 문장: {sentOf(t.sid)}</p>}
            <ol className="pop-texts">{list.map((x, i) => <li key={i}>{x}</li>)}</ol>
          </Modal>
        );
      })()}
      {pp && (
        <Modal title={pp.name} onClose={() => setPerson(null)}>
          <p>진행: {pp.a.step >= END_STEP ? '완료' : `${pp.a.step}단계`}</p>
          <p>주제 문장: {pp.a.topic ? `${pp.a.topic}번` : '-'} · 벗어난 문장: {pp.a.flags.map((x) => `${x}번`).join(', ') || '없음'}</p>
          <div className="row end">
            <button className="btn" onClick={() => setPerson(null)}>닫기</button>
            <button className="btn danger" onClick={() => resetPerson(pp.rid)}>초기화</button>
          </div>
        </Modal>
      )}
      {confirmUi}
    </div>
  );
}
