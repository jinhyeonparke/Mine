// 그림 모음: 지구 캐릭터, 온도계, 바다 쓰레기 장면, 아이콘, 폭죽, 폭발
let gid = 0;

/* ───────── 지구 캐릭터 ───────── */
export function earthSVG({ mood = 'sick', ice = false, heat = false, sweat = false } = {}) {
  const id = 'e' + (++gid);
  const sick = mood === 'sick';
  const oceanIn = sick ? '#ff9f6e' : '#6cc4ff';
  const oceanOut = sick ? '#d9483b' : '#2b7fd8';
  const land = sick ? '#a8a24a' : '#5cc96b';
  const landDark = sick ? '#8a7f35' : '#3fa752';

  const eyes = sick
    ? `<path d="M-52 -8 l18 9 l-18 9" /><path d="M52 -8 l-18 9 l18 9" />`
    : `<path d="M-54 2 q14 -18 28 0" /><path d="M26 2 q14 -18 28 0" />`;
  const mouth = sick
    ? `<path d="M-26 42 q6.5 -9 13 0 t13 0 t13 0 t13 0" fill="none" />`
    : `<path d="M-30 30 q30 40 60 0 z" fill="#8b1d2c" stroke-linejoin="round"/>
       <path d="M-14 44 q14 12 28 0 q-14 -8 -28 0z" fill="#ff7a8a" stroke="none"/>`;

  const iceBag = ice ? `
    <g transform="translate(6,-98) rotate(-14)">
      <path d="M-58 8 q-6 -26 22 -30 q36 -6 72 0 q28 4 22 30 q-4 18 -58 20 q-54 -2 -58 -20z"
            fill="#c7ecff" stroke="#3a6b8c" stroke-width="5"/>
      <rect x="-34" y="-14" width="18" height="18" rx="4" fill="#fff" opacity=".85" transform="rotate(12 -25 -5)"/>
      <rect x="-6" y="-16" width="18" height="18" rx="4" fill="#fff" opacity=".85" transform="rotate(-10 3 -7)"/>
      <rect x="22" y="-12" width="16" height="16" rx="4" fill="#fff" opacity=".85" transform="rotate(20 30 -4)"/>
      <path d="M44 -6 q22 -10 26 -26 q4 10 -6 18" fill="#c7ecff" stroke="#3a6b8c" stroke-width="5" stroke-linejoin="round"/>
    </g>` : '';

  const heatWaves = heat ? `
    <g class="heat" fill="none" stroke="#ff5a3c" stroke-width="6" stroke-linecap="round" opacity=".85">
      <path d="M-128 -40 q8 -10 0 -20 t0 -20 t0 -20"/>
      <path d="M-140 30 q8 -10 0 -20 t0 -20 t0 -20"/>
      <path d="M128 -40 q-8 -10 0 -20 t0 -20 t0 -20"/>
      <path d="M140 30 q-8 -10 0 -20 t0 -20 t0 -20"/>
    </g>` : '';

  const drops = sweat ? `
    <g class="sweat" fill="#8fd3ff" stroke="#3a6b8c" stroke-width="3">
      <path d="M86 -30 q10 16 0 24 q-10 -8 0 -24z"/>
      <path d="M-92 -10 q10 16 0 24 q-10 -8 0 -24z"/>
    </g>` : '';

  return `
  <svg class="earth-svg" viewBox="-160 -160 320 300" aria-label="지구">
    <defs>
      <radialGradient id="${id}g" cx="40%" cy="35%" r="70%">
        <stop offset="0" stop-color="${oceanIn}"/><stop offset="1" stop-color="${oceanOut}"/>
      </radialGradient>
      <clipPath id="${id}c"><circle r="100"/></clipPath>
    </defs>
    ${heatWaves}
    <circle r="100" fill="url(#${id}g)" stroke="#1d3557" stroke-width="6"/>
    <g clip-path="url(#${id}c)" fill="${land}" stroke="${landDark}" stroke-width="3">
      <path d="M-92 -48 q22 -36 58 -26 q18 12 6 34 q-22 18 -46 6 q-22 -4 -18 -14z"/>
      <path d="M22 -86 q38 -6 56 22 q6 24 -18 30 q-30 0 -36 -22 z"/>
      <path d="M18 34 q36 -12 62 12 q-6 36 -44 42 q-24 -12 -18 -54z"/>
      <path d="M-98 26 q20 -6 28 18 q-6 26 -26 20 q-12 -18 -2 -38z"/>
    </g>
    <ellipse cx="-38" cy="-62" rx="22" ry="10" fill="#fff" opacity=".25" transform="rotate(-25 -38 -62)"/>
    <ellipse cx="-62" cy="26" rx="14" ry="9" fill="#ff6f91" opacity="${sick ? .9 : .55}"/>
    <ellipse cx="62" cy="26" rx="14" ry="9" fill="#ff6f91" opacity="${sick ? .9 : .55}"/>
    <g fill="none" stroke="#1d3557" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">
      ${eyes}${mouth}
    </g>
    ${drops}
    ${iceBag}
  </svg>`;
}

/* ───────── 온도계 ───────── */
const T_MIN = 8, T_MAX = 27;
const pct = (t) => Math.max(0, Math.min(100, ((t - T_MIN) / (T_MAX - T_MIN)) * 100));
export const tempColor = (t) => (t <= 15 ? '#22b35e' : t <= 20 ? '#e53935' : '#7a0b0b');

export function thermoHTML() {
  const marks = [25, 20, 15, 10]
    .map((t) => `<span class="lbl" style="bottom:${pct(t)}%">${t}℃</span><i class="tick" style="bottom:${pct(t)}%"></i>`)
    .join('');
  return `
  <div class="thermo">
    <div class="thermo-tube-wrap">
      <div class="thermo-tube"><div class="thermo-fill"></div></div>
      ${marks}
    </div>
    <div class="thermo-bulb"><b class="thermo-val">20℃</b></div>
  </div>`;
}
export function setThermo(root, t) {
  const c = tempColor(t);
  root.querySelector('.thermo-fill').style.height = pct(t) + '%';
  root.querySelector('.thermo-fill').style.background = c;
  root.querySelector('.thermo-bulb').style.background = c;
  root.querySelector('.thermo-val').textContent = t + '℃';
}

/* ───────── 아이콘 ───────── */
export const ICONS = {
  bottle: `<svg viewBox="0 0 64 64"><rect x="25" y="3" width="14" height="8" rx="2" fill="#1e88e5"/>
    <path d="M26 11h12v5c0 3 8 5 8 12v28a5 5 0 0 1-5 5H23a5 5 0 0 1-5-5V28c0-7 8-9 8-12z" fill="#d6f2ff" stroke="#4aa3df" stroke-width="2.5"/>
    <rect x="18" y="32" width="28" height="12" fill="#ff6b6b"/><path d="M24 22v30" stroke="#fff" stroke-width="3" opacity=".7" stroke-linecap="round"/></svg>`,
  can: `<svg viewBox="0 0 64 64"><rect x="16" y="9" width="32" height="48" rx="6" fill="#e53935" stroke="#9b1c1c" stroke-width="2.5"/>
    <ellipse cx="32" cy="10" rx="16" ry="4" fill="#cfd8dc" stroke="#78909c" stroke-width="2"/>
    <path d="M16 28h32v12H16z" fill="#fff" opacity=".9"/><path d="M22 34h20" stroke="#e53935" stroke-width="3" stroke-linecap="round"/>
    <rect x="21" y="14" width="4" height="38" rx="2" fill="#fff" opacity=".35"/></svg>`,
  glass: `<svg viewBox="0 0 64 64"><rect x="26" y="3" width="12" height="7" rx="2" fill="#ffb300"/>
    <path d="M27 10h10v10c0 4 9 6 9 14v22a5 5 0 0 1-5 5H23a5 5 0 0 1-5-5V34c0-8 9-10 9-14z" fill="#43a047" opacity=".85" stroke="#1b5e20" stroke-width="2.5"/>
    <path d="M18 46h28v10a5 5 0 0 1-5 5H23a5 5 0 0 1-5-5z" fill="#a5d6a7" opacity=".7"/><path d="M24 26v26" stroke="#fff" stroke-width="3" opacity=".6" stroke-linecap="round"/></svg>`,
  foam: `<svg viewBox="0 0 64 64"><path d="M8 22l14-10h34v30L42 52H8z" fill="#ffffff" stroke="#8aa4b8" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M8 22h34v30M42 22l14-10" fill="none" stroke="#8aa4b8" stroke-width="2.5"/>
    <g fill="#d5e2ec"><circle cx="16" cy="30" r="2"/><circle cx="26" cy="36" r="2"/><circle cx="34" cy="28" r="2"/><circle cx="18" cy="44" r="2"/><circle cx="32" cy="44" r="2"/><circle cx="48" cy="24" r="2"/><circle cx="50" cy="36" r="2"/></g>
    <rect x="20" y="16" width="26" height="6" fill="#d9b36c" opacity=".85" transform="skewX(-35)"/></svg>`,
  bits: `<svg viewBox="0 0 64 64"><path d="M10 40l8-6 5 7-9 5z" fill="#ff6b6b" stroke="#a83232" stroke-width="2"/>
    <path d="M30 18l9 2-3 8-8-3z" fill="#4dabf7" stroke="#1c6fb3" stroke-width="2"/>
    <path d="M42 40l10 1-2 9-9-3z" fill="#ffd43b" stroke="#b38a00" stroke-width="2"/>
    <path d="M24 50l6-2 2 6-6 1z" fill="#69db7c" stroke="#2b8a3e" stroke-width="2"/>
    <path d="M46 14l5 3-3 5-4-3z" fill="#da77f2" stroke="#862e9c" stroke-width="2"/>
    <path d="M14 18l4 1-1 4-4-1z" fill="#ffa94d" stroke="#c25e00" stroke-width="2"/>
    <circle cx="36" cy="36" r="2.5" fill="#748ffc"/><circle cx="20" cy="28" r="2" fill="#38d9a9"/><circle cx="54" cy="28" r="2" fill="#ff8787"/></svg>`,
  wipes: `<svg viewBox="0 0 64 64"><rect x="6" y="18" width="52" height="34" rx="10" fill="#9be7c4" stroke="#2e9e6e" stroke-width="2.5"/>
    <ellipse cx="32" cy="30" rx="14" ry="6" fill="#fff" stroke="#2e9e6e" stroke-width="2"/>
    <path d="M26 30q6-10 12 0" fill="#fff" stroke="#9bbcb0" stroke-width="2"/><text x="32" y="47" font-size="8" text-anchor="middle" fill="#1d6b4a" font-weight="700">물티슈</text></svg>`
};
export const iconHTML = (key) => ICONS[key] || `<span class="emoji">${key}</span>`;

/* ───────── 바다 쓰레기 장면 ───────── */
export function oceanSceneHTML() {
  const trash = [
    ['bottle', 8, 58, 9, -20], ['can', 22, 72, 7, 25], ['🥤', 35, 60, 8, -10], ['📰', 50, 74, 8, 15],
    ['🧻', 63, 59, 7, -25], ['🔋', 76, 71, 6, 40], ['🛍️', 88, 60, 8, 10], ['glass', 15, 84, 8, 60],
    ['wipes', 44, 86, 9, -8], ['🥡', 70, 85, 8, 18], ['bottle', 92, 82, 7, 70], ['🥫', 57, 66, 6, -35],
    ['can', 30, 88, 6, -50], ['🧃', 82, 90, 6, 20], ['💡', 4, 76, 6, 30]
  ];
  const items = trash.map(([k, x, y, s, r], i) =>
    `<div class="trash" style="left:${x}%;top:${y}%;--s:${s}vmin;--r:${r}deg;animation-delay:${(i % 5) * -0.7}s">${iconHTML(k)}</div>`
  ).join('');
  return `
  <div class="ocean">
    <svg class="ocean-bg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb37a"/><stop offset="1" stop-color="#ffe0b2"/></linearGradient>
        <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f8f9c"/><stop offset="1" stop-color="#1f4d5a"/></linearGradient>
      </defs>
      <rect width="1600" height="900" fill="url(#sky)"/>
      <circle cx="1320" cy="150" r="90" fill="#ff7043" opacity=".9"/>
      <circle cx="1320" cy="150" r="130" fill="#ff7043" opacity=".2"/>
      <path d="M0 330 q120 -60 260 -10 t300 -30 t260 20 t300 -25 t260 15 t220 -10 v60 H0z" fill="#b8860b" opacity=".35"/>
      <rect y="380" width="1600" height="520" fill="url(#sea)"/>
      <g class="waves" fill="none" stroke="#bfe3e8" stroke-width="6" opacity=".5" stroke-linecap="round">
        <path d="M0 400 q50 -20 100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0"/>
        <path d="M-50 520 q50 -20 100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0"/>
        <path d="M0 660 q50 -20 100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0"/>
      </g>
      <path d="M0 380 q200 30 400 0 t400 0 t400 0 t400 0" fill="none" stroke="#6b5b3e" stroke-width="10" opacity=".35"/>
    </svg>
    ${items}
  </div>`;
}

/* ───────── 폭발 ───────── */
export function explosionHTML() {
  const colors = ['#2b7fd8', '#5cc96b', '#ff9f6e', '#d9483b', '#a8a24a', '#ffd54f'];
  const frags = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2;
    const d = 30 + Math.random() * 25;
    return `<i class="frag" style="--dx:${Math.cos(a) * d}vmin;--dy:${Math.sin(a) * d}vmin;--rot:${Math.random() * 720 - 360}deg;background:${colors[i % colors.length]}"></i>`;
  }).join('');
  return `<div class="boom">
    <div class="boom-earth">${earthSVG({ mood: 'sick', heat: true, sweat: true })}</div>
    <div class="boom-flash"></div>${frags}<div class="boom-text">💥</div></div>`;
}

/* ───────── 폭죽 ───────── */
export function startFireworks(canvas, { duration = Infinity } = {}) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  let parts = [], raf, last = 0, running = true;
  const t0 = performance.now();
  const colors = ['#ff5252', '#ffd740', '#69f0ae', '#40c4ff', '#e040fb', '#ff9100', '#ffffff'];
  const fit = () => { canvas.width = canvas.clientWidth * dpr; canvas.height = canvas.clientHeight * dpr; };
  fit(); window.addEventListener('resize', fit);
  const burst = () => {
    const x = (0.15 + Math.random() * 0.7) * canvas.width;
    const y = (0.12 + Math.random() * 0.45) * canvas.height;
    const c = colors[Math.floor(Math.random() * colors.length)];
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * Math.PI * 2, v = (1.5 + Math.random() * 4.5) * dpr;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, c: Math.random() < .3 ? '#fff' : c });
    }
  };
  const tick = (now) => {
    if (!running) return;
    if (now - last > 550 && now - t0 < duration) { burst(); if (Math.random() < .5) burst(); last = now; }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    parts = parts.filter((p) => p.life > 0);
    for (const p of parts) {
      p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.06 * dpr; p.x += p.vx; p.y += p.vy; p.life -= 0.012;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.c;
      ctx.beginPath(); ctx.arc(p.x, p.y, 2.6 * dpr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => { running = false; cancelAnimationFrame(raf); window.removeEventListener('resize', fit); ctx.clearRect(0, 0, canvas.width, canvas.height); };
}
