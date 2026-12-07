import { useState, type ReactNode } from 'react';
import { Check, MoveRight, PenLine, Trash2, X } from 'lucide-react';
import { posLabel, type Para, type Pos, type Target } from '../lib/text';
import { MAX_TEXT, fixDone, type FixAns } from '../lib/answers';
import { Modal } from '../ui/common';

export type FixMode = null | { k: 'menu' | 'move'; id: string } | { k: 'edit'; id: string; text: string };

/**
 * 3단계: 글 전체를 보면서 선생님이 알려 준 빨간 곳을 고쳐 쓴다.
 * 빨간 문장 → 옮기기·바꾸기·빼기. 고친 곳은 초록색.
 */
export function FixDoc({ paras, targets, fix, onChange, mode, setMode, readOnly }: {
  paras: Para[]; targets: Target[]; fix: Record<string, FixAns>; onChange: (f: Record<string, FixAns>) => void;
  mode: FixMode; setMode: (m: FixMode) => void; readOnly?: boolean;
}) {
  const tBySid = new Map<number, Target>();
  for (const t of targets) if (t.t === 's') tBySid.set(t.sid, t);
  const textOf = (sid: number) => paras.flatMap((p) => p.sents).find((s) => s.sid === sid)?.text || '';
  const movedAt = new Map<Pos, number[]>();
  const movedAway = new Set<number>();
  for (const t of targets) {
    if (t.t !== 's') continue;
    const f = fix[t.id];
    if (f?.m === 'm' && f.to) { movedAway.add(t.sid); movedAt.set(f.to, [...(movedAt.get(f.to) || []), t.sid]); }
  }
  const set = (id: string, v: FixAns | null) => { const n = { ...fix }; if (v) n[id] = v; else delete n[id]; onChange(n); setMode(null); };
  const moving = mode?.k === 'move' ? targets.find((t) => t.id === mode.id) : undefined;
  const movingSid = moving?.t === 's' ? moving.sid : 0;
  const sel = mode?.id;

  // 고친 곳은 번호 대신 그 자리에 꼬리표(바꿈·뺌·옮김)를 쓴다. 첫 낱말과 묶어 줄 끝에 홀로 남지 않게
  const words = (sid: number, text: string, tag?: string) => {
    const k = text.indexOf(' ');
    return <><span className="nb">{tag ? <span className="num res fixed-res">{tag}</span> : <span className="num" aria-hidden="true">{sid}</span>}{k > 0 ? text.slice(0, k) : text}</span>{k > 0 ? text.slice(k) : ''}</>;
  };
  const click = (fn: () => void) => (readOnly ? {} : {
    role: 'button', tabIndex: 0, onClick: fn,
    onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } },
  });

  const slot = (pos: Pos): ReactNode => (moving && pos !== `s${movingSid}`
    ? <> <button className="slot" onClick={() => set(moving.id, { m: 'm', to: pos })} aria-label={`${posLabel(pos)}(으)로 옮기기`}><Check size={18} aria-hidden="true" /></button></>
    : null);
  const contentAt = (pos: Pos): ReactNode => (
    <>
      {(movedAt.get(pos) || []).map((sid) => {
        const t = tBySid.get(sid)!;
        return <span key={`m${sid}`}> <span className={`sent-i fixed moved ${sel === t.id ? 'selected' : ''}`} {...click(() => setMode({ k: 'menu', id: t.id }))} aria-label={`옮긴 ${sid}번 문장: ${textOf(sid)}`}>
          {words(sid, textOf(sid), '옮김')}</span></span>;
      })}
    </>
  );

  const cur = sel ? targets.find((t) => t.id === sel) : undefined;
  return (
    <>
      <div className="text-flow fix-doc">
        {paras.map((p, pi) => (
          <p key={pi} className="para-flow" aria-label={`${pi + 1}문단`}>
            <span className="para-tag" aria-hidden="true">{pi + 1}문단</span>
            {slot(`p${pi}`)}{contentAt(`p${pi}`)}
            {p.sents.map((s) => {
              const t = tBySid.get(s.sid);
              const f = t ? fix[t.id] : undefined;
              let node: ReactNode;
              if (movedAway.has(s.sid)) node = <span className="moved-from" aria-label={`${s.sid}번 문장은 옮겼어요`}>{s.sid}</span>;
              else if (!t) node = <span className="sent-i">{words(s.sid, s.text)}</span>;
              else {
                const done = fixDone(t, f);
                const cls = `sent-i ${done ? 'fixed' : 'need'} ${f?.m === 'd' ? 'deleted' : ''} ${sel === t.id ? 'selected' : ''}`;
                const label = `${s.sid}번 문장${done ? (f?.m === 'd' ? ', 뺐어요' : ', 바꿨어요') : ', 고칠 곳'}`;
                node = (
                  <span className={cls} {...click(() => setMode({ k: 'menu', id: t.id }))} aria-label={label}>
                    {f?.m === 'r' && f.x ? words(s.sid, f.x, '바꿈') : words(s.sid, s.text, f?.m === 'd' ? '뺌' : undefined)}
                  </span>
                );
              }
              return <span key={s.sid}> {node}{slot(`s${s.sid}`)}{contentAt(`s${s.sid}`)}</span>;
            })}
          </p>
        ))}
      </div>

      {!readOnly && cur?.t === 's' && mode?.k === 'menu' && (
        <div className="fix-sheet" role="dialog" aria-label={`${cur.sid}번 문장 고치기`}>
          <span className="sheet-title">{cur.sid}번 문장을 어떻게 고칠까요?</span>
          <div className="row wrap">
            <button className="btn icon-btn" onClick={() => setMode({ k: 'move', id: cur.id })}><MoveRight size={20} aria-hidden="true" /> 옮기기</button>
            <button className="btn icon-btn" onClick={() => setMode({ k: 'edit', id: cur.id, text: fix[cur.id]?.m === 'r' && fix[cur.id]?.x ? fix[cur.id]!.x! : textOf(cur.sid) })}><PenLine size={20} aria-hidden="true" /> 바꾸기</button>
            <button className="btn icon-btn" onClick={() => set(cur.id, { m: 'd' })}><Trash2 size={20} aria-hidden="true" /> 빼기</button>
            <button className="btn ghost icon-only" onClick={() => setMode(null)} aria-label="취소"><X size={24} aria-hidden="true" /></button>
          </div>
        </div>
      )}
      {!readOnly && mode?.k === 'move' && (
        <div className="fix-sheet" role="dialog" aria-label="옮길 곳 고르기">
          <span className="sheet-title">옮길 곳의 <span className="slot demo"><Check size={16} aria-hidden="true" /></span> 를 눌러요.</span>
          <button className="btn ghost icon-btn" onClick={() => setMode(null)} aria-label="취소"><X size={24} aria-hidden="true" /> 취소</button>
        </div>
      )}
      {!readOnly && mode?.k === 'edit' && (
        <TextModal title="문장 바꾸기" init={mode.text} hint="주제와 이어지게 바꿔 써요."
          onCancel={() => setMode(null)} onDone={(x) => set(mode.id, { m: 'r', x })} />
      )}
    </>
  );
}

function TextModal({ title, init, hint, onCancel, onDone }: { title: string; init: string; hint: string; onCancel: () => void; onDone: (x: string) => void }) {
  const [x, setX] = useState(init);
  return (
    <Modal title={title} onClose={onCancel}>
      <p className="hint">{hint}</p>
      <textarea className="write" rows={3} maxLength={MAX_TEXT} value={x} autoFocus onChange={(e) => setX(e.target.value)} aria-label={title} />
      <div className="muted small">{x.length}/{MAX_TEXT}</div>
      <div className="row end">
        <button className="btn" onClick={onCancel}>취소</button>
        <button className="btn primary" disabled={!x.trim()} onClick={() => onDone(x.trim())}>입력 완료</button>
      </div>
    </Modal>
  );
}
