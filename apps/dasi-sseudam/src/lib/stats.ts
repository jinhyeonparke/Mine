import { decodeAns, type Fix, type RespDoc } from './answers';

export type FixAgg = { n: number; m: Record<Fix, number>; to: Record<string, number>; texts: string[] };
export type Agg = {
  joined: number;
  sub: [number, number, number]; // 1·2·3단계를 ‘다 했다’고 보낸 학생 수
  nTopic: number; // 주제 문장을 고른 학생 수(실시간)
  n2: number;     // 2단계 화면에 있거나 지난 학생 수(실시간)
  topic: Record<number, number>;
  flag: Record<number, number>;
  fix: Record<string, FixAgg>;
};

export function aggregate(resp: Record<string, RespDoc> | null): Agg {
  const g: Agg = { joined: 0, sub: [0, 0, 0], nTopic: 0, n2: 0, topic: {}, flag: {}, fix: {} };
  for (const d of Object.values(resp || {})) {
    g.joined++;
    const a = decodeAns(d);
    for (let k = 1; k <= 3; k++) if (a.sub >= k) g.sub[k - 1]++;
    if (a.topic) { g.nTopic++; g.topic[a.topic] = (g.topic[a.topic] || 0) + 1; }
    if (a.step >= 2) { g.n2++; for (const sid of a.flags) g.flag[sid] = (g.flag[sid] || 0) + 1; }
    for (const [id, f] of Object.entries(a.fix)) {
      if (!f?.m) continue;
      const x = (g.fix[id] ||= { n: 0, m: { d: 0, m: 0, r: 0, a: 0 }, to: {}, texts: [] });
      x.n++; x.m[f.m] = (x.m[f.m] || 0) + 1;
      if (f.m === 'm' && f.to) x.to[f.to] = (x.to[f.to] || 0) + 1;
      if ((f.m === 'r' || f.m === 'a') && f.x?.trim()) x.texts.push(f.x.trim());
    }
  }
  return g;
}
/** 옮긴 자리를 많이 고른 순서로: 위치1, 위치2 … */
export const rankPositions = (g?: FixAgg, order: (pos: string) => number = () => 0) =>
  Object.entries(g?.to || {}).sort((a, b) => b[1] - a[1] || order(a[0]) - order(b[0])).map(([pos, n], i) => ({ pos, n, rank: i + 1 })); // 같은 인원이면 글 순서대로
export const respondedFor = (g: Agg, stage: number) => g.sub[Math.min(3, Math.max(1, stage)) - 1];

/** 학생에게 공개할 요약(작게) */
export const summaryOf = (g: Agg) => JSON.stringify({ n: g.n2, nt: g.nTopic, f: g.flag, t: g.topic });
export type Summary = { n: number; nt: number; f: Record<number, number>; t: Record<number, number> };
export const ratio = (c: number | undefined, n: number) => (n ? (c || 0) / n : 0);
export const isSplit = (c: number | undefined, n: number) => { const x = ratio(c, n); return n >= 2 && x >= 0.3 && x <= 0.7; };
/** 진하기 0~5단계 (0 = 아무도 안 고름) */
export const heatLevel = (c: number | undefined, n: number) => { if (!c || !n) return 0; return Math.min(5, Math.max(1, Math.ceil((c / n) * 5))); };
