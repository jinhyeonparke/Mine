import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { PAINTERS, PIXEL_KEYS, makeCanvas } from './textures.js';

// ─────────────────────────────────────────────────────────────
//  전개 엔진
//  · 면(face)들은 모서리(edge)로 연결된 그래프
//  · 학생이 모서리를 자르면 그래프에서 연결이 끊어짐
//  · "다리(bridge)"가 된 모서리 = 그 모서리 하나로만 붙어 있는 부분 → 그 축을 중심으로 펼쳐짐
//  · 연결이 끊어져 두 조각 이상 → 실패(분리)  /  면 F개, 남은 모서리 F-1개(트리) → 전개도 완성
// ─────────────────────────────────────────────────────────────

const _v = new THREE.Vector3();
const _n = new THREE.Vector3();

export class NetViewer {
  constructor(el, opts = {}) {
    this.el = el;
    this.opts = opts;
    this.listeners = {};
    this.fold = 1;
    this.flipT = 0; this.flipTarget = 0;
    this.userZoomed = false;
    this.particles = [];
    this.clock = new THREE.Clock();

    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: !!opts.preserve });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.pixelRatio || 2));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.setClearColor(0x000000, 0);
    r.domElement.className = 'net-canvas';
    el.appendChild(r.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.05, 300);
    this.camDir = new THREE.Vector3(0.62, 0.5, 0.78).normalize();
    this.target = new THREE.Vector3(0, 1, 0);
    this.camera.position.copy(this.camDir).multiplyScalar(10).add(this.target);

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xb8b0a6, 1.6));
    const key = new THREE.DirectionalLight(0xffffff, 1.9); key.position.set(5, 9, 6); this.scene.add(key);
    const rim = new THREE.DirectionalLight(0xdfe8ff, 0.7); rim.position.set(-6, 3, -5); this.scene.add(rim);
    const under = new THREE.DirectionalLight(0xffffff, 0.5); under.position.set(0, -8, 2); this.scene.add(under);

    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.floor = makeFloor();
    this.scene.add(this.floor);

    if (opts.controls !== false) {
      const c = this.controls = new OrbitControls(this.camera, r.domElement);
      c.enableDamping = true; c.dampingFactor = 0.08;
      c.minPolarAngle = 0; c.maxPolarAngle = Math.PI;      // 위·아래 포함 360° 회전
      c.enablePan = false;
      c.rotateSpeed = 0.9;
      c.autoRotate = !!opts.autoRotate; c.autoRotateSpeed = 1.4;
      c.addEventListener('start', () => { c.autoRotate = false; });
      r.domElement.addEventListener('wheel', () => { this.userZoomed = true; }, { passive: true });
      r.domElement.addEventListener('touchmove', (e) => { if (e.touches.length > 1) this.userZoomed = true; }, { passive: true });
    }

    if (opts.interactive) this._bindPointer();

    this._ro = new ResizeObserver(() => this.resize());
    this._ro.observe(el);
    this.resize();

    if (opts.loop !== false) {
      const tick = () => { this._raf = requestAnimationFrame(tick); this.frame(); };
      tick();
    }
  }

  on(ev, fn) { (this.listeners[ev] ||= []).push(fn); }
  emit(ev, d) { (this.listeners[ev] || []).forEach(f => f(d)); }

  resize() {
    const w = Math.max(10, this.el.clientWidth), h = Math.max(10, this.el.clientHeight);
    this.renderer.setSize(w, h, false);
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  // ───────────────────────── 도형 불러오기 ─────────────────────────
  load(shape, saved) {
    this._clearModel();
    this.shape = shape;
    const m = this.model = shape.make();
    this.state = { cuts: (saved?.cuts || []).filter(g => g >= 0 && g < m.groups.length), hinges: { ...(saved?.hinges || {}) } };
    this.anim = new Float32Array(m.edges.length);
    this.targetA = new Float32Array(m.edges.length);
    this.fold = 1; this.flipT = this.flipTarget = 0; this.root.rotation.set(0, 0, 0); this.status = null;
    this.driftT = 0;

    let maxD = 0; m.verts.forEach(v => { maxD = Math.max(maxD, Math.hypot(v.x, v.z), v.y); });
    this.size = maxD;
    this._buildMesh();
    this._buildTubes();
    this.recompute(true);
    this.userZoomed = false;
    this._fitNow();
  }

  _clearModel() {
    if (this.gem) {
      this.gem.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
      this.scene.remove(this.gem.group); this.gem = null;
    }
    if (!this.model) return;
    this.root.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) [].concat(o.material).forEach(mt => { if (mt.map) mt.map.dispose(); mt.dispose(); });
    });
    this.root.clear();
    this.particles.forEach(p => this.scene.remove(p.mesh));
    this.particles = [];
    this.model = null;
  }

  _textures() {
    const m = this.model, tex = {};
    const maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    m.faces.forEach((f, fi) => {
      if (tex[f.tex]) return;
      const size = (m.texSize && m.texSize[f.tex]) || [f.uvW, f.uvH];
      // 픽셀 블록은 16×16, 나머지 물건도 낮은 해상도로 그려 픽셀 아트 느낌을 통일
      const c = PIXEL_KEYS.has(f.tex) ? makeCanvas(1, 1, 16) : makeCanvas(size[0], size[1], this.opts.texPx || 96);
      const ctx = c.getContext('2d');
      (PAINTERS[f.tex] || ((x, w, h) => { x.fillStyle = '#ddd'; x.fillRect(0, 0, w, h); }))(ctx, c.width, c.height);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = maxAniso;
      t.magFilter = THREE.NearestFilter;
      tex[f.tex] = t;
    });
    return tex;
  }

  _buildMesh() {
    const m = this.model;
    // 평면 UV 계산 (위쪽 = +y 방향이 텍스처 위)
    m.faces.forEach(f => {
      if (f.uvs) return;
      const n = f.normal;
      const up = Math.abs(n.y) > 0.9 ? new THREE.Vector3(0, 0, n.y > 0 ? -1 : 1) : new THREE.Vector3(0, 1, 0);
      const right = new THREE.Vector3().crossVectors(up, n).normalize();
      const vup = new THREE.Vector3().crossVectors(n, right).normalize();
      const pts = f.idx.map(i => [m.verts[i].dot(right), m.verts[i].dot(vup)]);
      const minU = Math.min(...pts.map(p => p[0])), maxU = Math.max(...pts.map(p => p[0]));
      const minV = Math.min(...pts.map(p => p[1])), maxV = Math.max(...pts.map(p => p[1]));
      f.uvW = maxU - minU; f.uvH = maxV - minV;
      f.uvs = pts.map(([u, v]) => [(u - minU) / f.uvW, (v - minV) / f.uvH]);
    });
    const tex = this._textures();
    const keys = Object.keys(tex);

    // 삼각형 목록(텍스처별로 정렬 → 재질 그룹)
    const outFace = [], outVert = [], uv = [], groups = [];
    keys.forEach((k, mi) => {
      const start = outFace.length;
      m.faces.forEach((f, fi) => {
        if (f.tex !== k) return;
        for (let i = 1; i < f.idx.length - 1; i++) {
          [0, i, i + 1].forEach(j => { outFace.push(fi); outVert.push(f.idx[j]); uv.push(...f.uvs[j]); });
        }
      });
      groups.push([start, outFace.length - start, mi]);
    });
    this.outFace = outFace; this.outVert = outVert;
    const g = this.geo = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(outFace.length * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(outFace.length * 3), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    groups.forEach(([s, c, mi]) => g.addGroup(s, c, mi));

    const mats = keys.map(k => new THREE.MeshStandardMaterial({ map: tex[k], roughness: 0.95, metalness: 0, side: THREE.FrontSide }));
    this.mesh = new THREE.Mesh(g, mats);
    this.mesh.frustumCulled = false;
    const back = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xc8b48a, roughness: 1, side: THREE.BackSide }));
    back.frustumCulled = false;
    this.root.add(this.mesh, back);

    // 매끄러운 곡면(원기둥/원뿔 옆면)의 이웃 면 정보
    const edgeKey = new Map();
    m.edges.forEach((e, i) => { edgeKey.set(e.a + ':' + e.b, i); edgeKey.set(e.b + ':' + e.a, i); });
    const faceEdges = m.faces.map(() => []);
    m.edges.forEach((e, i) => { faceEdges[e.a].push(i); faceEdges[e.b].push(i); });
    this.smoothNb = outFace.map((fi, k) => {
      const f = m.faces[fi]; if (!f.smooth) return null;
      const vi = outVert[k], list = [];
      faceEdges[fi].forEach(ei => {
        const e = m.edges[ei]; const o = e.a === fi ? e.b : e.a;
        if (m.faces[o].smooth && (e.v0 === vi || e.v1 === vi)) list.push([o, ei]);
      });
      return list;
    });

    // 테두리 선(접히는 선·자른 선이 보이도록)
    const segs = [];
    m.faces.forEach((f, fi) => f.idx.forEach((v, k) => {
      const w = f.idx[(k + 1) % f.idx.length];
      const ei = edgeKey.get(fi + ':' + this._otherFace(fi, v, w, faceEdges));
      if (ei !== undefined && m.edges[ei].group === null && f.smooth && m.faces[m.edges[ei].a === fi ? m.edges[ei].b : m.edges[ei].a].smooth) return;
      segs.push([fi, v, w]);
    }));
    this.segs = segs;
    const lg = this.lineGeo = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(segs.length * 6), 3));
    this.lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x1b2540, transparent: true, opacity: 0.55 }));
    this.lines.frustumCulled = false;
    this.root.add(this.lines);
    this.faceEdges = faceEdges;
  }

  _otherFace(fi, v, w, faceEdges) {
    for (const ei of faceEdges[fi]) {
      const e = this.model.edges[ei];
      if ((e.v0 === v && e.v1 === w) || (e.v0 === w && e.v1 === v)) return e.a === fi ? e.b : e.a;
    }
    return -1;
  }

  _buildTubes() {
    const m = this.model;
    const R = this.size * 0.013, HR = Math.max(this.size * 0.07, 0.13);
    this.matTube = new THREE.MeshStandardMaterial({ color: 0xffb703, emissive: 0xff8a00, emissiveIntensity: 0.55, roughness: 0.4 });
    this.matHover = new THREE.MeshStandardMaterial({ color: 0xff4d6d, emissive: 0xff2050, emissiveIntensity: 0.7, roughness: 0.4 });
    const matHit = new THREE.MeshBasicMaterial({ visible: false });
    this.tubes = m.groups.map((g, gi) => {
      let geo, hit;
      if (g.type === 'line') {
        const e = m.edges[g.edges[0]];
        const a = m.verts[e.v0], b = m.verts[e.v1];
        geo = segTube(a, b, R); hit = segTube(a, b, HR);
      } else {
        const disc = m.faces[g.visualFace];
        const pts = disc.idx.map(i => m.verts[i].clone());
        const curve = new THREE.CatmullRomCurve3(pts, true);
        geo = new THREE.TubeGeometry(curve, 96, R, 6, true);
        hit = new THREE.TubeGeometry(curve, 64, HR, 5, true);
      }
      const vis = new THREE.Mesh(geo, this.matTube);
      const h = new THREE.Mesh(hit, matHit);
      [vis, h].forEach(o => { o.matrixAutoUpdate = false; o.frustumCulled = false; this.root.add(o); });
      h.userData.group = gi;
      return { vis, hit: h, group: g };
    });
    this.hitMeshes = this.tubes.map(t => t.hit);
  }

  // ───────────────────────── 자르기 상태 계산 ─────────────────────────
  cutEdges() {
    const m = this.model, cut = new Set();
    for (const gi of this.state.cuts) {
      const g = m.groups[gi];
      if (g.type === 'line') g.edges.forEach(e => cut.add(e));
      else { const k = this.state.hinges[g.disc]; g.byStrip.forEach((e, i) => { if (i !== k) cut.add(e); }); }
    }
    return cut;
  }

  recompute(snap) {
    const m = this.model, F = m.faces.length, E = m.edges.length;
    const cut = this.cutEdges();
    const adj = m.faces.map(() => []);
    m.edges.forEach((e, i) => { if (!cut.has(i)) { adj[e.a].push([i, e.b]); adj[e.b].push([i, e.a]); } });

    // 연결 요소
    const comp = new Int32Array(F).fill(-1); let nc = 0;
    for (let s = 0; s < F; s++) if (comp[s] < 0) {
      const q = [s]; comp[s] = nc;
      while (q.length) { const u = q.pop(); for (const [, w] of adj[u]) if (comp[w] < 0) { comp[w] = nc; q.push(w); } }
      nc++;
    }
    // 다리(bridge) 찾기 — Tarjan
    const disc = new Int32Array(F), low = new Int32Array(F); let t = 0;
    const bridges = new Set();
    const dfs = (u, pe) => {
      disc[u] = low[u] = ++t;
      for (const [e, w] of adj[u]) {
        if (e === pe) continue;
        if (disc[w]) low[u] = Math.min(low[u], disc[w]);
        else { dfs(w, e); low[u] = Math.min(low[u], low[w]); if (low[w] > disc[u]) bridges.add(e); }
      }
    };
    for (let s = 0; s < F; s++) if (!disc[s]) dfs(s, -1);

    // 다리를 제외하고 단단히 붙은 덩어리(block)
    const block = new Int32Array(F).fill(-1); let nb = 0;
    for (let s = 0; s < F; s++) if (block[s] < 0) {
      const q = [s]; block[s] = nb;
      while (q.length) { const u = q.pop(); for (const [e, w] of adj[u]) if (!bridges.has(e) && block[w] < 0) { block[w] = nb; q.push(w); } }
      nb++;
    }
    const bAdj = Array.from({ length: nb }, () => []);
    bridges.forEach(e => { const ed = m.edges[e]; bAdj[block[ed.a]].push(e); bAdj[block[ed.b]].push(e); });

    // 기준면에서부터 트리 구성
    const mainComp = comp[m.root];
    const roots = [], order = [], seen = new Uint8Array(nb);
    const centroidOf = (c) => { const p = new THREE.Vector3(); let k = 0; m.faces.forEach((f, i) => { if (comp[i] === c) { p.add(f.centroid); k++; } }); return p.divideScalar(k); };
    const mainC = centroidOf(mainComp);
    for (let c = 0; c < nc; c++) {
      let rf = c === mainComp ? m.root : comp.indexOf(c);
      const rb = block[rf];
      const drift = c === mainComp ? null : centroidOf(c).sub(mainC).setY(0).normalize().multiplyScalar(this.size * 0.9).add(new THREE.Vector3(0, this.size * 0.35, 0));
      roots.push({ block: rb, drift });
      seen[rb] = 1;
      const q = [rb];
      while (q.length) {
        const b = q.shift();
        for (const e of bAdj[b]) {
          const ed = m.edges[e];
          const [fp, fc] = block[ed.a] === b ? [ed.a, ed.b] : [ed.b, ed.a];
          const cb = block[fc]; if (seen[cb]) continue; seen[cb] = 1;
          const nP = m.faces[fp].normal, nC = m.faces[fc].normal;
          const axis = new THREE.Vector3().crossVectors(nC, nP);
          const s = axis.length();
          const angle = s < 1e-7 ? 0 : Math.atan2(s, nC.dot(nP));
          if (s < 1e-7) axis.subVectors(m.verts[ed.v1], m.verts[ed.v0]);
          axis.normalize();
          order.push({ block: cb, parent: b, e, axis, angle, pivot: m.verts[ed.v0] });
          q.push(cb);
        }
      }
    }
    this.graph = { comp, block, nb, roots, order, nc };
    this.targetA.fill(0); bridges.forEach(e => { this.targetA[e] = 1; });
    if (snap) for (let i = 0; i < E; i++) this.anim[i] = this.targetA[i] * this.fold;

    const remain = E - cut.size;
    const prev = this.status;
    this.status = nc > 1 ? 'failed' : remain === F - 1 ? 'done' : 'working';
    // 완성되면 살짝 기다렸다가 뒤집어서 겉면 디자인이 보이게
    clearTimeout(this._flipTimer);
    if (this.opts.autoFlip !== false) {
      if (this.status === 'done' && prev !== 'done') {
        if (snap) this.flipT = this.flipTarget = 1;
        else this._flipTimer = setTimeout(() => { if (this.status === 'done' && this.fold > 0.98) this.flipTarget = 1; }, 1100);
      } else if (this.status !== 'done' && prev === 'done') this.flipTarget = 0;
    }
    if (snap) this.driftT = this.status === 'failed' ? 1 : 0;
    this.cutSet = cut;
    this.tubes.forEach((tb, gi) => {
      const isCut = this.state.cuts.includes(gi);
      const show = !isCut && this.status === 'working' && this.opts.tubes !== false;
      tb.vis.visible = show; tb.hit.visible = show;
    });
    this.emit('change', this.info());
  }

  info() {
    return { status: this.status, cuts: this.state.cuts.length, need: this.model.needCuts, kind: this.model.kind, state: this.serialize() };
  }
  serialize() { return { cuts: this.state.cuts.slice(), hinges: { ...this.state.hinges } }; }

  cut(gi, silent) {
    if (this.status !== 'working' || this.state.cuts.includes(gi)) return;
    const m = this.model, g = m.groups[gi];
    if (g.type === 'circle') {
      const seam = this.state.cuts.map(c => m.groups[c]).find(x => x.seamIndex !== undefined);
      const N = m.ringN;
      this.state.hinges[g.disc] = seam ? (seam.seamIndex + N / 2) % N : N / 2;
    }
    this.state.cuts.push(gi);
    this.recompute(false);
    if (!silent) { this._snip(gi); this.emit('cut', { group: gi, status: this.status }); }
  }
  undo() {
    const gi = this.state.cuts.pop();
    if (gi === undefined) return;
    const g = this.model.groups[gi];
    if (g.type === 'circle') delete this.state.hinges[g.disc];
    this.recompute(false);
  }
  reset() { this.state.cuts = []; this.state.hinges = {}; this.fold = 1; this.recompute(false); }
  setFold(f) { this.fold = f; if (f < 0.98 && this.opts.autoFlip !== false) this.flipTarget = 0; }
  toggleFlip() { this.flipTarget = this.flipTarget ? 0 : 1; return !!this.flipTarget; }
  refit() { this.userZoomed = false; }

  // 교사 시연용: 올바른 전개도 하나를 자동으로 만들기
  autoSolve() {
    const m = this.model;
    this.state.cuts = []; this.state.hinges = {};
    if (m.kind === 'poly') {
      // 무작위 신장 트리 = 무작위 전개도 (시연할 때마다 다른 전개도·보석이 나와요)
      const parent = m.faces.map((f, i) => i);
      const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
      const order = m.edges.map((e, i) => i).sort(() => Math.random() - 0.5);
      const inTree = new Set();
      for (const i of order) { const a = find(m.edges[i].a), b = find(m.edges[i].b); if (a !== b) { parent[a] = b; inTree.add(i); } }
      m.edges.forEach((e, i) => { if (!inTree.has(i)) this.state.cuts.push(e.group); });
    } else {
      this.state.cuts.push(m.seamGroups[0]);
      Object.entries(m.circleGroups).forEach(([dk, gi]) => { this.state.hinges[dk] = m.ringN / 2; this.state.cuts.push(gi); });
    }
    this.recompute(false);
  }

  // 완전히 펼쳤을 때 6개 면이 바닥의 어느 칸에 놓이는지 → 전개도 모양 판별용
  flatCells() {
    if (this.status !== 'done') return null;
    const m = this.model, { roots, order, block } = this.graph;
    const BM = []; roots.forEach(r => { BM[r.block] = new THREE.Matrix4(); });
    const R = new THREE.Matrix4(), v = new THREE.Vector3();
    for (const o of order) {
      R.makeRotationAxis(o.axis, o.angle);
      v.copy(o.pivot).applyMatrix4(R);
      R.setPosition(o.pivot.x - v.x, o.pivot.y - v.y, o.pivot.z - v.z);
      BM[o.block] = BM[o.parent].clone().multiply(R);
    }
    const e0 = m.edges[0], edge = m.verts[e0.v0].distanceTo(m.verts[e0.v1]);
    return m.faces.map((f, i) => { const c = f.centroid.clone().applyMatrix4(BM[block[i]]); return [Math.round(c.x / edge), Math.round(c.z / edge)]; });
  }

  setGem(info) {
    if (this.gem && this.gem.info === info) return;
    if (this.gem) {
      this.gem.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
      this.scene.remove(this.gem.group); this.gem = null;
    }
    if (info) this._buildGem(info);
  }

  // ───────────────────────── 포인터(클릭/탭) ─────────────────────────
  _bindPointer() {
    const el = this.renderer.domElement;
    const ray = new THREE.Raycaster(), p = new THREE.Vector2();
    let down = null;
    const pick = (ev) => {
      const r = el.getBoundingClientRect();
      p.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(p, this.camera);
      const hits = ray.intersectObjects(this.hitMeshes.filter(h => h.visible), false);
      return hits.length ? hits[0].object.userData.group : -1;
    };
    el.addEventListener('pointerdown', (ev) => { down = { x: ev.clientX, y: ev.clientY, t: performance.now() }; });
    el.addEventListener('pointerup', (ev) => {
      if (!down) return;
      const moved = Math.hypot(ev.clientX - down.x, ev.clientY - down.y);
      const dt = performance.now() - down.t; down = null;
      if (moved > 8 || dt > 600 || this.locked) return;
      const gi = pick(ev);
      if (gi >= 0) this.cut(gi);
    });
    el.addEventListener('pointermove', (ev) => {
      if (ev.pointerType !== 'mouse' || down) return;
      const gi = this.locked ? -1 : pick(ev);
      if (gi !== this.hover) {
        if (this.hover >= 0 && this.tubes[this.hover]) this.tubes[this.hover].vis.material = this.matTube;
        this.hover = gi;
        if (gi >= 0) this.tubes[gi].vis.material = this.matHover;
        el.style.cursor = gi >= 0 ? 'pointer' : 'grab';
      }
    });
    this.hover = -1;
  }

  _snip(gi) {
    const tb = this.tubes[gi];
    if (!tb) return;
    tb.vis.geometry.computeBoundingSphere();
    const c = tb.vis.geometry.boundingSphere.center.clone().applyMatrix4(tb.vis.matrix).applyMatrix4(this.root.matrixWorld);
    const cols = [0xffb703, 0xff4d6d, 0x4cc9f0, 0x80ed99, 0xffffff];
    for (let i = 0; i < 16; i++) {
      const s = this.size * 0.035;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(s, s * 0.6), new THREE.MeshBasicMaterial({ color: cols[i % cols.length], side: THREE.DoubleSide, transparent: true }));
      mesh.position.copy(c);
      const v = new THREE.Vector3(Math.random() - .5, Math.random() * .9 + .2, Math.random() - .5).normalize().multiplyScalar(this.size * (1.2 + Math.random()));
      this.scene.add(mesh);
      this.particles.push({ mesh, v, life: 0.9, spin: new THREE.Vector3(Math.random() * 8, Math.random() * 8, 0) });
    }
  }

  // ───────────────────────── 매 프레임 ─────────────────────────
  frame() {
    const dt = Math.min(0.05, this.clock.getDelta());
    const time = this.clock.elapsedTime;
    if (this.model) this._pose(dt, time);
    if (this.gem) this._poseGem(dt, time);
    if (this.controls) this.controls.update();
    this.particles = this.particles.filter(p => {
      p.life -= dt;
      p.v.y -= this.size * 3 * dt;
      p.mesh.position.addScaledVector(p.v, dt);
      p.mesh.rotation.x += p.spin.x * dt; p.mesh.rotation.y += p.spin.y * dt;
      p.mesh.material.opacity = Math.max(0, p.life / 0.9);
      if (p.life <= 0) { this.scene.remove(p.mesh); p.mesh.geometry.dispose(); p.mesh.material.dispose(); return false; }
      return true;
    });
    this.renderer.render(this.scene, this.camera);
  }

  _pose(dt, time) {
    const m = this.model, k = 1 - Math.exp(-dt * 5.5);
    for (let i = 0; i < this.anim.length; i++) this.anim[i] += (this.targetA[i] * this.fold - this.anim[i]) * k;
    this.driftT += ((this.status === 'failed' ? 1 : 0) - this.driftT) * k;
    this.flipT += (this.flipTarget - this.flipT) * k;
    this.root.rotation.x = Math.PI * this.flipT;
    this.root.updateMatrixWorld(true);
    this.floor.material.opacity = 1 - Math.min(1, this.flipT * 2);

    // 덩어리별 변환 행렬
    const { roots, order, block } = this.graph;
    const BM = new Array(this.graph.nb);
    roots.forEach(r => {
      const M = new THREE.Matrix4();
      if (r.drift) M.makeTranslation(r.drift.x * this.driftT, r.drift.y * this.driftT, r.drift.z * this.driftT);
      BM[r.block] = M;
    });
    const R = new THREE.Matrix4();
    for (const o of order) {
      R.makeRotationAxis(o.axis, o.angle * this.anim[o.e]);
      _v.copy(o.pivot).applyMatrix4(R);
      R.setPosition(o.pivot.x - _v.x, o.pivot.y - _v.y, o.pivot.z - _v.z);
      BM[o.block] = BM[o.parent].clone().multiply(R);
    }
    const FM = m.faces.map((f, i) => BM[block[i]]);
    const FN = m.faces.map((f, i) => f.normal.clone().transformDirection(FM[i]));

    const pos = this.geo.attributes.position.array, nor = this.geo.attributes.normal.array;
    const { outFace, outVert, smoothNb } = this;
    for (let i = 0; i < outFace.length; i++) {
      const fi = outFace[i];
      _v.copy(m.verts[outVert[i]]).applyMatrix4(FM[fi]);
      pos[i * 3] = _v.x; pos[i * 3 + 1] = _v.y; pos[i * 3 + 2] = _v.z;
      _n.copy(FN[fi]);
      const nb = smoothNb[i];
      if (nb) for (const [o, e] of nb) if (!this.cutSet.has(e)) _n.add(FN[o]);
      _n.normalize();
      nor[i * 3] = _n.x; nor[i * 3 + 1] = _n.y; nor[i * 3 + 2] = _n.z;
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.normal.needsUpdate = true;

    const lp = this.lineGeo.attributes.position.array, off = this.size * 0.004;
    this.segs.forEach(([fi, a, b], i) => {
      [a, b].forEach((vi, j) => {
        _v.copy(m.verts[vi]).applyMatrix4(FM[fi]).addScaledVector(FN[fi], off);
        lp.set([_v.x, _v.y, _v.z], i * 6 + j * 3);
      });
    });
    this.lineGeo.attributes.position.needsUpdate = true;

    const pulse = 0.45 + 0.35 * Math.sin(time * 4);
    this.matTube.emissiveIntensity = pulse;
    this.tubes.forEach(tb => {
      const M = FM[tb.group.visualFace];
      tb.vis.matrix.copy(M); tb.hit.matrix.copy(M);
      tb.vis.matrixWorldNeedsUpdate = tb.hit.matrixWorldNeedsUpdate = true;
    });

    // 카메라가 도형을 부드럽게 따라가기
    this.geo.computeBoundingSphere();
    const bs = this.geo.boundingSphere;
    const center = bs.center.clone().applyMatrix4(this.root.matrixWorld);
    const fov = THREE.MathUtils.degToRad(this.camera.fov);
    const fitAspect = Math.min(1, this.camera.aspect);
    const want = (bs.radius * 1.45) / Math.sin(fov / 2) / Math.max(0.55, fitAspect);
    const ctl = this.controls;
    const tgt = ctl ? ctl.target : this.target;
    const delta = center.clone().sub(tgt).multiplyScalar(k * 0.8);
    tgt.add(delta); this.camera.position.add(delta);
    if (!this.userZoomed) {
      const dir = this.camera.position.clone().sub(tgt);
      const d = dir.length();
      dir.setLength(d + (want - d) * k * 0.8);
      this.camera.position.copy(tgt).add(dir);
    }
    if (!ctl) this.camera.lookAt(tgt);
    const fs = Math.max(bs.radius * 2.4, 4);
    this.floor.scale.set(fs, fs, 1);
    this.floor.position.set(center.x, -0.003, center.z);
  }

  _fitNow() {
    // 첫 화면: 바로 맞춰서 보여주기
    for (let i = 0; i < 60; i++) this._pose(0.05, 0);
    const tgt = this.controls ? this.controls.target : this.target;
    this.geo.computeBoundingSphere();
    const bs = this.geo.boundingSphere;
    tgt.copy(bs.center);
    const fov = THREE.MathUtils.degToRad(this.camera.fov);
    const want = (bs.radius * (this.opts.fitScale || 1.45)) / Math.sin(fov / 2) / Math.max(0.55, Math.min(1, this.camera.aspect));
    this.camera.position.copy(this.camDir).multiplyScalar(want).add(tgt);
    this.camera.lookAt(tgt);
  }

  renderOnce() { if (this.model) this._pose(0.05, 0); this.renderer.render(this.scene, this.camera); }

  dispose() {
    cancelAnimationFrame(this._raf);
    this._ro.disconnect();
    this._clearModel();
    if (this.controls) this.controls.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss?.();
    this.renderer.domElement.remove();
  }
}

// ───────────────────────── 보석 (전개도를 완성하면 블록 안에서 나타남) ─────────────────────────
function gemGeometry(shape) {
  const V = (x, y) => new THREE.Vector2(x, y);
  let g;
  if (shape === 'octa') { g = new THREE.OctahedronGeometry(0.8, 0); g.scale(1, 1.35, 1); }
  else if (shape === 'emerald') {
    g = new THREE.LatheGeometry([V(0, -0.8), V(0.45, -0.8), V(0.65, -0.55), V(0.65, 0.55), V(0.45, 0.8), V(0, 0.8)], 8);
    g.scale(0.85, 0.75, 0.6);
  } else if (shape === 'heart') {
    const h = new THREE.Shape();
    h.moveTo(0, -0.75); h.lineTo(-0.75, 0.05); h.lineTo(-0.75, 0.4); h.lineTo(-0.45, 0.7); h.lineTo(-0.2, 0.7); h.lineTo(0, 0.45);
    h.lineTo(0.2, 0.7); h.lineTo(0.45, 0.7); h.lineTo(0.75, 0.4); h.lineTo(0.75, 0.05); h.lineTo(0, -0.75);
    g = new THREE.ExtrudeGeometry(h, { depth: 0.35, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.1, bevelSegments: 1 });
    g.center();
  } else {
    g = new THREE.LatheGeometry([V(0, -0.85), V(0.85, 0.05), V(0.55, 0.42), V(0, 0.42)], 8);
  }
  g = g.toNonIndexed(); g.computeVertexNormals();
  return g;
}

NetViewer.prototype._buildGem = function (info) {
  if (!info) return;
  const col = new THREE.Color(info.color);
  const group = new THREE.Group();
  const s = this.size * 0.42;
  const mesh = new THREE.Mesh(gemGeometry(info.shape), new THREE.MeshStandardMaterial({
    color: col, emissive: col.clone().multiplyScalar(0.35), metalness: 0.15, roughness: 0.12, flatShading: true
  }));
  mesh.scale.setScalar(s);
  // 반짝이는 빛무리
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'); const rg = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  rg.addColorStop(0, 'rgba(255,255,255,.9)'); rg.addColorStop(.25, `rgba(${col.r * 255 | 0},${col.g * 255 | 0},${col.b * 255 | 0},.55)`); rg.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = rg; x.fillRect(0, 0, 128, 128);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.scale.setScalar(s * 4);
  // 주변에서 반짝이는 픽셀 별
  const n = 24, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, r = s * (1.2 + Math.random() * 1.2), y = (Math.random() - .5) * s * 2.4; pos.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const stars = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffffff, size: s * 0.16, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  const light = new THREE.PointLight(col, 0, s * 8);
  group.add(halo, mesh, stars, light);
  group.visible = false;
  this.scene.add(group);
  this.gem = { group, mesh, halo, stars, light, t: 0, s, info, shown: false };
};

NetViewer.prototype._poseGem = function (dt, time) {
  const g = this.gem;
  const ready = this.status === 'done' && this.fold > 0.98 && (this.opts.autoFlip === false || this.flipT > 0.85);
  g.t += ((ready ? 1 : 0) - g.t) * (1 - Math.exp(-dt * (ready ? 3 : 8)));
  if (g.t < 0.01) { g.group.visible = false; g.shown = false; return; }
  if (!g.shown && g.t > 0.5) { g.shown = true; this.emit('gem', g.info); }
  g.group.visible = true;
  const e = g.t, back = 1 + 2.2 * Math.pow(e - 1, 3) + 1.2 * Math.pow(e - 1, 2);   // 톡 튀어나오는 느낌
  this.geo.computeBoundingSphere();
  const c = this.geo.boundingSphere.center.clone().applyMatrix4(this.root.matrixWorld);
  g.group.position.set(c.x, c.y + g.s * (0.3 + 1.9 * e) + Math.sin(time * 2) * g.s * 0.12, c.z);
  g.group.scale.setScalar(Math.max(0.001, back));
  g.mesh.rotation.y += dt * 1.6;
  g.mesh.rotation.z = Math.sin(time * 1.3) * 0.15;
  g.halo.material.opacity = 0.55 + 0.25 * Math.sin(time * 4);
  g.stars.rotation.y -= dt * 0.6;
  g.stars.material.opacity = 0.5 + 0.5 * Math.sin(time * 6);
  g.light.intensity = 6 * e;
};

function segTube(a, b, r) {
  const len = a.distanceTo(b);
  const g = new THREE.CylinderGeometry(r, r, len, 8, 1, false);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1)));
  return g;
}

function makeFloor() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(256, 256, 0, 256, 256, 256);
  g.addColorStop(0, 'rgba(40,52,90,0.16)'); g.addColorStop(0.55, 'rgba(40,52,90,0.07)'); g.addColorStop(1, 'rgba(40,52,90,0)');
  x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  x.globalCompositeOperation = 'destination-in';
  x.globalCompositeOperation = 'source-over';
  x.strokeStyle = 'rgba(40,52,90,0.10)'; x.lineWidth = 1;
  for (let i = 0; i <= 512; i += 32) {
    x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 512); x.stroke();
    x.beginPath(); x.moveTo(0, i); x.lineTo(512, i); x.stroke();
  }
  // 바깥쪽으로 갈수록 사라지게
  x.globalCompositeOperation = 'destination-in';
  const m = x.createRadialGradient(256, 256, 60, 256, 256, 256);
  m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = m; x.fillRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = -1;
  return mesh;
}

// 선택 화면용 썸네일 (WebGL 컨텍스트 하나로 모두 그리기)
export async function makeThumbnails(shapes, w = 320, h = 260) {
  const box = document.createElement('div');
  box.style.cssText = `position:fixed;left:-9999px;top:0;width:${w}px;height:${h}px;`;
  document.body.appendChild(box);
  const v = new NetViewer(box, { controls: false, loop: false, preserve: true, pixelRatio: 2, tubes: false, fitScale: 1.05 });
  v.floor.visible = false;
  v.camDir.set(0.75, 0.55, 0.95).normalize();
  const out = {};
  for (const s of shapes) {
    v.load(s);
    v.renderOnce();
    out[s.id] = v.renderer.domElement.toDataURL('image/png');
    await new Promise(r => setTimeout(r, 0));
  }
  v.dispose(); box.remove();
  return out;
}
