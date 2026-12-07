// 데이터 저장소: Firebase Firestore (설정 시) 또는 로컬 체험 모드(localStorage)
import { firebaseConfig } from './firebase-config.js';

export const isConfigured =
  !!(firebaseConfig && firebaseConfig.apiKey && !String(firebaseConfig.apiKey).startsWith('YOUR'));

export const uid = () =>
  Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

const freshRoom = () => ({ status: 'waiting', sessionId: uid(), updatedAt: Date.now() });

// 반(교실)마다 따로 쓰는 방 코드: 헷갈리는 글자(0/O, 1/I/L)를 뺀 대문자·숫자 5자리
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const newRoomCode = () => Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
export const cleanRoomCode = (v) => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
export const isRoomCode = (v) => /^[A-Z0-9]{5}$/.test(v || '');

async function createFirebaseStore(roomId) {
  const V = '10.12.2';
  const { initializeApp } = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`);
  const {
    getFirestore, doc, collection, onSnapshot, setDoc, getDoc, getDocs, writeBatch, increment, connectFirestoreEmulator
  } = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`);

  const db = getFirestore(initializeApp(firebaseConfig));
  // 개발용: 내 컴퓨터(localhost)에서 ?emu 를 붙여 열면 Firestore 시험용 서버(에뮬레이터)에 연결해요. 배포된 사이트에는 영향 없어요.
  if (['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).has('emu')) connectFirestoreEmulator(db, '127.0.0.1', 8080);
  const roomRef = doc(db, 'earthGame', roomId);
  const playersCol = collection(db, 'earthGame', roomId, 'players');
  const resultsCol = collection(db, 'earthGame', roomId, 'results');
  const statsCol = collection(db, 'earthGame', roomId, 'stats');
  const list = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));

  return {
    mode: 'firebase',
    async ensureRoom() {
      const s = await getDoc(roomRef);
      if (!s.exists()) await setDoc(roomRef, freshRoom());
    },
    watchRoom: (cb) => onSnapshot(roomRef, (s) => cb(s.exists() ? s.data() : null)),
    setRoom: (p) => setDoc(roomRef, { ...p, updatedAt: Date.now() }, { merge: true }),
    join: (id, data) => setDoc(doc(playersCol, id), { ...data, joinedAt: Date.now() }),
    watchPlayers: (cb) => onSnapshot(playersCol, (s) => cb(list(s))),
    submitResult: (id, data) => setDoc(doc(resultsCol, id), { ...data, submittedAt: Date.now() }),
    watchResults: (cb) => onSnapshot(resultsCol, (s) => cb(list(s))),
    // 문항별 풀이 기록: 학생마다 자기 문서에 따로 써요 (한 문서에 몰리면 30명이 동시에 쓸 때 느려질 수 있어요)
    recordAnswer: (sessionId, playerId, q, ok) => setDoc(doc(statsCol, playerId),
      { sessionId, total: { ['q' + q]: increment(1) }, ...(ok ? {} : { wrong: { ['q' + q]: increment(1) } }) }, { merge: true }),
    watchStats: (cb) => onSnapshot(statsCol, (s) => cb(list(s))),
    async resetAll() {
      for (const col of [playersCol, resultsCol, statsCol]) {
        const s = await getDocs(col);
        let batch = writeBatch(db);
        let n = 0;
        for (const d of s.docs) {
          batch.delete(d.ref);
          if (++n % 400 === 0) { await batch.commit(); batch = writeBatch(db); }
        }
        await batch.commit();
      }
      await setDoc(roomRef, freshRoom());
    }
  };
}

function createLocalStore(roomId) {
  const KEY = 'ets_local_db_' + roomId;
  const empty = () => ({ room: null, players: {}, results: {}, stats: {} });
  const read = () => {
    try { return JSON.parse(localStorage.getItem(KEY)) || empty(); } catch { return empty(); }
  };
  const listeners = new Set();
  const write = (db) => {
    localStorage.setItem(KEY, JSON.stringify(db));
    listeners.forEach((f) => f(db));
  };
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) { const db = read(); listeners.forEach((f) => f(db)); }
  });
  const sub = (sel, cb) => {
    const f = (db) => cb(sel(db));
    listeners.add(f);
    setTimeout(() => f(read()), 0);
    return () => listeners.delete(f);
  };
  const vals = (o) => Object.entries(o || {}).map(([id, v]) => ({ id, ...v }));

  return {
    mode: 'local',
    async ensureRoom() { const db = read(); if (!db.room) { db.room = freshRoom(); write(db); } },
    watchRoom: (cb) => sub((db) => db.room, cb),
    async setRoom(p) { const db = read(); db.room = { ...db.room, ...p, updatedAt: Date.now() }; write(db); },
    async join(id, data) { const db = read(); db.players[id] = { ...data, joinedAt: Date.now() }; write(db); },
    watchPlayers: (cb) => sub((db) => vals(db.players), cb),
    async submitResult(id, data) { const db = read(); db.results[id] = { ...data, submittedAt: Date.now() }; write(db); },
    watchResults: (cb) => sub((db) => vals(db.results), cb),
    async recordAnswer(sessionId, playerId, q, ok) {
      const db = read(); db.stats = db.stats || {};
      const st = db.stats[playerId] || (db.stats[playerId] = { sessionId, total: {}, wrong: {} });
      const k = 'q' + q;
      st.total[k] = (st.total[k] || 0) + 1;
      if (!ok) st.wrong[k] = (st.wrong[k] || 0) + 1;
      write(db);
    },
    watchStats: (cb) => sub((db) => vals(db.stats), cb),
    async resetAll() { write({ room: freshRoom(), players: {}, results: {}, stats: {} }); }
  };
}

export async function getStore(roomId) {
  if (!isRoomCode(roomId)) throw new Error('방 코드가 올바르지 않아요: ' + roomId);
  if (isConfigured) {
    try { return await createFirebaseStore(roomId); }
    catch (e) { console.error('Firebase 연결 실패, 로컬 체험 모드로 전환합니다.', e); }
  }
  return createLocalStore(roomId);
}
