import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import qrcode from 'qrcode-generator';
import { onValue, ref } from 'firebase/database';
import { ArrowLeft, RotateCcw, QrCode, Timer, X } from 'lucide-react';
import { serverNow } from '../firebase';
import type { Database } from 'firebase/database';

export const AUTHOR = '작성자: 과학교육과 jxxngus@gmail.com';

export function TopBar(props: {
  title?: ReactNode; onBack?: () => void; backLabel?: string; right?: ReactNode; onReset?: () => void; resetLabel?: string; noBack?: boolean;
}) {
  const nav = useNavigate();
  return (
    <header className="topbar">
      {!props.noBack && (
        <button className="btn ghost icon-btn" onClick={props.onBack || (() => nav(-1))} aria-label={props.backLabel || '뒤로 가기'}>
          <ArrowLeft size={22} aria-hidden="true" /> <span className="hide-sm">{props.backLabel || '뒤로'}</span>
        </button>
      )}
      <div className="topbar-title">{props.title ?? '다시쓰담!'}</div>
      <div className="topbar-right">
        {props.right}
        {props.onReset && (
          <button className="btn ghost icon-btn" onClick={props.onReset} aria-label={props.resetLabel || '초기화'}>
            <RotateCcw size={20} aria-hidden="true" /> <span className="hide-sm">{props.resetLabel || '초기화'}</span>
          </button>
        )}
      </div>
    </header>
  );
}

export function Modal(props: { title: string; children: ReactNode; onClose?: () => void; wide?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') props.onClose?.(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [props.onClose]);
  return (
    <div className="modal-back" role="dialog" aria-modal="true" aria-label={props.title} onClick={props.onClose}>
      <div className={`modal ${props.wide ? 'wide' : ''}`} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>{props.title}</h2>
          {props.onClose && <button className="btn ghost icon-only" onClick={props.onClose} aria-label="닫기"><X size={22} aria-hidden="true" /></button>}
        </div>
        {props.children}
      </div>
    </div>
  );
}

/** 예/아니요 확인 창 */
export function useConfirm() {
  const [st, setSt] = useState<{ msg: ReactNode; yes: string; res: (v: boolean) => void } | null>(null);
  const ask = (msg: ReactNode, yes = '네') => new Promise<boolean>((res) => setSt({ msg, yes, res }));
  const close = (v: boolean) => { st?.res(v); setSt(null); };
  const ui = st && (
    <Modal title="확인해 주세요" onClose={() => close(false)}>
      <p className="big-text">{st.msg}</p>
      <div className="row end">
        <button className="btn" onClick={() => close(false)}>아니요</button>
        <button className="btn primary" autoFocus onClick={() => close(true)}>{st.yes}</button>
      </div>
    </Modal>
  );
  return { ask, ui };
}

export function QrImage({ text, size = 220 }: { text: string; size?: number }) {
  const svg = useMemo(() => {
    const q = qrcode(0, 'M');
    q.addData(text);
    q.make();
    return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  }, [text]);
  return <div className="qr" style={{ width: size, height: size }} role="img" aria-label="접속용 QR 코드" dangerouslySetInnerHTML={{ __html: svg }} />;
}

export const joinUrl = (code: string) => `${location.origin}/s?c=${code}`;
export const fmtCode = (code: string) => `${code.slice(0, 3)} ${code.slice(3)}`;

export function QrOverlay({ code, onClose }: { code: string; onClose: () => void }) {
  return (
    <Modal title="학생 접속" onClose={onClose} wide>
      <div className="qr-big">
        <QrImage text={joinUrl(code)} size={Math.max(200, Math.min(440, window.innerWidth - 80, window.innerHeight - 280))} />
        <div>
          <div className="muted">방 코드</div>
          <div className="code-huge">{fmtCode(code)}</div>
          <div className="muted url">{joinUrl(code).replace(/^https?:\/\//, '')}</div>
          <p>태블릿 카메라로 QR을 찍거나,<br />주소에 들어가 방 코드를 눌러요.</p>
        </div>
      </div>
    </Modal>
  );
}

export function QrButton({ code, label = 'QR' }: { code: string; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="btn icon-btn" onClick={() => setOpen(true)} aria-label="학생 접속 QR 코드 크게 보기">
        <QrCode size={20} aria-hidden="true" /> {label}
      </button>
      {open && <QrOverlay code={code} onClose={() => setOpen(false)} />}
    </>
  );
}

export type SW = { running?: boolean; startAt?: number; acc?: number };
export const swElapsed = (sw?: SW) => (sw ? (sw.acc || 0) + (sw.running && sw.startAt ? Math.max(0, serverNow() - sw.startAt) : 0) : 0);
export const fmtTime = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};
export function Stopwatch({ sw, big }: { sw?: SW; big?: boolean }) {
  const [, tick] = useState(0);
  useEffect(() => {
    if (!sw?.running) return;
    const t = setInterval(() => tick((x) => x + 1), 500);
    return () => clearInterval(t);
  }, [sw?.running]);
  const ms = swElapsed(sw);
  return (
    <span className={`stopwatch ${big ? 'big' : ''} ${sw?.running ? 'on' : ''}`} role="timer" aria-label={`스톱워치 ${fmtTime(ms)}`}>
      <Timer size={big ? 22 : 18} aria-hidden="true" /> {fmtTime(ms)}
    </span>
  );
}

export function downloadText(name: string, text: string, type = 'text/csv') {
  const blob = new Blob(['﻿' + text], { type: `${type};charset=utf-8` });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/** 실시간 연결 상태(잠깐 끊김은 2.5초 기다렸다가 알림) */
export function useConnected(active: boolean, db: Database) {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    if (!active) return;
    let t: ReturnType<typeof setTimeout> | undefined;
    const off = onValue(ref(db, '.info/connected'), (s) => {
      clearTimeout(t);
      if (s.val()) setOnline(true);
      else t = setTimeout(() => setOnline(false), 2500);
    });
    return () => { clearTimeout(t); off(); };
  }, [active, db]);
  return online;
}

/** 화면 아래 작은 상태 띠(오류·전송 상태) */
export function StatusBand({ tone, children }: { tone: 'ok' | 'warn' | 'bad' | 'info'; children: ReactNode }) {
  return <div className={`status-band ${tone}`} role="status">{children}</div>;
}

/** 기기에 기억하는 설정값(교사 글자 크기, 칠판 모드 등) */
export function useStored<T>(key: string, init: T): [T, (v: T) => void] {
  const [v, setV] = useState<T>(() => { try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : init; } catch { return init; } });
  const set = (x: T) => { setV(x); try { localStorage.setItem(key, JSON.stringify(x)); } catch { /* 무시 */ } };
  return [v, set];
}
