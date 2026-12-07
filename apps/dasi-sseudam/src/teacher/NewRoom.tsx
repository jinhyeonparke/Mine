import { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { get, push, remove, serverTimestamp, set, update } from 'firebase/database';
import { BookOpen, FileText, Save, Scissors, DoorOpen, Trash2, ArrowUpToLine, ArrowRight, Check, MoveRight, PenLine, Star, X, Eraser } from 'lucide-react';
import { r, withConn } from '../firebase';
import { useTeacher } from './useTeacher';
import { deleteRoom } from './TeacherHome';
import { TopBar, Modal, useConfirm } from '../ui/common';
import { TextView } from '../ui/TextView';
import { answerParts } from '../ui/Answer';
import { SAMPLE, autoSplit, parseDoc, normalizeDoc, deriveKey, toTargets, posLabel, applyKey, MAX_SENTS, type KeyItem, type Pos } from '../lib/text';
import { fixInfo, MAX_TEXT } from '../lib/answers';

/** 정답 글에서 고칠 곳을 찾되, 더하기는 쓰지 않는다 */
const keyFrom = (body: string, revised: string): KeyItem[] => (revised.trim() ? deriveKey(parseDoc(body), parseDoc(revised)).filter((k) => k.t === 's') : []);

type LibItem = { id: string; title: string; body: string; revised?: string; topic?: string; createdAt: number; mine: boolean; shared?: boolean };
const DRAFT = 'dasi:draft4';

export default function NewRoom() {
  const nav = useNavigate();
  const user = useTeacher();
  const { ask, ui: confirmUi } = useConfirm();
  const draft = useMemo(() => { try { return JSON.parse(localStorage.getItem(DRAFT) || 'null'); } catch { return null; } }, []);
  const [page, setPage] = useState<1 | 2>(1);
  const [title, setTitle] = useState<string>(draft?.title ?? SAMPLE.title);
  const [body, setBody] = useState<string>(draft?.body ?? autoSplit(SAMPLE.body));
  const [revised, setRevised] = useState<string>(draft?.revised ?? autoSplit(SAMPLE.revised)); // ‘정답 글로 한꺼번에 정하기’ 칸
  const [topic, setTopic] = useState<number | null>(draft?.topic ?? SAMPLE.topic);
  // 고칠 곳(정답). 교사가 글에서 직접 지정·편집한다. keyFor = 이 정답이 맞춰진 예시 글
  const [key, setKey] = useState<KeyItem[]>(() => (draft?.key && draft.keyFor === (draft?.body ?? '') ? draft.key : keyFrom(draft?.body ?? autoSplit(SAMPLE.body), draft?.revised ?? autoSplit(SAMPLE.revised))));
  const [keyFor, setKeyFor] = useState<string>(draft?.body ?? autoSplit(SAMPLE.body));
  const [sel, setSel] = useState<{ sid: number; mode: 'menu' | 'move' } | null>(null);
  const [edit, setEdit] = useState<{ sid: number; text: string } | null>(null);
  const [wipe, setWipe] = useState(false);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [lib, setLib] = useState<LibItem[] | null>(null);
  const [libOpen, setLibOpen] = useState(false);
  const [saveShared, setSaveShared] = useState(false);

  useEffect(() => { try { localStorage.setItem(DRAFT, JSON.stringify({ title, body, revised, topic, key, keyFor })); } catch { /* 무시 */ } }, [title, body, revised, topic, key, keyFor]);

  const paras = useMemo(() => parseDoc(body), [body]);
  const nSent = paras.reduce((a, p) => a + p.sents.length, 0);
  const tooMany = nSent > MAX_SENTS;
  const ap = useMemo(() => answerParts(key, paras), [key, paras]);
  const answerDoc = useMemo(() => applyKey(paras, key), [paras, key]);
  const pasteDropped = useMemo(() => (revised.trim() ? deriveKey(paras, parseDoc(revised)).filter((k) => k.t === 'a').length : 0), [paras, revised]);
  const textOf = (sid: number) => paras.flatMap((p) => p.sents).find((x) => x.sid === sid)?.text || '';
  const keyOf = (sid: number) => key.find((k) => k.t === 's' && k.sid === sid);
  const setFix = (sid: number, v: { m: 'd' | 'm' | 'r'; to?: Pos; text?: string } | null) => {
    const rest = key.filter((k) => !(k.t === 's' && k.sid === sid));
    const next = v ? [...rest, { id: `s${sid}`, t: 's' as const, sid, ...v }] : rest;
    setKey(next.sort((a, b) => (a.t === 's' ? a.sid : 0) - (b.t === 's' ? b.sid : 0)));
    setKeyFor(body);
    setSel(null);
  };
  /** 예시 글이 바뀌었으면 정답을 다시 맞춘다(문장 번호가 달라지므로) */
  const goPage2 = () => {
    setMsg('');
    if (keyFor !== body) {
      setKey(keyFrom(body, revised.trim() && revised !== body ? revised : ''));
      setKeyFor(body);
      if (topic && topic > nSent) setTopic(null);
    }
    setPage(2);
  };
  const topicOk = !!topic && topic <= nSent;

  if (user === undefined) return <p className="pad">확인 중이에요…</p>;
  if (!user) return <Navigate to="/t" replace />;

  function mergeWithPrev(sid: number) {
    const lines: string[][] = paras.map((p) => p.sents.map((s) => s.text));
    let k = 0;
    for (let pi = 0; pi < lines.length; pi++) {
      for (let si = 0; si < lines[pi].length; si++) {
        k++;
        if (k !== sid) continue;
        if (si > 0) { lines[pi][si - 1] += ' ' + lines[pi][si]; lines[pi].splice(si, 1); }
        else if (pi > 0) { lines[pi - 1].push(...lines[pi]); lines.splice(pi, 1); }
        setBody(lines.map((l) => l.join('\n')).join('\n\n'));
        setTopic(null);
        return;
      }
    }
  }

  async function create() {
    if (!user) return;
    const doc = normalizeDoc(body);
    const rev = normalizeDoc(answerDoc);
    if (!title.trim()) { setMsg('글 제목을 써 주세요.'); setPage(1); return; }
    if (!nSent || tooMany) { setMsg(tooMany ? `문장이 ${MAX_SENTS}개를 넘어요.` : '예시 글을 넣어 주세요.'); setPage(1); return; }
    if (keyFor !== body) { setMsg('예시 글이 바뀌었어요. ② 정답을 다시 확인해 주세요.'); goPage2(); return; }
    if (!topicOk) { setMsg('중심 문장을 골라 주세요.'); return; }
    if (doc.length > 6000 || rev.length > 6000) { setMsg('글이 너무 길어요(6000자 이하).'); return; }
    if (!key.length && !(await ask('고칠 곳이 하나도 없어요. 그래도 수업방을 열까요?', '열기'))) return;
    setBusy(true); setMsg('');
    try {
      const code = await withConn(async () => {
        if (wipe) {
          const mine = (await get(r(`teachers/${user.uid}/rooms`))).val() || {};
          await Promise.all(Object.keys(mine).map((c) => deleteRoom(user.uid, c)));
        }
        for (let tries = 0; tries < 8; tries++) {
          const c = String(100000 + Math.floor(Math.random() * 900000));
          try {
            await update(r(), {
              [`rooms/${c}`]: {
                meta: { owner: user.uid, createdAt: serverTimestamp(), title: title.trim().slice(0, 40) },
                doc, revised: rev, keyTopic: String(topic),
                keyT: JSON.stringify(toTargets(key)), keyA: JSON.stringify(key),
                control: { stage: 1, reveal: false, ansTopic: false, ansFix: false, showRevised: false, status: 'open', sw: { running: false, startAt: 0, acc: 0 } },
              },
              [`roomIndex/${c}`]: { owner: user.uid, createdAt: serverTimestamp() },
              [`teachers/${user.uid}/rooms/${c}`]: { title: title.trim().slice(0, 40), createdAt: serverTimestamp() },
            });
            return c;
          } catch { /* 코드가 겹치면 다시 뽑기 */ }
        }
        throw new Error('code');
      });
      nav(`/t/room/${code}`, { replace: true });
    } catch {
      setMsg('수업방을 만들지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.');
    } finally { setBusy(false); }
  }

  async function openLib() {
    if (!user) return;
    setLibOpen(true); setLib(null);
    await withConn(async () => {
      const [mine, shared] = await Promise.all([
        get(r(`teachers/${user.uid}/lib`)).then((s) => s.val() || {}),
        get(r('sharedLib')).then((s) => s.val() || {}).catch(() => ({})),
      ]);
      const list: LibItem[] = [
        ...Object.entries<any>(mine).map(([id, v]) => ({ id, ...v, mine: true, shared: !!shared[id] })),
        ...Object.entries<any>(shared).filter(([id, v]) => !mine[id] && v.owner !== user.uid).map(([id, v]) => ({ id, ...v, mine: false })),
      ].sort((a, b) => b.createdAt - a.createdAt);
      setLib(list);
    }).catch(() => setLib([]));
  }
  async function saveLib() {
    if (!user) return;
    const doc = normalizeDoc(body);
    if (!title.trim() || !doc) { setMsg('제목과 글이 있어야 저장할 수 있어요.'); return; }
    const id = push(r(`teachers/${user.uid}/lib`)).key!;
    const rev = normalizeDoc(answerDoc);
    const item = { title: title.trim().slice(0, 40), body: doc, ...(rev ? { revised: rev } : {}), ...(topicOk ? { topic: String(topic) } : {}), createdAt: Date.now() };
    await withConn(async () => {
      await set(r(`teachers/${user.uid}/lib/${id}`), item);
      if (saveShared) await set(r(`sharedLib/${id}`), { owner: user.uid, ...item });
    }).then(() => setMsg(saveShared ? '보관함에 저장하고 다른 선생님과 공유했어요.' : '내 보관함에 저장했어요.'))
      .catch(() => setMsg('저장하지 못했어요.'));
  }
  async function delLib(it: LibItem) {
    if (!user || !(await ask(`‘${it.title}’ 글을 보관함에서 지울까요?`, '지우기'))) return;
    await withConn(() => Promise.allSettled([remove(r(`teachers/${user.uid}/lib/${it.id}`)), it.shared ? remove(r(`sharedLib/${it.id}`)) : Promise.resolve()]));
    setLib((l) => l?.filter((x) => x.id !== it.id) || null);
  }

  const tabs = (
    <div className="seg-group wizard" role="tablist" aria-label="수업 준비 단계">
      <button role="tab" aria-selected={page === 1} className={`seg ${page === 1 ? 'cur' : ''}`} onClick={() => setPage(1)}>① 예시 글</button>
      <button role="tab" aria-selected={page === 2} className={`seg ${page === 2 ? 'cur' : ''}`} onClick={goPage2} disabled={!nSent}>② 정답</button>
    </div>
  );

  return (
    <div className="page">
      <TopBar title="새 수업 만들기" onBack={() => (page === 2 ? setPage(1) : nav('/t'))}
        right={tabs}
        onReset={async () => { if (await ask('제목·예시 글·정답을 모두 비울까요?', '비우기')) { setTitle(''); setBody(''); setRevised(''); setTopic(null); setKey([]); setKeyFor(''); setPage(1); } }} resetLabel="비우기" />
      {page === 1 ? (
        <main className="pad new-room">
          <section className="col">
            <h2>① 예시 글 쓰기</h2>
            <p className="muted small">학생들이 고쳐 쓸 글이에요. 주제에서 벗어난 문장이 섞인 글을 넣어요.</p>
            <label className="field"><span>글 제목</span>
              <input value={title} maxLength={40} onChange={(e) => setTitle(e.target.value)} /></label>
            <div className="row wrap">
              <button className="btn icon-btn" onClick={() => { const b = autoSplit(SAMPLE.body), rv = autoSplit(SAMPLE.revised); setTitle(SAMPLE.title); setBody(b); setRevised(rv); setTopic(SAMPLE.topic); setKey(keyFrom(b, rv)); setKeyFor(b); }}><FileText size={18} aria-hidden="true" /> 기본 예시 글</button>
              <button className="btn icon-btn" onClick={openLib}><BookOpen size={18} aria-hidden="true" /> 보관함에서 불러오기</button>
            </div>
            <label className="field"><span>예시 글 <small className="muted">한 줄에 한 문장, 빈 줄로 문단을 나눠요.</small></span>
              <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={14} spellCheck={false} /></label>
            <button className="btn icon-btn" onClick={() => setBody(autoSplit(body))}><Scissors size={18} aria-hidden="true" /> 문장 자동 나누기</button>
            {msg && <p className="note" role="status">{msg}</p>}
            <div className="row end">
              <button className="btn primary big icon-btn" disabled={!nSent || tooMany} onClick={goPage2}>
                다음: 정답 정하기 <ArrowRight size={20} aria-hidden="true" />
              </button>
            </div>
          </section>
          <section className="col">
            <h3>미리 보기 <span className={`muted small ${tooMany ? 'bad-text' : ''}`}>문단 {paras.length}개 · 문장 {nSent}개 (최대 {MAX_SENTS})</span></h3>
            <p className="muted small">잘못 나뉜 문장은 ‘합치기’를 누르거나, 왼쪽 글에서 줄을 바꿔 나눠요.</p>
            <div className="preview">
              {paras.map((p, i) => (
                <div key={i} className="para">
                  <div className="para-head"><span className="para-tag">{i + 1}문단</span></div>
                  {p.sents.map((s) => (
                    <div key={s.sid} className="prev-sent">
                      <span className="num">{s.sid}</span><span className="grow">{s.text}</span>
                      {s.sid > 1 && <button className="btn ghost tiny icon-btn" onClick={() => mergeWithPrev(s.sid)} aria-label={`${s.sid}번 문장을 앞 문장과 합치기`}><ArrowUpToLine size={14} aria-hidden="true" /> 합치기</button>}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </section>
        </main>
      ) : (
        <main className="pad new-room">
          <section className="col">
            <h2>② 정답 정하기</h2>
            <p className="muted small">오른쪽 글에서 문장을 눌러 <b>중심 문장</b>과 <b>빼기·바꾸기·옮기기</b>를 정해요. 수업 중 ‘정답 확인’ 단추를 누를 때 파란색으로 보여요.</p>
            <div className="field">
              <span>중심 문장</span>
              <div className={`note ${topicOk ? '' : 'warn'}`}>{topicOk ? `${topic}번 · ${textOf(topic!)}` : '아직 고르지 않았어요. 오른쪽 글에서 문장을 눌러 ‘중심 문장’을 골라요.'}</div>
            </div>
            <div className="field">
              <span>고칠 곳 {key.length}개 <small className="muted">고치려면 오른쪽 글에서 그 문장을 다시 눌러요.</small></span>
              <ul className="key-edit">
                {key.map((k) => k.t === 's' && (
                  <li key={k.id}>
                    <span className="grow"><b>{k.sid}번</b> → {fixInfo(k.m)?.label}{k.m === 'm' ? ` (${posLabel(k.to)}로)` : ''}{k.m === 'r' ? `: “${k.text}”` : ''}</span>
                    <button className="btn ghost icon-only" onClick={() => setFix(k.sid, null)} aria-label={`${k.sid}번 고칠 곳 지우기`}><Trash2 size={18} aria-hidden="true" /></button>
                  </li>
                ))}
                {!key.length && <li className="muted">아직 없어요. 오른쪽 글에서 문장을 눌러 정해요.</li>}
              </ul>
            </div>
            <div className="field">
              <span>정답 글 <small className="muted">정한 대로 자동으로 만들어져요.</small></span>
              <div className="answer-doc">{answerDoc.split('\n\n').map((p, i) => <p key={i}>{p.replace(/\n/g, ' ')}</p>)}</div>
            </div>
            <details className="paste-box">
              <summary>정답 글을 붙여 넣어 한꺼번에 정하기</summary>
              <p className="muted small">고쳐 쓴 글 전체를 붙여 넣고 단추를 누르면 고칠 곳을 자동으로 찾아요. (지금 정한 고칠 곳은 바뀌어요)</p>
              <textarea value={revised} onChange={(e) => setRevised(e.target.value)} rows={8} spellCheck={false} />
              <div className="row wrap">
                <button className="btn icon-btn" onClick={() => setRevised(autoSplit(revised))} disabled={!revised.trim()}><Scissors size={18} aria-hidden="true" /> 문장 자동 나누기</button>
                <button className="btn" disabled={!revised.trim()} onClick={async () => { if (!key.length || await ask('지금 정한 고칠 곳을 이 정답 글로 다시 찾을까요?', '다시 찾기')) { setKey(keyFrom(body, revised)); setKeyFor(body); } }}>이 정답 글로 고칠 곳 찾기</button>
              </div>
              {pasteDropped > 0 && <p className="note warn">새로 넣은 문장 {pasteDropped}개는 ‘더하기’라서 고칠 곳에서 빠져요. 바꾸려면 빼는 문장 바로 그 자리에 써요.</p>}
            </details>
            <div className="row wrap save-row">
              <label className="row small"><input type="checkbox" checked={saveShared} onChange={(e) => setSaveShared(e.target.checked)} /> 다른 선생님과 공유</label>
              <button className="btn icon-btn" onClick={saveLib}><Save size={18} aria-hidden="true" /> 보관함에 저장</button>
            </div>
            <label className="row small"><input type="checkbox" checked={wipe} onChange={(e) => setWipe(e.target.checked)} /> 새 수업을 만들면서 내 이전 수업방과 학생 답을 모두 지우기</label>
            {msg && <p className="note" role="status">{msg}</p>}
            <div className="row end">
              <button className="btn primary big icon-btn" disabled={busy || !topicOk} onClick={create}><DoorOpen size={22} aria-hidden="true" /> {busy ? '만드는 중…' : '수업방 열기'}</button>
            </div>
          </section>
          <section className="col">
            <h3>문장을 눌러 정답 정하기 <span className="ans-chip">파란색</span></h3>
            <div className="preview flow-preview key-editor">
              <TextView paras={paras}
                stateOf={(sid) => `${sel?.sid === sid ? 'selected' : ''} ${sid === topic ? 'ans-topic' : ap.isTarget(sid) ? 'ans-target' : ''}`}
                struck={ap.struck}
                atStart={(pi) => <>{sel?.mode === 'move' && <> <button className="slot" onClick={() => setFix(sel.sid, { m: 'm', to: `p${pi}` })} aria-label={`${pi + 1}문단 맨 앞(으)로 옮기기`}><Check size={18} aria-hidden="true" /></button></>}{ap.atStart(pi)}</>}
                after={(sid) => <>
                  {sid === topic ? <span className="ans-tag">중심 문장</span> : null}{ap.after(sid)}
                  {sel?.mode === 'move' && sel.sid !== sid && <> <button className="slot" onClick={() => setFix(sel.sid, { m: 'm', to: `s${sid}` })} aria-label={`${sid}번 문장 뒤(으)로 옮기기`}><Check size={18} aria-hidden="true" /></button></>}
                </>}
                onPick={(sid) => setSel(sel?.sid === sid && sel.mode === 'menu' ? null : { sid, mode: 'menu' })} />
            </div>
          </section>
        </main>
      )}
      {page === 2 && sel?.mode === 'menu' && (
        <div className="fix-sheet" role="dialog" aria-label={`${sel.sid}번 문장 정답 정하기`}>
          <span className="sheet-title">{sel.sid}번 문장</span>
          <div className="row wrap">
            <button className={`btn icon-btn ${topic === sel.sid ? 'on' : ''}`} onClick={() => { setTopic(topic === sel.sid ? null : sel.sid); setSel(null); }}><Star size={18} aria-hidden="true" /> 중심 문장</button>
            <button className="btn icon-btn" onClick={() => setFix(sel.sid, { m: 'd' })}><Trash2 size={18} aria-hidden="true" /> 빼기</button>
            <button className="btn icon-btn" onClick={() => { const k = keyOf(sel.sid); setEdit({ sid: sel.sid, text: k?.t === 's' && k.m === 'r' && k.text ? k.text : textOf(sel.sid) }); setSel(null); }}><PenLine size={18} aria-hidden="true" /> 바꾸기</button>
            <button className="btn icon-btn" onClick={() => setSel({ sid: sel.sid, mode: 'move' })}><MoveRight size={18} aria-hidden="true" /> 옮기기</button>
            {keyOf(sel.sid) && <button className="btn icon-btn" onClick={() => setFix(sel.sid, null)}><Eraser size={18} aria-hidden="true" /> 고칠 곳에서 빼기</button>}
            <button className="btn ghost icon-only" onClick={() => setSel(null)} aria-label="취소"><X size={22} aria-hidden="true" /></button>
          </div>
        </div>
      )}
      {page === 2 && sel?.mode === 'move' && (
        <div className="fix-sheet" role="dialog" aria-label="옮길 곳 고르기">
          <span className="sheet-title">{sel.sid}번 문장을 옮길 곳의 <span className="slot demo"><Check size={16} aria-hidden="true" /></span> 를 눌러요.</span>
          <button className="btn ghost icon-btn" onClick={() => setSel(null)} aria-label="취소"><X size={22} aria-hidden="true" /> 취소</button>
        </div>
      )}
      {edit && <ReplaceModal sid={edit.sid} init={edit.text} orig={textOf(edit.sid)} onCancel={() => setEdit(null)} onDone={(t) => { setFix(edit.sid, { m: 'r', text: t }); setEdit(null); }} />}
      {libOpen && (
        <Modal title="글 보관함" onClose={() => setLibOpen(false)} wide>
          {lib === null ? <p>불러오는 중이에요…</p> : lib.length === 0 ? <p>보관함이 비어 있어요.</p> : (
            <div className="lib-list">
              {lib.map((it) => (
                <div key={it.id} className="card room-row">
                  <div className="grow"><b>{it.title}</b><div className="muted small">{it.mine ? (it.shared ? '내 글 · 공유 중' : '내 글') : '공유된 글'} · 문장 {parseDoc(it.body).reduce((a, p) => a + p.sents.length, 0)}개{it.revised ? ' · 정답 글 있음' : ''}</div></div>
                  <button className="btn primary" onClick={() => { setTitle(it.title); setBody(it.body); setRevised(it.revised || ''); setTopic(Number(it.topic) || null); setKey(keyFrom(it.body, it.revised || '')); setKeyFor(it.body); setLibOpen(false); }}>불러오기</button>
                  {it.mine && <button className="btn ghost icon-only" onClick={() => delLib(it)} aria-label={`${it.title} 지우기`}><Trash2 size={20} aria-hidden="true" /></button>}
                </div>
              ))}
            </div>
          )}
        </Modal>
      )}
      {confirmUi}
    </div>
  );
}

function ReplaceModal({ sid, init, orig, onCancel, onDone }: { sid: number; init: string; orig: string; onCancel: () => void; onDone: (t: string) => void }) {
  const [t, setT] = useState(init);
  const same = t.trim().replace(/\s+/g, '') === orig.replace(/\s+/g, '');
  return (
    <Modal title={`${sid}번 문장 바꾸기(정답)`} onClose={onCancel}>
      <p className="muted small">처음 문장: {orig}</p>
      <textarea className="write" rows={3} maxLength={MAX_TEXT} value={t} autoFocus onChange={(e) => setT(e.target.value)} aria-label="바꾼 문장(정답)" />
      <div className="muted small">{t.length}/{MAX_TEXT}{same ? ' · 처음 문장과 같아요' : ''}</div>
      <div className="row end">
        <button className="btn" onClick={onCancel}>취소</button>
        <button className="btn primary" disabled={!t.trim() || same} onClick={() => onDone(t.trim())}>입력 완료</button>
      </div>
    </Modal>
  );
}
