import React, { useEffect, useRef, useState } from 'react';

interface RippleItem {
  id: number;
  x: number;
  y: number;
  size: number;
  isDarkSurface: boolean;
}

const BOKEH_SPECS = [
  { left: '28%', bottom: '8%', size: 12, delay: '0s', dur: '15s' },
  { left: '46%', bottom: '4%', size: 18, delay: '-4s', dur: '19s' },
  { left: '68%', bottom: '12%', size: 10, delay: '-7s', dur: '14s' },
  { left: '84%', bottom: '6%', size: 16, delay: '-10s', dur: '18s' },
  { left: '58%', bottom: '18%', size: 8, delay: '-2s', dur: '13s' },
];

/**
 * Global visible ambient light rays, soft bokeh particles, spring-smoothed cursor
 * volumetric halo, live sidebar pointer spotlight, scroll hairline, and dual-ring ripples.
 */
export function AmbientMotionLayer() {
  const haloRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);
  const [ripples, setRipples] = useState<RippleItem[]>([]);
  const nextId = useRef(1);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const isFinePointer = window.matchMedia?.('(pointer: fine)').matches;
    let rafId = 0;
    let targetX = window.innerWidth * 0.56;
    let targetY = window.innerHeight * 0.28;
    let curX = targetX;
    let curY = targetY;

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      targetX = e.clientX;
      targetY = e.clientY;

      const target = e.target as HTMLElement | null;

      // Update nearest interactive card rim glow
      const card = target?.closest('.kl-dash-card, .fnb-card, .kl-dash-satin') as HTMLElement | null;
      if (card) {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
        card.style.setProperty('--my', `${e.clientY - rect.top}px`);
        card.style.setProperty('--sx', `${e.clientX - rect.left}px`);
        card.style.setProperty('--sy', `${e.clientY - rect.top}px`);
      }

      // Update living sidebar cursor spotlight
      const sidebar = target?.closest('.kl-sidebar-live') as HTMLElement | null;
      if (sidebar) {
        const rect = sidebar.getBoundingClientRect();
        sidebar.style.setProperty('--sbx', `${e.clientX - rect.left}px`);
        sidebar.style.setProperty('--sby', `${e.clientY - rect.top}px`);
      }
    };

    const tick = () => {
      curX += (targetX - curX) * 0.1;
      curY += (targetY - curY) * 0.1;
      if (haloRef.current) {
        haloRef.current.style.transform = `translate3d(${curX - 310}px, ${curY - 310}px, 0)`;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    if (isFinePointer) {
      window.addEventListener('pointermove', handleMove, { passive: true });
      rafId = window.requestAnimationFrame(tick);
    }

    const handleScroll = () => {
      if (!progressRef.current) return;
      const doc = document.documentElement;
      const scrollable = Math.max(1, doc.scrollHeight - doc.clientHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / scrollable));
      progressRef.current.style.transform = `scaleX(${ratio})`;
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    // Universal radiant dual-ring click ripple on every button
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const btn = target?.closest('button:not(:disabled)') as HTMLElement | null;
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const size = Math.max(54, Math.min(210, Math.max(rect.width, rect.height) * 0.85));
      const bg = window.getComputedStyle(btn).backgroundColor;
      const rgb = bg.match(/\d+/g)?.map(Number) || [255, 255, 255];
      const luminance = (rgb[0] * 299 + rgb[1] * 587 + rgb[2] * 114) / 1000;
      const isDarkSurface = bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent' && luminance < 145;

      const id = nextId.current++;
      setRipples((prev) => [
        ...prev.slice(-6),
        { id, x: e.clientX, y: e.clientY, size, isDarkSurface },
      ]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 660);
    };
    window.addEventListener('click', handleClick, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('click', handleClick);
    };
  }, []);

  return (
    <>
      {/* Luminous Top Scroll Progress Hairline */}
      <div
        aria-hidden="true"
        className="no-print pointer-events-none fixed top-0 left-0 right-0 z-[70] h-[2.5px] bg-transparent"
      >
        <div
          ref={progressRef}
          className="kl-bep-progress-flow h-full w-full origin-left scale-x-0 transition-transform duration-150 ease-out"
        />
      </div>

      {/* Volumetric Ambient Light Layer */}
      <div
        aria-hidden="true"
        className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="kl-light-ray-a absolute -top-[28%] left-[14%] h-[155%] w-[320px]" />
        <div className="kl-light-ray-b absolute -top-[34%] left-[48%] h-[165%] w-[240px]" />

        <div
          className="kl-orb-a absolute -top-28 left-[16%] h-[500px] w-[500px] rounded-full blur-3xl"
          style={{
            background: 'radial-gradient(circle, var(--canvas-a) 0%, transparent 68%)',
          }}
        />
        <div
          className="kl-orb-b absolute top-[20%] -right-24 h-[520px] w-[520px] rounded-full blur-3xl"
          style={{
            background: 'radial-gradient(circle, var(--canvas-b) 0%, transparent 68%)',
          }}
        />
        <div
          className="kl-orb-c absolute -bottom-24 left-[36%] h-[460px] w-[460px] rounded-full blur-3xl"
          style={{
            background: 'radial-gradient(circle, var(--canvas-c) 0%, transparent 68%)',
          }}
        />

        {/* Delicate floating warm light bokeh */}
        {BOKEH_SPECS.map((b, i) => (
          <span
            key={i}
            className="kl-bokeh absolute"
            style={{
              left: b.left,
              bottom: b.bottom,
              width: b.size,
              height: b.size,
              animationDelay: b.delay,
              animationDuration: b.dur,
            }}
          />
        ))}

        {/* Visible spring-smoothed cursor volumetric bloom */}
        <div
          ref={haloRef}
          className="hidden md:block absolute top-0 left-0 h-[620px] w-[620px] rounded-full will-change-transform"
          style={{
            background:
              'radial-gradient(circle, var(--canvas-a) 0%, var(--canvas-c) 38%, transparent 68%)',
          }}
        />
      </div>

      {/* Universal Dual-Ring Radiant Click Ripples */}
      <div aria-hidden="true" className="no-print pointer-events-none fixed inset-0 z-[80] overflow-hidden">
        {ripples.map((r) => (
          <span
            key={r.id}
            className={`kl-light-ripple ${r.isDarkSurface ? 'kl-light-ripple-on-dark' : ''}`}
            style={{
              left: r.x - r.size / 2,
              top: r.y - r.size / 2,
              width: r.size,
              height: r.size,
            }}
          />
        ))}
      </div>
    </>
  );
}
