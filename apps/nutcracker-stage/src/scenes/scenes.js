// 무대 배경 (직접 만든 단순한 SVG) + 내리는 눈송이 / 꽃잎
import { STAGE_W, STAGE_H } from '../config/sound-rules.js';
import { lowPower } from '../audio/engine.js';

const curtains = (color, dark) => `
  <path d="M0 0 H230 Q200 300 170 560 Q150 800 210 1000 H0 Z" fill="${color}"/>
  <path d="M60 0 Q90 400 40 1000" stroke="${dark}" stroke-width="10" fill="none" opacity=".5"/>
  <path d="M130 0 Q160 450 110 1000" stroke="${dark}" stroke-width="10" fill="none" opacity=".5"/>
  <path d="M1600 0 H1370 Q1400 300 1430 560 Q1450 800 1390 1000 H1600 Z" fill="${color}"/>
  <path d="M1540 0 Q1510 400 1560 1000" stroke="${dark}" stroke-width="10" fill="none" opacity=".5"/>
  <path d="M1470 0 Q1440 450 1490 1000" stroke="${dark}" stroke-width="10" fill="none" opacity=".5"/>
  <path d="M0 0 H1600 V70 Q1500 120 1400 70 Q1300 120 1200 70 Q1100 120 1000 70 Q900 120 800 70 Q700 120 600 70 Q500 120 400 70 Q300 120 200 70 Q100 120 0 70 Z" fill="${color}"/>
  <path d="M0 70 Q100 120 200 70 Q300 120 400 70 Q500 120 600 70 Q700 120 800 70 Q900 120 1000 70 Q1100 120 1200 70 Q1300 120 1400 70 Q1500 120 1600 70" stroke="#ffd166" stroke-width="6" fill="none"/>`;

const dome = (cx, base, w, h, color) => `
  <rect x="${cx - w / 2}" y="${base}" width="${w}" height="${1000 - base}" fill="#2a3f73"/>
  <path d="M${cx - w / 2 - 6} ${base} Q${cx - w / 2 - 10} ${base - h * 0.55} ${cx} ${base - h} Q${cx + w / 2 + 10} ${base - h * 0.55} ${cx + w / 2 + 6} ${base} Z" fill="${color}"/>
  <line x1="${cx}" y1="${base - h}" x2="${cx}" y2="${base - h - 34}" stroke="#ffd166" stroke-width="5"/>
  <circle cx="${cx}" cy="${base - h - 38}" r="7" fill="#ffd166"/>`;

const PALACE = `<svg viewBox="0 0 ${STAGE_W} ${STAGE_H}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#0b1a3a"/><stop offset=".7" stop-color="#1d3a75"/><stop offset="1" stop-color="#3b5ea8"/></linearGradient></defs>
  <rect width="1600" height="1000" fill="url(#sky)"/>
  <circle cx="1220" cy="210" r="60" fill="#fff8d6" opacity=".85"/>
  <g opacity=".55">
    ${dome(560, 640, 120, 150, '#4cc9f0')}${dome(800, 560, 170, 210, '#e63946')}${dome(1040, 640, 120, 150, '#06d6a0')}
    ${dome(680, 700, 80, 100, '#ffd166')}${dome(920, 700, 80, 100, '#b388ff')}
    <rect x="440" y="740" width="720" height="260" fill="#2a3f73"/>
    ${[480, 560, 640, 720, 880, 960, 1040, 1120].map((x) => `<rect x="${x}" y="790" width="34" height="56" rx="17" fill="#ffd166" opacity=".8"/>`).join('')}
  </g>
  <path d="M0 930 Q400 880 800 930 T1600 920 V1000 H0 Z" fill="#e8f1ff"/>
  ${curtains('#a4161a', '#660708')}
</svg>`;

const flower = (x, y, r, c) => `<g transform="translate(${x} ${y})">
  ${[0, 72, 144, 216, 288].map((a) => `<ellipse rx="${r}" ry="${r * 0.6}" cx="${r * 0.9}" fill="${c}" transform="rotate(${a})"/>`).join('')}
  <circle r="${r * 0.5}" fill="#ffd43b"/></g>`;

const GARDEN = `<svg viewBox="0 0 ${STAGE_W} ${STAGE_H}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="sky2" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#ffd6e7"/><stop offset=".7" stop-color="#ffeef5"/><stop offset="1" stop-color="#fff5e6"/></linearGradient></defs>
  <rect width="1600" height="1000" fill="url(#sky2)"/>
  <circle cx="1300" cy="180" r="80" fill="#fff3bf" opacity=".9"/>
  <path d="M0 860 Q300 790 650 850 T1300 830 T1600 840 V1000 H0 Z" fill="#b2f2bb"/>
  <path d="M0 920 Q400 870 800 920 T1600 910 V1000 H0 Z" fill="#8ce99a"/>
  <g opacity=".95">
    ${[[120, 900, 20, '#f783ac'], [260, 950, 16, '#da77f2'], [420, 905, 22, '#ff8787'], [600, 955, 17, '#f783ac'], [760, 915, 20, '#ffa94d'],
       [930, 960, 16, '#da77f2'], [1080, 910, 22, '#f783ac'], [1240, 955, 18, '#ff8787'], [1400, 905, 20, '#da77f2'], [1520, 950, 16, '#ffa94d'],
       [340, 860, 12, '#faa2c1'], [880, 870, 12, '#e599f7'], [1320, 860, 12, '#faa2c1']]
      .map(([x, y, r, c]) => flower(x, y, r, c)).join('')}
  </g>
  ${curtains('#e64980', '#a61e4d')}
</svg>`;

export function renderScene(el, stage) {
  el.innerHTML = stage.id === 'russian' ? PALACE : GARDEN;
}

/** 내리는 눈송이 / 꽃잎 */
export function createParticles(stage) {
  const count = lowPower ? 26 : 50;
  const isSnow = stage.id === 'russian';
  const rnd = (a, b) => a + Math.random() * (b - a);
  const make = (top) => ({
    x: rnd(0, STAGE_W), y: top ? rnd(-STAGE_H, 0) : rnd(0, STAGE_H),
    r: isSnow ? rnd(3, 8) : rnd(8, 14), vy: isSnow ? rnd(30, 70) : rnd(25, 55),
    sway: rnd(0, Math.PI * 2), rot: rnd(0, Math.PI * 2), vr: rnd(-1.5, 1.5),
    hue: isSnow ? 0 : rnd(330, 355),
  });
  let items = Array.from({ length: count }, () => make(false));
  const bursts = [];
  return {
    update(dt) {
      for (const p of items) {
        p.y += p.vy * dt; p.sway += dt; p.x += Math.sin(p.sway) * 18 * dt; p.rot += p.vr * dt;
        if (p.y > STAGE_H + 20) Object.assign(p, make(true), { y: -20 });
      }
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i]; b.life -= dt;
        b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 60 * dt;
        if (b.life <= 0) bursts.splice(i, 1);
      }
    },
    draw(ctx) {
      ctx.save();
      for (const p of items) {
        if (isSnow) {
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.fillStyle = `hsla(${p.hue},85%,78%,0.8)`;
          ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }
      for (const b of bursts) {
        ctx.globalAlpha = Math.max(0, b.life / b.max);
        ctx.font = `${b.size}px sans-serif`;
        ctx.fillText(b.emoji, b.x, b.y);
      }
      ctx.restore();
    },
    /** 반짝이·눈송이·꽃잎 터뜨리기 (2단계에서 더 사용) */
    burst(x, y, emoji, n = 6) {
      if (lowPower) n = Math.ceil(n / 2);
      for (let i = 0; i < n; i++) bursts.push({ x, y, emoji, vx: rnd(-90, 90), vy: rnd(-140, -40), life: 1.1, max: 1.1, size: rnd(22, 34) });
      if (bursts.length > 60) bursts.splice(0, bursts.length - 60);
    },
  };
}
