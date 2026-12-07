export type Sent = { sid: number; text: string };
export type Para = { sents: Sent[] };
export const MAX_SENTS = 40;

/** 저장 형식: 한 줄 = 한 문장, 빈 줄 = 문단 구분 */
export function parseDoc(doc: string): Para[] {
  let n = 0;
  return doc
    .replace(/\r/g, '')
    .split(/\n\s*\n/)
    .map((p) => p.split('\n').map((s) => s.trim()).filter(Boolean))
    .filter((a) => a.length)
    .map((a) => ({ sents: a.map((text) => ({ sid: ++n, text })) }));
}
export const countSents = (doc: string) => parseDoc(doc).reduce((a, p) => a + p.sents.length, 0);
export const allSents = (paras: Para[]) => paras.flatMap((p) => p.sents);
export const normalizeDoc = (doc: string) => parseDoc(doc).map((p) => p.sents.map((s) => s.text).join('\n')).join('\n\n');

/** 붙여 넣은 글을 문단(빈 줄)·문장(. ? ! … 와 닫는 따옴표)으로 자동 분리 */
export function autoSplit(raw: string): string {
  return raw
    .replace(/\r/g, '')
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, ' ').trim())
    .filter(Boolean)
    .map((p) => p.split(/(?<=[.?!…][”’"'」』)\]]*)\s+/).map((s) => s.trim()).filter(Boolean).join('\n'))
    .join('\n\n');
}

const C1 = 0x2460, C21 = 0x3251, C36 = 0x32b1;
export function circled(n: number): string {
  if (n >= 1 && n <= 20) return String.fromCharCode(C1 + n - 1);
  if (n >= 21 && n <= 35) return String.fromCharCode(C21 + n - 21);
  if (n >= 36 && n <= 50) return String.fromCharCode(C36 + n - 36);
  return `(${n})`;
}

export const SAMPLE = {
  title: '친구들아, 쉬는 시간에 도서관에 가 보자!',
  body: `친구들, 안녕? 요즘 쉬는 시간이 심심하다는 친구들이 많더라. 쉬는 시간에 무엇을 하며 보낼지 고민해 본 적 있니? 그렇다면 나는 우리 학교 도서관을 추천하고 싶어.

첫째, 도서관에는 재미있는 책이 아주 많아. 만화로 된 과학책부터 두꺼운 모험 이야기까지 마음대로 골라 읽을 수 있어. 나는 작년 여름 방학에 가족과 바다에 가서 조개를 많이 주웠어. 책은 빌려 갈 수 없으니까 도서관 안에서만 읽어야 해.

둘째, 도서관은 조용하고 편안하게 쉴 수 있는 곳이야. 푹신한 방석에 앉아 책을 읽으면 마음이 차분해져. 사서 선생님께서는 내 수준에 맞는 책도 추천해 주신다. 점심시간에 먹는 우리 학교 급식은 정말 맛있어. 쉬는 시간에 잠깐 뛰고 나면 다음 수업에도 더 집중할 수 있어.

도서관은 책도 많고 쉬기에도 좋은 곳이야. 쉬는 시간에 꼭 도서관에 가 보자! 도서관에서 기다릴게.`,
  /** 중심 문장(정답) */
  topic: 15,
  /** 정답 글(교사가 ‘정답 확인하기’를 누를 때만 학생에게 보임) */
  revised: `친구들, 안녕? 요즘 쉬는 시간이 심심하다는 친구들이 많더라. 쉬는 시간에 무엇을 하며 보낼지 고민해 본 적 있니? 그렇다면 나는 우리 학교 도서관을 추천하고 싶어.

첫째, 도서관에는 재미있는 책이 아주 많아. 만화로 된 과학책부터 두꺼운 모험 이야기까지 마음대로 골라 읽을 수 있어. 사서 선생님께서는 내 수준에 맞는 책도 추천해 주신다. 마음에 드는 책은 대출증을 가지고 가면 집으로 빌려 갈 수도 있어.

둘째, 도서관은 조용하고 편안하게 쉴 수 있는 곳이야. 푹신한 방석에 앉아 책을 읽으면 마음이 차분해져. 쉬는 시간을 통해 차분하게 책을 읽으면 다음 수업에도 더 집중할 수 있어.

도서관은 책도 많고 쉬기에도 좋은 곳이야. 쉬는 시간에 꼭 도서관에 가 보자! 도서관에서 기다릴게.`,
};

// ── 처음 글 ↔ 고쳐 쓴 글 문장 단위 비교 ──
export type DiffKind = 'same' | 'removed' | 'moved' | 'new';
export type DiffSent = Sent & { kind: DiffKind; color?: number; para: number };
const norm = (s: string) => s.replace(/\s+/g, '').replace(/[.?!…]+$/, '');
/**
 * 문장 단위 비교. 공백·끝 문장부호는 무시하고 같은 문장인지 본다.
 *  - 처음 글에만 있음 → 빠짐, 고쳐 쓴 글에만 있음 → 새로 씀/바뀜
 *  - 둘 다 있음 → 순서가 어긋났거나(최장 공통 순서에서 빠짐) 원래 문단이 옮겨 간 문단과 다른 문단에 놓이면 ‘옮김’
 *    (앞 문단이 통째로 지워져 문단 번호만 당겨진 경우는 옮김이 아님)
 */
export function diffDocs(orig: Para[], rev: Para[]): { a: DiffSent[][]; b: DiffSent[][] } {
  const A = orig.flatMap((p, pi) => p.sents.map((s) => ({ k: norm(s.text), pi })));
  const B = rev.flatMap((p, pi) => p.sents.map((s) => ({ k: norm(s.text), pi })));
  const inB = new Map<string, number>(); B.forEach((x) => { if (!inB.has(x.k)) inB.set(x.k, x.pi); });
  const inA = new Map<string, number>(); A.forEach((x) => { if (!inA.has(x.k)) inA.set(x.k, x.pi); });
  // 처음 글의 각 문단이 주로 어느 문단으로 갔는지 → 다른 문단에 놓인 문장은 먼저 ‘옮김’
  const paraMap = new Map<number, number>();
  orig.forEach((_, pi) => {
    const cnt = new Map<number, number>();
    A.filter((x) => x.pi === pi && inB.has(x.k)).forEach((x) => cnt.set(inB.get(x.k)!, (cnt.get(inB.get(x.k)!) || 0) + 1));
    let best = -1, bc = 0; cnt.forEach((c, q) => { if (c > bc || (c === bc && q === pi)) { best = q; bc = c; } }); // 같으면 제자리 문단 우선
    if (best >= 0) paraMap.set(pi, best);
  });
  const moved = new Set<string>();
  for (const x of A) if (inB.has(x.k) && paraMap.get(x.pi) !== inB.get(x.k)) moved.add(x.k);
  const ca = A.filter((x) => inB.has(x.k) && !moved.has(x.k)).map((x) => x.k);
  const cb = B.filter((x) => inA.has(x.k) && !moved.has(x.k)).map((x) => x.k);
  // 최장 공통 순서(LCS)
  const dp = Array.from({ length: ca.length + 1 }, () => new Array<number>(cb.length + 1).fill(0));
  for (let i = ca.length - 1; i >= 0; i--) for (let j = cb.length - 1; j >= 0; j--)
    dp[i][j] = ca[i] === cb[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const inOrder = new Set<string>();
  for (let i = 0, j = 0; i < ca.length && j < cb.length;) {
    if (ca[i] === cb[j]) { inOrder.add(ca[i]); i++; j++; } else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++;
  }
  for (const k of ca) if (!inOrder.has(k)) moved.add(k); // 같은 문단 안에서 순서가 바뀐 문장
  const colorOf = new Map<string, number>();
  let color = 0;
  const a = orig.map((p, pi) => p.sents.map((s): DiffSent => {
    const k = norm(s.text);
    if (!inB.has(k)) return { ...s, para: pi, kind: 'removed' };
    if (moved.has(k)) { if (!colorOf.has(k)) colorOf.set(k, color++ % 4); return { ...s, para: pi, kind: 'moved', color: colorOf.get(k) }; }
    return { ...s, para: pi, kind: 'same' };
  }));
  const b = rev.map((p, pi) => p.sents.map((s): DiffSent => {
    const k = norm(s.text);
    if (!inA.has(k)) return { ...s, para: pi, kind: 'new' };
    if (moved.has(k)) return { ...s, para: pi, kind: 'moved', color: colorOf.get(k) };
    return { ...s, para: pi, kind: 'same' };
  }));
  return { a, b };
}

// ── 정답(교사 의도) ──
/**
 * 글 속 자리(문장을 옮기거나 더할 곳): `s{번호}` = 그 문장 뒤, `p{문단}` = 그 문단 맨 앞(0부터).
 */
export type Pos = string;
export const posLabel = (pos?: Pos) => {
  if (!pos) return '';
  if (pos.startsWith('p')) return `${Number(pos.slice(1)) + 1}문단 맨 앞`;
  return `${pos.slice(1)}번 문장 뒤`;
};
/** 고칠 곳 하나. s = 기존 문장(빼기·옮기기·바꾸기), a = 문장을 더할 자리 */
export type KeyItem =
  | { id: string; t: 's'; sid: number; m: 'd' | 'm' | 'r'; to?: Pos; text?: string }
  | { id: string; t: 'a'; pos: Pos; text: string };
/** 학생에게 보이는 고칠 곳(정답 방법·문장은 빼고 자리만) */
export type Target = { id: string; t: 's'; sid: number } | { id: string; t: 'a'; pos: Pos };
export const toTargets = (items: KeyItem[]): Target[] => items.map((x) => (x.t === 's' ? { id: x.id, t: 's', sid: x.sid } : { id: x.id, t: 'a', pos: x.pos }));

/** 두 문장이 얼마나 비슷한지(글자 두 개씩 묶어 겹치는 정도, 0~1) */
function similar(x: string, y: string) {
  const bi = (t: string) => { const z = norm(t); const m = new Map<string, number>(); for (let i = 0; i < z.length - 1; i++) { const k = z.slice(i, i + 2); m.set(k, (m.get(k) || 0) + 1); } return m; };
  const a = bi(x), b = bi(y);
  let common = 0, na = 0, nb = 0;
  a.forEach((v, k) => { na += v; common += Math.min(v, b.get(k) || 0); });
  b.forEach((v) => { nb += v; });
  return na + nb ? (2 * common) / (na + nb) : 0;
}

/**
 * 예시 글과 정답 글을 비교해 고칠 곳을 자동으로 찾는다.
 *  - 정답 글에 없는 문장 → 빼기 / 다른 자리로 간 문장 → 옮기기(to = 옮겨 간 자리)
 *  - 새 문장이 그 근처에서 빠진 문장과 내용이 비슷하면 → 바꾸기, 아니면 → 더하기(그 자리)
 */
export function deriveKey(orig: Para[], rev: Para[]): KeyItem[] {
  const { a, b } = diffDocs(orig, rev);
  const flatA = a.flat();
  const sidOf = new Map<string, number>(); flatA.forEach((s) => sidOf.set(norm(s.text), s.sid));
  const paraOfSid = new Map<number, number>(); flatA.forEach((s) => paraOfSid.set(s.sid, s.para));
  // 정답 글 문단 → 예시 글 문단(그대로 남은 문장으로 짝 짓기)
  const revToOrig = new Map<number, number>();
  b.forEach((p, rpi) => { const same = p.find((s) => s.kind === 'same'); if (same) revToOrig.set(rpi, paraOfSid.get(sidOf.get(norm(same.text))!)!); });
  const origParaOf = (rpi: number) => revToOrig.get(rpi) ?? Math.min(rpi, orig.length - 1);
  /** 정답 글에서 이 문장 바로 앞 자리(같은 문단에서 앞의 ‘그대로 남은’ 문장 뒤, 없으면 문단 맨 앞) */
  const posBefore = (rpi: number, si: number): Pos => {
    for (let j = si - 1; j >= 0; j--) { const x = b[rpi][j]; if (x.kind === 'same') return `s${sidOf.get(norm(x.text))}`; }
    return `p${origParaOf(rpi)}`;
  };
  const items: KeyItem[] = [];
  const used = new Set<number>();
  const nNew = new Map<string, number>();
  let anchor = 0;
  b.forEach((p, rpi) => p.forEach((s, si) => {
    if (s.kind === 'same') { anchor = sidOf.get(norm(s.text))!; return; }
    if (s.kind === 'moved') return;
    const nextSame = flatA.find((x) => x.sid > anchor && x.kind === 'same')?.sid ?? Infinity;
    const cands = flatA.filter((x) => x.kind === 'removed' && !used.has(x.sid) && x.sid > anchor && x.sid < nextSame);
    let best: DiffSent | null = null, bs = 0;
    for (const c of cands) { const v = similar(c.text, s.text); if (v > bs) { bs = v; best = c; } }
    const lone = cands.length === 1 && si > 0; // 빠진 문장 바로 그 자리에 새 문장 하나 → 바꾸기
    if (lone && !best) best = cands[0];
    if (best && (bs >= 0.12 || lone)) {
      used.add(best.sid);
      items.push({ id: `s${best.sid}`, t: 's', sid: best.sid, m: 'r', text: s.text });
    } else {
      const pos = posBefore(rpi, si);
      const n = (nNew.get(pos) || 0) + 1; nNew.set(pos, n);
      items.push({ id: `a${pos}${n > 1 ? `_${n}` : ''}`, t: 'a', pos, text: s.text });
    }
  }));
  for (const s of flatA) {
    if (s.kind === 'removed' && !used.has(s.sid)) items.push({ id: `s${s.sid}`, t: 's', sid: s.sid, m: 'd' });
    if (s.kind === 'moved') {
      let to: Pos = 'p0';
      b.forEach((p, rpi) => p.forEach((x, si) => { if (norm(x.text) === norm(s.text)) to = posBefore(rpi, si); }));
      items.push({ id: `s${s.sid}`, t: 's', sid: s.sid, m: 'm', to });
    }
  }
  const order = (x: KeyItem) => {
    if (x.t === 's') return x.sid;
    if (x.pos.startsWith('s')) return Number(x.pos.slice(1)) + 0.5;
    const pi = Number(x.pos.slice(1));
    return (orig[pi]?.sents[0]?.sid ?? 1) - 0.5;
  };
  return items.sort((x, y) => order(x) - order(y));
}

/** 정답(고칠 곳)을 예시 글에 적용해 정답 글을 만든다(빼기·바꾸기·옮기기) */
export function applyKey(paras: Para[], key: KeyItem[]): string {
  const bySid = new Map<number, KeyItem>();
  const movedAt = new Map<Pos, number[]>();
  const textOf = new Map<number, string>();
  paras.forEach((p) => p.sents.forEach((s) => textOf.set(s.sid, s.text)));
  for (const k of key) {
    if (k.t !== 's') continue;
    bySid.set(k.sid, k);
    if (k.m === 'm' && k.to) movedAt.set(k.to, [...(movedAt.get(k.to) || []), k.sid]);
  }
  return paras.map((p, pi) => {
    const out: string[] = [];
    for (const sid of movedAt.get(`p${pi}`) || []) out.push(textOf.get(sid)!);
    for (const s of p.sents) {
      const k = bySid.get(s.sid);
      if (!k || k.t !== 's') out.push(s.text);
      else if (k.m === 'r' && k.text) out.push(k.text);
      for (const sid of movedAt.get(`s${s.sid}`) || []) out.push(textOf.get(sid)!);
    }
    return out.join('\n');
  }).filter(Boolean).join('\n\n');
}
