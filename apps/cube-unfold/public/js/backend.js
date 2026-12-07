// Firebase Realtime Database 연결 계층
// · firebase-config.js 를 채우면 실제 Firebase(익명 로그인 + Realtime Database)를 사용합니다.
// · 채우기 전에는 같은 브라우저 안에서만 동작하는 "데모 모드"(localStorage)로 실행됩니다.
import { firebaseConfig, APP_ID } from './firebase-config.js';

// 공용 프로젝트: 이 앱의 모든 데이터는 apps/<APP_ID>/ 아래에만 저장 (다른 앱과 섞이지 않음)
const BASE = `apps/${APP_ID}`;

const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
export const DEMO = !firebaseConfig.apiKey || firebaseConfig.apiKey.startsWith('YOUR_');

let api = null;

export async function initBackend() {
  if (api) return api;
  api = DEMO ? demoBackend() : await firebaseBackend();
  return api;
}

async function firebaseBackend() {
  const [{ initializeApp }, A, D] = await Promise.all([
    import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-database.js')
  ]);
  const app = initializeApp(firebaseConfig);
  const auth = A.getAuth(app);
  // 개발용: localhost?emu 로 열면 내 컴퓨터의 Firebase 에뮬레이터에 연결 (실제 서비스에는 영향 없음)
  const EMU = location.hostname === 'localhost' && new URLSearchParams(location.search).has('emu');
  if (EMU) A.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  await A.setPersistence(auth, A.browserLocalPersistence).catch(() => {});
  const uid = await new Promise((res, rej) => {
    const off = A.onAuthStateChanged(auth, (u) => {
      if (u) { off(); res(u.uid); } else A.signInAnonymously(auth).catch(rej);
    });
  });
  const db = D.getDatabase(app);
  if (EMU) D.connectDatabaseEmulator(db, '127.0.0.1', 9000);
  const R = (p) => D.ref(db, p ? `${BASE}/${p}` : BASE);
  let offset = 0;
  D.onValue(D.ref(db, '.info/serverTimeOffset'), s => { offset = s.val() || 0; });
  return {
    demo: false, uid,
    TS: D.serverTimestamp(),
    now: () => Date.now() + offset,
    get: async (p) => (await D.get(R(p))).val(),
    set: (p, v) => D.set(R(p), v),
    update: (p, v) => D.update(R(p), v),
    remove: (p) => D.remove(R(p)),
    on: (p, cb) => D.onValue(R(p), s => cb(s.val()), () => cb(null)),
    onConnected: (cb) => D.onValue(D.ref(db, '.info/connected'), s => cb(!!s.val())),
    onDisconnectSet: (p, v) => D.onDisconnect(R(p)).set(v),
    queryOld: async (p, child, endAtVal, limit) => {
      const q = D.query(R(p), D.orderByChild(child), D.endAt(endAtVal), D.limitToFirst(limit));
      return (await D.get(q)).val();
    }
  };
}

// ─────────── 데모 모드: localStorage 를 작은 데이터베이스처럼 사용 (탭끼리 동기화) ───────────
function demoBackend() {
  const KEY = 'netapp-demo-db';
  let uid = sessionStorage.getItem('demo-uid');
  if (!uid) { uid = 'demo_' + Math.random().toString(36).slice(2, 10); sessionStorage.setItem('demo-uid', uid); }
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const write = (o) => { localStorage.setItem(KEY, JSON.stringify(o)); fire(); };
  const parts = (p) => p.split('/').filter(Boolean);
  const getAt = (o, p) => parts(p).reduce((a, k) => (a == null ? null : a[k] ?? null), o);
  const TS = { '.sv': 'timestamp' };
  const resolve = (v) => {
    if (v && typeof v === 'object') {
      if (v['.sv']) return Date.now();
      const o = {}; for (const k in v) { const r = resolve(v[k]); if (r !== null && r !== undefined) o[k] = r; } return o;
    }
    return v;
  };
  const setAt = (o, p, v) => {
    const ks = parts(p); let cur = o;
    for (let i = 0; i < ks.length - 1; i++) { if (typeof cur[ks[i]] !== 'object' || cur[ks[i]] === null) cur[ks[i]] = {}; cur = cur[ks[i]]; }
    const last = ks[ks.length - 1];
    if (v === null || v === undefined) delete cur[last]; else cur[last] = resolve(v);
  };
  const subs = new Set();
  const fire = () => { const o = read(); subs.forEach(s => { const v = JSON.stringify(getAt(o, s.p)); if (v !== s.last) { s.last = v; s.cb(JSON.parse(v ?? 'null')); } }); };
  window.addEventListener('storage', (e) => { if (e.key === KEY) fire(); });
  return {
    demo: true, uid, TS,
    now: () => Date.now(),
    get: async (p) => getAt(read(), p),
    set: async (p, v) => { const o = read(); setAt(o, p, v); write(o); },
    update: async (p, v) => { const o = read(); for (const k in v) setAt(o, (p + '/' + k).replace(/^\/+/, ''), v[k]); write(o); },
    remove: async (p) => { const o = read(); setAt(o, p, null); write(o); },
    on: (p, cb) => { const s = { p, cb, last: undefined }; subs.add(s); setTimeout(fire, 0); return () => subs.delete(s); },
    onConnected: (cb) => { setTimeout(() => cb(true), 0); return () => {}; },
    onDisconnectSet: async () => {},
    queryOld: async (p, child, endAtVal, limit) => {
      const o = getAt(read(), p) || {}; const r = {};
      Object.entries(o).filter(([, v]) => v[child] <= endAtVal).slice(0, limit).forEach(([k, v]) => r[k] = v);
      return r;
    }
  };
}
