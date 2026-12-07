import * as THREE from 'three';

// ─────────────────────────────────────────────────────────────
//  입체도형 목록 (실생활 디자인)  ·  모든 도형은 바닥 y=0 위에 놓입니다.
// ─────────────────────────────────────────────────────────────
export const CATEGORIES = [
  { id: 'cube', name: '정육면체 블록', desc: '모든 면이 똑같은 정사각형 6개 · 어떤 전개도로 펼치느냐에 따라 다른 보석이 나와요!', color: '#3fb6a8' }
];

// 블록 겉모양 9가지 (어떤 보석이 나올지는 블록이 아니라 '전개도 모양'으로 정해져요 → nets.js)
const B = (id, name, tex) => ({ id, cat: 'cube', name, emoji: '⛏️', make: () => cuboid(2, 2, 2, typeof tex === 'string' ? { all: tex } : tex) });
export const SHAPES = [
  B('grass', '잔디 블록', { top: 'grassTop', bottom: 'dirt', side: 'grassSide' }),
  B('dirt', '흙 블록', 'dirt'),
  B('stone', '돌 블록', 'stone'),
  B('cobble', '조약돌 블록', 'cobble'),
  B('planks', '나무판자 블록', 'planks'),
  B('brick', '벽돌 블록', 'brick'),
  B('sand', '모래 블록', 'sand'),
  B('gold', '금 블록', 'gold'),
  B('diamond', '다이아 블록', 'diamond')
];

export const shapeById = (id) => SHAPES.find(s => s.id === id);

export const INFO = {
  cube: { facts: '면 6개 · 모서리 12개 · 꼭짓점 8개', goal: '모서리 7개를 자르면 전개도 완성! 전개도 모양마다 다른 보석이 숨어 있어요.', done: '정육면체의 전개도는 모두 11가지! 다른 모양으로 펼쳐서 새 보석을 찾아보세요.' }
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
