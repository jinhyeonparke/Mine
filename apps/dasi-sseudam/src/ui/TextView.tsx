import type { KeyboardEvent, ReactNode } from 'react';
import type { Para } from '../lib/text';

export type SentState = 'topic' | 'flag' | 'selected' | 'target' | 'ans-topic' | 'ans-target' | '';

/**
 * 글을 문단 모양 그대로 보여 준다. 문장마다 상자가 있지만 한 줄씩 늘어놓지 않고 문단 안에 이어 쓴다.
 * 문장이 줄을 바꿔 상자가 두 개처럼 보여도 같은 문장 하나라서, 어느 쪽을 눌러도 함께 선택된다.
 * badge: 결과(인원·%)를 문장 번호 자리에 함께 써서, 글자가 작아지지 않게 한다.
 */
export function TextView(props: {
  paras: Para[];
  stateOf?: (sid: number) => SentState | string;
  onPick?: (sid: number) => void;
  level?: (sid: number) => number; // 0~5 진하기
  badge?: (sid: number) => ReactNode; // 문장 번호 자리에 대신 쓰는 결과
  after?: (sid: number) => ReactNode; // 문장 뒤에 붙는 표시(정답 등)
  atStart?: (pi: number) => ReactNode; // 문단 맨 앞에 붙는 표시
  struck?: (sid: number) => boolean;
  className?: string;
  paraStart?: number;
}) {
  const p0 = props.paraStart || 0;
  const key = (sid: number) => (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); props.onPick?.(sid); }
  };
  return (
    <div className={`text-flow ${props.className || ''}`}>
      {props.paras.map((p, i) => (
        <p key={i} className="para-flow" aria-label={`${p0 + i + 1}문단`}>
          <span className="para-tag" aria-hidden="true">{p0 + i + 1}문단</span>
          {props.atStart?.(p0 + i)}
          {p.sents.map((s) => {
            const st = props.stateOf?.(s.sid) || '';
            const lv = props.level?.(s.sid) || 0;
            const pick = props.onPick;
            const b = props.badge?.(s.sid);
            const label = `${s.sid}번 문장${st === 'flag' ? ', 벗어남 표시' : st === 'topic' ? ', 주제 문장' : ''}: ${s.text}`;
            const k = s.text.indexOf(' ');
            return (
              <span key={s.sid}>
                {' '}
                <span
                  className={`sent-i ${st} heat-${lv} ${pick ? 'pickable' : ''} ${props.struck?.(s.sid) ? 'struck' : ''}`}
                  role={pick ? 'button' : undefined}
                  tabIndex={pick ? 0 : undefined}
                  aria-pressed={pick ? !!st && st !== 'target' : undefined}
                  aria-label={pick ? label : undefined}
                  onClick={pick ? () => pick(s.sid) : undefined}
                  onKeyDown={pick ? key(s.sid) : undefined}
                >
                  <span className="nb">
                    {/* 결과가 있으면 번호 대신 그 자리에 결과를 쓴다(상자 크기 변화 최소화) */}
                    {b !== undefined && b !== null
                      ? <span className="num res">{b}</span>
                      : <span className="num" aria-hidden="true">{s.sid}</span>}
                    {k > 0 ? s.text.slice(0, k) : s.text}
                  </span>
                  {k > 0 ? s.text.slice(k) : ''}
                </span>
                {props.after?.(s.sid)}
              </span>
            );
          })}
        </p>
      ))}
    </div>
  );
}

export function Bars({ items }: { items: { label: string; v: number }[] }) {
  const max = Math.max(1, ...items.map((i) => i.v));
  if (!items.length) return <p className="muted">아직 응답이 없어요.</p>;
  return (
    <div className="bars">
      {items.map((it) => (
        <div key={it.label} className="bar-row">
          <span className="bar-label">{it.label}</span>
          <span className="bar-track"><span className="bar-fill" style={{ width: `${(it.v / max) * 100}%` }} /></span>
          <b className="bar-v">{it.v}</b>
        </div>
      ))}
    </div>
  );
}
