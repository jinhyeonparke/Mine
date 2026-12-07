import { initializeApp } from 'firebase/app';
import {
  initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, connectAuthEmulator,
  signInAnonymously, type Auth, type User,
} from 'firebase/auth';
import { getDatabase, connectDatabaseEmulator, goOnline, goOffline, ref, onValue, type Database } from 'firebase/database';

// 공용 프로젝트(jinhyun-edu-apps) 설정. 웹 apiKey 는 공개용 식별자이며, 실제 보호는 보안 규칙이 맡는다.
const firebaseConfig = {
  apiKey: 'AIzaSyBXjhPPo-hqXxFLCzzd_K9o-CH0c9v5ucY',
  authDomain: 'jinhyun-edu-apps.firebaseapp.com',
  databaseURL: 'https://jinhyun-edu-apps-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'jinhyun-edu-apps',
  storageBucket: 'jinhyun-edu-apps.firebasestorage.app',
  messagingSenderId: '244330426585',
  appId: '1:244330426585:web:7114173441376c9a66cec8',
};

export const APP_ID = 'dasi-sseudam';
export const BASE = `apps/${APP_ID}`; // 이 앱은 이 경로 밖을 절대 읽거나 쓰지 않는다
export const ROOM_TTL = 3 * 24 * 60 * 60 * 1000; // 3일 지난 수업방은 정리 대상 (규칙과 같은 값)
export const USE_EMU = import.meta.env.VITE_EMU === '1';

// 서버 시간 차이(스톱워치용)
export let serverOffset = 0;
export const serverNow = () => Date.now() + serverOffset;

export type Client = {
  auth: Auth; db: Database;
  r: (p?: string) => ReturnType<typeof ref>;
  hold: () => () => void;
  withConn: <T>(fn: () => Promise<T>) => Promise<T>;
  currentUser: () => Promise<User | null>;
  ensureAnon: () => Promise<User>;
};

/**
 * 교사용과 학생용 Firebase 연결을 따로 만든다.
 * 같은 브라우저(교사 노트북)에서 교사 화면과 학생 화면을 함께 열어도
 * 로그인이 서로 덮어써지지 않아 학생 답 전송이 거부되는 일이 없다.
 */
function makeClient(name?: string): Client {
  const app = name ? initializeApp(firebaseConfig, name) : initializeApp(firebaseConfig);
  const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
  const db = getDatabase(app);
  if (USE_EMU) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectDatabaseEmulator(db, '127.0.0.1', 9000);
  }
  const r = (p = '') => ref(db, p ? `${BASE}/${p}` : BASE);
  // 실시간 연결은 꼭 필요한 화면에서만 연다(동시 접속 100개를 여러 앱이 나눠 씀)
  let holders = 0;
  let offTimer: ReturnType<typeof setTimeout> | undefined;
  goOffline(db);
  const hold = () => {
    holders++;
    clearTimeout(offTimer);
    goOnline(db);
    let released = false;
    return () => {
      if (released) return;
      released = true;
      holders = Math.max(0, holders - 1);
      if (holders === 0) offTimer = setTimeout(() => { if (holders === 0) goOffline(db); }, 4000);
    };
  };
  const withConn = async <T,>(fn: () => Promise<T>) => { const rel = hold(); try { return await fn(); } finally { rel(); } };
  onValue(ref(db, '.info/serverTimeOffset'), (s) => { serverOffset = s.val() || 0; });
  const currentUser = async () => { await auth.authStateReady(); return auth.currentUser; };
  const ensureAnon = async () => (await currentUser()) || (await signInAnonymously(auth)).user;
  return { auth, db, r, hold, withConn, currentUser, ensureAnon };
}

/** 교사 화면용 */
export const T = makeClient();
/** 학생 화면용(별도 로그인) */
export const S = makeClient('student');

// 교사 화면 코드가 쓰던 이름 그대로
export const { auth, db, r, hold, withConn } = T;
export const isTeacher = (u: User | null | undefined) =>
  !!u && !u.isAnonymous && u.providerData.some((p) => p.providerId === 'password');
