// 반 공유 기능: 익명 로그인, 반 만들기·들어가기, 작품 올리기·보기·숨기기·삭제
//  Firebase는 반 기능을 쓸 때만 불러와요 (그림 그리기는 인터넷 없이도 가벼워요)
import { firebaseConfig } from './config.js';

const USE_EMULATOR = import.meta.env.VITE_USE_EMULATOR === '1';
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // 헷갈리는 0 O 1 I L 제외
const SESSION_KEY = 'nutcracker.session';

export const firebaseReady = () => USE_EMULATOR || !!firebaseConfig.apiKey;

let fb = null; // { db, auth, uid, fs(모듈) }

async function connect() {
  if (fb) return fb;
  if (!firebaseReady()) throw new Error('NO_CONFIG');
  const [{ initializeApp }, authMod, fs] = await Promise.all([
    import('firebase/app'), import('firebase/auth'), import('firebase/firestore'),
  ]);
  const cfg = USE_EMULATOR ? { apiKey: 'demo-key', projectId: 'demo-nutcracker', authDomain: 'localhost' } : firebaseConfig;
  const app = initializeApp(cfg);
  const auth = authMod.getAuth(app);
  const db = fs.getFirestore(app);
  if (USE_EMULATOR) {
    const host = location.hostname || 'localhost';
    authMod.connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true });
    fs.connectFirestoreEmulator(db, host, 8080);
  }
  const cred = await authMod.signInAnonymously(auth);
  fb = { db, auth, uid: cred.user.uid, fs };
  return fb;
}

export async function getUid() { return (await connect()).uid; }

// ── 세션 (이 기기에서 들어가 있는 반) ───────────────────────────
export const session = {
  get() { try { return JSON.parse(localStorage.getItem(SESSION_KEY)) || null; } catch { return null; } },
  set(v) { try { localStorage.setItem(SESSION_KEY, JSON.stringify(v)); } catch { /* 무시 */ } },
  clear() { try { localStorage.removeItem(SESSION_KEY); } catch { /* 무시 */ } },
};

/**
 * 학생 기기 잠금: QR(학생 링크)로 들어온 기기는 '학생 전용'이 돼요.
 * 이 기기에서 기본 주소를 열어도 교사 화면이 아니라 그 반 학생 화면으로 가요.
 * 교사 비밀번호를 확인해야만 풀려요.
 */
const STUDENT_KEY = 'nutcracker.studentDevice';
export const studentLock = {
  get() { try { return localStorage.getItem(STUDENT_KEY) || null; } catch { return null; } },
  set(code) { try { localStorage.setItem(STUDENT_KEY, code); } catch { /* 무시 */ } },
  clear() { try { localStorage.removeItem(STUDENT_KEY); } catch { /* 무시 */ } },
};

/** 교사가 이 기기에서 만든/들어간 반 코드 기억 */
const TEACHER_KEY = 'nutcracker.teacherClasses';
export function rememberTeacherClass(code) {
  try {
    const list = JSON.parse(localStorage.getItem(TEACHER_KEY) || '[]').filter((c) => c !== code);
    list.unshift(code);
    localStorage.setItem(TEACHER_KEY, JSON.stringify(list.slice(0, 20)));
  } catch { /* 무시 */ }
}
function rememberedTeacherClasses() {
  try { return JSON.parse(localStorage.getItem(TEACHER_KEY) || '[]'); } catch { return []; }
}

export function normalizeCode(raw) {
  return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
}

function randomCode() {
  const arr = new Uint32Array(5);
  crypto.getRandomValues(arr);
  return [...arr].map((n) => CODE_CHARS[n % CODE_CHARS.length]).join('');
}

/** 교사용 주소 (기본 주소) */
export function teacherLink() {
  const url = new URL(location.href);
  url.search = '';
  url.hash = '';
  return url.toString();
}

/** 학생용 링크 (QR 코드에 들어가는 주소) */
export function studentLink(code) {
  const url = new URL(location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('class', code);
  return url.toString();
}

// ── 반 ──────────────────────────────────────────────────────
export async function getClass(code) {
  const { db, fs } = await connect();
  const snap = await fs.getDoc(fs.doc(db, 'classes', code));
  return snap.exists() ? { code, ...snap.data() } : null;
}

/** 새 반 만들기 → 코드 */
export async function createClass(name, pin) {
  const { db, fs, uid } = await connect();
  for (let tries = 0; tries < 6; tries++) {
    const code = randomCode();
    const ref = fs.doc(db, 'classes', code);
    if ((await fs.getDoc(ref)).exists()) continue;
    const batch = fs.writeBatch(db);
    batch.set(ref, { name, teacherUid: uid, open: true, createdAt: fs.serverTimestamp() });
    batch.set(fs.doc(db, 'classes', code, 'admin', 'pin'), { pin });
    batch.set(fs.doc(db, 'classes', code, 'members', uid), { nickname: '선생님', role: 'teacher', joinedAt: fs.serverTimestamp() });
    await batch.commit();
    rememberTeacherClass(code);
    return code;
  }
  throw new Error('반 코드를 만들지 못했어요. 다시 해 주세요.');
}

/** 이 기기 교사의 반 목록 */
export async function listMyClasses() {
  const { db, fs, uid } = await connect();
  const found = new Map();
  const q = fs.query(fs.collection(db, 'classes'), fs.where('teacherUid', '==', uid));
  for (const d of (await fs.getDocs(q)).docs) found.set(d.id, { code: d.id, ...d.data() });
  for (const code of rememberedTeacherClasses()) {
    if (found.has(code)) continue;
    try { if (await myRole(code) === 'teacher') { const c = await getClass(code); if (c) found.set(code, c); } } catch { /* 무시 */ }
  }
  return [...found.values()].sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
}

export async function setClassOpen(code, open) {
  const { db, fs } = await connect();
  await fs.updateDoc(fs.doc(db, 'classes', code), { open });
}

/** 이 기기의 역할: 'teacher' | 'student' | null */
export async function myRole(code) {
  const { db, fs, uid } = await connect();
  try {
    const m = await fs.getDoc(fs.doc(db, 'classes', code, 'members', uid));
    return m.exists() ? m.data().role : null;
  } catch { return null; }
}

/** 학생으로 들어가기 (이름) */
export async function joinAsStudent(code, nickname) {
  const { db, fs, uid } = await connect();
  const ref = fs.doc(db, 'classes', code, 'members', uid);
  const cur = await fs.getDoc(ref).catch(() => null);
  if (cur?.exists()) {
    if (cur.data().role === 'teacher') return 'teacher';
    if (cur.data().nickname === nickname) return 'student';
    await fs.deleteDoc(ref); // 이름 바꾸기
  }
  await fs.setDoc(ref, { nickname, role: 'student', joinedAt: fs.serverTimestamp() });
  return 'student';
}

/** 다른 기기에서 교사로 들어가기 (교사 비밀번호) */
export async function joinAsTeacher(code, pin) {
  const { db, fs, uid } = await connect();
  const ref = fs.doc(db, 'classes', code, 'members', uid);
  const cur = await fs.getDoc(ref).catch(() => null);
  if (cur?.exists()) {
    if (cur.data().role === 'teacher') { rememberTeacherClass(code); return; }
    await fs.deleteDoc(ref);
  }
  await fs.setDoc(ref, { nickname: '선생님', role: 'teacher', pin, joinedAt: fs.serverTimestamp() });
  rememberTeacherClass(code);
}

// ── 작품 ────────────────────────────────────────────────────
/** 작품 올리기. strokes 는 StrokeStore.toJSON() 결과 */
export async function uploadWork(code, { title, stage, strokes, authorName }) {
  const { db, fs, uid } = await connect();
  const json = JSON.stringify(strokes);
  if (json.length > 700000) throw new Error('TOO_BIG');
  await fs.addDoc(fs.collection(db, 'classes', code, 'works'), {
    title, stage, strokes: json, strokeCount: strokes.length,
    authorUid: uid, authorName, createdAt: fs.serverTimestamp(), hidden: false,
  });
}

/** 작품 목록을 실시간으로 받아요. 반환: 구독 끊기 함수 */
export async function watchWorks(code, isTeacher, onList, onError) {
  const { db, fs } = await connect();
  const col = fs.collection(db, 'classes', code, 'works');
  const q = isTeacher ? col : fs.query(col, fs.where('hidden', '==', false));
  return fs.onSnapshot(q, (snap) => {
    const list = snap.docs.map((d) => {
      const w = d.data();
      return { id: d.id, ...w, createdMs: w.createdAt?.toMillis ? w.createdAt.toMillis() : Date.now() };
    });
    list.sort((a, b) => b.createdMs - a.createdMs);
    onList(list);
  }, onError);
}

export async function setWorkHidden(code, id, hidden) {
  const { db, fs } = await connect();
  await fs.updateDoc(fs.doc(db, 'classes', code, 'works', id), { hidden });
}

export async function deleteWork(code, id) {
  const { db, fs } = await connect();
  await fs.deleteDoc(fs.doc(db, 'classes', code, 'works', id));
}

/** 반 전체 작품 초기화 (교사) */
export async function resetWorks(code) {
  const { db, fs } = await connect();
  const snap = await fs.getDocs(fs.collection(db, 'classes', code, 'works'));
  let batch = fs.writeBatch(db);
  let n = 0;
  for (const d of snap.docs) {
    batch.delete(d.ref);
    if (++n % 400 === 0) { await batch.commit(); batch = fs.writeBatch(db); }
  }
  await batch.commit();
  return snap.size;
}

/**
 * 반 삭제 (교사): 작품 → 학생 기록 → 교사 비밀번호 → 반 → 내 기록 순서로 지워요.
 * (보안 규칙이 '교사인지'를 반 정보로 확인하기 때문에 반 문서는 거의 마지막에 지워요)
 */
export async function deleteClass(code) {
  const { db, fs, uid } = await connect();
  const commitAll = async (refs) => {
    for (let i = 0; i < refs.length; i += 400) {
      const batch = fs.writeBatch(db);
      for (const r of refs.slice(i, i + 400)) batch.delete(r);
      await batch.commit();
    }
  };
  const works = await fs.getDocs(fs.collection(db, 'classes', code, 'works'));
  await commitAll(works.docs.map((d) => d.ref));
  const members = await fs.getDocs(fs.collection(db, 'classes', code, 'members'));
  await commitAll(members.docs.filter((d) => d.id !== uid).map((d) => d.ref));
  await fs.deleteDoc(fs.doc(db, 'classes', code, 'admin', 'pin'));
  await fs.deleteDoc(fs.doc(db, 'classes', code));
  await fs.deleteDoc(fs.doc(db, 'classes', code, 'members', uid)).catch(() => {});
  forgetTeacherClass(code);
  const s = session.get();
  if (s?.code === code) session.clear();
}

function forgetTeacherClass(code) {
  try {
    const list = JSON.parse(localStorage.getItem(TEACHER_KEY) || '[]').filter((c) => c !== code);
    localStorage.setItem(TEACHER_KEY, JSON.stringify(list));
  } catch { /* 무시 */ }
}
