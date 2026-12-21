'use client';

import { useEffect, useRef } from 'react';

/**
 * Sprzętowa (100% GPU `translate3d`, 0 przerysowań Canvas podczas scrollu!) czarna scena tła
 * z wyraźnym architektonicznym deseniem fasetowym 3D, grą światła i naturalną
 * **paraboliczną kinematyką przyspieszenia i spowolnienia** względem przesuwanych tafli i wykresów.
 *
 * Fizyka paraboliczna (jerk-limited acceleration):
 * - Przyspieszenie a(t) narasta i opada płynnie bez skoku początkowego, dzięki czemu wykres
 *   prędkości v(t) tworzy naturalną gładką parabolę (płynny rozruch -> szczyt prędkości -> miękkie wyhamowanie).
 * - W bezruchu oraz w ukrytej karcie pętla rAF zatrzymuje się całkowicie (0% CPU i 0% GPU).
 */
export default function ParallaxStage() {
  const farRef = useRef(null);
  const facetsRef = useRef(null);
  const lightRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const reducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = null;
    let lastTs = 0;

    // Stan kinematyki parabolicznej tła względem scrollu (pozycja, prędkość v, przyspieszenie a)
    let targetY = window.scrollY || 0;
    let posY = targetY;
    let velY = 0;
    let accY = 0;

    // Delikatny offset gry światła od kursora (bez wywołań layout/getBoundingClientRect!)
    let targetMouseX = 0;
    let mouseX = 0;

    const FACET_TILE_H = 144; // idealna okresowość pionowa wzoru SVG 3D (zero skoków)
    const FAR_TILE_H = 192;

    function applyGpuTransforms() {
      const yFar = -((posY * 0.18) % FAR_TILE_H);
      const yFacets = -((posY * 0.42) % FACET_TILE_H);
      const yLight = -((posY * 0.26) % 420);
      const xLight = mouseX * -26;

      if (farRef.current) {
        farRef.current.style.transform = `translate3d(0, ${yFar.toFixed(2)}px, 0)`;
      }
      if (facetsRef.current) {
        facetsRef.current.style.transform = `translate3d(0, ${yFacets.toFixed(2)}px, 0)`;
      }
      if (lightRef.current) {
        lightRef.current.style.transform = `translate3d(${xLight.toFixed(1)}px, ${yLight.toFixed(2)}px, 0)`;
      }
    }

    function step(now) {
      if (document.hidden) {
        rafId = null;
        return;
      }

      const dt = lastTs ? Math.min(0.04, Math.max(0.004, (now - lastTs) / 1000)) : 0.016;
      lastTs = now;

      const err = targetY - posY;

      if (reducedMotion) {
        posY = targetY;
        velY = 0;
        accY = 0;
        mouseX = targetMouseX;
        applyGpuTransforms();
        rafId = null;
        return;
      }

      // Krytycznie tłumiony integrator z ograniczeniem zrywu (jerk-limited):
      // tworzy symetryczny paraboliczny profil prędkości v(t) — płynne przyspieszenie przy starcie
      // oraz naturalne, miękkie wyhamowanie bez szarpnięć po zatrzymaniu przesuwanych tafli.
      const stiffness = 26;   // naturalny poślizg tła względem okien danych
      const damping = 10.6;   // gładkie paraboliczne wygaszanie bez oscylacji
      const maxAccel = 4800;  // ograniczenie szczytowego przyspieszenia (px/s²)
      const maxJerk = 24000;  // płynne narastanie i opadanie przyspieszenia -> parabola prędkości

      let desiredAcc = stiffness * err - damping * velY;
      if (desiredAcc > maxAccel) desiredAcc = maxAccel;
      else if (desiredAcc < -maxAccel) desiredAcc = -maxAccel;

      const dAcc = desiredAcc - accY;
      const maxDAcc = maxJerk * dt;
      if (dAcc > maxDAcc) accY += maxDAcc;
      else if (dAcc < -maxDAcc) accY -= maxDAcc;
      else accY = desiredAcc;

      velY += accY * dt;
      posY += velY * dt;

      // Miękkie wygładzanie poziomego światła
      mouseX += (targetMouseX - mouseX) * Math.min(1, dt * 6);

      applyGpuTransforms();

      const settled =
        Math.abs(err) < 0.25 &&
        Math.abs(velY) < 0.8 &&
        Math.abs(accY) < 4 &&
        Math.abs(targetMouseX - mouseX) < 0.004;

      if (settled) {
        posY = targetY;
        velY = 0;
        accY = 0;
        mouseX = targetMouseX;
        applyGpuTransforms();
        rafId = null;
        lastTs = 0;
      } else {
        rafId = requestAnimationFrame(step);
      }
    }

    function wake() {
      if (document.hidden || rafId) return;
      lastTs = 0;
      rafId = requestAnimationFrame(step);
    }

    function onScroll() {
      targetY = window.scrollY || 0;
      wake();
    }

    const isTouch =
      window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

    function onMouseMove(e) {
      if (isTouch || document.hidden) return;
      targetMouseX = e.clientX / Math.max(1, window.innerWidth) - 0.5;
      wake();
    }

    function onVisibility() {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
        lastTs = 0;
      } else if (!document.hidden) {
        targetY = window.scrollY || 0;
        applyGpuTransforms();
      }
    }

    applyGpuTransforms();
    window.addEventListener('scroll', onScroll, { passive: true });
    if (!isTouch) {
      window.addEventListener('mousemove', onMouseMove, { passive: true });
    }
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <div className="parallax-stage" aria-hidden="true">
      <div ref={farRef} className="parallax-layer-far" />
      <div ref={facetsRef} className="parallax-layer-facets" />
      <div ref={lightRef} className="parallax-light-layer" />
      <div className="parallax-vignette" />
    </div>
  );
}
