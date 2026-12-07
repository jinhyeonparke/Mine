// 가짜 학생 N명(기본 35)이 이름으로 들어와 동시에 1~3단계를 하는 시뮬레이션 (에뮬레이터 전용, 브라우저 없이)
// 사용: 터미널1) npm run emu   터미널2) npm run simulate   (또는 node scripts/simulate.mjs 35 [이미 열린 방 코드])
import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, signInAnonymously, createUserWithEmailAndPassword } from 'firebase/auth';
import { getDatabase, connectDatabaseEmulator, ref, update, set, get, push, serverTimestamp, goOffline } from 'firebase/database';

const cfg = { apiKey: 'demo-key', projectId: 'jinhyun-edu-apps', databaseURL: 'http://127.0.0.1:9000?ns=jinhyun-edu-apps-default-rtdb' };
const P = 'apps/dasi-sseudam';
const N = Number(process.argv[2] || 35);
const JOIN_ONLY = process.argv[3];
function client(name) {
  const app = initializeApp(cfg, name);
  const auth = getAuth(app); connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const db = getDatabase(app); connectDatabaseEmulator(db, '127.0.0.1', 9000);
  return { auth, db };
}
const T = client('teacher');
const tu = (await createUserWithEmailAndPassword(T.auth, `sim${Date.now()}@test.kr`, 'pw123456')).user;
const code = JOIN_ONLY || String(100000 + Math.floor(Math.random() * 900000));
const keyA = [{ id: 'as1', t: 'a', pos: 's1', text: '새 문장.' }, { id: 's2', t: 's', sid: 2, m: 'd' }, { id: 's3', t: 's', sid: 3, m: 'r', text: '바꾼 셋.' }];
const keyT = keyA.map((k) => (k.t === 's' ? { id: k.id, t: 's', sid: k.sid } : { id: k.id, t: 'a', pos: k.pos }));
if (!JOIN_ONLY) await update(ref(T.db, P), {
  [`rooms/${code}`]: {
    meta: { owner: tu.uid, createdAt: serverTimestamp(), title: '시뮬레이션' },
    doc: '하나.\n둘.\n\n셋.\n넷.', revised: '하나.\n새 문장.\n\n바꾼 셋.\n넷.', keyTopic: '1', keyT: JSON.stringify(keyT), keyA: JSON.stringify(keyA),
    control: { stage: 3, reveal: false, ansTopic: false, ansFix: true, showRevised: false, status: 'open', sw: { running: false, startAt: 0, acc: 0 } },
  },
  [`roomIndex/${code}`]: { owner: tu.uid, createdAt: serverTimestamp() },
  [`teachers/${tu.uid}/rooms/${code}`]: { title: '시뮬레이션', createdAt: serverTimestamp() },
});
console.log(`방 ${code}${JOIN_ONLY ? ' (기존 방)' : ''}, 학생 ${N}명 동시 입장·제출 시작`);

const expect = { topic: {}, flag: {}, fix: {} };
const t0 = Date.now();
const results = await Promise.allSettled(Array.from({ length: N }, async (_, i) => {
  const no = i + 1, name = `학생${String(no).padStart(2, '0')}`;
  const S = client(`s${no}`);
  const u = (await signInAnonymously(S.auth)).user;
  const rid = push(ref(S.db, `${P}/rooms/${code}/resp`)).key;
  const base = { uid: u.uid, name, topic: '', flags: '', fixes: '', done: false };
  await update(ref(S.db, `${P}/rooms/${code}`), { [`names/${name}`]: rid, [`who/${u.uid}`]: rid, [`resp/${rid}`]: { ...base, step: 1, sub: 0, updatedAt: serverTimestamp() } });
  const topic = no % 3 === 0 ? 3 : 1;
  const flags = no % 2 ? [2, 3] : [2];
  const fix = { as1: { m: 'a', x: `${name} 더함` }, s2: { m: no % 2 ? 'd' : 'm', ...(no % 2 ? {} : { to: 's4' }) }, s3: { m: 'r', x: `${name} 바꿈` } };
  const w = (step, sub, extra) => set(ref(S.db, `${P}/rooms/${code}/resp/${rid}`), { ...base, step, sub, done: step === 4, updatedAt: serverTimestamp(), ...extra });
  await w(1, 1, { topic: String(topic) });
  await w(2, 2, { topic: String(topic), flags: flags.join(',') });
  await w(4, 3, { topic: String(topic), flags: flags.join(','), fixes: JSON.stringify(fix) });
  expect.topic[topic] = (expect.topic[topic] || 0) + 1;
  flags.forEach((f) => { expect.flag[f] = (expect.flag[f] || 0) + 1; });
  for (const [id, f] of Object.entries(fix)) { (expect.fix[id] ||= {})[f.m] = ((expect.fix[id] || {})[f.m] || 0) + 1; }
  goOffline(S.db);
}));
const ok = results.filter((r) => r.status === 'fulfilled').length;
console.log(`제출 성공 ${ok}/${N} (${Date.now() - t0}ms)`);
results.filter((r) => r.status === 'rejected').forEach((r) => console.log('  실패:', r.reason?.message));
if (JOIN_ONLY) process.exit(ok === N ? 0 : 1);

const resp = (await get(ref(T.db, `${P}/rooms/${code}/resp`))).val() || {};
const got = { topic: {}, flag: {}, fix: {} };
for (const d of Object.values(resp)) {
  if (d.topic) got.topic[d.topic] = (got.topic[d.topic] || 0) + 1;
  for (const f of String(d.flags || '').split(',').filter(Boolean)) got.flag[f] = (got.flag[f] || 0) + 1;
  for (const [id, f] of Object.entries(d.fixes ? JSON.parse(d.fixes) : {})) { (got.fix[id] ||= {})[f.m] = ((got.fix[id] || {})[f.m] || 0) + 1; }
}
const norm = (o) => JSON.stringify(o, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).map(([a, b]) => [String(a), b]).sort()) : v));
const same = norm(got) === norm(expect);
console.log('주제 문장:', got.topic, ' 벗어남:', got.flag, ' 고쳐 쓰기:', JSON.stringify(got.fix));
console.log(`집계 일치: ${same ? '✅' : '❌'}  (응답 ${Object.keys(resp).length}개)`);
goOffline(T.db);
process.exit(same && ok === N ? 0 : 1);
