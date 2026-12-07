// 각 입체도형의 겉면 디자인을 Canvas 로 직접 그립니다 (외부 이미지 없음 → 빠르고 저작권 걱정 없음)

export function makeCanvas(w, h, maxPx = 512) {
  const s = maxPx / Math.max(w, h);
  const c = document.createElement('canvas');
  c.width = Math.max(16, Math.round(w * s));
  c.height = Math.max(16, Math.round(h * s));
  return c;
}

const rnd = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

function pixelArt(ctx, W, H, n, colorAt) {
  const pw = W / n, ph = H / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    ctx.fillStyle = colorAt(x, y);
    ctx.fillRect(Math.floor(x * pw), Math.floor(y * ph), Math.ceil(pw), Math.ceil(ph));
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function lin(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
}

// ───────────────────────── 정육면체 (16×16 픽셀 블록) ─────────────────────────
// 픽셀 블록은 16×16 캔버스에 한 칸씩 직접 찍고, 3D에서는 '가장 가까운 픽셀' 방식으로 확대해 또렷하게 보이게 합니다.
export const PIXEL_KEYS = new Set(['dice1', 'dice2', 'dice3', 'dice4', 'dice5', 'dice6', 'diamond', 'grassTop', 'grassSide', 'dirt', 'stone', 'planks', 'gold', 'sand', 'brick', 'cobble']);

function px16(ctx, W, H, colorAt) {
  const pw = W / 16, ph = H / 16;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const c = colorAt(x, y); if (!c) continue;
    ctx.fillStyle = c;
    ctx.fillRect(Math.floor(x * pw), Math.floor(y * ph), Math.ceil(pw), Math.ceil(ph));
  }
}
const hash = (x, y, s = 1) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };

// 다이아몬드 블록: 밝은 하늘빛 바탕 + 위·왼쪽은 밝고 아래·오른쪽은 어두운 테두리(입체감)
// + 왼쪽 위에서 오른쪽 아래로 흐르는 보석 반짝임 줄무늬
function diamond(ctx, W, H) {
  const P = { W: '#ffffff', L: '#d4fffa', A: '#a6f7ee', B: '#62e8dc', M: '#45d3c8', C: '#2fb8ae', D: '#1c938c', E: '#10625e' };
  px16(ctx, W, H, (x, y) => {
    // 바깥 테두리
    if (y === 0 || x === 0) return (x === 0 && y === 15) || (y === 0 && x === 15) ? P.C : (x + y < 3 ? P.W : P.L);
    if (y === 15 || x === 15) return (x === 15 && y === 15) ? P.E : P.D;
    // 안쪽 테두리
    if (y === 1 || x === 1) return (x === 1 && y === 14) || (y === 1 && x === 14) ? P.M : P.A;
    if (y === 14 || x === 14) return P.C;
    // 보석 면
    const d = x - y;
    if (d === 0 || d === 1) return (x < 7 ? (x % 3 === 0 ? P.W : P.L) : P.A);
    if (d === -1 && x < 9) return P.A;
    if (d === 5 && y < 7) return y === 2 ? P.W : P.A;
    if (d === -6 && x < 7) return P.A;
    if (d === -2 && x > 6) return P.M;
    if (d === 3 && y > 6) return P.M;
    if ((x === 12 && y > 8) || (y === 12 && x > 8)) return P.C;
    if (x + y > 21) return hash(x, y, 2) > .45 ? P.M : P.C;
    const r = hash(x, y, 7);
    return r > .9 ? P.A : r < .12 ? P.M : P.B;
  });
}
function grassTop(ctx, W, H) {
  const pal = ['#5b9a36', '#6aad40', '#4e8a2e', '#79bd4b', '#447a28'];
  px16(ctx, W, H, (x, y) => pal[Math.floor(hash(x, y, 11) * pal.length)]);
}
const DIRT = ['#866043', '#79553a', '#96704f', '#6c4a31', '#a07a58', '#5d3f2a'];
function dirt(ctx, W, H, seed = 3) {
  px16(ctx, W, H, (x, y) => { const r = hash(x, y, seed); return r > .93 ? '#9a9a9a' : DIRT[Math.floor(hash(y, x, seed + 1) * DIRT.length)]; });
}
function grassSide(ctx, W, H) {
  const g = ['#5b9a36', '#6aad40', '#4e8a2e', '#79bd4b'];
  const depth = [3, 4, 3, 2, 3, 4, 5, 3, 3, 2, 3, 4, 3, 3, 4, 2];
  px16(ctx, W, H, (x, y) => {
    if (y < depth[x]) return g[Math.floor(hash(x, y, 17) * g.length)];
    if (y === depth[x] && hash(x, 0, 23) > .55) return '#4e8a2e';
    const r = hash(x, y, 5); return r > .94 ? '#9a9a9a' : DIRT[Math.floor(hash(y, x, 6) * DIRT.length)];
  });
}
function stone(ctx, W, H) {
  const pal = ['#7f7f7f', '#8c8c8c', '#747474', '#999999', '#6b6b6b'];
  px16(ctx, W, H, (x, y) => pal[Math.floor(hash(x >> (hash(y, 1) > .5 ? 1 : 0), y, 31) * pal.length)]);
}
function cobble(ctx, W, H) {
  px16(ctx, W, H, (x, y) => {
    const cx = Math.floor((x + (Math.floor(y / 4) % 2) * 2) / 4), cy = Math.floor(y / 4);
    const edge = (x + (Math.floor(y / 4) % 2) * 2) % 4 === 0 || y % 4 === 0;
    return edge ? '#4f4f4f' : ['#8a8a8a', '#9b9b9b', '#777777'][Math.floor(hash(cx, cy, 3) * 3)];
  });
}
function planks(ctx, W, H) {
  px16(ctx, W, H, (x, y) => {
    if (y % 4 === 3) return '#6b4f2c';
    const seam = (Math.floor(y / 4) % 2 ? 4 : 11);
    if (x === seam) return '#6b4f2c';
    const r = hash(x, Math.floor(y / 4), 13);
    return r > .8 ? '#a8864f' : r < .2 ? '#8a6a3c' : '#9c7a46';
  });
}
function gold(ctx, W, H) {
  const P = { L: '#fffbb0', A: '#fdf55f', B: '#f5d63b', C: '#dcae23', D: '#b0811a' };
  px16(ctx, W, H, (x, y) => {
    if (y === 0 || x === 0) return P.L;
    if (y === 15 || x === 15) return P.D;
    const d = x - y;
    if (d === 0 || d === 4) return P.A;
    if (x + y > 22) return P.C;
    return hash(x, y, 9) > .85 ? P.C : P.B;
  });
}
function sand(ctx, W, H) {
  const pal = ['#dbd3a0', '#e3dbad', '#d1c792', '#ebe4bd'];
  px16(ctx, W, H, (x, y) => pal[Math.floor(hash(x, y, 41) * pal.length)]);
}
function brick(ctx, W, H) {
  px16(ctx, W, H, (x, y) => {
    const off = Math.floor(y / 4) % 2 ? 4 : 0;
    if (y % 4 === 3 || (x + off) % 8 === 7) return '#bdb4ad';
    return hash(Math.floor((x + off) / 8), Math.floor(y / 4), 5) > .5 ? '#97503b' : '#8a4632';
  });
}
function dice(n) {
  // 16×16 픽셀 주사위: 눈은 2×2 픽셀, 1은 빨간 4×4 픽셀
  const P = {
    1: [[6, 6, 4]], 2: [[3, 3], [11, 11]], 3: [[3, 3], [7, 7], [11, 11]],
    4: [[3, 3], [11, 3], [3, 11], [11, 11]], 5: [[3, 3], [11, 3], [7, 7], [3, 11], [11, 11]],
    6: [[4, 3], [10, 3], [4, 7], [10, 7], [4, 11], [10, 11]]
  }[n];
  return (ctx, W, H) => px16(ctx, W, H, (x, y) => {
    for (const [px, py, sz = 2] of P) if (x >= px && x < px + sz && y >= py && y < py + sz) return n === 1 ? (x === px || y === py ? '#ff5a5a' : '#c81e1e') : (x === px && y === py ? '#4a4f63' : '#1d2133');
    if (x === 0 || y === 0) return '#ffffff';
    if (x === 15 || y === 15) return '#b9bfcc';
    if (x === 1 || y === 1) return '#f6f7fb';
    if (x === 14 || y === 14) return '#d9dde6';
    return hash(x, y, 51) > .9 ? '#eceef4' : '#f3f4f8';
  });
}

// ───────────────────────── 직육면체 ─────────────────────────
function applianceSide(base = '#f4f6f9') {
  return (ctx, W, H) => {
    ctx.fillStyle = lin(ctx, 0, 0, W, 0, [[0, base], [.5, '#ffffff'], [1, base]]);
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(0,0,0,.05)';
    ctx.fillRect(0, H * .97, W, H * .03);
  };
}
function washerFront(ctx, W, H) {
  applianceSide('#eef1f5')(ctx, W, H);
  ctx.fillStyle = '#dfe4ec'; ctx.fillRect(0, 0, W, H * .2);
  ctx.fillStyle = '#2b3a55'; roundRect(ctx, W * .08, H * .06, W * .38, H * .08, H * .02); ctx.fill();
  ctx.fillStyle = '#7ef0c8'; ctx.font = `bold ${H * .05}px sans-serif`; ctx.fillText('0:42', W * .13, H * .118);
  ctx.beginPath(); ctx.arc(W * .78, H * .1, H * .055, 0, 7); ctx.fillStyle = '#c8cfda'; ctx.fill();
  ctx.beginPath(); ctx.arc(W * .78, H * .1, H * .03, 0, 7); ctx.fillStyle = '#9aa5b6'; ctx.fill();
  const cx = W / 2, cy = H * .58, R = Math.min(W, H) * .33;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fillStyle = '#c3cad6'; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, R * .82, 0, 7);
  const g = ctx.createRadialGradient(cx - R * .3, cy - R * .3, R * .1, cx, cy, R);
  g.addColorStop(0, '#9fd8ff'); g.addColorStop(1, '#2d5d8f'); ctx.fillStyle = g; ctx.fill();
  ctx.beginPath(); ctx.arc(cx - R * .25, cy - R * .25, R * .25, Math.PI, Math.PI * 1.6);
  ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = R * .07; ctx.stroke();
}
function washerTop(ctx, W, H) {
  applianceSide('#eef1f5')(ctx, W, H);
  ctx.strokeStyle = '#cfd5df'; ctx.lineWidth = W * .015;
  roundRect(ctx, W * .08, H * .08, W * .84, H * .84, W * .05); ctx.stroke();
}
function fridgeFront(ctx, W, H) {
  ctx.fillStyle = lin(ctx, 0, 0, W, 0, [[0, '#b9e3d6'], [.5, '#d4f1e7'], [1, '#b9e3d6']]);
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#7fb3a3'; ctx.fillRect(0, H * .4, W, H * .012);
  ctx.fillRect(W / 2 - W * .006, H * .4, W * .012, H * .6);
  ctx.fillStyle = '#5c8f80';
  roundRect(ctx, W * .08, H * .12, W * .05, H * .2, W * .02); ctx.fill();
  roundRect(ctx, W * .42, H * .48, W * .04, H * .22, W * .02); ctx.fill();
  roundRect(ctx, W * .54, H * .48, W * .04, H * .22, W * .02); ctx.fill();
  ctx.fillStyle = '#26323f'; roundRect(ctx, W * .62, H * .14, W * .26, H * .08, W * .02); ctx.fill();
  ctx.fillStyle = '#8ef1ff'; ctx.font = `bold ${H * .045}px sans-serif`; ctx.fillText('3°C', W * .67, H * .195);
}
function fridgeSide(ctx, W, H) {
  ctx.fillStyle = lin(ctx, 0, 0, W, 0, [[0, '#a9d6c8'], [1, '#c4eadf']]);
  ctx.fillRect(0, 0, W, H);
}
function tissueSide(ctx, W, H) {
  ctx.fillStyle = '#fff6ec'; ctx.fillRect(0, 0, W, H);
  const r = rnd(23);
  for (let i = 0; i < 26; i++) {
    const x = r() * W, y = r() * H, s = Math.min(W, H) * (.06 + r() * .06);
    ctx.fillStyle = ['#ffb4a2', '#9ad1d4', '#ffd166', '#cdb4db'][i % 4];
    for (let k = 0; k < 5; k++) {
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(k * 1.256) * s * .6, y + Math.sin(k * 1.256) * s * .6, s * .45, s * .3, k * 1.256, 0, 7);
      ctx.fill();
    }
    ctx.beginPath(); ctx.arc(x, y, s * .3, 0, 7); ctx.fillStyle = '#fff'; ctx.fill();
  }
  ctx.fillStyle = '#f08a6b'; ctx.fillRect(0, H * .86, W, H * .14);
}
function tissueTop(ctx, W, H) {
  tissueSide(ctx, W, H);
  ctx.beginPath(); ctx.ellipse(W / 2, H / 2, W * .3, H * .17, 0, 0, 7);
  ctx.fillStyle = '#e8e2da'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(W / 2, H / 2, W * .27, H * .12, 0, 0, 7);
  ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.strokeStyle = '#ddd'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(W * .3, H * .5); ctx.quadraticCurveTo(W * .5, H * .38, W * .7, H * .5); ctx.stroke();
}

// ───────────────────────── 원기둥 ─────────────────────────
function tumblerSide(ctx, W, H) {
  ctx.fillStyle = '#2f4f6f'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#c9d6e3'; ctx.fillRect(0, 0, W, H * .14);
  ctx.fillStyle = '#e8eef4'; ctx.fillRect(0, H * .14, W, H * .02);
  ctx.fillStyle = '#f2b880'; ctx.fillRect(0, H * .62, W, H * .06);
  ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.font = `800 ${H * .09}px sans-serif`;
  ctx.textAlign = 'center'; ctx.fillText('TUMBLER', W * .5, H * .45);
  ctx.font = `600 ${H * .045}px sans-serif`; ctx.fillText('stay warm ☕', W * .5, H * .53);
}
function tumblerTop(ctx, W, H) {
  ctx.fillStyle = '#c9d6e3'; ctx.fillRect(0, 0, W, H);
  ctx.beginPath(); ctx.arc(W / 2, H / 2, W * .4, 0, 7); ctx.fillStyle = '#b3c3d3'; ctx.fill();
  ctx.fillStyle = '#2f4f6f'; roundRect(ctx, W * .38, H * .2, W * .24, H * .1, H * .04); ctx.fill();
}
function purifierSide(ctx, W, H) {
  ctx.fillStyle = lin(ctx, 0, 0, 0, H, [[0, '#ffffff'], [1, '#e9edf2']]);
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#b9c2cf';
  const cols = 60, rows = 12;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    ctx.beginPath(); ctx.arc((x + .5 + (y % 2) * .5) * W / cols, H * .55 + y * H * .032, W * .0028, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#5cc8a8'; roundRect(ctx, W * .47, H * .18, W * .06, H * .025, H * .01); ctx.fill();
  ctx.fillStyle = '#8b97a8'; ctx.font = `700 ${H * .04}px sans-serif`; ctx.textAlign = 'center';
  ctx.fillText('AIR', W * .5, H * .28);
}
function purifierTop(ctx, W, H) {
  ctx.fillStyle = '#f4f6f9'; ctx.fillRect(0, 0, W, H);
  for (let i = 1; i < 9; i++) {
    ctx.beginPath(); ctx.arc(W / 2, H / 2, W * .045 * i, 0, 7);
    ctx.strokeStyle = '#c7cfda'; ctx.lineWidth = W * .012; ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(W / 2, H / 2, W * .1, 0, 7); ctx.fillStyle = '#26323f'; ctx.fill();
  ctx.fillStyle = '#7ef0c8'; ctx.font = `bold ${W * .07}px sans-serif`; ctx.textAlign = 'center';
  ctx.fillText('12', W / 2, H / 2 + W * .025);
}
function cosmeticSide(ctx, W, H) {
  ctx.fillStyle = lin(ctx, 0, 0, 0, H, [[0, '#f7c6d0'], [1, '#f2a7b8']]);
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#d4af37'; ctx.fillRect(0, 0, W, H * .3);
  ctx.fillStyle = '#f0d57a'; ctx.fillRect(0, H * .27, W, H * .03);
  ctx.fillStyle = '#7a2e45'; ctx.font = `italic 700 ${H * .17}px serif`; ctx.textAlign = 'center';
  ctx.fillText('Crème', W * .5, H * .66);
  ctx.font = `600 ${H * .07}px sans-serif`; ctx.fillText('moisture · 50ml', W * .5, H * .82);
}
function cosmeticTop(ctx, W, H) {
  const g = ctx.createRadialGradient(W * .4, H * .4, 0, W / 2, H / 2, W * .6);
  g.addColorStop(0, '#f6e4a6'); g.addColorStop(1, '#c79a2c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#7a5a12'; ctx.font = `italic 700 ${W * .14}px serif`; ctx.textAlign = 'center';
  ctx.fillText('C', W / 2, H / 2 + W * .05);
}
function plainDisc(color) { return (ctx, W, H) => { ctx.fillStyle = color; ctx.fillRect(0, 0, W, H); }; }

// ───────────────────────── 원뿔 ─────────────────────────
// 원뿔 옆면 텍스처: u = 둘레 방향, v = 0(밑) → 1(꼭짓점) (캔버스 위쪽이 꼭짓점)
function cornSide(ctx, W, H) {
  ctx.fillStyle = lin(ctx, 0, 0, 0, H, [[0, '#f9d77e'], [1, '#e9a93a']]);
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 28; i++) {
    const x = (i / 28) * W;
    ctx.fillStyle = 'rgba(160,90,10,.25)';
    ctx.fillRect(x, 0, W / 28 * .35, H);
  }
  const r = rnd(5);
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = `rgba(${150 + r() * 60},${70 + r() * 40},10,.35)`;
    ctx.fillRect(r() * W, r() * H, 3, 3);
  }
}
function cornBase(ctx, W, H) {
  ctx.fillStyle = '#f3c25a'; ctx.fillRect(0, 0, W, H);
  ctx.beginPath(); ctx.arc(W / 2, H / 2, W * .3, 0, 7); ctx.fillStyle = '#c98a22'; ctx.fill();
  ctx.beginPath(); ctx.arc(W / 2, H / 2, W * .18, 0, 7); ctx.fillStyle = '#8f5a12'; ctx.fill();
}
function funnelSide(ctx, W, H) {
  ctx.fillStyle = lin(ctx, 0, 0, 0, H, [[0, '#ff9f43'], [1, '#ff7b29']]);
  ctx.fillRect(0, 0, W, H);
  for (let i = 1; i < 5; i++) {
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(0, H * (1 - i * .18), W, H * .015);
  }
  ctx.fillStyle = 'rgba(255,255,255,.18)';
  for (let i = 0; i < 4; i++) ctx.fillRect(W * (.1 + i * .25), 0, W * .05, H);
}
function funnelBase(ctx, W, H) {
  ctx.fillStyle = '#ff8c3a'; ctx.fillRect(0, 0, W, H);
  ctx.beginPath(); ctx.arc(W / 2, H / 2, W * .12, 0, 7); ctx.fillStyle = '#7a3a0f'; ctx.fill();
}
function partySide(ctx, W, H) {
  ctx.fillStyle = '#5b5bd6'; ctx.fillRect(0, 0, W, H);
  ctx.save();
  const cols = ['#ff6b9d', '#ffd166', '#06d6a0'];
  for (let i = -12; i < 24; i++) {
    ctx.fillStyle = cols[((i % 3) + 3) % 3];
    ctx.beginPath();
    ctx.moveTo(i * W / 12, H); ctx.lineTo(i * W / 12 + W / 30, H);
    ctx.lineTo(i * W / 12 + W / 30 + H * .9, 0); ctx.lineTo(i * W / 12 + H * .9, 0);
    ctx.fill();
  }
  ctx.restore();
  const r = rnd(9);
  for (let i = 0; i < 40; i++) {
    ctx.beginPath(); ctx.arc(r() * W, r() * H * .85 + H * .1, W * (.006 + r() * .006), 0, 7);
    ctx.fillStyle = '#ffffff'; ctx.fill();
  }
}

// ───────────────────────── 각기둥 ─────────────────────────
function tentSide(ctx, W, H) {
  ctx.fillStyle = lin(ctx, 0, 0, 0, H, [[0, '#ff8a5b'], [1, '#e85d3a']]);
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.setLineDash([12, 10]); ctx.lineWidth = 4;
  ctx.strokeRect(W * .04, H * .06, W * .92, H * .88);
  ctx.setLineDash([]);
}
function tentFloor(ctx, W, H) {
  ctx.fillStyle = '#5f7f5a'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 3;
  for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(W * i / 6, 0); ctx.lineTo(W * i / 6, H); ctx.stroke(); }
}
function tentEnd(ctx, W, H) {
  ctx.fillStyle = '#ffb347'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#2e3a59';
  ctx.beginPath(); ctx.moveTo(W * .5, H * .38); ctx.lineTo(W * .7, H); ctx.lineTo(W * .3, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 4; ctx.setLineDash([6, 6]);
  ctx.beginPath(); ctx.moveTo(W * .5, H * .4); ctx.lineTo(W * .5, H); ctx.stroke(); ctx.setLineDash([]);
}
function chocoSide(ctx, W, H) {
  ctx.fillStyle = lin(ctx, 0, 0, W, 0, [[0, '#4a2c2a'], [1, '#6b3e2e']]);
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#e9c46a'; ctx.fillRect(0, H * .12, W, H * .06); ctx.fillRect(0, H * .82, W, H * .06);
  ctx.fillStyle = '#fff3d6'; ctx.font = `900 ${H * .3}px sans-serif`; ctx.textAlign = 'center';
  ctx.fillText('CHOCO', W / 2, H * .62);
}
function chocoEnd(ctx, W, H) {
  ctx.fillStyle = '#e9c46a'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#4a2c2a'; ctx.font = `900 ${H * .22}px sans-serif`; ctx.textAlign = 'center';
  ctx.fillText('▲', W / 2, H * .78);
}
function giftSide(ctx, W, H) {
  ctx.fillStyle = '#2a9d8f'; ctx.fillRect(0, 0, W, H);
  const r = rnd(31);
  for (let i = 0; i < 30; i++) {
    ctx.fillStyle = 'rgba(255,255,255,.25)';
    ctx.beginPath(); ctx.arc(r() * W, r() * H, 4 + r() * 6, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#e63946'; ctx.fillRect(W * .42, 0, W * .16, H);
  ctx.fillStyle = '#ff6b7a'; ctx.fillRect(W * .47, 0, W * .03, H);
}
function giftCap(ctx, W, H) {
  ctx.fillStyle = '#2a9d8f'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(W / 2, H / 2);
  for (let i = 0; i < 5; i++) {
    ctx.rotate(Math.PI * 2 / 5);
    ctx.fillStyle = '#e63946'; ctx.fillRect(-W * .08, 0, W * .16, H * .6);
  }
  ctx.beginPath(); ctx.arc(0, 0, W * .12, 0, 7); ctx.fillStyle = '#ff6b7a'; ctx.fill();
  ctx.restore();
}
function pencilSide(ctx, W, H) {
  ctx.fillStyle = lin(ctx, 0, 0, 0, H, [[0, '#ffd23f'], [.5, '#ffe27a'], [1, '#f2b705']]);
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#2b2b2b'; ctx.font = `700 ${H * .38}px sans-serif`; ctx.textAlign = 'center';
  ctx.fillText('HB  2B', W * .5, H * .64);
  ctx.fillStyle = '#c8c8c8'; ctx.fillRect(W * .9, 0, W * .1, H);
  ctx.fillStyle = '#aaa'; for (let i = 0; i < 4; i++) ctx.fillRect(W * (.91 + i * .022), 0, W * .006, H);
}
function pencilCap(ctx, W, H) {
  ctx.fillStyle = '#e6b884'; ctx.fillRect(0, 0, W, H);
  for (let i = 1; i < 6; i++) {
    ctx.beginPath(); ctx.arc(W / 2, H / 2, W * .08 * i, 0, 7);
    ctx.strokeStyle = 'rgba(150,90,40,.35)'; ctx.lineWidth = 3; ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(W / 2, H / 2, W * .13, 0, 7); ctx.fillStyle = '#333'; ctx.fill();
}

export const PAINTERS = {
  diamond, grassTop, grassSide, dirt: (c, w, h) => dirt(c, w, h, 3), stone, cobble, planks, gold, sand, brick,
  dice1: dice(1), dice2: dice(2), dice3: dice(3), dice4: dice(4), dice5: dice(5), dice6: dice(6),
  washerFront, washerTop, washerSide: applianceSide('#eef1f5'),
  fridgeFront, fridgeSide, fridgeTop: fridgeSide,
  tissueSide, tissueTop,
  tumblerSide, tumblerTop, tumblerBottom: plainDisc('#2f4f6f'),
  purifierSide, purifierTop, purifierBottom: plainDisc('#dfe4ea'),
  cosmeticSide, cosmeticTop, cosmeticBottom: plainDisc('#f2a7b8'),
  cornSide, cornBase, funnelSide, funnelBase, partySide, partyBase: plainDisc('#ffd166'),
  tentSide, tentFloor, tentEnd, chocoSide, chocoEnd, giftSide, giftCap, pencilSide, pencilCap
};
