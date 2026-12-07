import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

type Fit = { size: number; cols: number; scroll: boolean };

/**
 * 글 전체가 한 화면에 들어가도록 글자 크기를 자동으로 맞춘다.
 * 넓은 화면은 왼쪽·오른쪽 두 단(반반)으로, 좁으면 한 단으로. 가장 작은 크기로도 안 들어가면 스크롤.
 * fitKey 가 바뀌거나 화면 크기가 바뀔 때만 다시 맞춘다(학생 답이 들어올 때마다 글자가 흔들리지 않게).
 * 인원 수 표시가 조금 늘어도 넘치지 않도록 높이의 94%에 맞춘다.
 */
export function FitBox({ min, max, fitKey, manual, twoColMinWidth = 700, className = '', onFit, children }: {
  min: number; max: number; fitKey: string; manual?: number | null; twoColMinWidth?: number; className?: string;
  onFit?: (size: number) => void; children: ReactNode;
}) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scroll, setScroll] = useState(false);

  useLayoutEffect(() => {
    const o = outer.current, el = inner.current;
    if (!o || !el) return;
    let raf = 0;
    const apply = (f: Fit) => {
      el.style.fontSize = `${f.size}px`;
      el.style.columnCount = String(f.scroll ? 1 : f.cols);
      el.style.height = f.scroll ? 'auto' : '100%';
      el.style.overflow = '';
      setScroll(f.scroll);
      onFit?.(f.size);
    };
    const fit = () => {
      const W = o.clientWidth, H = o.clientHeight;
      if (!W || !H) return;
      el.style.height = `${Math.floor(H * 0.94)}px`;
      el.style.overflow = 'hidden';
      // 줄 끝 테두리·꼬리표가 몇 px 삐지는 것은 무시하고, 글이 다음(세 번째) 단으로 넘칠 때만 ‘안 맞음’
      const fits = () => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 24;
      const tryAt = (cols: number, size: number) => { el.style.columnCount = String(cols); el.style.fontSize = `${size}px`; return fits(); };
      // 넓은 화면은 반반(두 단) 고정.
      // ① 문단이 다음 단으로 이어져도 되는 경우의 가장 큰 크기를 찾고(크기가 커질수록 안 맞는 성질이 확실해 정확함)
      // ② 그 크기 근처(3px 이내)에서 문단을 쪼개지 않고도 맞으면 그것을 쓴다(문단 모양 유지)
      // ‘문단 안 쪼개기’만으로 찾으면, 글 전체가 왼쪽 단 하나에 들어가는 작은 크기에서 멈추는 일이 있어서 이렇게 한다.
      const search = (cols: number, split: boolean): number => {
        el.classList.toggle('split-ok', split);
        if (!tryAt(cols, min)) return 0;
        let lo = min, hi = max;
        while (hi - lo > 0.5) { const mid = (lo + hi) / 2; if (tryAt(cols, mid)) lo = mid; else hi = mid; }
        return Math.floor(lo * 2) / 2;
      };
      let best: Fit | null = null;
      if (manual) {
        for (const pl of W >= twoColMinWidth ? [{ c: 2, sp: false }, { c: 2, sp: true }, { c: 1, sp: false }] : [{ c: 1, sp: false }]) {
          el.classList.toggle('split-ok', pl.sp);
          if (tryAt(pl.c, manual)) { best = { size: manual, cols: pl.c, scroll: false }; break; }
        }
      } else if (W >= twoColMinWidth) {
        const splitSize = search(2, true);
        if (splitSize) {
          el.classList.remove('split-ok');
          let keep = 0;
          for (let z = splitSize; z >= Math.max(min, splitSize - 3); z -= 0.5) if (tryAt(2, z)) { keep = z; break; }
          if (keep) best = { size: keep, cols: 2, scroll: false };
          else { el.classList.add('split-ok'); best = { size: splitSize, cols: 2, scroll: false }; }
        }
      } else {
        const one = search(1, false);
        if (one) best = { size: one, cols: 1, scroll: false };
      }
      if (!best) el.classList.remove('split-ok');
      apply(best || { size: manual || min, cols: 1, scroll: true });
    };
    const run = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fit); };
    run();
    const ro = new ResizeObserver(run);
    ro.observe(o);
    // 글꼴(Pretendard)이 늦게 도착해도 다시 맞춘다(느린 태블릿·약한 와이파이)
    void document.fonts?.ready.then(run);
    document.fonts?.addEventListener?.('loadingdone', run);
    const late = setTimeout(run, 1500);
    return () => { ro.disconnect(); cancelAnimationFrame(raf); clearTimeout(late); document.fonts?.removeEventListener?.('loadingdone', run); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, min, max, manual, twoColMinWidth]);

  return (
    <div ref={outer} className={`fit-outer ${scroll ? 'scroll' : ''} ${className}`}>
      <div ref={inner} className="fit-inner">{children}</div>
    </div>
  );
}
