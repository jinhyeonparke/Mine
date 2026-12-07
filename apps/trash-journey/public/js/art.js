// ───────── 쓰레기의 여행: 그림 모음 ─────────
// 모든 장면은 1600 x 900 좌표. 4:3 화면에서도 보이도록 중요한 그림은 x 200~1400 안에 둬요.
let n = 0;
const uid = (p) => `${p}${++n}`;
const INK = '#1d3557';
const grad = (id, a, b, h = false) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${h ? 1 : 0}" y2="${h ? 0 : 1}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const bg = (a, b) => { const id = uid('bg'); return `<defs>${grad(id, a, b)}</defs><rect width="1600" height="900" fill="url(#${id})"/>`; };
const T = (x, y, s, size = 30, fill = INK, anchor = 'middle') =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}">${s}</text>`;
// 색을 어둡게/밝게 섞기 (그림자·하이라이트용)
const mix = (hex, t, to) => {
  let h = hex.slice(1); if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const v = parseInt(h, 16);
  return '#' + [v >> 16, (v >> 8) & 255, v & 255].map((c, i) => Math.round(c + (to[i] - c) * t).toString(16).padStart(2, '0')).join('');
};
const dk = (h, t = 0.18) => mix(h, t, [24, 36, 70]);
const lt = (h, t = 0.3) => mix(h, t, [255, 255, 255]);
// 장면 제목 꼬리표
const tag = (x, y, text, size = 38) => { const w = text.length * size * 0.93 + 70; return `<g><rect x="${x - w / 2}" y="${y - size * 1.05}" width="${w}" height="${size * 1.6}" rx="${size * 0.8}" fill="#fff" opacity=".92"/><rect x="${x - w / 2}" y="${y - size * 1.05}" width="${w}" height="${size * 1.6}" rx="${size * 0.8}" fill="none" stroke="${INK}" stroke-opacity=".12" stroke-width="3"/>${T(x, y, text, size)}</g>`; };

/* ── 기본 부품 ── */
const sun = (x, y, r = 70, c = '#ffd43b') => `<circle cx="${x}" cy="${y}" r="${r * 2.6}" fill="${c}" opacity=".10"/><circle cx="${x}" cy="${y}" r="${r * 1.7}" fill="${c}" opacity=".20"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x - r * 0.28}" cy="${y - r * 0.28}" r="${r * 0.5}" fill="#fff" opacity=".28"/>`;
const cloud = (x, y, s = 1, c = '#fff', o = 1) => { const sh = dk(c, 0.14); const blob = (f, dy) => `<g fill="${f}" transform="translate(0 ${dy})"><ellipse rx="70" ry="34"/><ellipse cx="-52" cy="12" rx="46" ry="26"/><ellipse cx="56" cy="10" rx="50" ry="28"/><ellipse cx="8" cy="-24" rx="44" ry="32"/></g>`; return `<g transform="translate(${x} ${y}) scale(${s})" opacity="${o}">${blob(sh, 9)}${blob(c, 0)}<ellipse cx="-6" cy="-30" rx="24" ry="12" fill="#fff" opacity=".7"/></g>`; };
const tree = (x, y, s = 1, c = '#51cf66') => `<g transform="translate(${x} ${y}) scale(${s})">
  <ellipse cy="2" rx="78" ry="13" fill="#000" opacity=".13"/>
  <rect x="-13" y="-95" width="26" height="95" rx="8" fill="#8d6e63"/><rect x="1" y="-95" width="12" height="95" rx="6" fill="#6d4c41"/>
  <g fill="${dk(c, 0.2)}"><circle cx="6" cy="-132" r="64"/><circle cx="-38" cy="-96" r="42"/><circle cx="52" cy="-98" r="44"/></g>
  <g fill="${c}"><circle cy="-142" r="62"/><circle cx="-44" cy="-106" r="40"/><circle cx="44" cy="-110" r="42"/></g>
  <g fill="${lt(c, 0.35)}"><circle cx="-22" cy="-164" r="22"/><circle cx="-54" cy="-118" r="14"/><circle cx="30" cy="-128" r="12"/></g></g>`;
const pine = (x, y, s = 1, c = '#2f9e44') => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cy="2" rx="60" ry="10" fill="#000" opacity=".12"/><rect x="-9" y="-40" width="18" height="40" fill="#8d6e63"/><path d="M0 -230 L70 -90 H-70z M0 -170 L85 -40 H-85z" fill="${c}"/><path d="M0 -230 L70 -90 H0z M0 -170 L85 -40 H0z" fill="${dk(c, 0.22)}"/><path d="M0 -230 L-22 -186 L0 -196z" fill="#fff" opacity=".35"/></g>`;
const bush = (x, y, s = 1, c = '#40c057') => `<g transform="translate(${x} ${y}) scale(${s})"><g fill="${dk(c, 0.2)}"><circle cx="-36" cy="-24" r="38"/><circle cx="14" cy="-38" r="46"/><circle cx="60" cy="-22" r="36"/></g><g fill="${c}"><circle cx="-40" cy="-30" r="36"/><circle cx="10" cy="-46" r="44"/><circle cx="56" cy="-30" r="34"/></g><circle cx="-4" cy="-62" r="14" fill="${lt(c, 0.35)}"/></g>`;
function building(x, yb, w, h, c, wc = '#fff3bf', cols = 3, roof = null) {
  let win = '';
  const rows = Math.max(1, Math.floor((h - 96) / 66));
  const cw = w / cols;
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
    const wx = x + k * cw + cw * 0.22, wy = yb - h + 34 + r * 66, ww = cw * 0.56;
    win += `<rect x="${wx}" y="${wy}" width="${ww}" height="38" rx="5" fill="${wc}"/><rect x="${wx}" y="${wy + 22}" width="${ww}" height="16" rx="5" fill="${dk(wc, 0.12)}"/><path d="M${wx + 6} ${wy + 16} l${Math.min(16, ww * 0.4)} -12" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>`;
  }
  const rf = roof || dk(c, 0.28);
  return `<rect x="${x}" y="${yb - h}" width="${w}" height="${h}" rx="8" fill="${c}"/>
    <rect x="${x + w * 0.84}" y="${yb - h}" width="${w * 0.16}" height="${h}" rx="8" fill="#000" opacity=".07"/>
    <rect x="${x - 8}" y="${yb - h - 14}" width="${w + 16}" height="24" rx="7" fill="${rf}"/>
    ${win}<rect x="${x + w / 2 - 22}" y="${yb - 58}" width="44" height="58" rx="6" fill="${dk(c, 0.42)}"/><circle cx="${x + w / 2 + 12}" cy="${yb - 28}" r="4" fill="#ffd43b"/>
    <rect x="${x}" y="${yb - 8}" width="${w}" height="8" fill="#000" opacity=".1"/>`;
}
function house(x, yb, s = 1, wall = '#ffe8cc', roof = '#e8590c') {
  const win = (wx) => `<rect x="${wx}" y="-160" width="58" height="52" rx="6" fill="#d0ebff" stroke="#fff" stroke-width="6"/><path d="M${wx + 29} -160 v52 M${wx} -134 h58" stroke="#fff" stroke-width="4"/><rect x="${wx - 6}" y="-106" width="70" height="12" rx="4" fill="${dk(wall, 0.3)}"/><circle cx="${wx + 8}" cy="-112" r="7" fill="#ff8787"/><circle cx="${wx + 28}" cy="-114" r="7" fill="#ffd43b"/><circle cx="${wx + 48}" cy="-112" r="7" fill="#ff8787"/>`;
  return `<g transform="translate(${x} ${yb}) scale(${s})">
    <ellipse cy="4" rx="170" ry="14" fill="#000" opacity=".12"/>
    <rect x="60" y="-300" width="34" height="74" fill="#868e96"/><rect x="78" y="-300" width="16" height="74" fill="#6c757d"/><rect x="54" y="-308" width="46" height="14" rx="4" fill="#495057"/>
    <rect x="-130" y="-200" width="260" height="200" fill="${wall}"/><rect x="90" y="-200" width="40" height="200" fill="#000" opacity=".06"/>
    <rect x="-130" y="-200" width="260" height="22" fill="#000" opacity=".1"/>
    <path d="M-164 -194 L0 -332 L164 -194z" fill="${roof}" stroke="${dk(roof, 0.3)}" stroke-width="6" stroke-linejoin="round"/><path d="M0 -332 L164 -194 H40z" fill="#000" opacity=".1"/>
    <rect x="-34" y="-110" width="68" height="110" rx="8" fill="#a9744f"/><rect x="-24" y="-98" width="48" height="40" rx="4" fill="#8d5b3a"/><circle cx="20" cy="-50" r="5" fill="#ffd43b"/>
    <rect x="-46" y="-6" width="92" height="10" rx="3" fill="#ced4da"/>
    ${win(-108)}${win(50)}</g>`;
}
// 사람 (발 위치 기준)
function person(x, y, s = 1, o = {}) {
  const { shirt = '#4dabf7', hair = '#3b2a20', skin = '#ffd8b1', pants = '#364fc7', mood = 'happy', helmet = null, back = false, armUp = false, item = '' } = o;
  const mouth = mood === 'sad' ? 'M-10 -126 q10 -8 20 0' : 'M-11 -130 q11 10 22 0';
  const face = back ? '' : `<circle cx="-12" cy="-150" r="5" fill="${INK}"/><circle cx="12" cy="-150" r="5" fill="${INK}"/><circle cx="-10.5" cy="-152" r="1.8" fill="#fff"/><circle cx="13.5" cy="-152" r="1.8" fill="#fff"/>
    ${mood === 'wow' ? '<ellipse cx="0" cy="-128" rx="7" ry="9" fill="#c92a2a"/>' : `<path d="${mouth}" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`}
    <ellipse cx="-22" cy="-136" rx="7" ry="4.5" fill="#ff8787" opacity=".6"/><ellipse cx="22" cy="-136" rx="7" ry="4.5" fill="#ff8787" opacity=".6"/>`;
  const hat = helmet
    ? `<path d="M-38 -166 q0 -44 38 -44 q38 0 38 44z" fill="${helmet}"/><path d="M0 -210 q38 0 38 44 h-22 q0 -30 -16 -44z" fill="#000" opacity=".08"/><rect x="-44" y="-170" width="88" height="10" rx="5" fill="${dk(helmet, 0.15)}"/>`
    : back ? `<circle cy="-150" r="35" fill="${hair}"/>`
    : `<path d="M-36 -150 q-4 -48 36 -48 q40 0 36 48 q-8 -20 -22 -24 q-6 10 -26 10 q-14 0 -24 14z" fill="${hair}"/><path d="M-14 -190 q14 -8 30 0" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".25" fill="none"/>`;
  const arm = (sx) => armUp
    ? `<path d="M${sx * 26} -100 l${sx * 30} -40" stroke="${shirt}" stroke-width="16" stroke-linecap="round"/><circle cx="${sx * 60}" cy="-146" r="9" fill="${skin}"/>`
    : `<path d="M${sx * 28} -100 l${sx * 12} 36" stroke="${shirt}" stroke-width="16" stroke-linecap="round"/><circle cx="${sx * 42}" cy="-56" r="9" fill="${skin}"/>`;
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <ellipse cy="2" rx="46" ry="9" fill="#000" opacity=".16"/>
    <ellipse cx="-14" cy="-4" rx="16" ry="8" fill="#343a40"/><ellipse cx="14" cy="-4" rx="16" ry="8" fill="#343a40"/>
    <rect x="-22" y="-48" width="18" height="44" rx="8" fill="${pants}"/><rect x="4" y="-48" width="18" height="44" rx="8" fill="${dk(pants, 0.15)}"/>
    ${arm(-1)}${arm(1)}
    <rect x="-30" y="-118" width="60" height="80" rx="24" fill="${shirt}"/><path d="M6 -118 h0 a24 24 0 0 1 24 24 v32 a24 24 0 0 1 -24 24z" fill="#000" opacity=".08"/>
    <path d="M-12 -117 l12 12 l12 -12" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/>${item}
    <circle cx="-33" cy="-146" r="7" fill="${skin}"/><circle cx="33" cy="-146" r="7" fill="${skin}"/>
    <circle cy="-148" r="34" fill="${skin}"/>${face}${hat}</g>`;
}
function truck(x, y, s = 1, color = '#2f9e44', label = '재활용 수거') {
  const wheel = (cx) => `<circle cx="${cx}" cy="-20" r="46" fill="#212529"/><circle cx="${cx}" cy="-20" r="34" fill="#343a40"/><circle cx="${cx}" cy="-20" r="17" fill="#ced4da"/><circle cx="${cx}" cy="-20" r="6" fill="#868e96"/>`;
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <ellipse cx="-10" cy="26" rx="330" ry="16" fill="#000" opacity=".22"/>
    <rect x="-300" y="-230" width="400" height="190" rx="18" fill="${color}"/><rect x="-300" y="-110" width="400" height="70" rx="18" fill="#000" opacity=".1"/>
    <rect x="-286" y="-216" width="372" height="34" rx="10" fill="#fff" opacity=".22"/>
    ${[-200, -100, 0].map((px) => `<path d="M${px} -176 v130" stroke="#000" stroke-opacity=".12" stroke-width="4"/>`).join('')}
    <rect x="-270" y="-160" width="340" height="76" rx="14" fill="#fff" opacity=".94"/>${T(-100, -106, label, label.length > 8 ? 34 : 42, dk(color, 0.3))}
    <path d="M110 -40 V-170 h90 q30 0 50 40 l30 50 v40z" fill="#f8f9fa" stroke="#adb5bd" stroke-width="5" stroke-linejoin="round"/>
    <path d="M140 -160 h56 q18 0 30 26 l18 34 h-104z" fill="#a5d8ff"/><path d="M150 -152 l40 44" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".6"/>
    <path d="M140 -92 v50" stroke="#ced4da" stroke-width="4"/><rect x="150" y="-84" width="26" height="8" rx="4" fill="#adb5bd"/>
    <rect x="262" y="-76" width="20" height="18" rx="5" fill="#ffd43b"/><rect x="-306" y="-70" width="12" height="20" rx="4" fill="#fa5252"/>
    <rect x="-310" y="-50" width="600" height="22" rx="10" fill="#495057"/>
    ${wheel(-200)}${wheel(-60)}${wheel(200)}
  </g>`;
}
const fish = (x, y, s = 1, c = '#ffa94d', flip = false) => `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">
  <path d="M40 0 L84 -32 Q70 0 84 32z" fill="${dk(c, 0.12)}"/><path d="M-6 -30 q20 -26 44 -12 q-20 4 -26 20z" fill="${dk(c, 0.12)}"/>
  <ellipse rx="60" ry="34" fill="${c}"/><path d="M-58 8 q58 40 116 0 q-58 22 -116 0z" fill="#fff" opacity=".35"/>
  <path d="M-12 -26 q16 26 0 52 M10 -22 q14 22 0 44" fill="none" stroke="#fff" stroke-width="4" opacity=".35" stroke-linecap="round"/>
  <path d="M-4 8 q16 4 20 18 q-18 2 -20 -18z" fill="${dk(c, 0.18)}"/>
  <circle cx="-34" cy="-8" r="9" fill="#fff"/><circle cx="-36" cy="-8" r="5" fill="${INK}"/><circle cx="-37.5" cy="-10" r="1.8" fill="#fff"/></g>`;
const turtle = (x, y, s = 1, flip = false) => `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">
  <ellipse cx="-80" cy="20" rx="34" ry="14" fill="#94d82d" transform="rotate(-30 -80 20)"/><ellipse cx="70" cy="34" rx="30" ry="12" fill="#94d82d" transform="rotate(30 70 34)"/>
  <ellipse cx="-70" cy="-30" rx="40" ry="16" fill="#94d82d" transform="rotate(30 -70 -30)"/><ellipse cx="70" cy="-30" rx="38" ry="15" fill="#94d82d" transform="rotate(-30 70 -30)"/>
  <circle cx="-120" cy="0" r="30" fill="#a9e34b"/><circle cx="-130" cy="-8" r="6" fill="${INK}"/><circle cx="-131.5" cy="-10" r="2" fill="#fff"/><path d="M-142 8 q8 6 16 2" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>
  <ellipse rx="100" ry="62" fill="#5c940d"/><ellipse cx="0" cy="8" rx="100" ry="54" fill="#000" opacity=".1"/>
  <path d="M-50 -40 l50 -14 l50 14 l0 50 l-50 20 l-50 -20z" fill="#74b816" stroke="#2b8a3e" stroke-width="4" stroke-linejoin="round"/><path d="M0 -54 v84 M-50 -40 l50 30 l50 -30" stroke="#2b8a3e" stroke-width="3" fill="none" opacity=".6"/>
  <ellipse cx="-30" cy="-34" rx="26" ry="8" fill="#fff" opacity=".25"/></g>`;
const waveRow = (y, c, amp = 18, o = 1) => { let d = `M-100 ${y}`; for (let x = -100; x < 1800; x += 120) d += ` q30 ${-amp} 60 0 t60 0`; return `<path d="${d} V900 H-100z" fill="${c}" opacity="${o}"/><path d="${d}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".28"/>`; };
const rain = () => { let r = ''; for (let i = 0; i < 70; i++) { const x = (i * 97) % 1700, y = (i * 53) % 900; r += `<path d="M${x} ${y} l-14 40" stroke="#a5d8ff" stroke-width="4" stroke-linecap="round" opacity=".7"/>`; } return `<g class="rain">${r}</g>`; };
const dots = (cx, cy, rr, count = 26, seed = 1) => { let s = ''; const cs = ['#ff6b6b', '#4dabf7', '#ffd43b', '#69db7c', '#da77f2', '#fff']; for (let i = 0; i < count; i++) { const a = (i * 137.5 + seed * 29) * Math.PI / 180, d = rr * Math.sqrt(((i * 7 + seed) % count) / count); s += `<circle cx="${(cx + Math.cos(a) * d).toFixed(1)}" cy="${(cy + Math.sin(a) * d).toFixed(1)}" r="${4 + (i % 3) * 2}" fill="${cs[i % cs.length]}"/>`; } return s; };
const magnifier = (x, y, r, inner, label = '') => { const id = uid('mg'); return `<defs><clipPath id="${id}"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath></defs>
  <path d="M${x + r * 0.7} ${y + r * 0.7} l${r * 0.6} ${r * 0.6}" stroke="#343a40" stroke-width="${r * 0.24}" stroke-linecap="round"/><path d="M${x + r * 0.7} ${y + r * 0.7} l${r * 0.6} ${r * 0.6}" stroke="#868e96" stroke-width="${r * 0.08}" stroke-linecap="round"/>
  <circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><g clip-path="url(#${id})">${inner}<path d="M${x - r * 0.7} ${y - r * 0.2} q${r * 0.2} ${-r * 0.55} ${r * 0.7} ${-r * 0.6}" stroke="#fff" stroke-width="${r * 0.1}" fill="none" stroke-linecap="round" opacity=".8"/></g>
  <circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#343a40" stroke-width="${r * 0.12}"/>${label ? tag(x, y - r - 30, label, 30) : ''}`; };
const arrow = (x1, y1, x2, y2, c = INK) => { const id = uid('ar'); return `<defs><marker id="${id}" markerWidth="10" markerHeight="10" refX="6" refY="5" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="${c}"/></marker></defs><path d="M${x1} ${y1} Q${(x1 + x2) / 2} ${Math.min(y1, y2) - 60} ${x2} ${y2}" fill="none" stroke="${c}" stroke-width="8" stroke-dasharray="18 12" stroke-linecap="round" marker-end="url(#${id})"/>`; };
const sign = (x, y, text, c = '#2f9e44', w = 0) => { const ww = w || text.length * 34 + 60; return `<g transform="translate(${x} ${y})"><rect x="-6" y="0" width="12" height="90" fill="#868e96"/><rect x="${-ww / 2}" y="-64" width="${ww}" height="70" rx="14" fill="${c}" stroke="#fff" stroke-width="5"/><rect x="${-ww / 2}" y="-30" width="${ww}" height="36" rx="14" fill="#000" opacity=".08"/>${T(0, -18, text, 34, '#fff')}</g>`; };
const sparkle = (x, y, s = 1, c = '#ffd43b') => `<path class="twinkle" transform="translate(${x} ${y}) scale(${s})" d="M0 -30 L8 -8 L30 0 L8 8 L0 30 L-8 8 L-30 0 L-8 -8z" fill="${c}"/>`;
// 집 안 (벽지 줄무늬 + 마루)
const floorRoom = (wall, floor, y = 640) => `<rect width="1600" height="900" fill="${wall}"/>
  ${Array.from({ length: 20 }, (_, i) => `<rect x="${i * 80}" width="40" height="${y}" fill="#fff" opacity=".16"/>`).join('')}
  <rect y="${y}" width="1600" height="${900 - y}" fill="${floor}"/>
  ${Array.from({ length: 5 }, (_, i) => `<path d="M0 ${y + 40 + i * 52} H1600" stroke="${dk(floor, 0.16)}" stroke-width="3" opacity=".5"/>`).join('')}
  ${Array.from({ length: 9 }, (_, i) => `<path d="M${90 + i * 180} ${y + 40 + (i % 2) * 52} v52" stroke="${dk(floor, 0.16)}" stroke-width="3" opacity=".5"/>`).join('')}
  <rect y="${y - 16}" width="1600" height="20" fill="#fff" opacity=".9"/><rect y="${y + 4}" width="1600" height="10" fill="#000" opacity=".08"/>`;
// 공장 안 (벽 패널 + 조명 + 안전선)
const factoryRoom = (wall, floor, y = 700) => `<rect width="1600" height="900" fill="${wall}"/>
  ${Array.from({ length: 9 }, (_, i) => `<path d="M${i * 200} 0 V${y}" stroke="${dk(wall, 0.1)}" stroke-width="4"/>`).join('')}
  <rect y="${y - 150}" width="1600" height="150" fill="#000" opacity=".03"/>
  ${[200, 600, 1000, 1400].map((lx) => `<path d="M${lx} 0 v26" stroke="#495057" stroke-width="5"/><path d="M${lx - 44} 56 l16 -30 h56 l16 30z" fill="#495057"/><ellipse cx="${lx}" cy="58" rx="40" ry="8" fill="#fff3bf"/><path d="M${lx - 40} 60 L${lx - 220} ${y} H${lx + 220} L${lx + 40} 60z" fill="#fff" opacity=".07"/>`).join('')}
  <rect y="${y}" width="1600" height="${900 - y}" fill="${floor}"/><rect y="${y}" width="1600" height="12" fill="#000" opacity=".12"/>
  ${Array.from({ length: 14 }, (_, i) => `<rect x="${i * 120}" y="${y + 86}" width="70" height="12" rx="3" fill="#ffd43b" opacity=".75"/>`).join('')}`;

/* ── 쓰레기 캐릭터 (200 x 200 상자, 바닥 중앙 = 100,195) ── */
function face(cx, cy, mood = 'happy', k = 1) {
  const brow = mood === 'sad' ? `<path d="M-32 -20 l16 8 M32 -20 l-16 8" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`
    : mood === 'worried' ? `<path d="M-32 -14 l16 -6 M32 -14 l-16 -6" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>` : '';
  const eye = (x) => mood === 'joy' ? `<path d="M${x - 9} 2 q9 -12 18 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`
    : `<ellipse cx="${x}" cy="0" rx="8.5" ry="9.5" fill="${INK}"/><circle cx="${x + 3}" cy="-3.5" r="3.2" fill="#fff"/><circle cx="${x - 3}" cy="3.5" r="1.6" fill="#fff" opacity=".7"/>`;
  const mouth = { happy: `<path d="M-12 16 q12 13 24 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
    joy: `<path d="M-14 12 q14 20 28 0z" fill="#c92a2a" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M-6 21 q6 6 12 0" fill="#ff8787"/>`,
    sad: `<path d="M-12 24 q12 -13 24 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
    worried: `<path d="M-12 20 q6 -6 12 0 t12 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
    wow: `<ellipse cx="0" cy="20" rx="8" ry="10" fill="#c92a2a" stroke="${INK}" stroke-width="4"/>` }[mood] || '';
  const tear = mood === 'sad' ? '<path d="M24 10 q7 12 0 18 q-7 -6 0 -18z" fill="#74c0fc" stroke="#339af0" stroke-width="1.5"/>' : '';
  return `<g transform="translate(${cx} ${cy}) scale(${k})">${brow}${eye(-20)}${eye(20)}${mouth}${tear}
    <ellipse cx="-36" cy="14" rx="10" ry="6" fill="#ff8787" opacity=".6"/><ellipse cx="36" cy="14" rx="10" ry="6" fill="#ff8787" opacity=".6"/></g>`;
}
const OL = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
const CHAR = {
  pet: (m) => `<rect x="80" y="8" width="40" height="22" rx="6" fill="#1c7ed6" ${OL}/><path d="M86 14 h10" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6"/>
    <path d="M84 30 h32 v14 c0 8 30 16 30 38 v96 a14 14 0 0 1 -14 14 h-64 a14 14 0 0 1 -14 -14 v-96 c0 -22 30 -30 30 -38z" fill="#e7f5ff" ${OL}/>
    <path d="M57 150 h86 v28 a11 11 0 0 1 -11 11 h-64 a11 11 0 0 1 -11 -11z" fill="#a5d8ff" opacity=".7"/>
    <path d="M124 62 c10 6 19 12 19 22 v94 a11 11 0 0 1 -11 11 h-10 c10 0 10 -8 10 -14 v-88 c0 -12 -4 -18 -8 -25z" fill="#74c0fc" opacity=".45"/>
    <path d="M68 84 v70" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".9"/><path d="M68 168 v6" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".9"/>${face(102, 124, m, .95)}`,
  jelly: (m) => `<path d="M28 58 l10 -10 l10 10 l10 -10 l10 10 h64 l10 -10 l10 10 l10 -10 l10 10 l-12 46 l12 46 l-10 10 l-10 -10 l-10 10 l-10 -10 h-64 l-10 10 l-10 -10 l-10 10 l-10 -10 l12 -46z" fill="#ff8cc6" ${OL}/>
    <path d="M40 104 l-12 46 l10 10 l10 -10 l10 10 l10 -10 h64 l10 10 l10 -10 l10 10 l10 -10 l-12 -46z" fill="#f06595" opacity=".45"/>
    <path d="M52 66 q40 -8 96 0" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".7" fill="none"/>
    <circle cx="56" cy="84" r="9" fill="#ffd43b" stroke="${INK}" stroke-width="2.5"/><circle cx="148" cy="130" r="8" fill="#69db7c" stroke="${INK}" stroke-width="2.5"/><circle cx="146" cy="78" r="7" fill="#74c0fc" stroke="${INK}" stroke-width="2.5"/><circle cx="54" cy="132" r="6" fill="#fff" stroke="${INK}" stroke-width="2.5"/>${face(100, 106, m, .9)}`,
  fridge: (m) => `<rect x="44" y="6" width="112" height="186" rx="16" fill="#e3fafc" ${OL}/><path d="M130 8 h10 a14 14 0 0 1 14 14 v154 a14 14 0 0 1 -14 14 h-10z" fill="#66d9e8" opacity=".4"/>
    <path d="M44 66 h112" stroke="${INK}" stroke-width="5"/><rect x="56" y="18" width="10" height="36" rx="5" fill="#fff"/><rect x="56" y="78" width="10" height="60" rx="5" fill="#fff"/>
    <rect x="134" y="26" width="9" height="28" rx="4.5" fill="#15aabf" stroke="${INK}" stroke-width="2.5"/><rect x="134" y="80" width="9" height="40" rx="4.5" fill="#15aabf" stroke="${INK}" stroke-width="2.5"/>
    <rect x="56" y="190" width="18" height="8" rx="3" fill="${INK}"/><rect x="126" y="190" width="18" height="8" rx="3" fill="${INK}"/>${face(96, 130, m, .9)}`,
  cup: (m) => `<path d="M38 52 h124 l-16 136 h-92z" fill="#fff" ${OL}/><path d="M42 84 h116 l-4 34 h-108z" fill="#f03e3e"/><path d="M136 54 h26 l-16 134 h-22z" fill="#000" opacity=".08"/>
    <path d="M30 46 q70 -30 140 0 l-6 10 h-128z" fill="#f1f3f5" ${OL}/><path d="M150 40 q24 -22 34 -6 q-8 14 -22 18z" fill="#ced4da" ${OL}/>
    <path d="M54 60 v20" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".9"/>
    <path d="M60 166 q6 -8 12 0 q-2 10 -12 0z M130 152 q8 -6 12 2 q-4 10 -12 -2z M96 176 q5 -6 10 0" fill="#d9480f" opacity=".55"/>${face(100, 142, m, .85)}`,
  tteok: (m) => `<path d="M22 74 l14 106 q64 22 128 0 l14 -106 q-78 30 -156 0z" fill="#ff8787" ${OL}/><path d="M140 96 l22 -8 l-10 90 q-12 4 -24 6z" fill="#e03131" opacity=".35"/>
    <ellipse cx="100" cy="74" rx="78" ry="20" fill="#ffc9c9" ${OL}/><ellipse cx="100" cy="76" rx="62" ry="12" fill="#e03131" opacity=".55"/>
    <path d="M40 96 q10 26 6 50 M158 100 q-8 24 -4 40" stroke="#c92a2a" stroke-width="8" stroke-linecap="round" opacity=".55"/><path d="M46 68 q20 -8 44 -8" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".8" fill="none"/>${face(100, 136, m, .9)}`,
  bag: (m) => `<path d="M58 60 q-6 -50 22 -50 q16 0 14 46" fill="none" stroke="${INK}" stroke-width="16" stroke-linecap="round"/><path d="M58 60 q-6 -50 22 -50 q16 0 14 46" fill="none" stroke="#f1f3f5" stroke-width="8" stroke-linecap="round"/>
    <path d="M142 60 q6 -50 -22 -50 q-16 0 -14 46" fill="none" stroke="${INK}" stroke-width="16" stroke-linecap="round"/><path d="M142 60 q6 -50 -22 -50 q-16 0 -14 46" fill="none" stroke="#f1f3f5" stroke-width="8" stroke-linecap="round"/>
    <path d="M36 54 h128 q14 70 -4 130 q-60 14 -120 0 q-18 -60 -4 -130z" fill="#f8f9fa" ${OL}/><path d="M138 56 h26 q14 70 -4 130 q-16 4 -30 6 q16 -60 8 -136z" fill="#adb5bd" opacity=".35"/>
    <path d="M58 76 q10 50 0 90" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M84 60 q6 14 -4 22 M120 60 q-6 12 6 20" stroke="#ced4da" stroke-width="4" fill="none" stroke-linecap="round"/>${face(100, 122, m, .9)}`,
  straw: (m) => `<path d="M86 196 V64 l28 -40 h40" fill="none" stroke="${INK}" stroke-width="46" stroke-linejoin="round" stroke-linecap="round"/><path d="M86 196 V64 l28 -40 h40" fill="none" stroke="#fff" stroke-width="36" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M86 196 V64 l28 -40 h40" fill="none" stroke="#ff6b6b" stroke-width="36" stroke-dasharray="18 18" stroke-linejoin="round"/><path d="M76 190 V68" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".6"/>
    <circle cx="86" cy="130" r="46" fill="#fff" ${OL}/><path d="M112 96 a46 46 0 0 1 0 68 a60 60 0 0 0 0 -68z" fill="#ffc9c9" opacity=".7"/>${face(86, 128, m, .8)}`,
  foam: (m) => `<path d="M30 70 l40 -30 h104 v110 l-40 34 h-104z" fill="#fff" ${OL}/><path d="M134 70 l40 -30 v110 l-40 34z" fill="#ced4da" opacity=".6"/><path d="M30 70 l40 -30 h104 l-40 30z" fill="#f1f3f5"/>
    <path d="M30 70 h104 v114 M134 70 l40 -30" fill="none" ${OL}/>${[[48, 92], [118, 100], [60, 168], [120, 166], [150, 70], [158, 120], [90, 54], [130, 50]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#ced4da"/>`).join('')}${face(82, 128, m, .85)}`
};
export const charSVG = (type, mood = 'happy') => `<svg viewBox="-6 -6 212 212" class="char-svg">${CHAR[type](mood)}</svg>`;
const placeChar = (type, mood, x, y, s) => `<ellipse cx="${x}" cy="${y + 2}" rx="${78 * s}" ry="${13 * s}" fill="#000" opacity=".16"/><g class="traveler" transform="translate(${x - 100 * s} ${y - 195 * s}) scale(${s})">${CHAR[type](mood)}</g>`;
const bits = (x, y, type, s = 0.5) => [[-80, -10, -20], [10, 20, 30], [90, -30, 60], [-20, -70, -50], [60, 50, 15]].map(([dx, dy, r]) =>
  `<g transform="translate(${x + dx} ${y + dy}) rotate(${r}) scale(${s})"><g transform="translate(-100 -100)">${CHAR[type]('sad')}</g></g>`).join('');

/* ── 장면 ── */
const S = {};
// 우리 집 부엌
S.home = () => `${floorRoom('#fff4e0', '#e9c79c')}
  <rect x="980" y="110" width="400" height="280" rx="16" fill="#a5d8ff" stroke="#fff" stroke-width="16"/>${cloud(1120, 210, .7)}${sun(1300, 180, 40)}
  <path d="M1180 110 v280 M980 250 h400" stroke="#fff" stroke-width="10"/>
  <rect x="150" y="110" width="620" height="170" rx="12" fill="#ffd8a8" stroke="#e8a15c" stroke-width="5"/>
  <path d="M357 110 v170 M563 110 v170" stroke="#e8a15c" stroke-width="5"/>
  <rect x="150" y="440" width="620" height="200" rx="10" fill="#ffc078" stroke="#e8a15c" stroke-width="5"/>
  <rect x="130" y="420" width="660" height="30" rx="8" fill="#f1f3f5"/><rect x="300" y="426" width="180" height="16" rx="6" fill="#ced4da"/>
  <path d="M380 426 v-56 q0 -20 26 -20 h24" fill="none" stroke="#adb5bd" stroke-width="10" stroke-linecap="round"/>
  <circle cx="1080" cy="80" r="0"/><circle cx="880" cy="170" r="44" fill="#fff" stroke="#495057" stroke-width="6"/><path d="M880 170 v-26 M880 170 h20" stroke="#495057" stroke-width="5" stroke-linecap="round"/>
  <rect x="820" y="560" width="520" height="26" rx="10" fill="#b5835a"/><rect x="850" y="586" width="22" height="200" fill="#9c6b45"/><rect x="1290" y="586" width="22" height="200" fill="#9c6b45"/>
  <rect x="1400" y="470" width="60" height="100" rx="12" fill="#ff922b"/>${bush(1430, 470, .6, '#69db7c')}
  ${person(1460, 860, 1.25, { shirt: '#ffa94d', hair: '#5c3b28' })}`;
S.homeSpot = [1080, 562, 1.25];

// 아파트 분리수거장
const BINS = [['투명 페트병', '#4dabf7', 'pet'], ['플라스틱', '#ffa94d', 'plastic'], ['비닐류', '#e599f7', 'vinyl'], ['캔·고철', '#ff6b6b', 'can'], ['종이류', '#8ce99a', 'paper']];
S.bins = (o = {}) => `${bg('#a5d8ff', '#e7f5ff')}${cloud(300, 120, .9)}${cloud(1300, 90, .7)}
  ${building(80, 520, 360, 460, '#ffe8cc', '#fff3bf', 4, '#e8590c')}${building(1160, 520, 380, 420, '#e7f5ff', '#fff3bf', 4, '#1c7ed6')}
  <rect y="520" width="1600" height="380" fill="#ced4da"/><rect y="520" width="1600" height="12" fill="#adb5bd"/>
  <path d="M260 300 h1080 l40 40 h-1160z" fill="#2f9e44"/><rect x="290" y="340" width="16" height="330" fill="#868e96"/><rect x="1294" y="340" width="16" height="330" fill="#868e96"/>
  ${T(800, 330, '♻️ 우리 아파트 분리수거장', 34, '#fff')}
  ${BINS.map(([name, c, key], i) => { const x = 340 + i * 190, hi = o.hi === key;
    return `<g>${hi ? `<rect x="${x - 14}" y="430" width="188" height="290" rx="26" fill="#ffd43b" class="glow"/>` : ''}
      <rect x="${x}" y="470" width="160" height="236" rx="18" fill="${c}"/><rect x="${x - 6}" y="450" width="172" height="34" rx="10" fill="${c}" stroke="#fff" stroke-width="4"/>
      <rect x="${x + 16}" y="520" width="128" height="60" rx="10" fill="#fff"/>${T(x + 80, 560, name, name.length > 4 ? 22 : 28)}</g>`; }).join('')}`;
S.binsSpot = (o = {}) => { const i = BINS.findIndex((b) => b[2] === o.hi); return [340 + Math.max(i, 0) * 190 + 80, 430, .9]; };

// 종량제 봉투 내놓는 곳
S.curb = () => `${bg('#ffe066', '#fff9db')}${sun(1350, 140, 60, '#ff922b')}
  ${house(380, 600, 1.1)}${house(1180, 600, 1.0, '#e7f5ff', '#1971c2')}
  <rect y="600" width="1600" height="300" fill="#adb5bd"/><rect y="600" width="1600" height="40" fill="#dee2e6"/>
  ${sign(800, 470, '종량제 봉투 내놓는 곳', '#e8590c')}
  ${[[700, 640], [880, 650], [790, 600]].map(([x, y]) => `<path d="M${x - 60} ${y} q-10 -100 60 -110 q70 10 60 110z" fill="#ffec99" stroke="#f08c00" stroke-width="5"/><path d="M${x - 14} ${y - 112} l14 -22 l14 22" fill="none" stroke="#f08c00" stroke-width="6"/>`).join('')}
  <rect x="1440" y="300" width="14" height="320" fill="#495057"/><rect x="1410" y="290" width="74" height="22" rx="8" fill="#495057"/><circle cx="1447" cy="320" r="18" fill="#fff3bf"/>`;
S.curbSpot = [1000, 700, 1];

// 수거 트럭 (도로)
S.truck = (o = {}) => `${bg('#74c0fc', '#d0ebff')}${cloud(260, 130, 1)}${cloud(1250, 100, .8)}
  ${building(60, 560, 200, 300, '#d0bfff')}${building(290, 560, 160, 380, '#ffc9c9')}${building(1150, 560, 180, 340, '#b2f2bb')}${building(1360, 560, 200, 280, '#ffec99')}
  ${tree(520, 560, .8)}${tree(1060, 560, .8)}
  <rect y="560" width="1600" height="340" fill="#495057"/><rect y="560" width="1600" height="20" fill="#adb5bd"/>
  ${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${i * 300 + 40}" y="760" width="160" height="16" rx="8" fill="#fff" opacity=".8"/>`).join('')}
  <g class="drive">${truck(1040, 790, 1.05, o.color || '#2f9e44', o.label || '재활용 수거')}
  <path d="M660 620 h-120 M670 680 h-180 M660 740 h-120" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".7"/></g>`;
S.truckSpot = [920, 580, .8];

// 선별장
S.sorting = () => `${factoryRoom('#dbe4ff', '#9fa8c7', 720)}
  ${tag(800, 270, '재활용 선별장 — 종류별로 짝 맞추기!', 40)}
  ${person(470, 520, 1, { shirt: '#ff922b', helmet: '#ffd43b' })}${person(1130, 520, 1, { shirt: '#20c997', helmet: '#ffd43b' })}
  <rect x="100" y="500" width="1400" height="56" rx="28" fill="#343a40"/><rect x="110" y="504" width="1380" height="10" rx="5" fill="#fff" opacity=".12"/>
  ${Array.from({ length: 14 }, (_, i) => `<circle cx="${140 + i * 100}" cy="528" r="18" fill="#868e96"/>`).join('')}
  <g transform="translate(260 440) scale(.4)">${CHAR.pet('happy')}</g><rect x="1260" y="455" width="40" height="46" rx="6" fill="#ff6b6b"/><rect x="1000" y="470" width="80" height="30" fill="#e9ecef" stroke="#adb5bd" stroke-width="3"/>
  ${[['플라스틱', '#ffa94d'], ['캔', '#ff6b6b'], ['종이', '#8ce99a'], ['비닐', '#e599f7']].map(([t, c], i) => `<rect x="${250 + i * 300}" y="600" width="200" height="140" rx="14" fill="${c}"/>${T(350 + i * 300, 685, t, 36, '#fff')}`).join('')}`;
S.sortingSpot = [800, 506, .85];

// 압축장
S.press = () => `${factoryRoom('#e9ecef', '#ced4da')}
  ${tag(800, 120, '꽉꽉 눌러 부피 줄이기!', 44)}
  <g transform="translate(200 0)"><rect x="520" y="170" width="40" height="540" fill="#495057"/><rect x="1040" y="170" width="40" height="540" fill="#495057"/>
  <rect x="500" y="160" width="600" height="60" rx="10" fill="#343a40"/><rect x="760" y="220" width="80" height="120" fill="#868e96"/>
  <rect class="pressdown" x="580" y="340" width="440" height="60" rx="10" fill="#f59f00"/></g>
  ${[[300, 470], [450, 470], [375, 340]].map(([x, y]) => `<rect x="${x - 70}" y="${y - 130}" width="140" height="130" rx="8" fill="#a5d8ff" stroke="#4dabf7" stroke-width="5"/><path d="M${x - 70} ${y - 90} h140 M${x - 70} ${y - 40} h140" stroke="#1c7ed6" stroke-width="5"/>`).join('')}
  ${[[300, 700], [180, 700]].map(([x, y]) => `<rect x="${x - 60}" y="${y - 120}" width="120" height="120" rx="8" fill="#ffc9c9" stroke="#ff6b6b" stroke-width="5"/><path d="M${x - 60} ${y - 80} h120 M${x - 60} ${y - 40} h120" stroke="#e03131" stroke-width="5"/>`).join('')}`;
S.pressSpot = [1000, 700, 1.1];

// 페트병 재활용 공장
S.factoryPet = () => `${factoryRoom('#e3fafc', '#99e9f2')}
  ${tag(800, 110, '재활용 공장: 씻고 → 부수고 → 녹여서 → 실로!', 40)}
  <rect x="140" y="420" width="260" height="280" rx="20" fill="#74c0fc"/><path d="M140 480 q130 -40 260 0 v220 h-260z" fill="#4dabf7"/>${[0, 1, 2, 3, 4].map((i) => `<circle cx="${180 + i * 45}" cy="${450 - (i % 2) * 40}" r="${12 + i % 3 * 5}" fill="#fff" opacity=".8"/>`).join('')}${T(270, 640, '세척', 40, '#fff')}
  <path d="M500 420 h220 l-40 120 h-140z" fill="#868e96"/><rect x="530" y="540" width="160" height="160" fill="#495057"/>${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${545 + i * 24}" y="${600 + (i % 2) * 30}" width="16" height="12" fill="#a5d8ff"/>`).join('')}${T(610, 520, '분쇄', 36, '#fff')}
  <rect x="820" y="380" width="240" height="320" rx="30" fill="#fa5252"/><rect x="860" y="440" width="160" height="120" rx="16" fill="#ffd43b"/><path d="M880 540 q20 -60 40 -10 q20 -70 40 0 q20 -50 40 0" fill="#ff922b"/>${T(940, 650, '녹이기', 40, '#fff')}
  <rect x="1160" y="460" width="300" height="240" rx="20" fill="#adb5bd"/>${[0, 1, 2].map((i) => `<circle cx="${1220 + i * 90}" cy="560" r="36" fill="#fff" stroke="#e599f7" stroke-width="10"/>`).join('')}<path d="M1060 520 C1110 520 1120 560 1180 560" stroke="#fff" stroke-width="6" fill="none"/>${T(1310, 660, '실 뽑기', 40, '#fff')}
  ${arrow(410, 400, 500, 400)}${arrow(720, 400, 820, 380)}${arrow(1060, 380, 1160, 440)}`;
S.factoryPetSpot = [270, 420, .8];

// 다시 우리 집 (재활용품으로 돌아옴)
S.returnHome = (o = {}) => {
  const v = o.v || 'shirt';
  const kidItem = v === 'shirt' ? '<path d="M-20 -110 l0 0" /><text x="0" y="-70" font-size="30" text-anchor="middle" fill="#fff">♻</text>' : '';
  const phone = v === 'phone' ? '<rect x="18" y="-104" width="30" height="50" rx="6" fill="#343a40" stroke="#fff" stroke-width="3"/>' : '';
  let prop = '';
  if (v === 'shirt') prop = `<g transform="translate(760 300)"><path d="M-110 -80 l60 -30 h100 l60 30 l40 70 l-50 26 l-20 -30 v150 h-160 v-150 l-20 30 l-50 -26z" fill="#4dabf7" stroke="#1c7ed6" stroke-width="6" stroke-linejoin="round"/>${T(0, 40, '♻', 80, '#fff')}</g>
    <g transform="translate(1020 330)"><rect x="-70" y="-60" width="140" height="130" rx="24" fill="#ffa94d"/><path d="M-36 -60 q0 -50 36 -50 q36 0 36 50" fill="none" stroke="#e8590c" stroke-width="10"/></g>`;
  if (v === 'warm') prop = `<g transform="translate(860 300)"><rect x="-150" y="-40" width="300" height="200" rx="20" fill="#f1f3f5" stroke="#adb5bd" stroke-width="6"/>${[0, 1, 2, 3, 4].map((i) => `<rect x="${-130 + i * 54}" y="-20" width="36" height="160" rx="10" fill="#ff8787"/>`).join('')}
    <path class="heatwave" d="M-80 -70 q12 -20 0 -40 t0 -40 M0 -70 q12 -20 0 -40 t0 -40 M80 -70 q12 -20 0 -40 t0 -40" stroke="#ff6b6b" stroke-width="8" fill="none" stroke-linecap="round"/></g>
    <g transform="translate(1180 60)"><path d="M0 0 v60" stroke="#495057" stroke-width="5"/><path d="M-60 120 l20 -60 h80 l20 60z" fill="#ffe066"/><circle cy="140" r="90" fill="#fff3bf" opacity=".5"/></g>`;
  if (v === 'phone') prop = `<g transform="translate(780 330)"><rect x="-80" y="-150" width="160" height="290" rx="26" fill="#343a40"/><rect x="-66" y="-130" width="132" height="240" rx="12" fill="#74c0fc"/>${T(0, -10, '📶', 40)}${T(0, 60, 'NEW', 34, '#fff')}</g>
    <g transform="translate(1040 400)"><rect x="-90" y="-200" width="180" height="300" rx="20" fill="#e3fafc" stroke="#66d9e8" stroke-width="6"/><path d="M-90 -100 h180" stroke="#66d9e8" stroke-width="5"/></g>`;
  return `${floorRoom('#e7f5ff', '#d0bfff', 660)}
    <rect x="160" y="120" width="320" height="240" rx="14" fill="#a5d8ff" stroke="#fff" stroke-width="14"/>${cloud(300, 220, .6)}
    <rect x="120" y="500" width="460" height="170" rx="40" fill="#748ffc"/><rect x="100" y="460" width="80" height="210" rx="30" fill="#5c7cfa"/><rect x="520" y="460" width="80" height="210" rx="30" fill="#5c7cfa"/>
    ${prop}
    ${person(1210, 880, 1.3, { shirt: v === 'shirt' ? '#4dabf7' : '#ff8787', hair: '#3b2a20', armUp: true, mood: 'happy', item: kidItem + phone })}
    ${person(1360, 880, 1.45, { shirt: '#94d82d', hair: '#5c3b28' })}
    ${sparkle(620, 180, 1.2)}${sparkle(1180, 200, .9, '#ff8787')}${sparkle(560, 460, .8, '#74c0fc')}`;
};
S.returnHomeSpot = null;

// 고형연료(SRF) 공장
S.srf = () => `${factoryRoom('#fff4e6', '#ffd8a8')}
  ${tag(800, 110, '고형연료(SRF) 공장: 잘게 부수고 꾹 눌러 연료 알갱이로!', 38)}
  <path d="M300 260 h300 l-80 180 h-140z" fill="#868e96"/><rect x="380" y="440" width="140" height="260" fill="#495057"/>${T(450, 760, '잘게 부수기', 32)}
  <rect x="700" y="420" width="320" height="280" rx="24" fill="#f08c00"/><circle cx="860" cy="560" r="80" fill="#ffd43b" stroke="#e67700" stroke-width="10"/>${T(860, 760, '꾹 누르기', 32)}
  ${arrow(530, 560, 700, 560)}${arrow(1020, 560, 1130, 600)}
  ${Array.from({ length: 40 }, (_, i) => `<rect x="${1140 + (i % 10) * 30 + (Math.floor(i / 10) * 15)}" y="${690 - Math.floor(i / 10) * 26}" width="24" height="16" rx="8" fill="${['#8d6e63', '#a1887f', '#795548'][i % 3]}"/>`).join('')}
  <rect x="1180" y="440" width="200" height="130" rx="16" fill="#fff" stroke="#adb5bd" stroke-width="5"/>${T(1280, 520, 'SRF 연료', 36, '#e8590c')}`;
S.srfSpot = [450, 260, .8];

// 발전소 → 전기·난방
S.power = () => `${bg('#ffe8cc', '#fff9db')}${sun(1400, 120, 50, '#ffa94d')}
  <rect y="640" width="1600" height="260" fill="#b2f2bb"/>
  <rect x="180" y="300" width="420" height="340" rx="14" fill="#adb5bd"/><rect x="460" y="120" width="70" height="200" fill="#868e96"/>${cloud(520, 90, .7, '#fff', .9)}${cloud(600, 40, .5, '#fff', .7)}
  <rect x="240" y="380" width="140" height="120" rx="10" fill="#ff922b"/><path d="M260 480 q20 -60 40 -10 q20 -70 40 0 q20 -50 40 0" fill="#ffd43b"/>${T(390, 590, '발전소', 40, '#fff')}
  <path d="M600 400 L1000 300 L1400 330" stroke="#495057" stroke-width="5" fill="none"/><path d="M600 420 L1000 320 L1400 350" stroke="#495057" stroke-width="5" fill="none"/>
  <rect x="990" y="290" width="16" height="350" fill="#868e96"/>
  <path d="M600 600 H1080" stroke="#e03131" stroke-width="22" stroke-linecap="round"/>${T(840, 590, '♨ 따뜻한 물', 30, '#fff')}
  ${building(1090, 640, 220, 360, '#ffe066', '#ffd43b', 3)}${building(1330, 640, 200, 300, '#ffc078', '#ffd43b', 3)}
  ${sparkle(1200, 230, 1)}${sparkle(1480, 300, .8)}`;
S.powerSpot = [390, 300, .8];

// 폐가전 방문수거
S.pickup = () => `${bg('#d3f9d8', '#f4fce3')}${cloud(250, 120, .9)}
  ${house(320, 640, 1.3)}<rect y="640" width="1600" height="260" fill="#ced4da"/><rect y="640" width="1600" height="30" fill="#e9ecef"/>
  ${truck(1180, 820, .95, '#1971c2', '폐가전 무상 방문수거')}
  <path d="M720 820 L880 640" stroke="#868e96" stroke-width="16" stroke-linecap="round"/>
  ${person(620, 840, 1.2, { shirt: '#1c7ed6', helmet: '#1971c2' })}${person(900, 760, 1.15, { shirt: '#1c7ed6', helmet: '#1971c2' })}
  ${T(1180, 560, '☎ 무료로 집까지 가져가요!', 38, '#1971c2')}`;
S.pickupSpot = [940, 700, 1.05];

// 자원순환센터 분해
S.dismantle = () => `${factoryRoom('#f3f0ff', '#d0bfff')}
  ${tag(800, 110, '자원순환센터: 가스를 안전하게 빼고 하나씩 분해해요', 38)}
  <rect x="520" y="560" width="560" height="40" rx="10" fill="#9775fa"/><rect x="560" y="600" width="30" height="100" fill="#7950f2"/><rect x="1010" y="600" width="30" height="100" fill="#7950f2"/>
  <rect x="240" y="420" width="140" height="240" rx="40" fill="#20c997"/>${T(310, 520, '냉매', 30, '#fff')}${T(310, 560, '회수', 30, '#fff')}<path d="M380 520 C460 520 520 500 620 500" stroke="#20c997" stroke-width="14" fill="none"/>
  ${person(1220, 700, 1.15, { shirt: '#7048e8', helmet: '#fab005' })}
  ${[['구리', '#e8590c'], ['철', '#868e96'], ['플라스틱', '#4dabf7'], ['기판', '#2f9e44']].map(([t, c], i) => `<rect x="${160 + i * 340}" y="740" width="220" height="120" rx="14" fill="${c}"/>${T(270 + i * 340, 812, t, 34, '#fff')}`).join('')}`;
S.dismantleSpot = [800, 560, 1.4];

// 금속 분리
S.metals = () => `${factoryRoom('#fff9db', '#ffe066', 720)}
  ${tag(800, 110, '도시 광산: 자석과 바람으로 금속을 되찾아요', 40)}
  <rect x="100" y="500" width="1000" height="50" rx="25" fill="#495057"/>
  <path d="M420 220 v120 a80 80 0 0 0 160 0 v-120 h-50 v120 a30 30 0 0 1 -60 0 v-120z" fill="#e03131"/><rect x="420" y="220" width="50" height="40" fill="#adb5bd"/><rect x="530" y="220" width="50" height="40" fill="#adb5bd"/>
  ${[0, 1, 2, 3].map((i) => `<rect x="${470 + i * 18}" y="${430 + (i % 2) * 14}" width="14" height="10" fill="#868e96"/>`).join('')}
  <path d="M760 360 h120 l40 -30 v120 l-40 -30 h-120z" fill="#74c0fc"/><path d="M940 400 h80 M940 430 h60 M940 370 h60" stroke="#74c0fc" stroke-width="6" stroke-linecap="round"/>
  ${[['철', '#868e96'], ['구리', '#e8590c'], ['알루미늄', '#ced4da'], ['금·은', '#fcc419']].map(([t, c], i) => `<g transform="translate(${260 + i * 290} 760)"><path d="M-100 100 l20 -100 h160 l20 100z" fill="#fff" stroke="#adb5bd" stroke-width="4"/>${dots(0, 30, 50, 14, i).replace(/fill="#[0-9a-f]+"/g, `fill="${c}"`)}${T(0, 90, t, 30)}</g>`).join('')}
  ${sparkle(1130, 760, 1.1)}${sparkle(1180, 700, .6)}`;
S.metalsSpot = [1300, 520, .9];

// 새 제품 공장
S.factoryNew = () => `${factoryRoom('#e7f5ff', '#a5d8ff')}
  ${tag(800, 110, '새 제품 공장: 되찾은 금속으로 새 부품을 만들어요', 38)}
  <rect x="100" y="560" width="1400" height="50" rx="25" fill="#495057"/>
  ${[0, 1, 2, 3, 4].map((i) => `<rect x="${200 + i * 260}" y="470" width="70" height="90" rx="10" fill="#343a40"/><rect x="${210 + i * 260}" y="482" width="50" height="62" rx="6" fill="#74c0fc"/>`).join('')}
  ${[0, 1, 2].map((i) => `<g transform="translate(${360 + i * 400} 300)"><rect x="-20" y="-120" width="40" height="120" fill="#fab005"/><rect x="-14" y="0" width="140" height="34" rx="16" fill="#fab005" transform="rotate(30)"/><circle r="26" fill="#f08c00"/></g>`).join('')}`;
S.factoryNewSpot = [1400, 560, .8];

// 소각장
S.incinerator = () => `${bg('#dee2e6', '#f8f9fa')}<rect y="640" width="1600" height="260" fill="#adb5bd"/>
  <rect x="520" y="260" width="700" height="380" rx="20" fill="#868e96"/><rect x="1040" y="40" width="100" height="240" fill="#495057"/>${cloud(1100, 20, .6, '#fff', .9)}
  <rect x="600" y="360" width="400" height="220" rx="18" fill="#343a40"/><path class="flame" d="M620 580 q30 -120 70 -40 q30 -150 80 -20 q40 -130 80 0 q40 -110 80 0 q30 -80 60 60z" fill="#ff922b"/><path class="flame" d="M660 580 q30 -70 60 -10 q30 -90 60 0 q30 -80 60 0 q30 -60 60 10z" fill="#ffd43b"/>
  ${T(870, 320, '소각장', 44, '#fff')}${T(1240, 220, '연기는 깨끗하게 걸러요', 28, '#495057', 'start')}
  ${truck(320, 820, .8, '#e8590c', '생활폐기물')}`;
S.incineratorSpot = [800, 560, .8];

// 매립지
S.landfill = () => `${bg('#ffec99', '#fff9db')}${cloud(300, 100, .8)}
  <path d="M0 640 Q300 420 700 520 T1600 480 V900 H0z" fill="#a9744f"/><path d="M0 700 Q400 540 800 610 T1600 590 V900 H0z" fill="#8d5b3a"/>
  ${[[200, 600], [380, 560], [620, 600], [900, 620], [1150, 580], [1350, 600], [500, 700], [1000, 720]].map(([x, y], i) => `<rect x="${x}" y="${y}" width="${30 + i % 3 * 10}" height="${20 + i % 2 * 12}" rx="4" fill="${['#ff8787', '#74c0fc', '#ffe066', '#adb5bd'][i % 4]}" transform="rotate(${i * 23} ${x} ${y})"/>`).join('')}
  <g transform="translate(1160 560)"><rect x="-90" y="-70" width="150" height="70" rx="10" fill="#fab005"/><rect x="-60" y="-120" width="80" height="60" rx="8" fill="#fab005"/><rect x="-54" y="-112" width="64" height="40" fill="#a5d8ff"/><path d="M60 -40 l70 20 v40 h-80z" fill="#868e96"/><circle cx="-60" cy="10" r="26" fill="#343a40"/><circle cx="30" cy="10" r="26" fill="#343a40"/></g>
  ${[[700, 200], [800, 160], [900, 220]].map(([x, y]) => `<path d="M${x - 24} ${y} q12 -14 24 0 q12 -14 24 0" fill="none" stroke="#495057" stroke-width="5"/>`).join('')}
  <g transform="translate(260 260)"><rect x="-150" y="-80" width="300" height="160" rx="18" fill="#fff" stroke="#e03131" stroke-width="6"/>${T(0, -30, '매립지 남은 공간', 30)}<rect x="-120" y="0" width="240" height="40" rx="10" fill="#e9ecef"/><rect x="-120" y="0" width="216" height="40" rx="10" fill="#e03131"/>${T(0, 70, '거의 꽉 찼어요!', 26, '#e03131')}</g>`;
S.landfillSpot = [700, 540, .8];

// 소각열로 따뜻한 우리 동네
S.heatTown = () => `${bg('#d0ebff', '#fff4e6')}${sun(1420, 120, 50, '#ffa94d')}<rect y="640" width="1600" height="260" fill="#b2f2bb"/>
  <rect x="140" y="320" width="320" height="320" rx="14" fill="#868e96"/><rect x="360" y="140" width="70" height="200" fill="#495057"/>${cloud(400, 110, .5, '#fff', .9)}${T(300, 480, '소각장', 38, '#fff')}
  <path d="M460 600 H1500" stroke="#e03131" stroke-width="22" stroke-linecap="round"/>${T(700, 588, '♨ 소각열로 데운 물', 28, '#fff')}
  ${building(900, 640, 220, 340, '#ffe066', '#ffd43b', 3)}${building(1150, 640, 200, 280, '#ffc078', '#ffd43b', 3)}
  <rect x="1360" y="520" width="200" height="120" rx="14" fill="#74c0fc"/>${T(1460, 590, '수영장', 30, '#fff')}<path class="heatwave" d="M1420 500 q10 -16 0 -32 t0 -32 M1500 500 q10 -16 0 -32 t0 -32" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/>
  ${person(1060, 860, 1.2, { shirt: '#ff8787', armUp: true })}`;

// 공원 / 길거리 / 비 오는 날 하수구
S.park = () => `${bg('#a5d8ff', '#e7f5ff')}${sun(1350, 130, 60)}${cloud(400, 120, .9)}
  <rect y="560" width="1600" height="340" fill="#8ce99a"/><path d="M0 760 Q800 640 1600 780 V900 H0z" fill="#e9d8a6"/>
  ${tree(200, 600, 1.3)}${tree(1400, 600, 1.2, '#40c057')}${tree(560, 580, .9, '#69db7c')}${bush(1100, 620, 1)}
  <g transform="translate(800 660)"><rect x="-200" y="-90" width="400" height="26" rx="10" fill="#a9744f"/><rect x="-200" y="-50" width="400" height="26" rx="10" fill="#a9744f"/><rect x="-170" y="-24" width="20" height="70" fill="#5c3b28"/><rect x="150" y="-24" width="20" height="70" fill="#5c3b28"/></g>
  ${person(1220, 840, 1.1, { shirt: '#ffa94d', back: true })}${T(1220, 620, '휙~ 그냥 가요', 30, '#c92a2a')}`;
S.parkSpot = [800, 572, .8];
S.street = () => `${bg('#d0ebff', '#f1f3f5')}
  ${building(60, 600, 300, 400, '#ffc9c9', '#fff3bf', 3)}${building(380, 600, 260, 460, '#d0bfff', '#fff3bf', 3)}${building(960, 600, 280, 420, '#b2f2bb', '#fff3bf', 3)}${building(1260, 600, 300, 380, '#ffec99', '#fff3bf', 3)}
  <rect x="660" y="360" width="280" height="240" rx="10" fill="#ff922b"/><rect x="690" y="420" width="220" height="180" fill="#fff4e6"/>${T(800, 400, '편의점', 34, '#fff')}
  <rect y="600" width="1600" height="120" fill="#dee2e6"/><rect y="720" width="1600" height="180" fill="#495057"/>
  ${person(1150, 720, 1.1, { shirt: '#20c997', back: true })}${T(1150, 520, '휙!', 36, '#c92a2a')}`;
S.streetSpot = [960, 700, .8];
S.drain = () => `${bg('#495057', '#868e96')}${cloud(300, 100, 1.2, '#adb5bd')}${cloud(900, 80, 1.4, '#ced4da')}${cloud(1400, 120, 1.1, '#adb5bd')}
  ${building(80, 560, 280, 380, '#868e96', '#ffe066', 3)}${building(1240, 560, 300, 340, '#748ffc', '#ffe066', 3)}
  <rect y="560" width="1600" height="140" fill="#adb5bd"/><rect y="700" width="1600" height="200" fill="#343a40"/>
  <ellipse cx="400" cy="780" rx="180" ry="24" fill="#74c0fc" opacity=".5"/><ellipse cx="1200" cy="820" rx="220" ry="26" fill="#74c0fc" opacity=".5"/>
  <rect x="900" y="660" width="260" height="60" rx="6" fill="#212529"/>${[0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="${916 + i * 34}" y="668" width="14" height="44" rx="4" fill="#495057"/>`).join('')}${T(1030, 630, '빗물받이(하수구)', 30, '#fff')}
  <path d="M700 690 Q800 700 900 690" stroke="#74c0fc" stroke-width="10" fill="none"/>${rain()}`;
S.drainSpot = [1030, 690, .8];

// 강 / 계곡
S.river = (o = {}) => o.v === 'valley'
  ? `${bg('#c5f6fa', '#e6fcf5')}<path d="M0 420 L260 180 L520 420 L760 140 L1040 420 L1300 200 L1600 420 V900 H0z" fill="#69db7c"/><path d="M260 180 L520 420 H260z M760 140 L1040 420 H760z M1300 200 L1600 420 H1300z" fill="#0b3d1e" opacity=".12"/><path d="M200 230 L260 180 L320 230 M700 190 L760 140 L820 190" fill="#fff"/>
     ${pine(140, 560, 1)}${pine(1460, 560, 1.1)}${pine(1300, 600, .8)}<path d="M0 520 C400 480 600 620 800 600 S1300 520 1600 560 V900 H0z" fill="#8ce99a"/>
     <path d="M500 900 C600 760 700 640 820 560 C900 520 1000 520 1080 540 C960 600 900 700 900 900z" fill="#4dabf7"/><path class="flow" d="M640 820 q40 -20 80 0 M760 700 q40 -20 80 0 M880 600 q40 -20 70 -6" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/>
     ${[[420, 700], [1080, 680], [1200, 760]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="60" ry="36" fill="#adb5bd"/>`).join('')}`
  : `${bg('#a5d8ff', '#e7f5ff')}${cloud(300, 110, .9)}${cloud(1250, 90, .8)}
     ${building(40, 420, 180, 260, '#ced4da')}${building(240, 420, 140, 320, '#dee2e6')}${building(1240, 420, 160, 300, '#ced4da')}${building(1420, 420, 160, 240, '#dee2e6')}
     <rect y="420" width="1600" height="120" fill="#8ce99a"/><rect y="540" width="1600" height="360" fill="#4dabf7"/>${waveRow(600, '#339af0', 12, .6)}
     <path d="M200 420 Q800 260 1400 420" fill="none" stroke="#868e96" stroke-width="34"/>${[400, 600, 800, 1000, 1200].map((x) => `<rect x="${x - 12}" y="${x === 800 ? 340 : 360}" width="24" height="${x === 800 ? 200 : 180}" fill="#868e96"/>`).join('')}
     <path class="flow" d="M300 700 q40 -20 80 0 M900 760 q40 -20 80 0 M1300 680 q40 -20 80 0" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/>${T(1300, 830, '→ 바다 쪽으로', 34, '#fff')}`;
S.riverSpot = (o = {}) => o.v === 'valley' ? [940, 610, .7] : [1000, 690, .85];

// 넓은 바다
S.sea = (o = {}) => `${bg('#74c0fc', '#d0ebff')}${cloud(300, 120, .8)}${cloud(1200, 90, 1)}
  <rect y="380" width="1600" height="520" fill="#1c7ed6"/>${waveRow(400, '#339af0', 16)}${waveRow(520, '#228be6', 18, .8)}${waveRow(680, '#1971c2', 20, .7)}
  ${[[260, 470, '#ff8787'], [420, 560, '#ffe066'], [1180, 500, '#f8f9fa'], [1340, 600, '#ffa94d'], [980, 640, '#69db7c'], [560, 700, '#f8f9fa']].map(([x, y, c], i) => `<rect x="${x}" y="${y}" width="${40 + i * 6}" height="${22 + i % 2 * 10}" rx="6" fill="${c}" transform="rotate(${i * 30} ${x} ${y})"/>`).join('')}
  ${[[500, 200], [560, 170], [1000, 230]].map(([x, y]) => `<path d="M${x - 24} ${y} q12 -14 24 0 q12 -14 24 0" fill="none" stroke="#fff" stroke-width="5"/>`).join('')}
  ${o.turtle ? turtle(1180, 560, .7, true) : ''}`;
S.seaSpot = [800, 560, .9];

// 파도 → 미세플라스틱
S.waves = (o = {}) => `${bg('#4dabf7', '#a5d8ff')}<rect y="460" width="1600" height="440" fill="#1971c2"/>
  <path d="M0 520 C200 300 520 260 700 420 C760 480 700 560 620 520 C680 470 620 400 540 430 C420 480 300 620 0 660z" fill="#a5d8ff"/><path d="M0 560 C200 380 480 360 620 470" fill="none" stroke="#fff" stroke-width="18" stroke-linecap="round"/>
  ${waveRow(620, '#1864ab', 22, .8)}
  ${bits(820, 560, o.type || 'pet', .38)}
  ${magnifier(1260, 360, 190, `<rect x="1060" y="160" width="400" height="400" fill="#d0ebff"/>${dots(1260, 370, 150, 36, 3)}`, '미세플라스틱 (5mm보다 작아요!)')}`;
S.wavesSpot = null;

// 바닷속
S.underwater = (o = {}) => {
  const v = o.v || 'fish';
  const id = uid('uw');
  let who = '';
  if (v === 'fish') who = `${fish(620, 460, 1.1, '#ffa94d')}${fish(960, 380, .8, '#ffd43b', true)}${fish(1120, 560, .9, '#ff8787')}${dots(800, 480, 150, 30, 5)}`;
  if (v === 'turtle') who = `${turtle(820, 450, 1.3)}<g transform="translate(560 400) scale(.6)"><g transform="translate(-100 -100)">${CHAR.bag('sad')}</g></g>${T(820, 260, '해파리인 줄 알았는데…', 34, '#fff')}`;
  if (v === 'bigfish') who = `<g transform="translate(880 470)">${fish(0, 0, 3, '#5c7cfa')}${magnifier(40, 0, 70, `<rect x="-40" y="-80" width="160" height="160" fill="#dbe4ff"/>${dots(40, 0, 50, 18, 7)}`)}</g>${fish(380, 430, .6, '#ffd43b')}${fish(300, 520, .5, '#ffa94d')}${T(880, 220, '작은 물고기 → 큰 물고기', 36, '#fff')}`;
  return `<defs>${grad(id, '#4dabf7', '#0b3d91')}</defs><rect width="1600" height="900" fill="url(#${id})"/>
    ${[200, 600, 1000, 1400].map((x) => `<path d="M${x} 0 l120 0 l-260 900 h-80z" fill="#fff" opacity=".07"/>`).join('')}
    <path d="M0 780 Q400 720 800 770 T1600 760 V900 H0z" fill="#e9d8a6"/>
    ${[160, 300, 1350, 1480].map((x, i) => `<path class="weed" d="M${x} 800 q-30 -80 0 -160 q30 -80 0 -160" stroke="#2f9e44" stroke-width="${18 - i * 2}" fill="none" stroke-linecap="round"/>`).join('')}
    ${[[200, 300], [1400, 200], [700, 150]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="none" stroke="#fff" stroke-width="3" opacity=".6"/>`).join('')}
    ${who}`;
};
S.underwaterSpot = (o = {}) => (o.v === 'fish' ? [1250, 760, .5] : null);

// 우리 식탁
S.table = (o = {}) => {
  const v = o.v || 'fish';
  const dish = {
    fish: `${fish(0, -40, 1.2, '#e8590c')}`,
    clam: `<ellipse cx="0" cy="-30" rx="150" ry="40" fill="#fff4e6"/>${[-80, -20, 40, 100].map((x) => `<path d="M${x - 30} -30 q30 -50 60 0z" fill="#ced4da" stroke="#868e96" stroke-width="3"/>`).join('')}`,
    salt: `<rect x="-40" y="-130" width="80" height="120" rx="20" fill="#fff" stroke="#adb5bd" stroke-width="5"/><rect x="-40" y="-150" width="80" height="30" rx="10" fill="#4dabf7"/>${T(0, -55, '소금', 28)}<ellipse cx="140" cy="-24" rx="70" ry="20" fill="#fff"/>${dots(140, -30, 40, 10, 2)}`,
    sashimi: `${[-90, -30, 30, 90].map((x) => `<path d="M${x - 26} -20 q26 -50 52 0z" fill="#ff8787" stroke="#fff" stroke-width="5"/>`).join('')}`
  }[v];
  return `${floorRoom('#fff4e6', '#e9c79c', 680)}
    <rect x="240" y="100" width="360" height="240" rx="14" fill="#a5d8ff" stroke="#fff" stroke-width="14"/>${cloud(400, 200, .6)}<circle cx="760" cy="170" r="52" fill="#fff" stroke="#495057" stroke-width="6"/><path d="M760 170 v-30 M760 170 h22" stroke="#495057" stroke-width="5" stroke-linecap="round"/>
    ${person(900, 800, 1.35, { shirt: '#ff8787', mood: 'wow' })}${person(1450, 820, 1.45, { shirt: '#74c0fc', hair: '#5c3b28', mood: 'wow' })}
    <rect x="760" y="560" width="760" height="40" rx="14" fill="#b5835a"/><rect x="800" y="600" width="30" height="240" fill="#9c6b45"/><rect x="1450" y="600" width="30" height="240" fill="#9c6b45"/>
    <ellipse cx="1150" cy="556" rx="230" ry="40" fill="#fff" stroke="#dee2e6" stroke-width="6"/><g transform="translate(1150 540)">${dish}</g>
    <rect x="1340" y="500" width="60" height="50" rx="10" fill="#fff" stroke="#dee2e6" stroke-width="4"/>
    ${magnifier(1150, 290, 130, `<rect x="1010" y="150" width="280" height="280" fill="#fff4e6"/>${dots(1150, 290, 100, 24, 9)}`, '어? 이 알갱이는…!')}`;
};

// 산 / 해변 / 굴 양식장 / 염전 / 수산시장
S.mountain = () => `${bg('#a5d8ff', '#e3fafc')}${sun(1380, 130, 60)}${cloud(500, 120, .8)}
  <path d="M0 560 L300 240 L560 520 L860 180 L1200 520 L1440 300 L1600 460 V900 H0z" fill="#69db7c"/><path d="M300 240 L560 520 H300z M860 180 L1200 520 H860z M1440 300 L1600 460 V520 H1440z" fill="#0b3d1e" opacity=".12"/><path d="M240 300 L300 240 L360 300 M800 240 L860 180 L920 240" fill="#fff"/>
  <path d="M0 620 Q800 520 1600 640 V900 H0z" fill="#8ce99a"/>${pine(200, 700, 1)}${pine(1420, 700, 1.1)}${pine(1260, 660, .8)}
  <path d="M500 760 l300 -40 l60 90 l-300 40z" fill="#ff8787"/><path d="M560 752 l300 -40 M620 744 l60 90" stroke="#fff" stroke-width="10" opacity=".7"/>
  <path class="wind" d="M1000 300 q80 -30 160 0 t160 0 M1050 380 q60 -20 120 0" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round"/>`;
S.mountainSpot = [960, 640, .9];
S.beach = () => `${bg('#74c0fc', '#e7f5ff')}${sun(1380, 120, 60)}${cloud(400, 110, .9)}
  <rect y="360" width="1600" height="220" fill="#1c7ed6"/>${waveRow(380, '#339af0', 14)}<path d="M0 560 Q400 520 800 560 T1600 540 V900 H0z" fill="#ffe8a3"/><path d="M0 560 Q400 520 800 560 T1600 540" stroke="#fff" stroke-width="12" fill="none"/>
  <g transform="translate(300 760)"><path d="M0 0 V-300" stroke="#868e96" stroke-width="10"/><path d="M-180 -280 Q0 -400 180 -280z" fill="#ff6b6b"/><path d="M-60 -290 Q0 -400 60 -290" fill="#fff" opacity=".6"/></g>
  ${person(1300, 820, 1.1, { shirt: '#ffd43b', back: true })}${T(1300, 610, '그냥 두고 가요', 30, '#c92a2a')}
  ${arrow(800, 640, 820, 470, '#fff')}${T(860, 440, '밀물이 들어오면…', 30, '#fff', 'start')}`;
S.beachSpot = [960, 640, .9];
S.oyster = () => `${bg('#a5d8ff', '#d0ebff')}<rect y="300" width="1600" height="600" fill="#1971c2"/>${waveRow(310, '#339af0', 12)}
  ${[300, 520, 740, 960, 1180, 1400].map((x) => `<circle cx="${x}" cy="300" r="22" fill="#ff922b"/><path d="M${x} 320 V720" stroke="#ced4da" stroke-width="5"/>${[400, 500, 600, 700].map((y) => `<ellipse cx="${x}" cy="${y}" rx="32" ry="20" fill="#adb5bd" stroke="#868e96" stroke-width="4"/>`).join('')}`).join('')}
  ${tag(800, 230, '굴·조개 양식장', 44)}${dots(800, 560, 260, 40, 11)}
  ${magnifier(1280, 600, 140, `<rect x="1140" y="460" width="280" height="280" fill="#f1f3f5"/><ellipse cx="1280" cy="600" rx="100" ry="64" fill="#ced4da" stroke="#868e96" stroke-width="6"/>${dots(1280, 600, 50, 14, 4)}`, '굴 몸속')}`;
S.oysterSpot = [640, 350, .5];
S.salt = () => `${bg('#d0ebff', '#fff9db')}${sun(1380, 120, 60)}
  <rect y="420" width="1600" height="480" fill="#c5c0b0"/>
  ${[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => `<rect x="${80 + c * 380}" y="${450 + r * 150}" width="340" height="120" fill="#a5d8ff" stroke="#e9ecef" stroke-width="8"/>`).join('')).join('')}
  ${[[400, 620], [800, 760], [1200, 610]].map(([x, y]) => `<path d="M${x - 80} ${y} q80 -120 160 0z" fill="#fff"/>`).join('')}
  <path d="M1240 420 v-120 l100 -60 l100 60 v120z" fill="#a9744f"/>${person(560, 820, 1.1, { shirt: '#fab005', helmet: '#fff3bf' })}
  ${tag(800, 360, '염전: 바닷물을 햇볕에 말려 소금을 만들어요', 36)}
  ${magnifier(1100, 220, 110, `<rect x="990" y="110" width="220" height="220" fill="#fff"/>${dots(1100, 220, 80, 18, 6)}`)}`;
S.saltSpot = [1000, 610, .7];
S.market = () => `${bg('#fff4e6', '#ffe8cc')}<rect y="620" width="1600" height="280" fill="#ced4da"/>
  <path d="M120 200 h1360 l-40 120 h-1280z" fill="#1c7ed6"/>${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M${160 + i * 190} 320 q95 60 190 0" fill="#fff"/>`).join('')}${T(800, 280, '수산시장', 54, '#fff')}
  <rect x="200" y="500" width="1200" height="160" rx="16" fill="#e7f5ff" stroke="#74c0fc" stroke-width="6"/>
  ${[300, 500, 700, 900, 1100, 1300].map((x, i) => fish(x, 540, .7, ['#5c7cfa', '#ffa94d', '#ff8787', '#4dabf7', '#ffd43b', '#94d82d'][i], i % 2))}
  ${person(800, 500, 1.2, { shirt: '#fff', helmet: '#228be6', mood: 'happy' })}`;
S.marketSpot = [1440, 780, .6];

// 시작·결말: 우리 동네
S.town = (o = {}) => `${bg('#a5d8ff', '#e7f5ff')}${sun(1380, 120, 60)}${cloud(320, 120, .9)}${cloud(1000, 90, .7)}
  <rect y="600" width="1600" height="300" fill="#8ce99a"/><path d="M0 760 Q800 690 1600 770 V900 H0z" fill="#e9d8a6"/>
  ${house(800, 620, 1.35)}${tree(300, 620, 1.1)}${tree(1300, 620, 1.2, '#40c057')}
  ${person(580, 800, 1.2, { shirt: '#ff8787', armUp: o.end })}${person(1020, 800, 1.3, { shirt: '#74c0fc', hair: '#5c3b28', armUp: o.end })}
  ${o.end ? `${arrow(380, 600, 520, 660, '#2f9e44')}${arrow(1240, 600, 1100, 660, '#1971c2')}
    <g transform="translate(220 520)">${['👕', '💡', '📱', '♨️'].map((e, i) => `<text x="${(i % 2) * 120}" y="${Math.floor(i / 2) * 110}" font-size="80">${e}</text>`).join('')}</g>
    <g transform="translate(1150 520)">${['🐟', '🦪', '🧂', '🍣'].map((e, i) => `<text x="${(i % 2) * 120}" y="${Math.floor(i / 2) * 110}" font-size="80">${e}</text>`).join('')}</g>` : ''}`;

/* ── 장면 그리기 ── */
export function sceneSVG(key, opts = {}, ch = null) {
  const body = S[key](opts);
  let spot = S[key + 'Spot'];
  if (typeof spot === 'function') spot = spot(opts);
  if (ch && ch.at) spot = ch.at;
  const traveler = ch && spot ? placeChar(ch.type, ch.mood || 'happy', ...spot) : '';
  const a = uid('lg'), b = uid('vg');
  // 햇빛(왼쪽 위) + 가장자리 어둡게 → 그림에 깊이감
  const light = `<defs><radialGradient id="${a}" cx="18%" cy="8%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <radialGradient id="${b}" cx="50%" cy="45%" r="75%"><stop offset=".62" stop-color="#0b1b3a" stop-opacity="0"/><stop offset="1" stop-color="#0b1b3a" stop-opacity=".26"/></radialGradient></defs>
    <rect width="1600" height="900" fill="url(#${a})" pointer-events="none"/><rect width="1600" height="900" fill="url(#${b})" pointer-events="none"/>`;
  return `<svg class="scene-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">${body}${traveler}${light}</svg>`;
}
