// 움직이는 것들: 연주 중인 선 반짝임, 발레리나, 그리는 중인 선
import { STAGE_W, STAGE_H, TIMING } from '../config/sound-rules.js';
import { pointAt } from '../audio/stroke-player.js';
import { unitsPerBeat } from '../config/stages.js';
import { drawStroke, strokeColor, colorOf } from './renderer.js';

// 직접 그린 단순한 발레리나 (SVG)
const BALLERINA_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 130">
  <path d="M50 36 Q34 22 30 6" stroke="#ffd9c2" stroke-width="6" fill="none" stroke-linecap="round"/>
  <path d="M50 36 Q66 22 70 6" stroke="#ffd9c2" stroke-width="6" fill="none" stroke-linecap="round"/>
  <circle cx="50" cy="6" r="5" fill="#ffd166"/>
  <path d="M46 82 L42 112 L38 124" stroke="#ffd9c2" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M54 82 L66 104 L80 108" stroke="#ffd9c2" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="38" cy="125" r="4" fill="#ff6fa5"/><circle cx="81" cy="108" r="4" fill="#ff6fa5"/>
  <path d="M41 36 Q50 32 59 36 L57 66 Q50 70 43 66 Z" fill="#ff6fa5" stroke="#c2185b" stroke-width="2"/>
  <path d="M14 72 Q22 60 32 66 Q40 58 50 64 Q60 58 68 66 Q78 60 86 72 Q72 84 50 82 Q28 84 14 72 Z" fill="#ffc2dc" stroke="#c2185b" stroke-width="2"/>
  <circle cx="50" cy="22" r="11" fill="#ffd9c2" stroke="#7a4b3a" stroke-width="2"/>
  <path d="M39 20 Q40 9 50 9 Q60 9 61 20 Q56 14 50 14 Q44 14 39 20 Z" fill="#7a4b3a"/>
  <circle cx="50" cy="8" r="6" fill="#7a4b3a"/>
  <circle cx="46" cy="23" r="1.6" fill="#333"/><circle cx="54" cy="23" r="1.6" fill="#333"/>
  <path d="M46 28 Q50 31 54 28" stroke="#c2185b" stroke-width="1.6" fill="none" stroke-linecap="round"/>
</svg>`;

export const ballerinaImg = new Image();
ballerinaImg.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(BALLERINA_SVG);

// 모양별 연주 중 효과
const TRAIL = {
  closed: { emoji: '✨', every: 0.14 },
  wavy: { emoji: '✨', every: 0.1 },
  horizontal: { emoji: 'STAGE', every: 0.18 }, // 무대에 따라 ❄️ / 🌸
  rising: { emoji: '🌟', every: 0.2 },
};

export class FxLayer {
  constructor(canvas, { conductor, store, renderer, getStage, particles }) {
    this.ctx = canvas.getContext('2d');
    Object.assign(this, { conductor, store, renderer, getStage, particles });
    this.popups = [];
    this.trackFx = new Map(); // 트랙 번호 → 효과 상태
  }

  /** 모양을 알아봤을 때 선 옆에 잠깐 뜨는 아이콘 */
  popup(x, y, text) {
    this.popups.push({ x: Math.max(90, Math.min(STAGE_W - 90, x)), y: Math.max(50, y - 40), text, life: 1.8, max: 1.8 });
  }

  /** 연주 중인 선의 모양에 맞춰 반짝이·눈송이·꽃잎 */
  effects(dt, a, p, stage) {
    const P = this.particles;
    if (!P) return;
    const type = a.stroke.shape?.type;
    if (!this.trackFx.has(a.trackIndex)) this.trackFx.set(a.trackIndex, { id: null });
    const t = this.trackFx.get(a.trackIndex);
    const stageEmoji = stage.id === 'russian' ? '❄️' : '🌸';
    if (t.id !== a.stroke.id) {
      Object.assign(t, { id: a.stroke.id, lastS: -1, emitT: 0, peaked: false });
      if (type === 'dot') P.burst(p.x, p.y, '❄️', 9);
      if (type === 'closed') P.burst(p.x, p.y, '✨', 8);
      if (type === 'zigzag') P.burst(p.x, p.y, '⚡', 3);
    }
    if (type === 'zigzag') {
      for (const c of a.stroke.shape.corners) if (t.lastS < c.s && c.s <= a.s) P.burst(c.x, c.y, '⚡', 5);
    }
    const tr = TRAIL[type];
    if (tr) {
      t.emitT += dt;
      if (t.emitT >= tr.every) { t.emitT = 0; P.burst(p.x, p.y - 30, tr.emoji === 'STAGE' ? stageEmoji : tr.emoji, 1); }
    }
    if (type === 'rising' && a.progress > 0.93 && !t.peaked) { t.peaked = true; P.burst(p.x, p.y - 40, '🌟', 8); }
    t.lastS = a.s;
  }

  frame(dt, beat) {
    const ctx = this.ctx;
    const stage = this.getStage();
    ctx.clearRect(0, 0, STAGE_W, STAGE_H);

    this.particles?.update(dt);
    this.particles?.draw(ctx);

    // 그리는 중인 선
    for (const d of this.renderer.drafts.values()) {
      drawStroke(ctx, { points: d.points, length: d.points.length > 1 ? 99 : 0 }, strokeColor(stage, d));
    }

    // 모양 아이콘 (잠깐)
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const u = this.popups[i];
      u.life -= dt;
      if (u.life <= 0) { this.popups.splice(i, 1); continue; }
      const k = u.life / u.max;
      ctx.save();
      ctx.globalAlpha = Math.min(1, k * 2.5);
      ctx.font = 'bold 30px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const w = ctx.measureText(u.text).width + 30;
      const y = u.y - (1 - k) * 30;
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(u.x - w / 2, y - 24, w, 48, 24); else ctx.rect(u.x - w / 2, y - 24, w, 48);
      ctx.fill();
      ctx.fillStyle = '#222';
      ctx.fillText(u.text, u.x, y + 1);
      ctx.restore();
    }

    if (beat == null) { this.trackFx.clear(); return; }

    // 지금 연주 중인 선은 반짝, 그 위에 발레리나 (작품마다 한 명)
    //  (선과 선 사이·첫 박자 듣는 동안에는 다음 선의 시작점에서 기다려요)
    const dancers = this.conductor.dancers(beat);
    for (const a of dancers) if (!a.waiting) drawStroke(ctx, a.stroke, colorOf(stage, a.track, a.stroke), { glow: true });
    for (const a of dancers) {
      const s = Math.min(a.local * unitsPerBeat(stage), a.stroke.timeLength);
      const p = pointAt(a.stroke, s);
      if (!a.waiting) this.effects(dt, { ...a, s }, p, stage);

      const type = a.waiting ? null : a.stroke.shape?.type;
      const bounce = Math.abs(Math.sin(beat * Math.PI)) * 8; // 박마다 통통
      let tilt = Math.max(-0.35, Math.min(0.35, Math.atan2(p.dy, Math.abs(p.dx) + 1e-3) * 0.4));
      let size = 84;
      if (type === 'closed') tilt = a.progress * Math.PI * 4;      // 빙글빙글 두 바퀴
      if (type === 'rising') size = 84 * (0.75 + 0.6 * a.progress); // 점점 크게
      if (a.track.color) { // 모둠 합주: 발밑에 작품 색 동그라미
        ctx.fillStyle = a.track.color;
        ctx.globalAlpha = 0.85;
        ctx.beginPath(); ctx.ellipse(p.x, p.y + 4, 30, 10, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.save();
      ctx.translate(p.x, p.y - bounce);
      ctx.rotate(tilt);
      if (p.dx < 0 && type !== 'closed') ctx.scale(-1, 1);
      ctx.drawImage(ballerinaImg, -size / 2, -size * 1.18, size, size * 1.3);
      ctx.restore();
    }
  }
}
