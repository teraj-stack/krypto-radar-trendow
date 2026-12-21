'use client';

import { useEffect, useRef } from 'react';

/**
 * Czarna scena tła z wyraźnym architektonicznym deseniem fasetowym (izometryczne romby i reliefy),
 * dynamiczną grą kierunkowego światła na krawędziach deseniu oraz wielowarstwową paralaksą podczas scrollu.
 */
export default function ParallaxStage() {
  const canvasRef = useRef(null);
  const lightRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let rafId = null;
    let scrollY = window.scrollY || 0;
    let targetScrollY = scrollY;
    let mouseX = 0.52;
    let mouseY = 0.34;
    let width = window.innerWidth;
    let height = window.innerHeight;

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    }

    function draw() {
      // Czysta głęboka czerń bazowa
      ctx.fillStyle = '#020305';
      ctx.fillRect(0, 0, width, height);

      // 3 ruchome źródła gry światła reagujące na scroll (paralaksa) i kursor
      const l1x = width * (0.18 + (mouseX - 0.5) * 0.14);
      const l1y = height * 0.22 - ((scrollY * 0.28) % (height * 1.4)) + height * 0.18;
      const l2x = width * (0.82 - (mouseX - 0.5) * 0.12);
      const l2y = height * 0.48 - ((scrollY * 0.36) % (height * 1.4)) + height * 0.28;
      const l3x = width * (0.48 + (mouseX - 0.5) * 0.18);
      const l3y = height * 0.78 - ((scrollY * 0.22) % (height * 1.4)) + height * 0.15;

      // Subtelne promienie świetlne rozlane po czarnym tle
      const beams = [
        { x: l1x, y: l1y, r: Math.max(width, height) * 0.48, c: 'rgba(37, 99, 235, 0.18)' },
        { x: l2x, y: l2y, r: Math.max(width, height) * 0.45, c: 'rgba(16, 185, 129, 0.16)' },
        { x: l3x, y: l3y, r: Math.max(width, height) * 0.42, c: 'rgba(139, 92, 246, 0.13)' }
      ];
      for (const b of beams) {
        const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
        g.addColorStop(0, b.c);
        g.addColorStop(0.55, 'rgba(10, 15, 28, 0.05)');
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, width, height);
      }

      // WARSTWA 1 PARALAKSY (0.22x): daleki geometryczny deseń ukośnych pasów reliefowych
      const stepFar = 96;
      const offFar = (scrollY * 0.22) % stepFar;
      ctx.save();
      ctx.lineWidth = 1;
      for (let x = -height; x < width + height; x += stepFar) {
        ctx.beginPath();
        ctx.moveTo(x, -offFar);
        ctx.lineTo(x + height, height - offFar);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(x + height, -offFar);
        ctx.lineTo(x, height - offFar);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.065)';
        ctx.stroke();
      }
      ctx.restore();

      // WARSTWA 2 PARALAKSY (0.46x): WYRAŹNY FASETOWANY DESEŃ 3D (SZEŚCIOKĄTY / IZOMETRYCZNE BRYŁY) Z GRĄ ŚWIATŁA
      const tileW = 84;
      const tileH = 72;
      const offY = (scrollY * 0.46) % (tileH * 2);
      const cols = Math.ceil(width / tileW) + 3;
      const rows = Math.ceil(height / tileH) + 4;

      for (let row = -2; row < rows; row++) {
        const yCenter = row * tileH - offY;
        const xShift = (row & 1) ? tileW / 2 : 0;

        for (let col = -1; col < cols; col++) {
          const xCenter = col * tileW + xShift;

          // Oblicz odległość każdej fasety od źródeł światła — żywa gra światła na deseniu!
          const d1 = Math.hypot(xCenter - l1x, yCenter - l1y);
          const d2 = Math.hypot(xCenter - l2x, yCenter - l2y);
          const d3 = Math.hypot(xCenter - l3x, yCenter - l3y);

          const glowBlue = Math.max(0, 1 - d1 / 460);
          const glowEmerald = Math.max(0, 1 - d2 / 460);
          const glowPurple = Math.max(0, 1 - d3 / 420);
          const lightBoost = Math.min(1, glowBlue * 0.9 + glowEmerald * 0.9 + glowPurple * 0.7);

          const rx = tileW * 0.44;
          const ry = tileH * 0.42;

          // Górna fasetka (odbijająca światło — lekko rozjaśniona)
          ctx.beginPath();
          ctx.moveTo(xCenter, yCenter - ry);
          ctx.lineTo(xCenter + rx, yCenter);
          ctx.lineTo(xCenter, yCenter + ry * 0.15);
          ctx.lineTo(xCenter - rx, yCenter);
          ctx.closePath();

          const topAlpha = 0.045 + lightBoost * 0.14;
          const rCol = Math.round(52 + glowPurple * 95 + glowBlue * 45);
          const gCol = Math.round(68 + glowEmerald * 155 + glowBlue * 85);
          const bCol = Math.round(98 + glowBlue * 155 + glowEmerald * 90 + glowPurple * 110);
          ctx.fillStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${topAlpha.toFixed(3)})`;
          ctx.fill();

          // Prawa dolna fasetka (w cieniu — tworzy wypukły relief 3D na czarnym tle)
          ctx.beginPath();
          ctx.moveTo(xCenter + rx, yCenter);
          ctx.lineTo(xCenter, yCenter + ry);
          ctx.lineTo(xCenter, yCenter + ry * 0.15);
          ctx.closePath();
          ctx.fillStyle = `rgba(0, 0, 0, ${(0.34 - lightBoost * 0.1).toFixed(3)})`;
          ctx.fill();

          // Wyraźny obrys świetlny rombu/kryształu deseniu
          ctx.beginPath();
          ctx.moveTo(xCenter, yCenter - ry);
          ctx.lineTo(xCenter + rx, yCenter);
          ctx.lineTo(xCenter, yCenter + ry);
          ctx.lineTo(xCenter - rx, yCenter);
          ctx.closePath();

          const strokeAlpha = 0.13 + lightBoost * 0.34;
          ctx.strokeStyle = `rgba(${Math.min(255, rCol + 60)}, ${Math.min(255, gCol + 60)}, ${Math.min(255, bCol + 55)}, ${strokeAlpha.toFixed(3)})`;
          ctx.lineWidth = lightBoost > 0.35 ? 1.25 : 0.9;
          ctx.stroke();

          // Mikro-iskra światła w wierzchołku oświetlonych faset
          if (lightBoost > 0.42) {
            ctx.beginPath();
            ctx.arc(xCenter, yCenter - ry, 1.5 + lightBoost * 1.4, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(226, 242, 255, ${(lightBoost * 0.65).toFixed(3)})`;
            ctx.fill();
          }
        }
      }

      // Ukośna smuga światła (volumetric sheen) wędrująca przy scrollowaniu
      const beamOffset = -((scrollY * 0.32) % (height * 1.6));
      const sheen = ctx.createLinearGradient(0, beamOffset, width, beamOffset + height * 0.85);
      sheen.addColorStop(0, 'rgba(0, 0, 0, 0)');
      sheen.addColorStop(0.45, 'rgba(96, 165, 250, 0.055)');
      sheen.addColorStop(0.50, 'rgba(255, 255, 255, 0.05)');
      sheen.addColorStop(0.56, 'rgba(52, 211, 153, 0.055)');
      sheen.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, width, height);

      // Przesuń warstwę CSS reflektorów z inną prędkością paralaksy
      if (lightRef.current) {
        const ty = -(scrollY * 0.16);
        const tx = (mouseX - 0.5) * -28;
        lightRef.current.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
      }
    }

    function tick() {
      const diff = targetScrollY - scrollY;
      if (Math.abs(diff) > 0.4) {
        scrollY += diff * 0.18;
        draw();
        rafId = requestAnimationFrame(tick);
      } else {
        scrollY = targetScrollY;
        draw();
        rafId = null;
      }
    }

    function onScroll() {
      targetScrollY = window.scrollY || 0;
      if (!rafId) rafId = requestAnimationFrame(tick);
    }

    function onMouseMove(e) {
      mouseX = e.clientX / Math.max(1, window.innerWidth);
      mouseY = e.clientY / Math.max(1, window.innerHeight);

      // Aktualizuj refleks światła na aktywnych taflach szkła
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

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('mousemove', onMouseMove, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('mousemove', onMouseMove);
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
