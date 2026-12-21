'use client';

import { useEffect, useRef } from 'react';

/**
 * Ultralekka (1 warstwa GPU `translate3d`, zero podświetlenia, zero `mousemove`, 0% CPU w bezruchu)
 * scena fasetowanego tła ze ściśle monotonicznym hamowaniem (pierwszego rzędu, bez sprężyny):
 * - ZERO odbicia / cofania w drugim kierunku (matematycznie wykluczony overshoot: 0 < alpha < 1).
 * - tło zawsze płynie zgodnie z kierunkiem przewijania strony i po zatrzymaniu wyłącznie
 *   jednokierunkowo, płynnie hamuje do celu, po czym zatrzymuje pętlę rAF.
 * - clamp `scrollY` do `[0, maxScroll]` blokuje odbicie na krawędziach (overscroll macOS).
 */
export default function ParallaxStage() {
  const facetsRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const reducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const PARALLAX_FACTOR = 0.22;
    const TILE_H = 144; // okresowość pionowa faset SVG (brak szwu przy przewijaniu)
    const BRAKE_RATE = 6.8; // ściśle monotoniczne wygaszanie prędkości (zero sprężyny/odbicia)

    function getClampedTargetY() {
      const doc = document.documentElement;
      const maxScroll = Math.max(0, (doc ? doc.scrollHeight : 0) - window.innerHeight);
      const clampedScroll = Math.max(0, Math.min(maxScroll, window.scrollY || 0));
      return -clampedScroll * PARALLAX_FACTOR;
    }

    let rafId = null;
    let lastTs = 0;
    let targetY = getClampedTargetY();
    let currentY = targetY;

    function applyTransform() {
      if (!facetsRef.current) return;
      let wrapped = currentY % TILE_H;
      if (wrapped > 0) wrapped -= TILE_H;
      if (Object.is(wrapped, -0)) wrapped = 0;
      facetsRef.current.style.transform = `translate3d(0, ${wrapped.toFixed(2)}px, 0)`;
    }

    function step(now) {
      if (document.hidden) {
        rafId = null;
        lastTs = 0;
        return;
      }

      const dt = lastTs ? Math.min(0.04, Math.max(0.004, (now - lastTs) / 1000)) : 0.016;
      lastTs = now;

      const diff = targetY - currentY;
      if (reducedMotion || Math.abs(diff) <= 0.08) {
        currentY = targetY;
        applyTransform();
        rafId = null;
        lastTs = 0;
        return;
      }

      // Ściśle jednokierunkowe hamowanie wykładnicze: alpha ∈ (0, 1) => brak jakiegokolwiek odbicia
      const alpha = 1 - Math.exp(-BRAKE_RATE * dt);
      currentY += diff * alpha;
      applyTransform();
      rafId = requestAnimationFrame(step);
    }

    function onScroll() {
      if (document.hidden) return;
      const nextTarget = getClampedTargetY();
      if (Math.abs(nextTarget - targetY) < 0.05) return;
      targetY = nextTarget;

      if (reducedMotion) {
        currentY = targetY;
        applyTransform();
        return;
      }

      if (!rafId) {
        lastTs = 0;
        rafId = requestAnimationFrame(step);
      }
    }

    function onVisibility() {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
        lastTs = 0;
      }
    }

    applyTransform();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <div className="parallax-stage" aria-hidden="true">
      <div ref={facetsRef} className="parallax-layer-facets" />
    </div>
  );
}
