// Firestore 보안 규칙 시험 — 실행: npm run test:rules
import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, addDoc, collection, getDocs, query, where, writeBatch, serverTimestamp } from 'firebase/firestore';

let env;
const CODE = 'ABC23';
before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-nutcracker',
    firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8080 },
  });
});
after(async () => env?.cleanup());
beforeEach(async () => env.clearFirestore());

const db = (uid) => env.authenticatedContext(uid).firestore();
const work = (uid, name, extra = {}) => ({ title: '눈송이 춤', stage: 'russian', strokes: '[]', strokeCount: 0, authorUid: uid, authorName: name, createdAt: serverTimestamp(), hidden: false, ...extra });

async function makeClass(open = true) {
  const t = db('teacher');
  const b = writeBatch(t);
  b.set(doc(t, 'classes', CODE), { name: '3-2', teacherUid: 'teacher', open, createdAt: serverTimestamp() });
  b.set(doc(t, 'classes', CODE, 'admin', 'pin'), { pin: '123456' });
  b.set(doc(t, 'classes', CODE, 'members', 'teacher'), { nickname: '선생님', role: 'teacher', joinedAt: serverTimestamp() });
  await assertSucceeds(b.commit());
}
const join = (uid, nick = '3번') => setDoc(doc(db(uid), 'classes', CODE, 'members', uid), { nickname: nick, role: 'student', joinedAt: serverTimestamp() });

test('교사가 반을 만들 수 있고, 비밀번호는 아무도 못 읽어요', async () => {
  await makeClass();
  await assertFails(getDoc(doc(db('teacher'), 'classes', CODE, 'admin', 'pin')));
  await assertFails(getDoc(doc(db('s1'), 'classes', CODE, 'admin', 'pin')));
});

test('잘못된 반 코드나 남의 이름으로 반을 만들 수 없어요', async () => {
  await assertFails(setDoc(doc(db('x'), 'classes', 'abc0O'), { name: 'a', teacherUid: 'x', open: true, createdAt: serverTimestamp() }));
  await assertFails(setDoc(doc(db('x'), 'classes', 'XYZ23'), { name: 'a', teacherUid: 'someone', open: true, createdAt: serverTimestamp() }));
});

test('학생은 번호/별명만으로 들어오고, 다른 정보는 저장할 수 없어요', async () => {
  await makeClass();
  await assertSucceeds(join('s1'));
  await assertFails(setDoc(doc(db('s2'), 'classes', CODE, 'members', 's2'), { nickname: '홍길동', role: 'student', joinedAt: serverTimestamp(), phone: '010' }));
  await assertFails(setDoc(doc(db('s3'), 'classes', CODE, 'members', 's3'), { nickname: '이름이너무길어요열세글자요', role: 'student', joinedAt: serverTimestamp() }));
  await assertFails(setDoc(doc(db('s4'), 'classes', CODE, 'members', 'other'), { nickname: '1번', role: 'student', joinedAt: serverTimestamp() }));
});

test('잠긴 반에는 학생이 들어올 수 없어요', async () => {
  await makeClass(false);
  await assertFails(join('s1'));
});

test('학생이 스스로 교사가 될 수 없어요 (비밀번호가 맞아야 함)', async () => {
  await makeClass();
  await assertFails(setDoc(doc(db('s1'), 'classes', CODE, 'members', 's1'), { nickname: '선생님', role: 'teacher', joinedAt: serverTimestamp(), pin: '000000' }));
  await assertSucceeds(setDoc(doc(db('t2'), 'classes', CODE, 'members', 't2'), { nickname: '선생님', role: 'teacher', joinedAt: serverTimestamp(), pin: '123456' }));
});

test('같은 반 학생만 작품을 올리고 볼 수 있어요', async () => {
  await makeClass();
  await join('s1');
  await assertSucceeds(addDoc(collection(db('s1'), 'classes', CODE, 'works'), work('s1', '3번')));
  await assertFails(addDoc(collection(db('s1'), 'classes', CODE, 'works'), work('s1', '다른이름')));     // 별명 바꿔치기
  await assertFails(addDoc(collection(db('s1'), 'classes', CODE, 'works'), work('s1', '3번', { hidden: true, stage: 'tango' })));
  await assertFails(addDoc(collection(db('outsider'), 'classes', CODE, 'works'), work('outsider', '3번')));
  await assertSucceeds(getDocs(query(collection(db('s1'), 'classes', CODE, 'works'), where('hidden', '==', false))));
  await assertFails(getDocs(query(collection(db('outsider'), 'classes', CODE, 'works'), where('hidden', '==', false))));
});

test('숨기기·삭제는 교사만 할 수 있어요', async () => {
  await makeClass();
  await join('s1');
  const ref = await addDoc(collection(db('s1'), 'classes', CODE, 'works'), work('s1', '3번'));
  const p = ['classes', CODE, 'works', ref.id];
  await assertFails(updateDoc(doc(db('s1'), ...p), { hidden: true }));
  await assertFails(deleteDoc(doc(db('s1'), ...p)));
  await assertFails(updateDoc(doc(db('teacher'), ...p), { title: '바꿈' }));
  await assertSucceeds(updateDoc(doc(db('teacher'), ...p), { hidden: true }));
  // 숨긴 작품은 학생에게 안 보여요
  await assertFails(getDoc(doc(db('s1'), ...p)));
  await assertSucceeds(getDoc(doc(db('teacher'), ...p)));
  await assertSucceeds(deleteDoc(doc(db('teacher'), ...p)));
});

test('다른 반 사람은 반 목록을 훑어볼 수 없어요', async () => {
  await makeClass();
  await assertFails(getDocs(collection(db('s9'), 'classes')));
  await assertSucceeds(getDocs(query(collection(db('teacher'), 'classes'), where('teacherUid', '==', 'teacher'))));
});

test('반 삭제는 교사만 할 수 있어요', async () => {
  await makeClass();
  await join('s1');
  await assertFails(deleteDoc(doc(db('s1'), 'classes', CODE)));
  await assertFails(deleteDoc(doc(db('s1'), 'classes', CODE, 'admin', 'pin')));
  await assertFails(deleteDoc(doc(db('outsider'), 'classes', CODE)));
  // 교사: 학생 기록 → 비밀번호 → 반 → 내 기록 순서로 삭제
  await assertSucceeds(deleteDoc(doc(db('teacher'), 'classes', CODE, 'members', 's1')));
  await assertSucceeds(deleteDoc(doc(db('teacher'), 'classes', CODE, 'admin', 'pin')));
  await assertSucceeds(deleteDoc(doc(db('teacher'), 'classes', CODE)));
  await assertSucceeds(deleteDoc(doc(db('teacher'), 'classes', CODE, 'members', 'teacher')));
});
