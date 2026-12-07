/** 학생이 고칠 곳마다 고른 방법: d 빼기, m 옮기기(to = 옮긴 자리, s7 = 7번 뒤 / p2 = 3문단 맨 앞), r 바꾸기(x 바꾼 문장), a 더하기(x 더한 문장) */
export type Fix = 'd' | 'm' | 'r' | 'a';
export type FixAns = { m?: Fix; to?: string; x?: string };
/** step: 1~3 활동 단계, 4 = 마지막 화면 / sub: 다 했다고 보낸 단계(0~3) */
export type Ans = {
  step: number;
  sub: number;
  topic: number | null;
  flags: number[];
  fix: Record<string, FixAns>;
  fixIdx: number;
};
export type RespDoc = {
  uid: string; name: string; step: number; sub?: number; topic?: string; flags?: string; fixes?: string; done?: boolean; updatedAt?: number;
};
export const LAST_STEP = 3;
export const END_STEP = 4;
export const MAX_TEXT = 80;

export const FIXES: { k: Fix; label: string; word: string }[] = [
  { k: 'd', label: '빼기', word: '삭제' },
  { k: 'm', label: '옮기기', word: '이동' },
  { k: 'r', label: '바꾸기', word: '대체' },
  { k: 'a', label: '더하기', word: '첨가' },
];
export const fixInfo = (k?: string) => FIXES.find((f) => f.k === k);

export const emptyAns = (): Ans => ({ step: 1, sub: 0, topic: null, flags: [], fix: {}, fixIdx: 0 });

export function encodeAns(a: Ans, uid: string, name: string): Omit<RespDoc, 'updatedAt'> {
  const fix: Record<string, FixAns> = {};
  for (const [id, f] of Object.entries(a.fix)) {
    if (!f.m) continue;
    fix[id] = { m: f.m, ...(f.m === 'm' && f.to !== undefined ? { to: f.to } : {}), ...((f.m === 'r' || f.m === 'a') && f.x ? { x: f.x.slice(0, MAX_TEXT) } : {}) };
  }
  return {
    uid, name, step: a.step, sub: a.sub, topic: a.topic ? String(a.topic) : '', flags: a.flags.join(','),
    fixes: Object.keys(fix).length ? JSON.stringify(fix) : '', done: a.step >= END_STEP,
  };
}

/** 예전 형식(1·2차 버전)의 데이터가 섞여 있어도 깨지지 않게 읽는다 */
export function decodeAns(d: Partial<RespDoc> | null | undefined): Ans {
  const a = emptyAns();
  if (!d) return a;
  a.step = Math.min(END_STEP, Math.max(1, Number(d.step) || 1));
  if (d.done) a.step = END_STEP;
  a.sub = Math.min(3, Math.max(0, Number(d.sub) || (a.step >= END_STEP ? 3 : a.step - 1)));
  a.topic = d.topic ? Number(d.topic) || null : null;
  a.flags = String(d.flags || '').split(',').map(Number).filter((n) => n > 0);
  if (d.fixes && String(d.fixes).startsWith('{')) {
    try {
      const f = JSON.parse(String(d.fixes));
      if (f && typeof f === 'object') {
        for (const v of Object.values<FixAns & { to?: unknown }>(f)) if (typeof v?.to === 'number') v.to = `p${v.to}`; // 예전 형식(문단 번호)
        a.fix = f;
      }
    } catch { /* 무시 */ }
  }
  return a;
}

/** 고칠 곳 하나를 다 했는지 */
export function fixDone(t: { t: 's' | 'a' }, f: FixAns | undefined) {
  if (!f?.m) return false;
  if (t.t === 'a') return !!f.x?.trim();
  if (f.m === 'm') return !!f.to;
  if (f.m === 'r') return !!f.x?.trim();
  return true;
}

/** 이름 다듬기: 앞뒤 공백 제거, 가운데 연속 공백은 하나로, 최대 10자 */
export const cleanName = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, 10);
/** Realtime Database 키로 못 쓰는 글자 */
export const badNameChar = (s: string) => /[.#$[\]/\u0000-\u001f\u007f]/.test(s);
