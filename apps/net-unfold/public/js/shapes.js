import * as THREE from 'three';

// ─────────────────────────────────────────────────────────────
//  입체도형 목록 (실생활 디자인)  ·  모든 도형은 바닥 y=0 위에 놓입니다.
// ─────────────────────────────────────────────────────────────
export const CATEGORIES = [
  { id: 'cube', name: '정육면체', desc: '모든 면이 똑같은 정사각형 6개', color: '#3fb6a8' },
  { id: 'cuboid', name: '직육면체', desc: '직사각형 6개로 둘러싸인 도형', color: '#5b7cfa' },
  { id: 'cylinder', name: '원기둥', desc: '두 밑면이 합동인 원', color: '#f08a5d' },
  { id: 'prism', name: '여러 가지 각기둥', desc: '밑면의 모양에 따라 이름이 달라져요', color: '#b56cf0' }
];

export const SHAPES = [
  { id: 'diamond', cat: 'cube', name: '픽셀 다이아 블록', emoji: '💎', make: () => cuboid(2, 2, 2, { all: 'diamond' }) },
  { id: 'grass', cat: 'cube', name: '픽셀 잔디 블록', emoji: '🌱', make: () => cuboid(2, 2, 2, { top: 'grassTop', bottom: 'dirt', side: 'grassSide' }) },
  { id: 'dice', cat: 'cube', name: '주사위', emoji: '🎲', make: () => cuboid(2, 2, 2, { top: 'dice1', bottom: 'dice6', front: 'dice2', back: 'dice5', right: 'dice3', left: 'dice4' }) },

  { id: 'washer', cat: 'cuboid', name: '세탁기', emoji: '🧺', make: () => cuboid(2.2, 2.6, 2.1, { front: 'washerFront', top: 'washerTop', side: 'washerSide', bottom: 'washerSide' }) },
  { id: 'fridge', cat: 'cuboid', name: '냉장고', emoji: '🧊', make: () => cuboid(1.7, 3.3, 1.5, { front: 'fridgeFront', side: 'fridgeSide', top: 'fridgeTop', bottom: 'fridgeTop' }) },
  { id: 'tissue', cat: 'cuboid', name: '사각 휴지', emoji: '🧻', make: () => cuboid(3, 1.2, 1.5, { top: 'tissueTop', side: 'tissueSide', bottom: 'tissueSide' }) },

  { id: 'tumbler', cat: 'cylinder', name: '텀블러', emoji: '🥤', make: () => cylinder(0.75, 2.8, { side: 'tumblerSide', top: 'tumblerTop', bottom: 'tumblerBottom' }) },
  { id: 'purifier', cat: 'cylinder', name: '공기청정기', emoji: '🌀', make: () => cylinder(0.95, 3.0, { side: 'purifierSide', top: 'purifierTop', bottom: 'purifierBottom' }) },
  { id: 'cosmetic', cat: 'cylinder', name: '화장품 크림통', emoji: '🧴', make: () => cylinder(1.15, 1.25, { side: 'cosmeticSide', top: 'cosmeticTop', bottom: 'cosmeticBottom' }) },



  { id: 'tent', cat: 'prism', name: '삼각 텐트', sub: '삼각기둥', emoji: '⛺', make: () => prism(3, 1.35, 2.6, 'lying', { side: 'tentSide', floor: 'tentFloor', cap: 'tentEnd' }) },
  { id: 'choco', cat: 'prism', name: '삼각 초콜릿 상자', sub: '삼각기둥', emoji: '🍫', make: () => prism(3, 0.7, 3.4, 'lying', { side: 'chocoSide', floor: 'chocoSide', cap: 'chocoEnd' }) },
  { id: 'gift', cat: 'prism', name: '오각 선물 상자', sub: '오각기둥', emoji: '🎁', make: () => prism(5, 1.2, 1.4, 'upright', { side: 'giftSide', cap: 'giftCap' }) },
  { id: 'pencil', cat: 'prism', name: '육각 연필', sub: '육각기둥', emoji: '✏️', make: () => prism(6, 0.55, 3.6, 'lying', { side: 'pencilSide', floor: 'pencilSide', cap: 'pencilCap' }) }
];

export const shapeById = (id) => SHAPES.find(s => s.id === id);

export const INFO = {
  cube: { facts: '면 6개 · 모서리 12개 · 꼭짓점 8개', goal: '모서리 7개를 자르면 전개도 완성!', done: '정육면체의 전개도는 모두 11가지가 있어요. 친구는 어떤 모양을 만들었나요?' },
  cuboid: { facts: '면 6개 · 모서리 12개 · 꼭짓점 8개', goal: '모서리 7개를 자르면 전개도 완성!', done: '마주 보는 면끼리 크기와 모양이 똑같아요. 전개도에서 찾아볼까요?' },
  cylinder: { facts: '밑면 2개(원) · 옆면 1개(굽은 면)', goal: '옆면 자르는 선 1개 + 위·아래 원 2개를 자르세요!', done: '옆면은 직사각형! 직사각형의 가로 = 밑면(원)의 둘레, 세로 = 원기둥의 높이예요.' },
  prism: { facts: '', goal: '', done: '각기둥의 옆면은 모두 직사각형, 두 밑면은 서로 합동이에요.' }
};

// ─────────────────────────────── 빌더 ───────────────────────────────
function finalize(model) {
  const { verts, faces } = model;
  // 겉면 방향(바깥쪽 법선) 맞추기
  const c = new THREE.Vector3();
  verts.forEach(v => c.add(v)); c.divideScalar(verts.length);
  faces.forEach(f => {
    const n = newell(f.idx.map(i => verts[i]));
    const fc = new THREE.Vector3(); f.idx.forEach(i => fc.add(verts[i])); fc.divideScalar(f.idx.length);
    if (n.dot(fc.clone().sub(c)) < 0) { f.idx.reverse(); if (f.uvs) f.uvs.reverse(); }
    f.normal = newell(f.idx.map(i => verts[i])).normalize();
    f.centroid = fc;
  });
  // 모서리(이웃한 두 면) 찾기
  const map = new Map();
  faces.forEach((f, fi) => f.idx.forEach((v, k) => {
    const w = f.idx[(k + 1) % f.idx.length];
    const key = v < w ? v + '_' + w : w + '_' + v;
    if (!map.has(key)) map.set(key, { v0: Math.min(v, w), v1: Math.max(v, w), faces: [] });
    map.get(key).faces.push(fi);
  }));
  const edges = [];
  map.forEach(e => { if (e.faces.length === 2) edges.push({ a: e.faces[0], b: e.faces[1], v0: e.v0, v1: e.v1, group: null }); });
  model.edges = edges;
  model.groups = [];
  // 바닥면 = 루트(기준면)
  let root = 0, best = Infinity;
  faces.forEach((f, i) => { const s = f.centroid.y + f.normal.y * 10; if (s < best) { best = s; root = i; } });
  model.root = root;
  model.edgeOf = (fa, fb) => edges.findIndex(e => (e.a === fa && e.b === fb) || (e.a === fb && e.b === fa));
  return model;
}

function newell(pts) {
  const n = new THREE.Vector3();
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    n.x += (a.y - b.y) * (a.z + b.z);
    n.y += (a.z - b.z) * (a.x + b.x);
    n.z += (a.x - b.x) * (a.y + b.y);
  }
  return n;
}

function polyGroups(model) {
  model.edges.forEach((e, i) => {
    e.group = model.groups.length;
    model.groups.push({ id: 'e' + i, type: 'line', edges: [i], visualFace: e.a });
  });
  model.kind = 'poly';
  model.needCuts = model.edges.length - (model.faces.length - 1);
  return model;
}

export function cuboid(w, h, d, tex) {
  const x = w / 2, z = d / 2;
  const V = [[-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z], [-x, h, -z], [x, h, -z], [x, h, z], [-x, h, z]].map(p => new THREE.Vector3(...p));
  const t = (k) => tex[k] || tex.side || tex.all;
  const faces = [
    { idx: [0, 1, 2, 3], tex: t('bottom') },
    { idx: [4, 5, 6, 7], tex: t('top') },
    { idx: [3, 2, 6, 7], tex: t('front') },
    { idx: [1, 0, 4, 5], tex: t('back') },
    { idx: [2, 1, 5, 6], tex: t('right') },
    { idx: [0, 3, 7, 4], tex: t('left') }
  ];
  return polyGroups(finalize({ verts: V, faces }));
}

export function prism(n, R, len, orient, tex) {
  const verts = [], faces = [];
  const start = n === 3 ? Math.PI / 2 : n === 6 ? 0 : Math.PI / 2;
  const poly = [];
  for (let i = 0; i < n; i++) { const a = start + i * Math.PI * 2 / n; poly.push([R * Math.cos(a), R * Math.sin(a)]); }
  if (orient === 'upright') {
    poly.forEach(([px, pz]) => verts.push(new THREE.Vector3(px, 0, pz)));
    poly.forEach(([px, pz]) => verts.push(new THREE.Vector3(px, len, pz)));
  } else {
    const minY = Math.min(...poly.map(p => p[1]));
    poly.forEach(([px, py]) => verts.push(new THREE.Vector3(px, py - minY, -len / 2)));
    poly.forEach(([px, py]) => verts.push(new THREE.Vector3(px, py - minY, len / 2)));
  }
  faces.push({ idx: [...Array(n).keys()], tex: tex.cap, cap: true });
  faces.push({ idx: [...Array(n).keys()].map(i => i + n), tex: tex.cap, cap: true });
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    faces.push({ idx: [i, j, j + n, i + n], tex: tex.side });
  }
  const m = finalize({ verts, faces });
  if (tex.floor) m.faces.forEach((f, i) => { if (i === m.root && !f.cap) f.tex = tex.floor; });
  m.faces.forEach(f => { if (!f.cap && orient === 'lying') f.lyingSide = true; });
  m.prismN = n;
  return polyGroups(m);
}

const N_CURVE = 48;
const SEAMS = [0, N_CURVE / 4, N_CURVE / 2, (3 * N_CURVE) / 4];

export function cylinder(r, h, tex) {
  const N = N_CURVE, verts = [], faces = [];
  for (let i = 0; i < N; i++) { const a = Math.PI + i * Math.PI * 2 / N; verts.push(new THREE.Vector3(r * Math.sin(a), 0, r * Math.cos(a))); }
  for (let i = 0; i < N; i++) { const a = Math.PI + i * Math.PI * 2 / N; verts.push(new THREE.Vector3(r * Math.sin(a), h, r * Math.cos(a))); }
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    faces.push({ idx: [i, j, j + N, i + N], uvs: [[i / N, 0], [(i + 1) / N, 0], [(i + 1) / N, 1], [i / N, 1]], tex: tex.side, smooth: true, strip: i });
  }
  faces.push({ idx: [...Array(N).keys()], tex: tex.bottom, disc: 'bottom' });
  faces.push({ idx: [...Array(N).keys()].map(i => i + N), tex: tex.top, disc: 'top' });
  const m = finalize({ verts, faces });
  m.texSize = { [tex.side]: [Math.PI * 2 * r, h] };
  curveGroups(m, N, ['bottom', 'top']);
  m.kind = 'cyl';
  return m;
}

// 굽은 면(원기둥): 옆면 자르는 선(seam) 4개 + 원 테두리(circle) 그룹
function curveGroups(m, N, discs) {
  const stripFace = (i) => m.faces.findIndex(f => f.strip === ((i % N) + N) % N);
  m.ringN = N;
  m.seamGroups = [];
  SEAMS.forEach((j) => {
    const ei = m.edgeOf(stripFace(j - 1), stripFace(j));
    m.edges[ei].group = m.groups.length;
    m.seamGroups.push(m.groups.length);
    m.groups.push({ id: 's' + j, type: 'line', edges: [ei], visualFace: stripFace(j), seamIndex: j });
  });
  m.circleGroups = {};
  discs.forEach(dk => {
    const di = m.faces.findIndex(f => f.disc === dk);
    const byStrip = [];
    for (let i = 0; i < N; i++) {
      const ei = m.edgeOf(di, stripFace(i));
      byStrip[i] = ei;
      m.edges[ei].group = m.groups.length;
    }
    m.circleGroups[dk] = m.groups.length;
    m.groups.push({ id: 'c' + dk, type: 'circle', disc: dk, edges: byStrip.slice(), byStrip, visualFace: di });
  });
  m.needCuts = 1 + discs.length;
}
