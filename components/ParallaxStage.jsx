'use client';

import { useEffect, useRef } from 'react';

/**
 * Czarna scena tła z wyraźnym architektonicznym deseniem fasetowym (izometryczne romby i reliefy),
 * dynamiczną grą kierunkowego światła na krawędziach deseniu oraz wielowarstwową paralaksą podczas scrollu.
 *
 * Zoptymalizowana pod mobilne GPU, CPU i baterię:
 * - wstrzymuje rysowanie przy ukrytej karcie (document.visibilitychange),
 * - na telefonach (coarse pointer / <= 768px / prefers-reduced-motion) obniża DPR do 1.0,
 *   zwiększa rozmiar kafelka (-50% ścieżek GPU), wyłącza zbędny mousemove i ogranicza odświeżanie do ~30 FPS,
 * - zwalnia bufor pamięci płótna przy odmontowaniu.
 */
export default function ParallaxStage() {
  const canvasRef = useRef(null);
  const lightRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const coarsePointer =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(pointer: coarse)').matches;

    let rafId = null;
    let isMobileGpu = coarsePointer || window.innerWidth <= 768 || reducedMotion;
    let scrollY = window.scrollY || 0;
    let targetScrollY = scrollY;
    let mouseX = 0.52;
    let mouseY = 0.34;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let lastDrawTs = 0;

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      isMobileGpu = coarsePointer || width <= 768 || reducedMotion;
      // Na mobile DPR=1.0 daje 4-9x mniejsze zużycie fill-rate GPU i pamięci RAM przy nadal idealnym deseniu tła
      const dpr = isMobileGpu ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    }

    function draw() {
      if (document.hidden) return;
      ctx.fillStyle = '#020305';
      ctx.fillRect(0, 0, width, height);

      const l1x = width * (0.18 + (mouseX - 0.5) * 0.14);
      const l1y = height * 0.22 - ((scrollY * 0.28) % (height * 1.4)) + height * 0.18;
      const l2x = width * (0.82 - (mouseX - 0.5) * 0.12);
      const l2y = height * 0.48 - ((scrollY * 0.36) % (height * 1.4)) + height * 0.28;
      const l3x = width * (0.48 + (mouseX - 0.5) * 0.18);
      const l3y = height * 0.78 - ((scrollY * 0.22) % (height * 1.4)) + height * 0.15;

      const beams = isMobileGpu
        ? [
            { x: l1x, y: l1y, r: Math.max(width, height) * 0.44, c: 'rgba(37, 99, 235, 0.15)' },
            { x: l2x, y: l2y, r: Math.max(width, height) * 0.40, c: 'rgba(16, 185, 129, 0.13)' }
          ]
        : [
            { x: l1x, y: l1y, r: Math.max(width, height) * 0.48, c: 'rgba(37, 99, 235, 0.18)' },
            { x: l2x, y: l2y, r: Math.max(width, height) * 0.45, c: 'rgba(16, 185, 129, 0.16)' },
            { x: l3x, y: l3y, r: Math.max(width, height) * 0.42, c: 'rgba(139, 92, 246, 0.13)' }
          ];
      for (const b of beams) {
        const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
        g.addColorStop(0, b.c);
        g.addColorStop(0.55, 'rgba(10, 15, 28, 0.04)');
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, width, height);
      }

      // WARSTWA 1 PARALAKSY (pomijana w trybie oszczędnym mobile, aby zredukować liczbę wywołań stroke)
      if (!isMobileGpu) {
        const stepFar = 96;
        const offFar = (scrollY * 0.22) % stepFar;
        ctx.save();
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = -height; x < width + height; x += stepFar) {
          ctx.moveTo(x, -offFar);
          ctx.lineTo(x + height, height - offFar);
        }
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.075)';
        ctx.stroke();

        ctx.beginPath();
        for (let x = -height; x < width + height; x += stepFar) {
          ctx.moveTo(x + height, -offFar);
          ctx.lineTo(x, height - offFar);
        }
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
        ctx.stroke();
        ctx.restore();
      }

      // WARSTWA 2 PARALAKSY: FASETOWANY DESEŃ 3D Z GRĄ ŚWIATŁA
      const tileW = isMobileGpu ? 112 : 84;
      const tileH = isMobileGpu ? 96 : 72;
      const offY = (scrollY * (isMobileGpu ? 0.34 : 0.46)) % (tileH * 2);
      const cols = Math.ceil(width / tileW) + 2;
      const rows = Math.ceil(height / tileH) + 3;

      for (let row = -1; row < rows; row++) {
        const yCenter = row * tileH - offY;
        const xShift = row & 1 ? tileW / 2 : 0;

        for (let col = -1; col < cols; col++) {
          const xCenter = col * tileW + xShift;
          const d1 = Math.hypot(xCenter - l1x, yCenter - l1y);
          const d2 = Math.hypot(xCenter - l2x, yCenter - l2y);
          const d3 = isMobileGpu ? 9999 : Math.hypot(xCenter - l3x, yCenter - l3y);

          const glowBlue = Math.max(0, 1 - d1 / 460);
          const glowEmerald = Math.max(0, 1 - d2 / 460);
          const glowPurple = isMobileGpu ? 0 : Math.max(0, 1 - d3 / 420);
          const lightBoost = Math.min(1, glowBlue * 0.9 + glowEmerald * 0.9 + glowPurple * 0.7);

          const rx = tileW * 0.44;
          const ry = tileH * 0.42;

          ctx.beginPath();
          ctx.moveTo(xCenter, yCenter - ry);
          ctx.lineTo(xCenter + rx, yCenter);
          ctx.lineTo(xCenter, yCenter + ry * 0.15);
          ctx.lineTo(xCenter - rx, yCenter);
          ctx.closePath();

          const topAlpha = 0.042 + lightBoost * 0.135;
          const rCol = Math.round(52 + glowPurple * 95 + glowBlue * 45);
          const gCol = Math.round(68 + glowEmerald * 155 + glowBlue * 85);
          const bCol = Math.round(98 + glowBlue * 155 + glowEmerald * 90 + glowPurple * 110);
          ctx.fillStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${topAlpha.toFixed(3)})`;
          ctx.fill();

          if (!isMobileGpu) {
            ctx.beginPath();
            ctx.moveTo(xCenter + rx, yCenter);
            ctx.lineTo(xCenter, yCenter + ry);
            ctx.lineTo(xCenter, yCenter + ry * 0.15);
            ctx.closePath();
            ctx.fillStyle = `rgba(0, 0, 0, ${(0.34 - lightBoost * 0.1).toFixed(3)})`;
            ctx.fill();
          }

          ctx.beginPath();
          ctx.moveTo(xCenter, yCenter - ry);
          ctx.lineTo(xCenter + rx, yCenter);
          ctx.lineTo(xCenter, yCenter + ry);
          ctx.lineTo(xCenter - rx, yCenter);
          ctx.closePath();

          const strokeAlpha = 0.12 + lightBoost * 0.32;
          ctx.strokeStyle = `rgba(${Math.min(255, rCol + 60)}, ${Math.min(255, gCol + 60)}, ${Math.min(255, bCol + 55)}, ${strokeAlpha.toFixed(3)})`;
          ctx.lineWidth = lightBoost > 0.35 ? 1.2 : 0.85;
          ctx.stroke();

          if (!isMobileGpu && lightBoost > 0.42) {
            ctx.beginPath();
            ctx.arc(xCenter, yCenter - ry, 1.5 + lightBoost * 1.4, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(226, 242, 255, ${(lightBoost * 0.65).toFixed(3)})`;
            ctx.fill();
          }
        }
      }

      if (!isMobileGpu) {
        const beamOffset = -((scrollY * 0.32) % (height * 1.6));
        const sheen = ctx.createLinearGradient(0, beamOffset, width, beamOffset + height * 0.85);
        sheen.addColorStop(0, 'rgba(0, 0, 0, 0)');
        sheen.addColorStop(0.45, 'rgba(96, 165, 250, 0.055)');
        sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.05)');
        sheen.addColorStop(0.56, 'rgba(52, 211, 153, 0.055)');
        sheen.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = sheen;
        ctx.fillRect(0, 0, width, height);
      }

      if (lightRef.current) {
        const ty = -(scrollY * (isMobileGpu ? 0.1 : 0.16));
        const tx = isMobileGpu ? 0 : (mouseX - 0.5) * -28;
        lightRef.current.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
      }
    }

    function tick(now) {
      if (document.hidden) {
        rafId = null;
        return;
      }
      const minInterval = isMobileGpu ? 34 : 18;
      if (now - lastDrawTs < minInterval) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      lastDrawTs = now;
      const diff = targetScrollY - scrollY;
      if (Math.abs(diff) > 0.8) {
        scrollY += diff * (isMobileGpu ? 0.32 : 0.2);
        draw();
        rafId = requestAnimationFrame(tick);
      } else {
        scrollY = targetScrollY;
        draw();
        rafId = null;
      }
    }

    function onScroll() {
      if (document.hidden) return;
      targetScrollY = window.scrollY || 0;
      if (!rafId) rafId = requestAnimationFrame(tick);
    }

    let lastMouseTs = 0;
    function onMouseMove(e) {
      if (isMobileGpu || document.hidden) return;
      const now = performance.now();
      if (now - lastMouseTs < 34) return;
      lastMouseTs = now;

      mouseX = e.clientX / Math.max(1, window.innerWidth);
      mouseY = e.clientY / Math.max(1, window.innerHeight);

      const targetSlab = e.target?.closest?.('.glass-slab');
      if (targetSlab) {
        const rect = targetSlab.getBoundingClientRect();
        const px = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
        const py = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
        targetSlab.style.setProperty('--mx', `${px.toFixed(1)}%`);
        targetSlab.style.setProperty('--my', `${py.toFixed(1)}%`);
      }

      if (!rafId) rafId = requestAnimationFrame(tick);
    }

    function onVisibility() {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      } else if (!document.hidden) {
        draw();
      }
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    if (!coarsePointer) {
      window.addEventListener('mousemove', onMouseMove, { passive: true });
    }
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('visibilitychange', onVisibility);
      // Zwolnienie pamięci bufora GPU przy odmontowaniu
      canvas.width = 0;
      canvas.height = 0;
    };
  }, []);

  return (
    <div className="parallax-stage" aria-hidden="true">
      <canvas ref={canvasRef} className="parallax-canvas" />
      <div ref={lightRef} className="parallax-light-layer" />
      <div className="parallax-vignette" />
    </div>
  );
}
