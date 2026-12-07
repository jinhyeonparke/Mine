// 오디오 시작(아이패드 잠금 해제), 마스터 출력, 동시 발음 수 제한
import * as Tone from 'tone';
import { POLYPHONY } from '../config/sound-rules.js';

export const lowPower =
  (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
  (navigator.deviceMemory && navigator.deviceMemory <= 3);

let master = null;

const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let keepAlive = null; // 예전 iOS: 무음 <audio>를 계속 틀어 두면 무음 스위치·화면 전환 뒤에도 소리가 덜 끊겨요

/** 반드시 사용자의 터치(클릭) 안에서 부르기 — iPad Safari는 이때만 소리가 켜져요. */
export async function unlockAudio() {
  // iOS 17+: 무음 스위치가 켜져 있어도 소리가 나도록 '재생' 모드로
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* 무시 */ }
  // 예전 iOS: 무음 <audio>를 반복 재생해서 미디어 재생 모드를 유지해요
  try {
    if (!keepAlive) {
      keepAlive = new Audio(import.meta.env.BASE_URL + 'silence.mp3');
      keepAlive.setAttribute('playsinline', '');
      keepAlive.loop = isIOS && !navigator.audioSession;
      keepAlive.volume = 0.01;
    }
    keepAlive.play().catch(() => {});
  } catch { /* 무시 */ }

  if (!master) {
    Tone.setContext(new Tone.Context({ latencyHint: 'interactive', lookAhead: 0.06 }));
  }
  await Tone.start();
  if (!master) master = buildMaster();
  return master;
}

// ── 소리가 갑자기 멈추는 문제 막기 ──────────────────────────────
//  iPad는 다른 앱(카메라로 QR 찍기 등)으로 갔다 오거나, 화면이 잠기거나, 알림·전화가 오면
//  오디오를 '일시 정지(suspended/interrupted)'시켜요. 그 뒤에는 저절로 다시 켜지지 않아서
//  터치할 때마다 확인해서 다시 켜고, 그래도 안 되면 '소리 다시 켜기' 버튼을 보여 줘요.
const rawCtx = () => { try { return Tone.getContext().rawContext; } catch { return null; } };
export function audioRunning() { return !master || rawCtx()?.state === 'running'; }

/** 오디오가 멈춰 있으면 다시 켜요 (사용자 터치 안에서 부르면 iPad에서도 켜져요) */
export async function resumeAudio() {
  if (!master) return true;
  const ctx = rawCtx();
  if (!ctx) return false;
  if (ctx.state !== 'running') {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* 무시 */ }
    try { keepAlive?.play().catch(() => {}); } catch { /* 무시 */ }
    try { await ctx.resume(); } catch { /* 무시 */ }
  }
  return ctx.state === 'running';
}

/** 오디오 상태를 지켜보다가 멈추면 onStuck(true), 다시 켜지면 onStuck(false) */
export function watchAudio(onStuck) {
  const check = () => onStuck(!!master && !document.hidden && rawCtx()?.state !== 'running');
  // 모든 터치 때 조용히 다시 켜기 시도 (그리는 중에도 바로 회복)
  const kick = () => { if (master && rawCtx()?.state !== 'running') resumeAudio().then(check); };
  document.addEventListener('pointerdown', kick, true);
  document.addEventListener('touchend', kick, true);
  document.addEventListener('keydown', kick, true);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) resumeAudio().then(() => setTimeout(check, 300));
  });
  window.addEventListener('pageshow', () => resumeAudio().then(check));
  const attach = () => { const ctx = rawCtx(); if (ctx && !ctx.__watched) { ctx.__watched = true; ctx.addEventListener('statechange', () => setTimeout(check, 200)); } };
  setInterval(() => { attach(); check(); }, 2000);
}

function buildMaster() {
  const limiter = new Tone.Limiter(-2).toDestination();
  const out = new Tone.Gain(0.8).connect(limiter);
  const reverb = new Tone.Reverb({ decay: lowPower ? 1.6 : 2.4, preDelay: 0.02, wet: 1 }).connect(limiter);
  const reverbSend = new Tone.Gain(0.15).connect(reverb);
  return { out, reverbSend, limiter };
}

export function getMaster() { return master; }

export function setReverb(amount) {
  if (master) master.reverbSend.gain.rampTo(amount, 0.2);
}

/** 앞으로 울릴 음들의 [시작, 끝] 시간을 기억해 두고, 너무 많으면 새 음을 건너뛰어요. */
export class VoiceLimiter {
  constructor(max) {
    this.max = Math.max(2, Math.round(lowPower ? max * POLYPHONY.lowPowerFactor : max));
    this.voices = [];
  }
  acquire(start, end, weight = 1) {
    this.voices = this.voices.filter((v) => v.end > start - 0.001 && v.end > Tone.now() - 0.1);
    let load = 0;
    for (const v of this.voices) if (v.start <= start + 0.001 && v.end > start) load += v.weight;
    if (load + weight > this.max) return false;
    this.voices.push({ start, end, weight });
    return true;
  }
  reset() { this.voices = []; }
}
