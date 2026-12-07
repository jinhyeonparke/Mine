import { firebaseConfig, OWNER_EMAIL } from "./firebase-config.js";

const FIREBASE_VER = "10.12.2";
const isConfigured = Boolean(firebaseConfig?.apiKey && firebaseConfig?.projectId);
const ALL = "전체";

// 미리보기 모드(Firebase 설정이 비어 있을 때)에서만 보이는 예시 데이터
const SAMPLE_APPS = [
  { id: "s1", status: "live", emoji: "🪑", title: "(예시) 우리 반 자리 바꾸기", summary: "애니메이션과 함께 공정하게 자리를 바꿔요.",
    description: "학생 명단을 넣으면 짝꿍 조건(떨어뜨리기·붙이기)을 반영해 자리를 섞어줍니다.\n\n이 카드는 미리보기용 예시예요.",
    url: "https://example.com", category: "학급운영", grades: ["12", "34", "56"], tags: ["학급경영", "랜덤"], order: 1, date: "2026-09-01" },
  { id: "s2", status: "live", emoji: "🤖", title: "(예시) AI 글쓰기 코치", summary: "학생 글에 따뜻한 피드백을 주는 AI 도우미",
    description: "학생이 쓴 글을 붙여넣으면 칭찬 한 가지, 고칠 점 한 가지를 학년 수준에 맞게 알려줍니다.",
    url: "https://example.com", category: "AI", grades: ["34", "56"], tags: ["국어", "AI", "피드백"], order: 2, date: "2026-10-06" },
  { id: "s3", status: "live", emoji: "⏱️", title: "(예시) 모둠 타이머", summary: "모둠별로 따로 돌아가는 활동 타이머",
    description: "모둠 수만큼 타이머를 띄우고, 끝나면 소리와 색으로 알려줘요.",
    url: "https://example.com", category: "수업도구", grades: ["12", "34", "56"], tags: ["모둠활동"], order: 3, date: "2026-11-03" },
  { id: "s4", status: "planned", emoji: "🌍", title: "(예시) 세계 지도 탐험 퀴즈", summary: "지도를 누르며 나라와 문화를 배우는 퀴즈",
    description: "사회 시간에 쓸 수 있는 인터랙티브 지도 퀴즈를 만들고 있어요.",
    category: "평가", grades: ["56"], tags: ["사회", "퀴즈"], progress: 40, order: 4, date: "2026-11-10" },
  { id: "s5", status: "planned", emoji: "🎵", title: "(예시) 리듬 만들기 놀이터", summary: "블록을 쌓아 우리만의 리듬을 만들어요",
    description: "음악 시간에 박자와 리듬을 놀이처럼 익히는 도구를 구상 중이에요.",
    category: "수업도구", grades: ["34"], tags: ["음악", "창작"], progress: 10, order: 5, date: "2026-11-12" },
];
const SAMPLE_POSTS = [
  { id: "p1", type: "review", name: "(예시) 김선생", org: "○○초등학교", email: "sample@example.com",
    content: "자리 바꾸기 앱 정말 잘 쓰고 있어요! 아이들이 매주 금요일만 기다려요 😊", createdAt: Date.now() - 86400000 * 2 },
  { id: "p2", type: "inquiry", name: "(예시) 이선생", org: "△△중학교", email: "sample2@example.com",
    content: "모둠 타이머에 소리 끄기 기능도 추가될 수 있을까요?", createdAt: Date.now() - 3600000 * 5 },
];
const POST_TYPES = { review: { label: "후기", icon: "star" }, inquiry: { label: "문의", icon: "circle-help" } };

const $ = (s) => document.querySelector(s);
const icon = (name) => `<svg class="ic" aria-hidden="true"><use href="#i-${name}" /></svg>`;
const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? u : "");
const isLive = (a) => a.status === "live";
const tagsOf = (a) => (Array.isArray(a.tags) ? a.tags : []);

const state = {
  apps: [], status: "all", category: ALL, grade: "", query: "", isAdmin: false,
  posts: [], contacts: {}, postType: "all", postSort: "desc", views: {},
  loaded: false,       // 앱 목록을 처음 받아왔는지
  postsLoaded: false,  // 후기·문의를 처음 받아왔는지
  slow: false,         // 불러오는 데 오래 걸리는 중
  failed: false,       // 불러오기 실패
  notice: { enabled: false, content: "" },
};

/* ─────────── 저장소: Firebase ─────────── */
async function createFirebaseStore() {
  const base = `https://www.gstatic.com/firebasejs/${FIREBASE_VER}`;
  const [{ initializeApp }, fs, au] = await Promise.all([
    import(`${base}/firebase-app.js`),
    import(`${base}/firebase-firestore.js`),
    import(`${base}/firebase-auth.js`),
  ]);
  const app = initializeApp(firebaseConfig);
  const db = fs.getFirestore(app);
  const auth = au.getAuth(app);
  const col = fs.collection(db, "apps");
  const postsCol = fs.collection(db, "posts");
  const isOwner = (u) => Boolean(u?.email && u.email.toLowerCase() === String(OWNER_EMAIL).toLowerCase());
  // 인터넷이 끊겼을 때 오는 "빈 임시 결과"는 무시하고 서버 응답을 기다려요.
  const pending = (snap) => snap.empty && snap.metadata.fromCache;

  return {
    mode: "firebase",
    subscribe(cb, onError) {
      fs.onSnapshot(col, (snap) => {
        if (pending(snap)) return;
        cb(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }, (err) => { console.error(err); onError?.(err); });
    },
    onAuth(cb) { au.onAuthStateChanged(auth, (u) => cb(isOwner(u))); },
    async login() {
      const res = await au.signInWithPopup(auth, new au.GoogleAuthProvider());
      if (!isOwner(res.user)) { await au.signOut(auth); throw new Error("관리자 계정이 아니에요."); }
    },
    logout: () => au.signOut(auth),
    async save(data, id) {
      const payload = { ...data, updatedAt: fs.serverTimestamp() };
      if (id) await fs.updateDoc(fs.doc(db, "apps", id), payload);
      else await fs.addDoc(col, { ...payload, createdAt: fs.serverTimestamp() });
    },
    async remove(id) {
      await fs.deleteDoc(fs.doc(db, "apps", id));
      fs.deleteDoc(fs.doc(db, "views", id)).catch(() => {});
    },

    // 조회수: views/{앱ID} 문서의 count를 1씩 올림
    subscribeViews(cb) {
      fs.onSnapshot(fs.collection(db, "views"), (snap) => {
        const map = {}; snap.docs.forEach((d) => { map[d.id] = d.data().count || 0; }); cb(map);
      }, (err) => console.error(err));
    },
    addView: (id) => fs.setDoc(fs.doc(db, "views", id), { count: fs.increment(1) }, { merge: true }),

    // 후기·문의: 공개 내용은 posts, 이메일은 관리자만 읽는 postContacts에 따로 저장
    subscribePosts(cb, onError) {
      fs.onSnapshot(fs.query(postsCol, fs.orderBy("createdAt", "desc")), (snap) => {
        if (pending(snap)) return;
        cb(snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) })));
      }, (err) => { console.error(err); onError?.(err); });
    },
    subscribeContacts(cb) {
      return fs.onSnapshot(fs.collection(db, "postContacts"), (snap) => {
        const map = {}; snap.docs.forEach((d) => { map[d.id] = d.data().email; }); cb(map);
      }, (err) => console.error(err));
    },
    async addPost({ email, ...data }) {
      const ref = fs.doc(postsCol);
      const batch = fs.writeBatch(db);
      batch.set(ref, { ...data, createdAt: fs.serverTimestamp() });
      batch.set(fs.doc(db, "postContacts", ref.id), { email, createdAt: fs.serverTimestamp() });
      await batch.commit();
    },
    async removePost(id) {
      const batch = fs.writeBatch(db);
      batch.delete(fs.doc(db, "posts", id));
      batch.delete(fs.doc(db, "postContacts", id));
      await batch.commit();
    },

    // 공지 팝업: settings/notice 문서 하나 (누구나 읽기, 관리자만 쓰기)
    async getNotice() {
      const snap = await fs.getDoc(fs.doc(db, "settings", "notice"));
      return snap.exists() ? snap.data() : null;
    },
    saveNotice: ({ enabled, content }) => fs.setDoc(fs.doc(db, "settings", "notice"), { enabled, content, updatedAt: fs.serverTimestamp() }),
  };
}

/* ─────────── 저장소: 미리보기(이 브라우저에만 저장) ─────────── */
function createLocalStore() {
  const KEY = "jh-edutech-apps", PKEY = "jh-edutech-posts", VKEY = "jh-edutech-views";
  const load = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch { return fallback; } };
  const keep = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };
  let apps = load(KEY, SAMPLE_APPS), posts = load(PKEY, SAMPLE_POSTS), views = load(VKEY, {});
  let appCb, postCb, viewCb, contactCb, authCb;
  const emitApps = () => { keep(KEY, apps); appCb?.([...apps]); };
  const emitPosts = () => { keep(PKEY, posts); postCb?.([...posts]); contactCb?.(Object.fromEntries(posts.map((p) => [p.id, p.email]))); };
  return {
    mode: "local",
    subscribe(cb) { appCb = cb; cb([...apps]); },
    onAuth(cb) { authCb = cb; cb(false); },
    async login() { authCb?.(true); },
    async logout() { authCb?.(false); },
    async save(data, id) {
      if (id) apps = apps.map((a) => (a.id === id ? { ...a, ...data } : a));
      else apps.push({ ...data, id: "l" + Date.now() });
      emitApps();
    },
    async remove(id) { apps = apps.filter((a) => a.id !== id); emitApps(); },
    subscribeViews(cb) { viewCb = cb; cb({ ...views }); },
    async addView(id) { views[id] = (views[id] || 0) + 1; keep(VKEY, views); viewCb?.({ ...views }); },
    subscribePosts(cb) { postCb = cb; cb([...posts]); },
    subscribeContacts(cb) {
      contactCb = cb; cb(Object.fromEntries(posts.map((p) => [p.id, p.email])));
      return () => { contactCb = null; };
    },
    async addPost(data) { posts.unshift({ ...data, id: "lp" + Date.now(), createdAt: Date.now() }); emitPosts(); },
    async removePost(id) { posts = posts.filter((p) => p.id !== id); emitPosts(); },
    async getNotice() { return load("jh-edutech-notice", { enabled: true, content: "미리보기용 공지예요.\n관리자 → '공지 팝업'에서 내용을 바꾸거나 끌 수 있어요." }); },
    async saveNotice(n) { keep("jh-edutech-notice", { enabled: n.enabled, content: n.content }); },
  };
}

/* ─────────── 저장소: 연결 전 / 연결 실패 ─────────── */
function createIdleStore(message) {
  const fail = async () => { throw new Error(message); };
  return {
    mode: "idle",
    subscribe() {}, subscribePosts() {}, subscribeViews() {}, subscribeContacts() { return () => {}; }, onAuth() {},
    login: fail, logout: fail, save: fail, remove: fail, addView: fail, addPost: fail, removePost: fail,
    getNotice: async () => null, saveNotice: fail,
  };
}
let store = createIdleStore("아직 불러오는 중이에요. 잠시 후 다시 눌러 주세요.");

function friendlyError(err, fallback = "문제가 생겼어요. 잠시 후 다시 시도해 주세요.") {
  const code = String(err?.code || "");
  if (code.includes("popup-closed-by-user") || code.includes("cancelled-popup-request")) return "로그인 창이 닫혔어요.";
  if (code.includes("popup-blocked")) return "로그인 창이 차단됐어요. 브라우저의 팝업 차단을 풀어 주세요.";
  if (code.includes("operation-not-supported") || code.includes("web-storage-unsupported")) return "이 브라우저에서는 로그인할 수 없어요. 크롬이나 사파리에서 열어 주세요.";
  if (code.includes("unauthorized-domain")) return "이 주소는 로그인 허용 목록에 없어요. Firebase 콘솔의 Authentication → 설정 → 승인된 도메인에 추가해 주세요.";
  if (code.includes("network-request-failed") || code.includes("unavailable")) return "인터넷 연결을 확인해 주세요.";
  if (code.includes("permission-denied")) return fallback;
  return err?.code ? fallback : (err?.message || fallback);
}

/* ─────────── 날짜 ─────────── */
const pad = (n) => String(n).padStart(2, "0");
const toYMD = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toMillis = (v) => (v?.toMillis ? v.toMillis() : typeof v === "number" ? v : null);
function appDate(a) {
  if (a.date) return String(a.date);
  const ms = toMillis(a.createdAt);
  return ms ? toYMD(new Date(ms)) : "";
}
function fmtDate(ymd) {
  const [y, m, d] = (ymd || "").split("-");
  return y && +m && +d ? `${y}년 ${+m}월 ${+d}일` : "";
}
const fmtTime = new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" });
const postTime = (p) => toMillis(p.createdAt) ?? Date.now();

/* ─────────── 조회수 ─────────── */
// 자세히 보기·열기·QR 중 하나를 누르면 1회. 같은 브라우저에서는 하루에 앱당 1번만 세고, 관리자는 세지 않아요.
const viewCount = (id) => (state.views[id] || 0).toLocaleString("ko-KR");
function countView(id) {
  if (!id || state.isAdmin || !state.apps.some((a) => a.id === id)) return;
  const key = "jh-viewed-" + toYMD(new Date());
  let seen = [];
  try { seen = JSON.parse(localStorage.getItem(key)) || []; } catch {}
  if (seen.includes(id)) return;
  seen.push(id);
  try {
    Object.keys(localStorage).filter((k) => k.startsWith("jh-viewed-") && k !== key).forEach((k) => localStorage.removeItem(k));
    localStorage.setItem(key, JSON.stringify(seen));
  } catch {}
  store.addView(id).catch((err) => console.warn("조회수 기록 실패", err));
}

/* ─────────── 학년 ─────────── */
// 학년 묶음: "12" = 1~2학년, "34" = 3~4학년, "56" = 5~6학년. 여러 개를 고른 앱은 고른 학년 버튼마다 모두 나와요.
const GRADES = [["12", "1~2학년"], ["34", "3~4학년"], ["56", "5~6학년"]];
const GRADE_KEYS = GRADES.map(([k]) => k);
function gradesOf(a) {
  if (Array.isArray(a.grades)) return GRADE_KEYS.filter((k) => a.grades.includes(k));
  // 예전에 "대상" 칸에 글로 적은 학년(예: "초등 3~6학년", "전 학년")을 읽어서 맞춰 줘요.
  const t = String(a.target || "");
  if (!t) return [];
  if (/전\s*학년/.test(t)) return [...GRADE_KEYS];
  const on = new Set();
  const band = (n) => (n <= 2 ? "12" : n <= 4 ? "34" : "56");
  const range = /([1-6])\s*(?:~|-|–|∼)\s*([1-6])/g;
  for (const m of t.matchAll(range)) {
    const [x, y] = [+m[1], +m[2]].sort((p, q) => p - q);
    for (let n = x; n <= y; n++) on.add(band(n));
  }
  for (const m of t.replace(range, " ").matchAll(/([1-6])\s*학년/g)) on.add(band(+m[1]));
  return GRADE_KEYS.filter((k) => on.has(k));
}
// 이어진 학년은 합쳐서 보여줘요: [12,34] → "초등 1~4학년", [12,56] → "초등 1~2·5~6학년"
function gradeLabel(a) {
  const g = gradesOf(a);
  if (!g.length) return String(a.target || "");
  if (g.length === 3) return "초등 전 학년";
  const runs = [];
  for (const k of g) {
    const last = runs[runs.length - 1];
    if (last && +k[0] === +last[1] + 1) last[1] = k[1]; else runs.push([k[0], k[1]]);
  }
  return "초등 " + runs.map(([x, y]) => `${x}~${y}`).join("·") + "학년";
}

/* ─────────── 앱 카드 ─────────── */
function matches(a) {
  if (state.category !== ALL && a.category !== state.category) return false;
  if (state.grade && !gradesOf(a).includes(state.grade)) return false;
  if (!state.query) return true;
  const hay = [a.title, a.summary, a.description, a.category, gradeLabel(a), ...tagsOf(a)].join(" ").toLowerCase();
  return hay.includes(state.query.toLowerCase());
}

function cardHTML(a, i) {
  const live = isLive(a), id = esc(a.id), url = safeUrl(a.url);
  const tags = tagsOf(a).map((t) => `<span class="tag">#${esc(t)}</span>`).join("");
  const meta = [a.category, gradeLabel(a)].filter(Boolean).map(esc).join(" · ");
  const date = fmtDate(appDate(a));
  const pct = Math.min(100, Math.max(0, +a.progress || 0));
  return `<article class="card ${live ? "is-live" : "is-planned"}" tabindex="0" data-id="${id}" style="--i:${Math.min(i, 12)}">
      <div class="card-top">
        <div class="app-icon">${esc(a.emoji || "✨")}</div>
        <div class="card-title">
          <h3>${esc(a.title)}</h3>
          ${meta ? `<p class="meta">${meta}</p>` : ""}
          ${date ? `<p class="date">${icon("calendar-days")}${date} 등록</p>` : ""}
        </div>
        ${state.isAdmin ? `<button class="edit-btn" type="button" data-edit="${id}" data-stop>편집</button>` : ""}
      </div>
      <p class="summary">${esc(a.summary)}</p>
      ${tags ? `<div class="tags">${tags}</div>` : ""}
      <div class="card-foot">
        ${live ? "" : `<div class="progress"><div class="progress-top"><span>진행률</span><b>${pct}%</b></div><div class="progress-bar"><span style="width:${pct}%"></span></div></div>`}
        <div class="foot-row">
          <div class="status">
            <span class="badge ${live ? "live" : "planned"}">${live ? "운영 중" : "만드는 중"}</span>
            <span class="views" title="조회수">${icon("eye")}${viewCount(a.id)}</span>
          </div>
          <button class="more-btn" type="button" data-more="${id}" data-stop>${icon("book-open")}자세히 보기</button>
        </div>
        ${live && url ? `<div class="actions">
          <button class="qr-btn" type="button" data-qr="${id}" data-stop title="QR 코드로 열기">${icon("qr-code")}QR</button>
          <a class="open-btn" href="${esc(url)}" target="_blank" rel="noopener" data-stop data-view="${id}">열기${icon("arrow-up-right")}</a>
        </div>` : ""}
      </div>
    </article>`;
}

const skeletonHTML = () => `<div class="card skeleton" aria-hidden="true">
    <div class="card-top"><div class="sk icon"></div><div class="card-title" style="display:grid;gap:8px"><div class="sk line w60"></div><div class="sk line w40"></div></div></div>
    <div class="sk line w90"></div><div class="sk line w60"></div><div class="sk btn"></div>
  </div>`;

function render() {
  const board = state.status === "board";
  const cats = [...new Set(state.apps.map((a) => a.category).filter(Boolean))];
  if (state.category !== ALL && !cats.includes(state.category)) state.category = ALL;

  const visible = state.apps.filter(matches);
  const live = visible.filter(isLive), planned = visible.filter((a) => !isLive(a));
  const addCard = (status) => (state.isAdmin ? `<button class="add-card" type="button" data-add="${status}">＋ 새 앱 추가</button>` : "");

  $("#liveGrid").innerHTML = state.loaded ? live.map(cardHTML).join("") + addCard("live") : skeletonHTML().repeat(3);
  $("#plannedGrid").innerHTML = state.loaded ? planned.map(cardHTML).join("") + addCard("planned") : "";
  $("#liveCount").textContent = state.loaded && live.length ? live.length : "";
  $("#plannedCount").textContent = state.loaded && planned.length ? planned.length : "";

  const showLive = !board && state.status !== "planned" && (!state.loaded || live.length > 0 || state.isAdmin) && !state.failed;
  const showPlanned = !board && state.loaded && state.status !== "live" && (planned.length > 0 || state.isAdmin) && !state.failed;
  $("#liveSection").hidden = !showLive;
  $("#plannedSection").hidden = !showPlanned;
  const empty = $("#emptyMsg");
  empty.hidden = board || !state.loaded || state.failed || showLive || showPlanned;
  empty.textContent = state.apps.length ? "조건에 맞는 앱이 없어요." : "아직 등록된 앱이 없어요. 곧 올라올 거예요.";

  const note = $("#statusNote");
  note.hidden = !(state.failed || (state.slow && !state.loaded));
  if (!note.hidden) {
    note.innerHTML = `${icon("info")}<span>${state.failed
      ? "내용을 불러오지 못했어요. 인터넷 연결을 확인한 뒤 새로고침해 주세요."
      : "불러오는 데 시간이 걸리고 있어요. 잠시만 기다리거나 새로고침해 주세요."}</span>
      <button class="btn btn-ghost btn-sm" type="button" data-reload>${icon("refresh-cw")}새로고침</button>`;
  }

  $("#statLive").textContent = state.apps.filter(isLive).length;
  $("#statPlanned").textContent = state.apps.filter((a) => !isLive(a)).length;
  $("#statPosts").textContent = state.posts.length;

  $("#filters").hidden = board;
  const allOn = state.category === ALL && !state.grade;
  $("#categoryChips").innerHTML = [ALL, ...cats].map((c) => {
    const on = c === ALL ? allOn : c === state.category;
    return `<button class="chip ${on ? "active" : ""}" type="button" data-cat="${esc(c)}" aria-pressed="${on}">${esc(c)}</button>`;
  }).join("");
  $("#gradeChips").innerHTML = GRADES.map(([k, label]) => {
    const on = state.grade === k, n = state.apps.filter((a) => gradesOf(a).includes(k)).length;
    return `<button class="chip grade-chip ${on ? "active" : ""}" type="button" data-grade="${k}" aria-pressed="${on}">${label} <b>${n}</b></button>`;
  }).join("");
  $("#categoryList").innerHTML = cats.map((c) => `<option value="${esc(c)}">`).join("");

  $("#addFab").hidden = !state.isAdmin || board;
  $("#adminBtn").textContent = state.isAdmin ? "로그아웃" : "관리자";
  $("#noticeAdminBtn").hidden = !state.isAdmin;
  $("#searchInput").placeholder = board ? "이름, 소속, 내용 검색" : "앱 이름, 과목, 키워드 검색";
  $("#boardSection").hidden = !board;
  if (board) renderBoard();
}

/* ─────────── 후기·문의 게시판 ─────────── */
function renderBoard() {
  const q = state.query.toLowerCase();
  const list = state.posts
    .filter((p) => state.postType === "all" || p.type === state.postType)
    .filter((p) => !q || [p.name, p.org, p.content, POST_TYPES[p.type]?.label].join(" ").toLowerCase().includes(q))
    .sort((a, b) => (state.postSort === "desc" ? postTime(b) - postTime(a) : postTime(a) - postTime(b)));

  const count = (t) => state.posts.filter((p) => t === "all" || p.type === t).length;
  $("#postTypeChips").innerHTML = [["all", "전체", ""], ["review", "후기", "star"], ["inquiry", "문의", "circle-help"]]
    .map(([k, label, ic]) => `<button class="chip ${state.postType === k ? "active" : ""}" type="button" data-ptype="${k}">${ic ? icon(ic) + " " : ""}${label} <b>${count(k)}</b></button>`).join("");
  $("#sortBtn").textContent = state.postSort === "desc" ? "최신순 ↓" : "오래된순 ↑";

  $("#postList").innerHTML = list.map((p, i) => {
    const inquiry = p.type === "inquiry";
    const t = POST_TYPES[inquiry ? "inquiry" : "review"];
    const email = state.isAdmin && state.contacts[p.id];
    const when = postTime(p);
    return `<article class="post ${inquiry ? "inquiry" : "review"}" style="--i:${Math.min(i, 10)}">
      <header class="post-head">
        <span class="post-badge">${icon(t.icon)}${t.label}</span>
        <span class="post-author"><strong>${esc(p.name)}</strong>${p.org ? ` · ${esc(p.org)}` : ""}</span>
        <time class="post-time" datetime="${new Date(when).toISOString()}">${fmtTime.format(when)}</time>
      </header>
      <p class="post-body">${esc(p.content)}</p>
      ${state.isAdmin ? `<footer class="post-admin">${email ? `<a href="mailto:${esc(email)}">${icon("mail")}${esc(email)}</a>` : `<span>이메일 없음</span>`}
        <button class="btn btn-danger btn-sm" type="button" data-del-post="${esc(p.id)}">삭제</button></footer>` : ""}
    </article>`;
  }).join("");

  const empty = $("#postEmpty");
  empty.hidden = list.length > 0;
  empty.textContent = state.failed ? "후기·문의를 불러오지 못했어요."
    : !state.postsLoaded ? "불러오는 중이에요…"
    : state.posts.length ? "검색 결과가 없어요."
    : "아직 등록된 글이 없어요. 첫 후기를 남겨주세요!";
}

function updatePostPlaceholder() {
  const f = $("#postForm").elements;
  f.content.placeholder = f.type.value === "inquiry"
    ? "궁금한 점이나 바라는 기능을 적어주세요. 답장은 적어주신 이메일로 보내드려요."
    : "어떤 앱을, 어떤 수업에서 써 보셨나요? 좋았던 점이나 아쉬운 점을 자유롭게 적어주세요.";
}
const updateContentCount = () => { $("#contentCount").textContent = `${$("#postForm").elements.content.value.length} / 1000`; };
function openPostForm() {
  // 쓰던 내용은 지우지 않아요. (실수로 창을 닫아도 다시 열면 그대로 있어요)
  updatePostPlaceholder();
  updateContentCount();
  $("#postDialog").showModal();
}
$("#postForm").addEventListener("change", (e) => { if (e.target.name === "type") updatePostPlaceholder(); });
$("#postForm").elements.content.addEventListener("input", updateContentCount);
$("#postForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = $("#postSubmit");
  if (btn.disabled) return;
  const f = e.target.elements;
  const data = {
    type: f.type.value === "inquiry" ? "inquiry" : "review",
    name: f.name.value.trim(), org: f.org.value.trim(),
    email: f.email.value.trim(), content: f.content.value.trim(),
  };
  const fieldError = (el, msg) => { toast(msg); el.focus(); };
  if (!data.name) return fieldError(f.name, "이름을 적어주세요.");
  if (!data.org) return fieldError(f.org, "소속을 적어주세요.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return fieldError(f.email, "이메일 주소를 확인해 주세요.");
  if (!data.content) return fieldError(f.content, "내용을 적어주세요.");
  if (navigator.onLine === false) return toast("인터넷 연결을 확인해 주세요.");
  const last = (() => { try { return +localStorage.getItem("jh-last-post") || 0; } catch { return 0; } })();
  if (Date.now() - last < 30000) return toast("잠시 후 다시 등록해 주세요. (30초)");

  btn.disabled = true; btn.textContent = "등록 중…";
  try {
    await store.addPost(data);
    try { localStorage.setItem("jh-last-post", String(Date.now())); } catch {}
    $("#postDialog").close();
    e.target.reset();
    state.postType = "all"; state.postSort = "desc"; state.query = ""; $("#searchInput").value = "";
    render();
    toast(data.type === "inquiry" ? "문의가 등록됐어요. 곧 답장드릴게요! 📮" : "소중한 후기 고마워요! 💚");
  } catch (err) { console.error(err); toast(friendlyError(err, "등록하지 못했어요. 잠시 후 다시 시도해 주세요.")); }
  finally { btn.disabled = false; btn.textContent = "제출"; }
});
$("#newPostBtn").addEventListener("click", openPostForm);
$("#sortBtn").addEventListener("click", () => { state.postSort = state.postSort === "desc" ? "asc" : "desc"; renderBoard(); });

/* ─────────── 탭 ─────────── */
function setTab(status, { scroll = false, updateHash = true } = {}) {
  state.status = status;
  document.querySelectorAll(".tab").forEach((x) => {
    const on = x.dataset.status === status;
    x.classList.toggle("active", on);
    x.setAttribute("aria-selected", String(on));
  });
  if (updateHash) { try { history.replaceState(null, "", status === "board" ? "#board" : location.pathname + location.search); } catch {} }
  render();
  if (scroll) $("#main").scrollIntoView({ behavior: "smooth", block: "start" });
}
document.querySelectorAll(".tab").forEach((tab) => tab.addEventListener("click", () => setTab(tab.dataset.status)));
window.addEventListener("hashchange", () => { if (location.hash === "#board") setTab("board", { scroll: true, updateHash: false }); });

/* ─────────── 자세히 보기 ─────────── */
function openDetail(id) {
  const a = state.apps.find((x) => x.id === id); if (!a) return;
  countView(id);
  const live = isLive(a), url = safeUrl(a.url), tags = tagsOf(a), date = fmtDate(appDate(a));
  $("#detailBody").innerHTML = `
    <div class="detail-head ${live ? "is-live" : "is-planned"}">
      <div class="app-icon">${esc(a.emoji || "✨")}</div>
      <div><span class="badge ${live ? "live" : "planned"}">${live ? "운영 중" : "만드는 중"}</span><h3>${esc(a.title)}</h3></div>
    </div>
    <p class="desc">${esc(a.description || a.summary)}</p>
    <dl>
      ${a.category ? `<dt>분류</dt><dd>${esc(a.category)}</dd>` : ""}
      ${gradeLabel(a) ? `<dt>대상</dt><dd>${esc(gradeLabel(a))}</dd>` : ""}
      ${tags.length ? `<dt>태그</dt><dd>${tags.map((t) => "#" + esc(t)).join(" ")}</dd>` : ""}
      ${live ? "" : `<dt>진행률</dt><dd>${Math.min(100, Math.max(0, +a.progress || 0))}%</dd>`}
      ${date ? `<dt>등록일</dt><dd>${date}</dd>` : ""}
      <dt>조회수</dt><dd>${icon("eye")}${viewCount(a.id)}</dd>
    </dl>
    ${live && url ? `<div class="actions">
      <button class="qr-btn" type="button" data-qr="${esc(a.id)}">${icon("qr-code")}QR 코드</button>
      <a class="open-btn" href="${esc(url)}" target="_blank" rel="noopener" data-view="${esc(a.id)}">앱 열기${icon("arrow-up-right")}</a>
    </div>` : ""}`;
  $("#detailDialog").showModal();
}

/* ─────────── 앱 추가·편집 (관리자) ─────────── */
let editingId = null;
function openEditor(id, status = "live") {
  const a = state.apps.find((x) => x.id === id);
  editingId = a ? a.id : null;
  const f = $("#editForm");
  f.reset();
  $("#dialogTitle").textContent = a ? "앱 편집" : "앱 추가";
  $("#deleteBtn").hidden = !a;
  const v = a || { status, order: Math.max(0, ...state.apps.map((x) => +x.order || 0)) + 1 };
  const g = gradesOf(v);
  for (const el of f.elements) {
    if (!el.name) continue;
    if (el.name === "grades") { el.checked = g.includes(el.value); continue; }
    el.value = el.name === "tags" ? tagsOf(v).join(", ")
      : el.name === "date" ? (appDate(v) || toYMD(new Date()))
      : (v[el.name] ?? "");
  }
  $("#editDialog").showModal();
}
$("#editForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = $("#saveBtn");
  if (btn.disabled) return; // 두 번 눌러도 한 번만 저장
  const form = new FormData(e.target);
  const fd = Object.fromEntries(form);
  const grades = GRADE_KEYS.filter((k) => form.getAll("grades").includes(k));
  const data = {
    title: fd.title.trim(), emoji: fd.emoji.trim() || "✨", status: fd.status === "planned" ? "planned" : "live",
    summary: fd.summary.trim(), description: fd.description.trim(), url: fd.url.trim(),
    category: fd.category.trim(), grades, target: gradeLabel({ grades }),
    tags: fd.tags.split(",").map((t) => t.trim().replace(/^#/, "")).filter(Boolean),
    progress: fd.progress === "" ? 0 : Math.min(100, Math.max(0, +fd.progress || 0)),
    order: fd.order === "" || Number.isNaN(+fd.order) ? 999 : +fd.order,
    date: /^\d{4}-\d{2}-\d{2}$/.test(fd.date) ? fd.date : toYMD(new Date()),
  };
  btn.disabled = true;
  try { await store.save(data, editingId); $("#editDialog").close(); toast("저장했어요 ✅"); }
  catch (err) { console.error(err); toast(friendlyError(err, "저장하지 못했어요. 관리자 계정으로 로그인했는지 확인해 주세요.")); }
  finally { btn.disabled = false; }
});
$("#deleteBtn").addEventListener("click", async () => {
  if (!editingId || !confirm("이 앱을 삭제할까요?")) return;
  try { await store.remove(editingId); $("#editDialog").close(); toast("삭제했어요"); }
  catch (err) { console.error(err); toast(friendlyError(err, "삭제하지 못했어요. 관리자 계정으로 로그인했는지 확인해 주세요.")); }
});
$("#cancelBtn").addEventListener("click", () => $("#editDialog").close());

/* ─────────── QR 코드 ─────────── */
let qrApp = null;
function drawQR(canvas, text, px) {
  window.qrcode.stringToBytes = window.qrcode.stringToBytesFuncs["UTF-8"];
  const qr = window.qrcode(0, "M");
  qr.addData(text, "Byte");
  qr.make();
  const n = qr.getModuleCount(), quiet = 3, total = n + quiet * 2;
  const cell = Math.max(2, Math.floor(px / total));
  canvas.width = canvas.height = cell * total;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#14261f";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++)
    if (qr.isDark(r, c)) ctx.fillRect((c + quiet) * cell, (r + quiet) * cell, cell, cell);
}
const setQrBig = (big) => {
  $("#qrDialog").classList.toggle("big", big);
  $("#qrBigBtn").innerHTML = big ? `${icon("zoom-out")}작게 보기` : `${icon("zoom-in")}크게 보기`;
};
function openQR(id) {
  const a = state.apps.find((x) => x.id === id);
  const url = safeUrl(a?.url);
  if (!url) return;
  if (!window.qrcode) return toast("QR 도구를 불러오지 못했어요. 새로고침해 주세요.");
  try { drawQR($("#qrCanvas"), url, 1200); } // 고해상도로 그리고 CSS로 크기 조절
  catch (err) { console.error(err); return toast("링크가 너무 길어서 QR을 만들 수 없어요."); }
  qrApp = a;
  countView(id);
  $("#qrEmoji").textContent = a.emoji || "✨";
  $("#qrTitle").textContent = a.title;
  $("#qrUrl").textContent = url;
  setQrBig(false);
  if ($("#detailDialog").open) $("#detailDialog").close();
  $("#qrDialog").showModal();
}
$("#qrBigBtn").addEventListener("click", () => setQrBig(!$("#qrDialog").classList.contains("big")));
$("#qrCopyBtn").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(safeUrl(qrApp?.url)); toast("링크를 복사했어요 🔗"); }
  catch { toast("복사하지 못했어요. 아래 주소를 직접 선택해 주세요."); }
});
$("#qrSaveBtn").addEventListener("click", () => {
  const link = document.createElement("a");
  link.download = `QR_${(qrApp?.title || "app").replace(/[\\/:*?"<>|()\s]+/g, "_")}.png`;
  link.href = $("#qrCanvas").toDataURL("image/png");
  link.click();
});
$("#qrDialog").addEventListener("close", () => setQrBig(false));
setQrBig(false);

/* ─────────── 창 닫기 ─────────── */
document.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => b.closest("dialog").close()));
// 창 바깥(어두운 부분)을 눌러 닫기: 보기 전용 창에만 적용해요. 글 쓰는 창은 실수로 닫히지 않게 제외.
document.querySelectorAll("dialog[data-dismiss]").forEach((d) => {
  let startedOutside = false;
  const outside = (e) => {
    const r = d.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  d.addEventListener("pointerdown", (e) => { startedOutside = e.target === d && outside(e); });
  d.addEventListener("click", (e) => { if (startedOutside && e.target === d && outside(e)) d.close(); startedOutside = false; });
});

/* ─────────── 누르기 ─────────── */
document.addEventListener("click", (e) => {
  const t = e.target;
  if (!(t instanceof Element)) return;
  const qrb = t.closest("[data-qr]"); if (qrb) return openQR(qrb.dataset.qr);
  const moreb = t.closest("[data-more]"); if (moreb) return openDetail(moreb.dataset.more);
  const viewLink = t.closest("[data-view]"); if (viewLink) return countView(viewLink.dataset.view);
  const edit = t.closest("[data-edit]"); if (edit) return openEditor(edit.dataset.edit);
  const add = t.closest("[data-add]"); if (add) return openEditor(null, add.dataset.add);
  if (t.closest("[data-reload]")) return location.reload();
  if (t.closest("[data-stop]")) return;
  const card = t.closest(".card[data-id]"); if (card) return openDetail(card.dataset.id);
  const chip = t.closest("[data-cat]");
  if (chip) { state.category = chip.dataset.cat; if (chip.dataset.cat === ALL) state.grade = ""; return render(); }
  const gchip = t.closest("[data-grade]");
  if (gchip) { state.grade = state.grade === gchip.dataset.grade ? "" : gchip.dataset.grade; return render(); }
  const ptype = t.closest("[data-ptype]"); if (ptype) { state.postType = ptype.dataset.ptype; return renderBoard(); }
  const goBoard = t.closest("[data-goto-board]"); if (goBoard) { e.preventDefault(); return setTab("board", { scroll: true }); }
  const del = t.closest("[data-del-post]");
  if (del && confirm("이 글을 삭제할까요?")) {
    store.removePost(del.dataset.delPost).then(() => toast("삭제했어요"))
      .catch((err) => { console.error(err); toast(friendlyError(err, "삭제하지 못했어요. 관리자 계정으로 로그인했는지 확인해 주세요.")); });
  }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.target instanceof Element && e.target.matches(".card[data-id]")) openDetail(e.target.dataset.id);
});
$("#searchInput").addEventListener("input", (e) => { state.query = e.target.value.trim(); render(); });
$("#addFab").addEventListener("click", () => openEditor(null));
$("#adminBtn").addEventListener("click", async () => {
  try {
    if (state.isAdmin) { await store.logout(); toast("로그아웃했어요"); }
    else { await store.login(); toast("관리자 모드 🌳"); }
  } catch (err) { console.error(err); toast(friendlyError(err, "로그인하지 못했어요. 잠시 후 다시 시도해 주세요.")); }
});

function toast(msg) {
  const el = $("#toast"); el.textContent = msg; el.classList.add("show");
  clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove("show"), 2800);
}

/* ─────────── 공지 팝업 ─────────── */
// 줄바꿈은 그대로, https:// 주소는 누를 수 있는 링크로 보여줘요.
function noticeHTML(text) {
  return String(text).split(/(https?:\/\/[^\s<>"']+)/g).map((part, i) => {
    if (i % 2 === 0) return esc(part);
    const m = part.match(/^(.*?)([.,!?)\]]*)$/);
    return `<a href="${esc(m[1])}" target="_blank" rel="noopener">${esc(m[1])}</a>${esc(m[2])}`;
  }).join("");
}
function showNotice(content) {
  if (!String(content || "").trim()) return;
  $("#noticeBody").innerHTML = noticeHTML(String(content).trim());
  if (!$("#noticeDialog").open) $("#noticeDialog").showModal();
}
let noticeShown = false;
function maybeShowNotice() {
  if (noticeShown || !state.notice.enabled || !String(state.notice.content || "").trim()) return;
  if (document.querySelector("dialog[open]")) return; // 다른 창이 열려 있으면 나중에
  noticeShown = true;
  showNotice(state.notice.content);
}
const updateNoticeCount = () => { $("#noticeCount").textContent = `${$("#noticeForm").elements.content.value.length} / 1000`; };
$("#noticeAdminBtn").addEventListener("click", () => {
  const f = $("#noticeForm").elements;
  f.enabled.checked = Boolean(state.notice.enabled);
  f.content.value = state.notice.content || "";
  updateNoticeCount();
  $("#noticeEditDialog").showModal();
});
$("#noticeForm").elements.content.addEventListener("input", updateNoticeCount);
$("#noticePreviewBtn").addEventListener("click", () => {
  const text = $("#noticeForm").elements.content.value;
  if (!text.trim()) return toast("공지 내용을 먼저 적어 주세요.");
  $("#noticeEditDialog").close();
  showNotice(text);
  $("#noticeDialog").addEventListener("close", () => $("#noticeEditDialog").showModal(), { once: true });
});
$("#noticeForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = $("#noticeSaveBtn");
  if (btn.disabled) return;
  const f = e.target.elements;
  const data = { enabled: f.enabled.checked, content: f.content.value.trim().slice(0, 1000) };
  if (data.enabled && !data.content) return toast("공지 내용을 적어 주세요. (또는 팝업 보여주기를 꺼 주세요)");
  btn.disabled = true;
  try {
    await store.saveNotice(data);
    state.notice = data;
    $("#noticeEditDialog").close();
    toast(data.enabled ? "공지를 저장했어요. 이제 사이트를 열 때마다 보여요 📢" : "공지 팝업을 껐어요");
  } catch (err) { console.error(err); toast(friendlyError(err, "저장하지 못했어요. 관리자 계정으로 로그인했는지 확인해 주세요.")); }
  finally { btn.disabled = false; }
});

/* ─────────── 새 버전 알림 ─────────── */
// 사이트를 켜 둔 채로 쓰는 사람(교실 TV 등)을 위해, 다시 볼 때와 10분마다 새 버전이 올라왔는지 확인해요.
// 배포할 때 index.html의 app.js?v=날짜 값을 바꾸면 새 버전으로 알아차려요.
const myVersion = new URL(import.meta.url).searchParams.get("v") || "";
let lastCheck = 0;
async function checkForUpdate() {
  if (!myVersion || !$("#updateBar").hidden || Date.now() - lastCheck < 60000) return;
  lastCheck = Date.now();
  try {
    const html = await (await fetch(location.pathname, { cache: "no-store" })).text();
    const latest = html.match(/app\.js\?v=([\w.-]+)/)?.[1];
    if (latest && latest !== myVersion) $("#updateBar").hidden = false;
  } catch {}
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") checkForUpdate(); });
setInterval(checkForUpdate, 10 * 60 * 1000);

/* ─────────── 시작 ─────────── */
const withTimeout = (promise, ms) => Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms))]);

$("#year").textContent = new Date().getFullYear();
render(); // 불러오는 동안 자리 표시를 먼저 보여줘요
if (location.hash === "#board") setTab("board", { updateHash: false });

(async () => {
  const fail = () => { state.failed = true; state.loaded = true; render(); };
  if (!isConfigured) {
    store = createLocalStore();
    const b = $("#modeBadge"); b.hidden = false; b.textContent = "미리보기 모드";
  } else {
    try { store = await withTimeout(createFirebaseStore(), 15000); }
    catch (err) {
      console.error(err);
      store = createIdleStore("서버에 연결하지 못했어요. 새로고침한 뒤 다시 시도해 주세요.");
      return fail();
    }
  }
  setTimeout(() => { if (!state.loaded) { state.slow = true; render(); } }, 10000);

  store.getNotice().then((n) => {
    if (n) state.notice = { enabled: Boolean(n.enabled), content: String(n.content || "") };
    maybeShowNotice();
  }).catch((err) => console.warn("공지를 불러오지 못했어요", err));

  store.subscribe((apps) => {
    state.apps = apps.sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
    state.loaded = true; state.slow = false;
    render();
  }, fail);
  store.subscribePosts((posts) => { state.posts = posts; state.postsLoaded = true; render(); },
    () => toast("후기·문의를 불러오지 못했어요."));
  store.subscribeViews((views) => { state.views = views; render(); });
  setTimeout(() => document.body.classList.add("loaded"), 1500); // 첫 화면 이후에는 카드 등장 애니메이션 끄기

  let unsubContacts = null;
  store.onAuth((ok) => {
    state.isAdmin = ok;
    if (ok && !unsubContacts) unsubContacts = store.subscribeContacts((m) => { state.contacts = m; render(); });
    if (!ok && unsubContacts) { unsubContacts(); unsubContacts = null; state.contacts = {}; }
    render();
  });
})();
