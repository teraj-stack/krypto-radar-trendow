'use client';

import { useEffect, useRef } from 'react';

/**
 * Ultralekka (1 warstwa GPU `translate3d`, zero podświetlenia tła, zero `mousemove`, 0% CPU w bezruchu)
 * scena fasetowanego tła z płynnym, **jednostajnie zwalniającym ruchem wyłącznie w jednym kierunku**:
 * - brak cofania, brak sprężynowania w dwie strony, brak obciążających warstw blasku/winiety.
 * - po każdym przewinięciu tło płynnie hamuje do pełnego zatrzymania i wyłącza pętlę rAF.
 */
export default function ParallaxStage() {
  const facetsRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const reducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = null;
    let lastTs = 0;
    let lastScrollY = window.scrollY || 0;

    // Ruch wyłącznie w jednym kierunku (drift >= 0, vel >= 0 — zero cofania!)
    let drift = 0;
    let vel = 0;

    const TILE_H = 144; // idealna okresowość pionowa faset SVG (płynna pętla bez skoku)

    function applyTransform() {
      if (!facetsRef.current) return;
      const y = -(drift % TILE_H);
      facetsRef.current.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
    }

    function step(now) {
      if (document.hidden) {
        rafId = null;
        lastTs = 0;
        return;
      }

      const dt = lastTs ? Math.min(0.04, Math.max(0.004, (now - lastTs) / 1000)) : 0.016;
      lastTs = now;

      if (reducedMotion) {
        vel = 0;
        applyTransform();
        rafId = null;
        return;
      }

      // Jednostajne hamowanie wyłącznie w jednym kierunku (stałe opóźnienie -> paraboliczna droga hamowania, zero cofania)
      const decel = 380; // px/s² — gładkie, naturalne zwalnianie do zera
      const prevVel = vel;
      vel = Math.max(0, vel - decel * dt);
      // Dokładna całka trapezowa odcinka drogi hamowania (s = (v0 + v1)/2 * dt)
      drift += ((prevVel + vel) * 0.5) * dt;

      applyTransform();

      if (vel <= 0.5) {
        vel = 0;
        rafId = null;
        lastTs = 0;
      } else {
        rafId = requestAnimationFrame(step);
      }
    }

    function onScroll() {
      if (document.hidden) return;
      const curY = window.scrollY || 0;
      const delta = Math.abs(curY - lastScrollY);
      lastScrollY = curY;
      if (delta < 0.5) return;

      if (reducedMotion) {
        drift += delta * 0.22;
        applyTransform();
        return;
      }

      // Dodaj impuls wyłącznie dodatni (jeden kierunek) z łagodnym limitem prędkości
      vel = Math.min(260, vel + Math.min(90, delta * 1.15));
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
        vel = 0;
      }
    }

    applyTransform();
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <div className="parallax-stage" aria-hidden="true">
      <div ref={facetsRef} className="parallax-layer-facets" />
    </div>
  );
}
