import fs from 'node:fs';
import { beforeAll, afterAll, beforeEach, describe, it } from 'vitest';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { ref, get, set, update, remove, query, orderByChild, limitToFirst, serverTimestamp } from 'firebase/database';

const P = 'apps/dasi-sseudam';
let env;
const teacher = (uid) => env.authenticatedContext(uid, { firebase: { sign_in_provider: 'password' } }).database();
const student = (uid) => env.authenticatedContext(uid, { firebase: { sign_in_provider: 'anonymous' } }).database();
const nobody = () => env.unauthenticatedContext().database();

const roomData = (owner, status = 'open') => ({
  meta: { owner, createdAt: serverTimestamp(), title: '예시 글' },
  doc: '문장 하나.\n문장 둘.\n\n문장 셋.',
  revised: '문장 하나.\n\n문장 셋.',
  keyTopic: '1', keyT: '[{"id":"s2","t":"s","sid":2}]', keyA: '[{"id":"s2","t":"s","sid":2,"m":"d"}]',
  control: { stage: 1, reveal: false, ansTopic: false, ansFix: false, showRevised: false, status, sw: { running: false, startAt: 0, acc: 0 } },
});
const createRoom = (db, code, owner, status) =>
  update(ref(db, P), {
    [`rooms/${code}`]: roomData(owner, status),
    [`roomIndex/${code}`]: { owner, createdAt: serverTimestamp() },
    [`teachers/${owner}/rooms/${code}`]: { title: '예시 글', createdAt: serverTimestamp() },
  });
const answer = (uid, name, extra = {}) => ({ uid, name, step: 2, sub: 1, topic: '4', flags: '7,13', fixes: '{"s7":{"m":"r","x":"바꾼 문장"}}', done: false, updatedAt: serverTimestamp(), ...extra });
/** 이름으로 입장: names/이름, who/uid, resp/자동id 를 한 번에 */
const join = (db, code, name, uid, rid = 'r_' + uid) =>
  update(ref(db, `${P}/rooms/${code}`), { [`names/${name}`]: rid, [`who/${uid}`]: rid, [`resp/${rid}`]: answer(uid, name, { step: 1, topic: '', flags: '', fixes: '' }) });

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'jinhyun-edu-apps',
    database: { host: '127.0.0.1', port: 9000, rules: fs.readFileSync('rules/shared-rules.json', 'utf8') },
  });
});
afterAll(async () => env && env.cleanup());
beforeEach(async () => {
  await env.clearDatabase();
  await assertSucceeds(createRoom(teacher('tA'), '111111', 'tA'));
  await assertSucceeds(createRoom(teacher('tB'), '222222', 'tB'));
});

describe('로그인 안 한 사람', () => {
  it('아무것도 읽거나 쓸 수 없다', async () => {
    const db = nobody();
    await assertFails(get(ref(db, `${P}/rooms/111111/meta`)));
    await assertFails(get(ref(db, `${P}/rooms/111111/doc`)));
    await assertFails(set(ref(db, `${P}/rooms/111111/names/x`), 'x'));
    await assertFails(createRoom(db, '333333', 'x'));
  });
});

describe('교사', () => {
  it('공유 보관함에 고쳐 쓴 글도 함께 저장할 수 있다', async () => {
    await assertSucceeds(set(ref(teacher('tA'), `${P}/teachers/tA/lib/x1`), { title: 'a', body: 'b.', revised: 'c.', topic: '1', createdAt: 1 }));
  });
  it('익명(학생) 사용자는 수업방을 만들 수 없다', async () => {
    await assertFails(createRoom(student('s1'), '333333', 's1'));
  });
  it('이미 있는 방 코드로는 덮어써서 만들 수 없다', async () => {
    await assertFails(createRoom(teacher('tB'), '111111', 'tB'));
  });
  it('방 코드는 6자리 숫자만', async () => {
    await assertFails(createRoom(teacher('tA'), 'ABC123', 'tA'));
  });
  it('남의 이름(owner)으로 방을 만들 수 없다', async () => {
    await assertFails(update(ref(teacher('tB'), P), { 'rooms/333333': roomData('tA') }));
  });
  it('다른 교사의 학생 답을 읽을 수 없다', async () => {
    await assertSucceeds(get(ref(teacher('tA'), `${P}/rooms/111111/resp`)));
    await assertFails(get(ref(teacher('tB'), `${P}/rooms/111111/resp`)));
  });
  it('다른 교사의 수업을 조작(단계/닫기/삭제/이름 초기화)할 수 없다', async () => {
    const b = teacher('tB');
    await assertFails(set(ref(b, `${P}/rooms/111111/control/stage`), 3));
    await assertFails(set(ref(b, `${P}/rooms/111111/control/status`), 'closed'));
    await assertFails(remove(ref(b, `${P}/rooms/111111`)));
    await assertSucceeds(join(student('s1'), '111111', '김하늘', 's1'));
    await assertFails(remove(ref(b, `${P}/rooms/111111/names/김하늘`)));
    await assertFails(get(ref(b, `${P}/rooms/111111/names`)));
    await assertFails(get(ref(b, `${P}/rooms/111111/revised`)));
    const a = teacher('tA');
    await assertSucceeds(get(ref(a, `${P}/rooms/111111/names`)));
    await assertSucceeds(update(ref(a, `${P}/rooms/111111`), { 'names/김하늘': null, 'who/s1': null, 'resp/r_s1': null }));
  });
  it('다른 교사의 내 방 목록·보관함은 읽을 수 없다', async () => {
    await assertSucceeds(get(ref(teacher('tA'), `${P}/teachers/tA`)));
    await assertFails(get(ref(teacher('tB'), `${P}/teachers/tA`)));
    await assertFails(set(ref(teacher('tB'), `${P}/teachers/tA/lib/x`), { title: 'a', body: 'b', createdAt: 1 }));
  });
  it('공유 보관함: 교사만 읽고, 쓴 사람만 고친다', async () => {
    await assertSucceeds(set(ref(teacher('tA'), `${P}/sharedLib/k1`), { owner: 'tA', title: '글', body: '본문.', createdAt: 1 }));
    await assertSucceeds(get(ref(teacher('tB'), `${P}/sharedLib`)));
    await assertFails(get(ref(student('s1'), `${P}/sharedLib`)));
    await assertFails(set(ref(teacher('tB'), `${P}/sharedLib/k1/title`), '바꿈'));
    await assertFails(remove(ref(teacher('tB'), `${P}/sharedLib/k1`)));
    await assertSucceeds(remove(ref(teacher('tA'), `${P}/sharedLib/k1`)));
  });
  it('3일 지나지 않은 남의 방은 정리(삭제)할 수 없고, 3일 지난 방은 누구나 정리할 수 있다', async () => {
    await assertFails(remove(ref(teacher('tB'), `${P}/rooms/111111`)));
    await assertFails(remove(ref(student('s9'), `${P}/roomIndex/111111`)));
    await env.withSecurityRulesDisabled(async (ctx) => {
      const old = Date.now() - 4 * 86400000;
      const db = ctx.database();
      await set(ref(db, `${P}/rooms/111111/meta/createdAt`), old);
      await set(ref(db, `${P}/roomIndex/111111/createdAt`), old);
    });
    const q = query(ref(student('s9'), `${P}/roomIndex`), orderByChild('createdAt'), limitToFirst(20));
    await assertSucceeds(get(q));
    await assertSucceeds(remove(ref(student('s9'), `${P}/rooms/111111`)));
    await assertSucceeds(remove(ref(student('s9'), `${P}/roomIndex/111111`)));
  });
  it('방 목록 전체를 한꺼번에 읽을 수 없다(인덱스도 20개 제한 쿼리만)', async () => {
    await assertFails(get(ref(teacher('tA'), `${P}/rooms`)));
    await assertFails(get(ref(teacher('tA'), `${P}/roomIndex`)));
  });
});

describe('학생', () => {
  it('방 정보·글·진행 상태는 읽을 수 있다', async () => {
    const s = student('s1');
    await assertSucceeds(get(ref(s, `${P}/rooms/111111/meta`)));
    await assertSucceeds(get(ref(s, `${P}/rooms/111111/doc`)));
    await assertSucceeds(get(ref(s, `${P}/rooms/111111/control`)));
  });
  it('이름으로 입장하고 자기 답을 저장·수정·읽기 할 수 있다', async () => {
    const s = student('s1');
    await assertSucceeds(join(s, '111111', '김하늘', 's1'));
    await assertSucceeds(set(ref(s, `${P}/rooms/111111/resp/r_s1`), answer('s1', '김하늘')));
    await assertSucceeds(set(ref(s, `${P}/rooms/111111/resp/r_s1`), answer('s1', '김하늘', { step: 4, done: true })));
    await assertSucceeds(get(ref(s, `${P}/rooms/111111/resp/r_s1`)));
    await assertSucceeds(get(ref(s, `${P}/rooms/111111/who/s1`)));
  });
  it('같은 방에 같은 이름으로는 두 번 들어올 수 없다', async () => {
    await assertSucceeds(join(student('s1'), '111111', '김하늘', 's1'));
    await assertFails(join(student('s2'), '111111', '김하늘', 's2'));
    await assertSucceeds(join(student('s2'), '111111', '김하늘2', 's2'));
  });
  it('다른 학생의 답을 덮어쓰거나 읽거나 지울 수 없다', async () => {
    await assertSucceeds(join(student('s1'), '111111', '김하늘', 's1'));
    const s2 = student('s2');
    await assertSucceeds(join(s2, '111111', '이바다', 's2'));
    await assertFails(set(ref(s2, `${P}/rooms/111111/resp/r_s1`), answer('s2', '김하늘')));
    await assertFails(set(ref(s2, `${P}/rooms/111111/resp/r_s1`), answer('s1', '김하늘')));
    await assertFails(set(ref(s2, `${P}/rooms/111111/resp/r_s1/step`), 4));
    await assertFails(get(ref(s2, `${P}/rooms/111111/resp/r_s1`)));
    await assertFails(get(ref(s2, `${P}/rooms/111111/resp`)));
    await assertFails(get(ref(s2, `${P}/rooms/111111/names`)));
    await assertFails(get(ref(s2, `${P}/rooms/111111/who/s1`)));
    await assertFails(remove(ref(s2, `${P}/rooms/111111/resp/r_s1`)));
    await assertFails(remove(ref(s2, `${P}/rooms/111111/names/김하늘`)));
  });
  it('남의 이름표를 빼앗아 자기 답에 붙일 수 없다', async () => {
    await assertSucceeds(join(student('s1'), '111111', '김하늘', 's1'));
    const s2 = student('s2');
    await assertSucceeds(join(s2, '111111', '이바다', 's2'));
    await assertFails(set(ref(s2, `${P}/rooms/111111/resp/r_s2`), answer('s2', '김하늘')));
  });
  it('한 기기가 이름 두 개로 들어올 수 없다', async () => {
    const s = student('s1');
    await assertSucceeds(join(s, '111111', '김하늘', 's1'));
    await assertFails(join(s, '111111', '김하늘B', 's1', 'r_other'));
  });
  it('이름 길이(1~10자)·앞뒤 공백 제한', async () => {
    await assertFails(join(student('s1'), '111111', '가나다라마바사아자차카', 's1'));
    await assertFails(join(student('s2'), '111111', ' 김하늘', 's2'));
    await assertSucceeds(join(student('s3'), '111111', '가나다라마바사아자차', 's3'));
  });
  it('닫힌 방에는 입장·저장할 수 없다', async () => {
    await assertSucceeds(join(student('s1'), '111111', '김하늘', 's1'));
    await assertSucceeds(set(ref(teacher('tA'), `${P}/rooms/111111/control/status`), 'closed'));
    await assertFails(set(ref(student('s1'), `${P}/rooms/111111/resp/r_s1`), answer('s1', '김하늘')));
    await assertFails(join(student('s2'), '111111', '이바다', 's2'));
  });
  it('필드 길이·형식이 넘치면 거부(예전 ‘내 글 점검’ 필드도 거부)', async () => {
    const s = student('s1');
    await assertSucceeds(join(s, '111111', '김하늘', 's1'));
    await assertFails(set(ref(s, `${P}/rooms/111111/resp/r_s1`), answer('s1', '김하늘', { flags: '1,'.repeat(81) })));
    await assertFails(set(ref(s, `${P}/rooms/111111/resp/r_s1`), answer('s1', '김하늘', { step: 5 })));
    await assertFails(set(ref(s, `${P}/rooms/111111/resp/r_s1`), answer('s1', '김하늘', { mine: '{}' })));
    await assertFails(set(ref(s, `${P}/rooms/111111/resp/r_s1`), answer('s1', '김바뀜')));
  });
  it('학생은 수업 진행(단계·공개·스톱워치)을 바꿀 수 없다', async () => {
    const s = student('s1');
    await assertFails(set(ref(s, `${P}/rooms/111111/control/stage`), 3));
    await assertFails(set(ref(s, `${P}/rooms/111111/control/ansFix`), true));
    await assertFails(set(ref(s, `${P}/rooms/111111/control/reveal`), true));
    await assertFails(set(ref(s, `${P}/rooms/111111/control/showRevised`), true));
    await assertFails(set(ref(s, `${P}/rooms/111111/control/sw/running`), true));
    await assertFails(set(ref(s, `${P}/rooms/111111/summary`), '{}'));
  });
  it('정답(중심 문장·고칠 자리·정답 전체)은 교사가 단추를 누를 때만 학생이 읽는다', async () => {
    const s = student('s1');
    for (const k of ['keyTopic', 'keyT', 'keyA']) await assertFails(get(ref(s, `${P}/rooms/111111/${k}`)));
    await assertFails(get(ref(teacher('tB'), `${P}/rooms/111111/keyA`)));
    await assertSucceeds(get(ref(teacher('tA'), `${P}/rooms/111111/keyA`)));
    await assertSucceeds(update(ref(teacher('tA'), `${P}/rooms/111111/control`), { ansTopic: true }));
    await assertSucceeds(get(ref(s, `${P}/rooms/111111/keyTopic`)));
    await assertFails(get(ref(s, `${P}/rooms/111111/keyT`)));
    await assertSucceeds(update(ref(teacher('tA'), `${P}/rooms/111111/control`), { ansFix: true }));
    await assertSucceeds(get(ref(s, `${P}/rooms/111111/keyT`)));
    await assertFails(get(ref(s, `${P}/rooms/111111/keyA`)));
    await assertSucceeds(update(ref(teacher('tA'), `${P}/rooms/111111/control`), { showRevised: true }));
    await assertSucceeds(get(ref(s, `${P}/rooms/111111/keyA`)));
    await assertFails(set(ref(s, `${P}/rooms/111111/control/ansTopic`), false));
    await assertFails(set(ref(s, `${P}/rooms/111111/keyA`), '[]'));
  });
  it('고쳐 쓴 문장 길이 제한·다 했어요 단계 범위', async () => {
    const s = student('s1');
    await assertSucceeds(join(s, '111111', '김하늘', 's1'));
    await assertSucceeds(set(ref(s, `${P}/rooms/111111/resp/r_s1`), answer('s1', '김하늘', { sub: 3, step: 4 })));
    await assertFails(set(ref(s, `${P}/rooms/111111/resp/r_s1`), answer('s1', '김하늘', { sub: 4 })));
    await assertFails(set(ref(s, `${P}/rooms/111111/resp/r_s1`), answer('s1', '김하늘', { fixes: 'x'.repeat(2501) })));
  });
  it('결과 요약·고쳐 쓴 글은 교사가 공개했을 때만 학생이 읽는다', async () => {
    await assertSucceeds(set(ref(teacher('tA'), `${P}/rooms/111111/summary`), '{"n":0}'));
    await assertFails(get(ref(student('s1'), `${P}/rooms/111111/summary`)));
    await assertFails(get(ref(student('s1'), `${P}/rooms/111111/revised`)));
    await assertSucceeds(set(ref(teacher('tA'), `${P}/rooms/111111/control/reveal`), true));
    await assertSucceeds(set(ref(teacher('tA'), `${P}/rooms/111111/control/showRevised`), true));
    await assertSucceeds(get(ref(student('s1'), `${P}/rooms/111111/summary`)));
    await assertSucceeds(get(ref(student('s1'), `${P}/rooms/111111/revised`)));
  });
});

describe('다른 앱 영역 보호', () => {
  it('이 앱 사용자는 apps/dasi-sseudam 밖 임의 경로에 쓸 수 없다', async () => {
    await assertFails(set(ref(teacher('tA'), `apps/dasi-sseudam/zzz`), 1));
    await assertFails(set(ref(teacher('tA'), `apps/other-app/x`), 1));
    await assertFails(set(ref(teacher('tA'), `x`), 1));
    await assertFails(get(ref(teacher('tA'), `apps/articlass`)));
  });
});
