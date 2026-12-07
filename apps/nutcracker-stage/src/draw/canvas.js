// 무대 화면 크기 맞추기 + 터치·펜 입력
import { STAGE_W, STAGE_H, DRAW } from '../config/sound-rules.js';
import { lowPower } from '../audio/engine.js';

/** 무대 비율(16:10)을 지키며 화면에 꽉 차게 캔버스 크기를 맞춰요 */
export class StageView {
  constructor(root) {
    this.root = root; // .stage-frame
    this.canvases = [...root.querySelectorAll('canvas')];
    this.scale = 1;
    this.dpr = Math.min(window.devicePixelRatio || 1, lowPower ? 1.5 : 2);
    this.resizeListeners = new Set();
    const ro = new ResizeObserver(() => this.resize());
    ro.observe(root.parentElement);
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 300));
  }

  onResize(fn) { this.resizeListeners.add(fn); }

  resize() {
    const box = this.root.parentElement.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const scale = Math.min(box.width / STAGE_W, box.height / STAGE_H);
    const w = Math.floor(STAGE_W * scale), h = Math.floor(STAGE_H * scale);
    this.root.style.width = w + 'px';
    this.root.style.height = h + 'px';
    this.scale = scale;
    for (const c of this.canvases) {
      c.width = Math.round(w * this.dpr);
      c.height = Math.round(h * this.dpr);
      c.getContext('2d').setTransform(scale * this.dpr, 0, 0, scale * this.dpr, 0, 0);
    }
    for (const fn of this.resizeListeners) fn();
  }

  /** 화면 좌표 → 무대 논리 좌표 */
  toStage(clientX, clientY) {
    const r = this.root.getBoundingClientRect();
    return { x: (clientX - r.left) / this.scale, y: (clientY - r.top) / this.scale };
  }
}

/** 손가락으로 그릴 때 화면이 움직이거나 확대되지 않게 막기 */
export function lockPageGestures() {
  const stop = (e) => e.preventDefault();
  document.addEventListener('gesturestart', stop, { passive: false });
  document.addEventListener('gesturechange', stop, { passive: false });
  document.addEventListener('dblclick', stop, { passive: false });
  document.addEventListener('touchmove', (e) => {
    if (!e.target.closest('input[type=range], .scrollable')) e.preventDefault();
  }, { passive: false });
  let lastTouch = 0; // iOS 두 번 톡 확대 막기
  document.addEventListener('touchend', (e) => {
    const now = Date.now();
    if (now - lastTouch < 320 && e.target.closest('.stage-frame')) e.preventDefault();
    lastTouch = now;
  }, { passive: false });
  document.addEventListener('contextmenu', (e) => { if (e.target.closest('.stage-frame')) e.preventDefault(); });
}

/**
 * 그리기/지우개 입력 연결
 * handlers: { getTool, onStart(id, p), onMove(id, p), onEnd(id), onErase(p) }
 */
export function attachInput(view, el, handlers) {
  const active = new Map(); // pointerId → 마지막 점

  const pointsOf = (e) => {
    const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    return (list.length ? list : [e]).map((ev) => view.toStage(ev.clientX, ev.clientY));
  };

  el.addEventListener('pointerdown', (e) => {
    if (e.button && e.button !== 0) return;
    // 펜을 쓰는 중이면 손바닥 터치는 무시
    if (e.pointerType === 'touch' && [...active.values()].some((a) => a.type === 'pen')) return;
    e.preventDefault();
    try { el.setPointerCapture(e.pointerId); } catch { /* 무시 */ }
    const p = view.toStage(e.clientX, e.clientY);
    const tool = handlers.getTool();
    active.set(e.pointerId, { last: p, type: e.pointerType, tool });
    if (tool === 'erase') handlers.onErase(p);
    else handlers.onStart(e.pointerId, p);
  });

  el.addEventListener('pointermove', (e) => {
    const a = active.get(e.pointerId);
    if (!a) return;
    e.preventDefault();
    for (const p of pointsOf(e)) {
      if (a.tool === 'erase') { handlers.onErase(p); continue; }
      if (Math.hypot(p.x - a.last.x, p.y - a.last.y) < DRAW.minPointDist) continue;
      a.last = p;
      handlers.onMove(e.pointerId, p);
    }
  });

  const end = (e) => {
    const a = active.get(e.pointerId);
    if (!a) return;
    active.delete(e.pointerId);
    if (a.tool !== 'erase') handlers.onEnd(e.pointerId);
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  el.addEventListener('lostpointercapture', end);
}
