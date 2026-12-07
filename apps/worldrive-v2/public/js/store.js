// 실시간 저장소 — Firebase Firestore (기본) / 데모 모드(?demo, 한 브라우저 안에서만 동기화)
import { firebaseConfig } from './firebase-config.js';

const qs = new URLSearchParams(location.search);
export const DEMO = qs.has('demo');
// 반(방) 코드 — 교사는 브라우저마다 자동으로 하나씩 만들어지고, 학생은 QR 주소의 room 값으로 들어옵니다.
function roomCode() {
  const clean = (v) => (v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  const fromUrl = clean(qs.get('room'));
  if (qs.has('s')) return fromUrl || null;
  let r = fromUrl;
  try { r = r || clean(localStorage.getItem('worldrive-room')); } catch { /* noop */ }
  if (!r) { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; r = Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => A[n % A.length]).join(''); }
  try { localStorage.setItem('worldrive-room', r); } catch { /* noop */ }
  return r;
}
export const ROOM = roomCode();
const DEFAULT_META = { frozen: false, frozenAt: 0, epoch: 0, visited: [], phase: 'live' };

export const store = { ready: false, error: null, frozen: false, meta: { ...DEFAULT_META }, students: [], plans: [], comments: [] };
const listeners = new Set();
export const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const emit = (what) => listeners.forEach((fn) => fn(what));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)).replace(/-/g, '').slice(0, 20);

export let api = null;

/* ---------- 얼리기 상태 ----------
   교사가 얼리기를 누르면 같은 신호를 두 곳에 보냅니다.
   ① Realtime Database: 연결을 열어 두고 바로 밀어 주는 방식이라 보통 0.1~0.3초 안에 도착합니다.
   ② Firestore: ①이 막힌 환경에서도 전달되도록 하는 예비 경로입니다.
   신호마다 교사 기기의 시각(at)이 붙어 있어, 학생 기기는 둘 중 더 최근 신호를 따릅니다. */
let fast = { on: false, at: -1 };
let fastSet = null;
function recomputeFrozen() {
  const next = fast.at > (store.meta.frozenAt || 0) ? !!fast.on : !!store.meta.frozen;
  if (next !== store.frozen) { store.frozen = next; emit('freeze'); }
}
async function initFast(app, V) {
  const url = firebaseConfig.databaseURL;
  if (!url) return;
  const r = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-database.js`);
  const rdb = r.getDatabase(app, url);
  if (globalThis.__WR_RTDB_EMU) r.connectDatabaseEmulator(rdb, '127.0.0.1', globalThis.__WR_RTDB_EMU);
  const ref = r.ref(rdb, `rooms/${ROOM}/freeze`);
  r.onValue(ref, (s) => {
    const v = s.val();
    if (v && typeof v.at === 'number') { fast = { on: !!v.on, at: v.at }; recomputeFrozen(); }
  }, (e) => console.warn('얼리기 빠른 신호에 연결하지 못해 Firestore로 전달합니다.', e));
  fastSet = (v) => r.set(ref, v);
}

/* ---------- Firestore ---------- */
async function initFirebase() {
  const V = '10.14.1';
  const [{ initializeApp }, f] = await Promise.all([
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`),
  ]);
  const app = initializeApp(firebaseConfig);
  const db = f.getFirestore(app);
  if (globalThis.__WR_FS_EMU) f.connectFirestoreEmulator(db, '127.0.0.1', globalThis.__WR_FS_EMU); // 개발용 에뮬레이터
  initFast(app, V).catch((e) => console.warn('얼리기 빠른 신호를 쓸 수 없어 Firestore로 전달합니다.', e));
  const metaRef = f.doc(db, 'rooms', ROOM, 'meta', 'state');
  const col = (n) => f.collection(db, 'rooms', ROOM, n);
  const one = (n, id) => f.doc(db, 'rooms', ROOM, n, id);
  const onErr = (e) => { store.error = e; emit('error'); };
  const ok = () => { if (store.error) { store.error = null; emit('error'); } };

  f.onSnapshot(metaRef, (s) => {
    store.meta = { ...DEFAULT_META, ...(s.exists() ? s.data() : {}) };
    store.ready = true; ok(); recomputeFrozen(); emit('meta');
  }, onErr);
  for (const name of ['students', 'plans', 'comments']) {
    f.onSnapshot(f.query(col(name), f.orderBy('createdAt')), (s) => {
      store[name] = s.docs.map((d) => ({ id: d.id, ...d.data() }));
      emit(name);
    }, onErr);
  }

  const wipe = async (name) => {
    const snap = await f.getDocs(col(name));
    for (let i = 0; i < snap.docs.length; i += 400) {
      const b = f.writeBatch(db);
      snap.docs.slice(i, i + 400).forEach((d) => b.delete(d.ref));
      await b.commit();
    }
  };

  api = {
    async join(name) { const id = uid(); await f.setDoc(one('students', id), { name, createdAt: Date.now() }); return id; },
    async submitPlan(p) { const id = uid(); await f.setDoc(one('plans', id), { ...p, likes: [], createdAt: Date.now() }); return id; },
    toggleLike: (planId, who, on) => f.updateDoc(one('plans', planId), { likes: on ? f.arrayUnion(who) : f.arrayRemove(who) }),
    addComment: (c) => f.setDoc(one('comments', uid()), { ...c, createdAt: Date.now() }),
    async removePlan(id) {
      await f.deleteDoc(one('plans', id));
      await Promise.all(store.comments.filter((c) => c.planId === id).map((c) => f.deleteDoc(one('comments', c.id))));
    },
    removeComment: (id) => f.deleteDoc(one('comments', id)),
    setMeta: (patch) => f.setDoc(metaRef, patch, { merge: true }),
    setFrozen(on) {
      const at = Date.now();
      const jobs = [f.setDoc(metaRef, { frozen: on, frozenAt: at }, { merge: true })];
      if (fastSet) jobs.unshift(fastSet({ on, at }));
      return Promise.any(jobs);
    },
    markVisited: (cid) => f.setDoc(metaRef, { visited: f.arrayUnion(cid) }, { merge: true }),
    async resetAll() {
      await Promise.all(['students', 'plans', 'comments'].map(wipe));
      const now = Date.now();
      if (fastSet) fastSet({ on: false, at: now }).catch(() => {});
      await f.setDoc(metaRef, { ...DEFAULT_META, frozenAt: now, epoch: now });
    },
  };
}

/* ---------- 데모 모드 ---------- */
function initDemo() {
  const KEY = 'worldrive-demo-db-' + ROOM;
  const ch = 'BroadcastChannel' in window ? new BroadcastChannel(KEY) : null;
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const load = () => {
    const d = read();
    store.meta = { ...DEFAULT_META, ...d.meta };
    for (const n of ['students', 'plans', 'comments']) store[n] = d[n] || [];
    store.ready = true; recomputeFrozen();
    ['meta', 'students', 'plans', 'comments'].forEach(emit);
  };
  const mutate = (fn) => {
    const d = { meta: { ...DEFAULT_META }, students: [], plans: [], comments: [], ...read() };
    fn(d); localStorage.setItem(KEY, JSON.stringify(d)); ch?.postMessage(1); load();
  };
  if (ch) ch.onmessage = load;
  addEventListener('storage', (e) => e.key === KEY && load());
  api = {
    async join(name) { const id = uid(); mutate((d) => d.students.push({ id, name, createdAt: Date.now() })); return id; },
    async submitPlan(p) { const id = uid(); mutate((d) => d.plans.push({ id, ...p, likes: [], createdAt: Date.now() })); return id; },
    async toggleLike(planId, who, on) { mutate((d) => { const p = d.plans.find((x) => x.id === planId); if (!p) return; p.likes = p.likes.filter((x) => x !== who); if (on) p.likes.push(who); }); },
    async addComment(c) { mutate((d) => d.comments.push({ id: uid(), ...c, createdAt: Date.now() })); },
    async removePlan(id) { mutate((d) => { d.plans = d.plans.filter((p) => p.id !== id); d.comments = d.comments.filter((c) => c.planId !== id); }); },
    async removeComment(id) { mutate((d) => { d.comments = d.comments.filter((c) => c.id !== id); }); },
    async setMeta(patch) { mutate((d) => Object.assign(d.meta, patch)); },
    async setFrozen(on) { mutate((d) => Object.assign(d.meta, { frozen: on, frozenAt: Date.now() })); },
    async markVisited(cid) { mutate((d) => { if (!d.meta.visited.includes(cid)) d.meta.visited.push(cid); }); },
    async resetAll() { mutate((d) => { d.students = []; d.plans = []; d.comments = []; const now = Date.now(); d.meta = { ...DEFAULT_META, frozenAt: now, epoch: now }; }); },
  };
  load();
}

export async function initStore() {
  if (!ROOM) return;
  if (DEMO) return initDemo();
  try { await initFirebase(); } catch (e) { store.error = e; emit('error'); throw e; }
}
