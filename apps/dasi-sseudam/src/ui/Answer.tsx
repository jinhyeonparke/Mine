import type { ReactNode } from 'react';
import { posLabel, type KeyItem, type Para, type Pos, type Target } from '../lib/text';

const sentText = (paras: Para[], sid: number) => paras.flatMap((p) => p.sents).find((s) => s.sid === sid)?.text || '';
/** 더하기는 쓰지 않는다(예전 방 데이터에 있어도 무시) */
export const onlySentences = <T extends { t: string }>(xs: T[]) => xs.filter((x) => x.t === 's');

/** 정답(교사 의도)을 파란색으로 표시: 빼기·바꾸기는 줄 긋기, 옮기기는 옮겨 간 자리에 파란 문장 */
export function answerParts(items: KeyItem[], paras: Para[]) {
  const bySid = new Map<number, KeyItem>();
  const at = new Map<Pos, ReactNode[]>();
  const put = (pos: Pos, n: ReactNode) => at.set(pos, [...(at.get(pos) || []), n]);
  for (const it of onlySentences(items)) {
    if (it.t !== 's') continue;
    bySid.set(it.sid, it);
    if (it.m === 'm' && it.to) put(it.to, <span key={`m${it.id}`}> <span className="ans-tag">옮긴 문장</span> <span className="ans-text">{sentText(paras, it.sid)}</span></span>);
  }
  const struck = (sid: number) => bySid.has(sid);
  const after = (sid: number): ReactNode => {
    const it = bySid.get(sid);
    const out: ReactNode[] = [];
    if (it && it.t === 's') {
      if (it.m === 'd') out.push(<span key="d" className="ans-tag">빼기</span>);
      if (it.m === 'm') out.push(<span key="m" className="ans-tag">옮기기 → {posLabel(it.to)}</span>);
      if (it.m === 'r') out.push(<span key="r"> <span className="ans-tag">바꾸기</span> <span className="ans-text">{it.text}</span></span>);
    }
    out.push(...(at.get(`s${sid}`) || []));
    return out.length ? <>{out}</> : null;
  };
  const atStart = (pi: number): ReactNode => { const n = at.get(`p${pi}`); return n ? <>{n} </> : null; };
  return { struck, after, atStart, isTarget: (sid: number) => bySid.has(sid) };
}

/** ‘고칠 곳’만 알려 준다(방법·정답 문장은 숨김) */
export function targetParts(targets: Target[]) {
  const sids = new Set(onlySentences(targets).map((t) => (t as { sid: number }).sid));
  return { isTarget: (sid: number) => sids.has(sid) };
}
