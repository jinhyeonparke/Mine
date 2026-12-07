// Firebase 연결 + 실시간 연결 관리 (필요할 때만 연결, 안 쓰면 끊기)
import { initializeApp } from 'firebase/app';
import {
  initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, onAuthStateChanged,
  signInAnonymously, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  sendPasswordResetEmail, signOut, connectAuthEmulator,
} from 'firebase/auth';
import {
  getDatabase, ref, onValue, get, update, set, remove, push, serverTimestamp,
  goOnline, goOffline, connectDatabaseEmulator, query, orderByKey, startAt, endAt,
} from 'firebase/database';

const cfg = window.FIREBASE_CONFIG || {};
export const configOk = /^[\x21-\x7e]{30,}$/.test(cfg.apiKey || '');
export const app = initializeApp(cfg);
export const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
auth.languageCode = 'ko';
export const db = getDatabase(app);
if (__EMU__) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectDatabaseEmulator(db, '127.0.0.1', 9000);
}

export const ROOT = 'apps/articlass';
export const TS = serverTimestamp;
export { onAuthStateChanged, signInAnonymously, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, signOut };
export const newKey = (path) => push(ref(db, `${ROOT}/${path}`)).key;

// ---------- 연결 관리 ----------
let subs = 0, pending = 0, online = true, offTimer = null, hiddenTimer = null;
const IDLE_MS = 15000;      // 실시간 화면이 없으면 15초 뒤 연결 끊기
const HIDDEN_MS = 60000;    // 화면을 1분 넘게 안 보면 연결 끊기
function wantOnline() {
  clearTimeout(offTimer);
  if (!online) { goOnline(db); online = true; }
}
function maybeOffline() {
  clearTimeout(offTimer);
  if (subs === 0 && pending === 0) offTimer = setTimeout(() => {
    if (subs === 0 && pending === 0 && online) { goOffline(db); online = false; }
  }, IDLE_MS);
}
document.addEventListener('visibilitychange', () => {
  clearTimeout(hiddenTimer);
  if (document.hidden) {
    hiddenTimer = setTimeout(() => { if (online && pending === 0) { goOffline(db); online = false; } }, HIDDEN_MS);
  } else if (subs > 0) wantOnline();
});

/** 실시간 듣기. 돌려준 함수를 부르면 연결을 닫음 */
export function listen(path, cb, onErr) {
  wantOnline(); subs++;
  let closed = false;
  const off = onValue(ref(db, `${ROOT}/${path}`), (s) => cb(s.val()), (e) => { console.warn('listen', path, e.code); onErr && onErr(e); });
  return () => { if (closed) return; closed = true; off(); subs--; maybeOffline(); };
}
async function op(fn) {
  wantOnline(); pending++;
  try { return await fn(); } finally { pending--; maybeOffline(); }
}
export const once = (path) => op(async () => (await get(ref(db, `${ROOT}/${path}`))).val());
/** 날짜 범위로 한 번만 읽기 (키가 from~to 인 것만) */
export const onceRange = (path, from, to) => op(async () => (await get(query(ref(db, `${ROOT}/${path}`), orderByKey(), startAt(from), endAt(to)))).val());
export const patch = (path, obj) => op(() => update(ref(db, path ? `${ROOT}/${path}` : ROOT), obj));
export const put = (path, v) => op(() => set(ref(db, `${ROOT}/${path}`), v));
export const del = (path) => op(() => remove(ref(db, `${ROOT}/${path}`)));

// 연결 상태 / 서버 시간 (이 둘은 연결을 새로 열지 않음)
let offset = 0;
onValue(ref(db, '.info/serverTimeOffset'), (s) => { offset = s.val() || 0; });
export const now = () => Date.now() + offset;
const connCbs = new Set();
let connected = false;
onValue(ref(db, '.info/connected'), (s) => { connected = !!s.val(); connCbs.forEach((f) => f(connected, subs)); });
export const onConn = (f) => { connCbs.add(f); return () => connCbs.delete(f); };
export const activeSubs = () => subs;

// 한국 시간 기준 날짜
const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' });
export const dayKey = (t = now()) => fmt.format(new Date(t));
export const today = () => dayKey();
