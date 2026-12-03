// src/components/landing/ForestBackdrop.jsx
// Multi-plane photographic aerial forest backdrop with GPU-composited scroll
// and subtle pointer parallax. Replaces the previous full-screen WebGL scene
// so HeroWall and HouseAssembly keep the entire 3D GPU budget, and sleeps at
// 0% CPU/GPU whenever scrolling settles.
'use client';

import { useEffect, useRef } from 'react';

const ASSET_SRC = '/landing/forest-canopy.webp';

export default function ForestBackdrop() {
  const rootRef = useRef(null);
  const farRef = useRef(null);
  const midRef = useRef(null);
  const mistRef = useRef(null);
  const nearRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    const far = farRef.current;
    const mid = midRef.current;
    const mist = mistRef.current;
    const near = nearRef.current;
    if (!root || !far || !mid || !mist || !near) return undefined;

    let disposed = false;

    const markReady = () => {
      if (!disposed) root.classList.add('is-ready');
    };

    const probe = new Image();
    probe.decoding = 'async';
    probe.src = ASSET_SRC;
    if (probe.complete && probe.naturalWidth > 0) {
      markReady();
    } else {
      probe.onload = markReady;
      probe.onerror = markReady;
    }

    const scroller = root.closest('.lp') || window;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointer = window.matchMedia('(pointer: fine)');

    let targetS = 0;
    let curS = 0;
    let targetPx = 0;
    let curPx = 0;
    let targetPy = 0;
    let curPy = 0;
    let rafId = 0;
    let lastTs = 0;

    const readScroll = () => {
      let top = 0;
      let vh = 1;
      let max = 1;
      if (scroller === window) {
        top = window.scrollY || window.pageYOffset || 0;
        vh = Math.max(1, window.innerHeight);
        max = Math.max(1, document.documentElement.scrollHeight - vh);
      } else {
        top = scroller.scrollTop || 0;
        vh = Math.max(1, scroller.clientHeight);
        max = Math.max(1, scroller.scrollHeight - vh);
      }
      const p = Math.min(1, Math.max(0, top / max));
      const early = Math.tanh((top / vh) * 0.65);
      targetS = Math.min(1, Math.max(0, early * 0.45 + p * 0.55));
    };

    const applyStatic = () => {
      far.style.transform = 'translate3d(0%, 0%, 0) scale(1.02)';
      mid.style.transform = 'translate3d(0%, 0%, 0) scale(1.04)';
      mist.style.transform = 'translate3d(0%, 0%, 0) scale(1.04)';
      near.style.transform = 'translate3d(0%, 0%, 0) scale(1.06)';
    };

    const applyTransforms = (s, px, py) => {
      const farX = (px * -0.9 - s * 1.1).toFixed(3);
      const farY = (py * -0.55 - s * 2.5).toFixed(3);
      const farScale = (1.02 + s * 0.018).toFixed(4);
      far.style.transform = `translate3d(${farX}%, ${farY}%, 0) scale(${farScale})`;

      const midX = (px * -1.6 - s * 2.1).toFixed(3);
      const midY = (py * -0.95 - s * 5.6).toFixed(3);
      const midScale = (1.038 + s * 0.042).toFixed(4);
      mid.style.transform = `translate3d(${midX}%, ${midY}%, 0) scale(${midScale})`;

      const mistX = (px * -1.9 + s * 3.1).toFixed(3);
      const mistY = (py * -0.75 - s * 4.4).toFixed(3);
      const mistScale = (1.05 + s * 0.03).toFixed(4);
      mist.style.transform = `translate3d(${mistX}%, ${mistY}%, 0) scale(${mistScale})`;

      const nearX = (px * -2.6 - s * 3.2).toFixed(3);
      const nearY = (py * -1.35 - s * 9.6).toFixed(3);
      const nearScale = (1.06 + s * 0.085).toFixed(4);
      near.style.transform = `translate3d(${nearX}%, ${nearY}%, 0) scale(${nearScale})`;
    };

    const tick = (ts) => {
      rafId = 0;
      if (disposed || reduceMotion.matches) return;

      const dt = lastTs ? Math.min(0.064, (ts - lastTs) / 1000) : 1 / 60;
      lastTs = ts;
      const alpha = 1 - Math.exp(-dt * 8.5);

      curS += (targetS - curS) * alpha;
      curPx += (targetPx - curPx) * alpha;
      curPy += (targetPy - curPy) * alpha;

      const settled =
        Math.abs(targetS - curS) < 0.0004 &&
        Math.abs(targetPx - curPx) < 0.0006 &&
        Math.abs(targetPy - curPy) < 0.0006;

      if (settled) {
        curS = targetS;
        curPx = targetPx;
        curPy = targetPy;
        lastTs = 0;
      }

      applyTransforms(curS, curPx, curPy);

      if (!settled) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const schedule = () => {
      if (disposed || reduceMotion.matches || rafId) return;
      rafId = window.requestAnimationFrame(tick);
    };

    const onScroll = () => {
      if (reduceMotion.matches) return;
      readScroll();
      schedule();
    };

    const onPointerMove = (e) => {
      if (reduceMotion.matches || !finePointer.matches) return;
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      targetPx = Math.min(0.5, Math.max(-0.5, e.clientX / vw - 0.5));
      targetPy = Math.min(0.5, Math.max(-0.5, e.clientY / vh - 0.5));
      schedule();
    };

    const onMotionChange = () => {
      if (reduceMotion.matches) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        lastTs = 0;
        applyStatic();
      } else {
        readScroll();
        curS = targetS;
        applyTransforms(curS, curPx, curPy);
      }
    };

    if (reduceMotion.matches) {
      applyStatic();
    } else {
      readScroll();
      curS = targetS;
      applyTransforms(curS, curPx, curPy);
    }

    scroller.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    reduceMotion.addEventListener('change', onMotionChange);

    return () => {
      disposed = true;
      probe.onload = null;
      probe.onerror = null;
      if (rafId) window.cancelAnimationFrame(rafId);
      scroller.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('pointermove', onPointerMove);
      reduceMotion.removeEventListener('change', onMotionChange);
    };
  }, []);

  return (
    <div ref={rootRef} className="lp-forest" aria-hidden="true">
      <div ref={farRef} className="lp-forest__plane lp-forest__far" />
      <div ref={midRef} className="lp-forest__plane lp-forest__mid" />
      <div ref={mistRef} className="lp-forest__mist" />
      <div ref={nearRef} className="lp-forest__plane lp-forest__near" />
      <div className="lp-forest__scrim" />
    </div>
  );
}
