/* Silnik trójwymiarowych wykresów 3D z cieniami, gradientami i grą światła — KryptoRadar PL */

export const PALETTE = {
  ink: '#F8FAFC',
  muted: '#94A3B8',
  grid: 'rgba(148, 163, 184, 0.14)',
  gridBright: 'rgba(148, 163, 184, 0.26)',
  up: '#34D399',
  upBright: '#A7F3D0',
  upDeep: '#047857',
  accent: '#60A5FA',
  accentBright: '#BFDBFE',
  accentDeep: '#1D4ED8',
  purple: '#A78BFA',
  purpleDeep: '#5B21B6',
  amber: '#FBBF24',
  amberBright: '#FDE68A',
  amberDeep: '#B45309',
  down: '#F87171',
  downBright: '#FECACA',
  downDeep: '#991B1B'
};

export function fmtPrice(v) {
  if (v == null || !Number.isFinite(v)) return '—';
  if (v >= 1000) return '$' + v.toLocaleString('pl-PL', { maximumFractionDigits: 0 });
  if (v >= 10) return '$' + v.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (v >= 0.1) return '$' + v.toLocaleString('pl-PL', { minimumFractionDigits: 3, maximumFractionDigits: 4 });
  return '$' + v.toFixed(6);
}

export function fmtUsdCompact(v) {
  if (!v) return '$0';
  if (v >= 1e12) return `$${(v / 1e12).toFixed(2)} bln`;
  if (v >= 1e9) return `$${(v / 1e9).toFixed(1)} mld`;
  if (v >= 1e6) return `$${(v / 1e6).toFixed(1)} mln`;
  return `$${v.toLocaleString('pl-PL', { maximumFractionDigits: 2 })}`;
}

function fmtDateLabel(ts, interval) {
  const d = new Date(ts);
  if (interval === '1d') {
    return d.toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit' });
  }
  return d.toLocaleString('pl-PL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

function isEnglishCanvas() {
  return typeof document !== 'undefined' && document.documentElement.getAttribute('data-kr-lang') === 'en';
}

const CANVAS_EXACT_PL_EN = {
  'Strefa 3D priorytetu: silny sygnał + wysoka amplituda': '3D Priority Zone: strong signal + high amplitude',
  'Indeks trendu, historii i wiadomości (0–100 pkt)': 'Trend, History & News Index (0–100 pts)',
  'Prognozowana amplituda w górę (%)': 'Projected Upward Amplitude (%)',
  '#1 (największa kap.)': '#1 (largest cap)',
  '#100 na liście kapitalizacji': '#100 on market-cap list',
  'Ostatnie 7 dni (zsynchronizowana oś ze wskaźnikami poniżej)': 'Last 7 days (X-axis synced with indicators below)',
  'Prognoza 3D': '3D Forecast',
  'Wsparcie': 'Support',
  'Opór': 'Resistance',
  'WYDARZENIE / FED FOMC': 'EVENT / FED FOMC',
  'Wyj. 44': 'Exit 44',
  '+pęd': '+mom',
  '−pęd': '−mom',
  'Brak ukończonych fal wzrostowych > +7% w tym oknie historii.': 'No completed upward waves > +7% in this historical window.',
  'Pobieranie zsynchronizowanych sesji S&P 500 vs Bitcoin (BTC)…': 'Fetching synchronized S&P 500 vs Bitcoin (BTC) sessions…',
  'Dziś': 'Today',
  '↗ Dyw. RSI ↑': '↗ RSI Div ↑',
  '↘ Dyw. RSI ↓': '↘ RSI Div ↓',
  '↗ Dyw. MACD ↑': '↗ MACD Div ↑',
  '↘ Dyw. MACD ↓': '↘ MACD Div ↓',
  'Przysp. ▲': 'Accel ▲',
  'Spowol. ▼': 'Decel ▼',
  '■ Przysp. wzrostu': '■ Up Accel',
  '■ Spowoln. wzrostu': '■ Up Decel',
  '■ Przysp. spadku': '■ Down Accel',
  '■ Spowoln. spadku': '■ Down Decel',
  '■ Hamowanie spadku': '■ Down Brake',
  'indeks newsów': 'news index',
  'Historia': 'History',
  'Trend': 'Trend',
  'Wolumen': 'Volume',
  'Wiadomości': 'News',
  'Pozytywne': 'Positive',
  'Neutralne': 'Neutral',
  'Ostrzeżenia': 'Warnings'
};

function translateCanvasText(raw) {
  if (!isEnglishCanvas() || raw == null) return raw;
  const s = String(raw);
  if (CANVAS_EXACT_PL_EN[s]) return CANVAS_EXACT_PL_EN[s];
  return s
    .replace(/^Potencjał 3D do \+/i, '3D upside to +')
    .replace(/^Próg minimum: (\d+)% \(3 dni z rzędu odblokowują Top 8\)$/i, 'Min threshold: $1% (3 straight days unlock Top 8)')
    .replace(/^↘ Trend 7d: NEGATYWNY/i, '↘ 7d Trend: NEGATIVE')
    .replace(/^↗ Trend 7d: POZYTYWNY/i, '↗ 7d Trend: POSITIVE')
    .replace(/^→ Trend 7d: STABILNY/i, '→ 7d Trend: STABLE')
    .replace(/^Trend 7d: NEGATYWNY/i, '7d Trend: NEGATIVE')
    .replace(/^Trend 7d: POZYTYWNY/i, '7d Trend: POSITIVE')
    .replace(/^Średnia fala:/i, 'Avg wave:')
    .replace(/^Korelacja 30d/i, '30d Correlation')
    .replace(/^Cykl (\d+)$/i, 'Cycle $1')
    .replace(/^(\d+) akt\.$/i, '$1 assets')
    .replace(/^(\d+) pkt$/i, '$1 pts')
    .replace(/^Popyt/i, 'Demand')
    .replace(/^Podaż/i, 'Supply')
    .replace(/^Wsparcie/i, 'Support')
    .replace(/^Opór/i, 'Resistance')
    .replace(/^Dyw\. /i, 'Div. ')
    .replace(/wspiera krypto/gi, 'supports crypto');
}

function setupHiDPI(canvas) {
  if (!canvas) return null;
  const rect = canvas.getBoundingClientRect();
  const width = Math.floor(rect.width);
  const height = Math.floor(rect.height);
  if (width < 24 || height < 24) return null;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx.__krLangWrapped) {
    const origFillText = ctx.fillText.bind(ctx);
    const origMeasureText = ctx.measureText.bind(ctx);
    ctx.fillText = (text, x, y, maxWidth) => {
      const t = translateCanvasText(text);
      return maxWidth !== undefined ? origFillText(t, x, y, maxWidth) : origFillText(t, x, y);
    };
    ctx.measureText = (text) => origMeasureText(translateCanvasText(text));
    ctx.__krLangWrapped = true;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  return { ctx, width, height };
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function shadeHex(hex, factor) {
  const { r, g, b } = hexToRgb(hex);
  const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
  return `rgb(${clamp(r * factor)}, ${clamp(g * factor)}, ${clamp(b * factor)})`;
}

function tintHex(hex, amount) {
  const { r, g, b } = hexToRgb(hex);
  const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
  return `rgb(${clamp(r + (255 - r) * amount)}, ${clamp(g + (255 - g) * amount)}, ${clamp(b + (255 - b) * amount)})`;
}

// Pomocnicza funkcja: rysuje realistyczną 3D kolumnę / prostopadłościan z frontem, górną ścianką w świetle i boczną ścianką w cieniu
function draw3DBox(ctx, x, y, w, h, dx, dy, baseHex, highlightBoost = 0.32) {
  const safeH = Math.max(2, h);

  // Rzutowany cień na scenę
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(x + w / 2 + dx * 0.5, y + safeH + 3, w * 0.65, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Prawa ścianka boczna (w głębszym cieniu)
  const sideGrad = ctx.createLinearGradient(x + w, y, x + w + dx, y + safeH);
  sideGrad.addColorStop(0, shadeHex(baseHex, 0.66));
  sideGrad.addColorStop(1, shadeHex(baseHex, 0.28));
  ctx.beginPath();
  ctx.moveTo(x + w, y);
  ctx.lineTo(x + w + dx, y - dy);
  ctx.lineTo(x + w + dx, y + safeH - dy);
  ctx.lineTo(x + w, y + safeH);
  ctx.closePath();
  ctx.fillStyle = sideGrad;
  ctx.fill();

  // Górna ścianka (faza odbijająca kierunkowe światło)
  const topGrad = ctx.createLinearGradient(x, y - dy, x + w + dx, y);
  topGrad.addColorStop(0, tintHex(baseHex, highlightBoost + 0.22));
  topGrad.addColorStop(1, tintHex(baseHex, highlightBoost * 0.5));
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + dx, y - dy);
  ctx.lineTo(x + w + dx, y - dy);
  ctx.lineTo(x + w, y);
  ctx.closePath();
  ctx.fillStyle = topGrad;
  ctx.fill();

  // Przednia ścianka z pionowym i skośnym gradientem gry światła
  const frontGrad = ctx.createLinearGradient(x, y, x + w, y + safeH);
  frontGrad.addColorStop(0, tintHex(baseHex, 0.18));
  frontGrad.addColorStop(0.45, baseHex);
  frontGrad.addColorStop(1, shadeHex(baseHex, 0.45));
  ctx.fillStyle = frontGrad;
  ctx.fillRect(x, y, w, safeH);

  // Jasna krawędź świetlna (specular edge)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(x, y + safeH);
  ctx.lineTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.stroke();
}

function signalColors3D(signalKey) {
  if (signalKey === 'strong_up' || signalKey === 'rebound') {
    return { main: '#10B981', light: '#A7F3D0', dark: '#064E3B', glow: 'rgba(16, 185, 129, 0.48)' };
  }
  if (signalKey === 'squeeze' || signalKey === 'momentum_up') {
    return { main: '#3B82F6', light: '#BFDBFE', dark: '#1E3A8A', glow: 'rgba(59, 130, 246, 0.48)' };
  }
  if (signalKey === 'risk') {
    return { main: '#EF4444', light: '#FECACA', dark: '#7F1D1D', glow: 'rgba(239, 68, 68, 0.45)' };
  }
  return { main: '#F59E0B', light: '#FDE68A', dark: '#78350F', glow: 'rgba(245, 158, 11, 0.42)' };
}

/* ==========================================================================
   1. MAPA OKAZJI 3D TOP 100 — TRÓJWYMIAROWE SFERY NAD SIATKĄ PERSPEKTYWICZNĄ
      (OBSŁUGUJE TRYB KOMPAKTOWY I PEŁNOEKRANOWY Z ZOOMEM I ODKOLIZYJNYMI ETYKIETAMI)
   ========================================================================== */
export function drawOpportunityScatter3D(canvas, tooltipEl, coins, selectedId, onSelect, options = {}) {
  const setup = setupHiDPI(canvas);
  if (!setup) return;
  const { ctx, width, height } = setup;
  const isFull = Boolean(options.fullscreen);
  const zoom = Number(options.zoom || 1);
  const focusZone = options.focusZone || 'all'; // 'all' | 'priority' | 'top20'
  const highlightQuery = (options.highlightQuery || '').trim().toLowerCase();

  const pad = isFull
    ? { top: 38, right: 44, bottom: 70, left: 74 }
    : { top: 28, right: 28, bottom: 58, left: 60 };
  const pw = width - pad.left - pad.right;
  const ph = height - pad.top - pad.bottom;

  let tradable = (coins || []).filter((c) => !c.isStableOrWrapped);
  if (focusZone === 'priority') {
    const prio = tradable.filter((c) => c.scores.composite >= 55);
    if (prio.length >= 4) tradable = prio;
  } else if (focusZone === 'top20') {
    tradable = tradable
      .slice()
      .sort(
        (a, b) =>
          b.scores.composite * 0.65 +
          b.prediction.expectedAmplitudeMid * 2.2 -
          (a.scores.composite * 0.65 + a.prediction.expectedAmplitudeMid * 2.2)
      )
      .slice(0, 20);
  }
  if (!tradable.length) return;

  const rawScores = tradable.map((c) => c.scores.composite);
  const rawAmps = tradable.map((c) => c.prediction.expectedAmplitudeMid);

  let minScore = focusZone === 'priority' ? 52 : 22;
  let maxScore = 95;
  let minAmp = 0;
  let maxAmp = Math.max(18, Math.ceil(Math.max(...rawAmps) / 5) * 5 + 3);

  // Przy powiększeniu (Zoom > 1) centrujemy okno na strefie górnego potencjału
  if (zoom > 1) {
    const scoreSpan = (maxScore - minScore) / zoom;
    const ampSpan = (maxAmp - minAmp) / zoom;
    minScore = Math.max(minScore, maxScore - scoreSpan);
    minAmp = Math.max(0, maxAmp - ampSpan);
  }

  const floorY = pad.top + ph;
  const xOf = (s) =>
    pad.left + ((Math.max(minScore, Math.min(maxScore, s)) - minScore) / Math.max(1, maxScore - minScore)) * pw;
  const yOf = (a) =>
    pad.top + ph - ((Math.max(minAmp, Math.min(maxAmp, a)) - minAmp) / Math.max(1, maxAmp - minAmp)) * ph;

  // 3D perspektywiczna podłoga u dołu wykresu (płaszczyzna cieni)
  const floorGrad = ctx.createLinearGradient(0, floorY - 12, 0, height - 18);
  floorGrad.addColorStop(0, 'rgba(30, 58, 138, 0.22)');
  floorGrad.addColorStop(1, 'rgba(2, 6, 16, 0.02)');
  ctx.beginPath();
  ctx.moveTo(pad.left, floorY);
  ctx.lineTo(pad.left + pw, floorY);
  ctx.lineTo(pad.left + pw + 22, floorY + 28);
  ctx.lineTo(pad.left - 22, floorY + 28);
  ctx.closePath();
  ctx.fillStyle = floorGrad;
  ctx.fill();

  // Siatka głębi 3D
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  ctx.font = isFull ? '500 12px "JetBrains Mono", monospace' : '500 11px "JetBrains Mono", monospace';
  ctx.fillStyle = PALETTE.muted;

  const xTicks = isFull ? 7 : 5;
  for (let i = 0; i <= xTicks; i++) {
    const s = minScore + ((maxScore - minScore) * i) / xTicks;
    const x = xOf(s);
    ctx.beginPath();
    ctx.moveTo(x, pad.top);
    ctx.lineTo(x, floorY);
    ctx.stroke();

    const perspX = x + ((x - (pad.left + pw / 2)) / Math.max(1, pw / 2)) * 18;
    ctx.beginPath();
    ctx.moveTo(x, floorY);
    ctx.lineTo(perspX, floorY + 26);
    ctx.strokeStyle = 'rgba(96, 165, 250, 0.16)';
    ctx.stroke();
    ctx.strokeStyle = PALETTE.grid;

    ctx.textAlign = 'center';
    ctx.fillText(`${Math.round(s)}`, x, floorY + 38);
  }

  const yTicks = isFull ? 6 : 4;
  for (let i = 0; i <= yTicks; i++) {
    const val = minAmp + ((maxAmp - minAmp) * i) / yTicks;
    const y = yOf(val);
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + pw, y);
    ctx.stroke();
    ctx.textAlign = 'right';
    ctx.fillText(`+${val.toFixed(0)}%`, pad.left - 12, y + 4);
  }

  // Podświetlona trójwymiarowa strefa priorytetowa
  const zoneX = xOf(Math.max(minScore, 60));
  const zoneY = yOf(Math.max(minAmp, maxAmp * 0.45));
  if (zoneY > pad.top && zoneX < pad.left + pw) {
    const zoneW = pad.left + pw - zoneX;
    const zoneH = zoneY - pad.top;
    const zGrad = ctx.createLinearGradient(zoneX, pad.top, zoneX + zoneW, zoneY);
    zGrad.addColorStop(0, 'rgba(16, 185, 129, 0.19)');
    zGrad.addColorStop(1, 'rgba(16, 185, 129, 0.04)');
    ctx.fillStyle = zGrad;
    ctx.fillRect(zoneX, pad.top, zoneW, zoneH);
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.44)';
    ctx.setLineDash([5, 4]);
    ctx.strokeRect(zoneX, pad.top, zoneW, zoneH);
    ctx.setLineDash([]);

    ctx.fillStyle = PALETTE.upBright;
    ctx.font = isFull ? '700 12px "Plus Jakarta Sans", sans-serif' : '700 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('Strefa 3D priorytetu: silny sygnał + wysoka amplituda', pad.left + pw - 10, pad.top + 18);
  }

  ctx.fillStyle = '#CBD5E1';
  ctx.font = isFull ? '600 12.5px "Plus Jakarta Sans", sans-serif' : '600 11.5px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Indeks trendu, historii i wiadomości (0–100 pkt)', pad.left + pw / 2, height - 10);

  ctx.save();
  ctx.translate(18, pad.top + ph / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('Prognozowana amplituda w górę (%)', 0, 0);
  ctx.restore();

  const maxCapLog = Math.log10(Math.max(...tradable.map((c) => c.marketCap || 1)));
  const minCapLog = Math.log10(Math.min(...tradable.map((c) => Math.max(1e7, c.marketCap || 1e7))));

  // Filtrowanie kul mieszczących się w aktualnym oknie powiększenia
  const visibleCoins = tradable.filter(
    (c) =>
      c.scores.composite >= minScore - 1 &&
      c.prediction.expectedAmplitudeMid >= minAmp - 1
  );

  const pts = visibleCoins.map((c) => {
    const capNorm =
      (Math.log10(Math.max(1e7, c.marketCap || 1e7)) - minCapLog) /
      Math.max(0.1, maxCapLog - minCapLog);
    const matchesSearch =
      highlightQuery &&
      (c.symbol.toLowerCase().includes(highlightQuery) || c.name.toLowerCase().includes(highlightQuery));
    return {
      coin: c,
      x: xOf(c.scores.composite),
      y: yOf(c.prediction.expectedAmplitudeMid),
      r: (isFull ? 8.5 : 7) + capNorm * (isFull ? 14 : 11),
      pal: signalColors3D(c.prediction.signalKey),
      power: c.scores.composite * 0.65 + c.prediction.expectedAmplitudeMid * 2.2,
      matchesSearch: Boolean(matchesSearch)
    };
  });

  // Delikatne deterministyczne rozsunięcie idealnie nakładających się kul w trybie pełnoekranowym
  if (isFull && pts.length > 1) {
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const dx = pts[j].x - pts[i].x;
          const dy = pts[j].y - pts[i].y;
          const dist = Math.hypot(dx, dy);
          const minSep = (pts[i].r + pts[j].r) * 0.72;
          if (dist < minSep) {
            const angle = dist > 0.01 ? Math.atan2(dy, dx) : (i * 2.39996) % (Math.PI * 2);
            const push = (minSep - dist) * 0.35;
            pts[i].x = Math.max(pad.left + 12, Math.min(pad.left + pw - 12, pts[i].x - Math.cos(angle) * push));
            pts[i].y = Math.max(pad.top + 14, Math.min(floorY - 12, pts[i].y - Math.sin(angle) * push));
            pts[j].x = Math.max(pad.left + 12, Math.min(pad.left + pw - 12, pts[j].x + Math.cos(angle) * push));
            pts[j].y = Math.max(pad.top + 14, Math.min(floorY - 12, pts[j].y + Math.sin(angle) * push));
          }
        }
      }
    }
  }

  pts.sort((a, b) => a.power - b.power);

  const pinCount = isFull ? 20 : 12;
  const topIds = new Set(pts.slice(-pinCount).map((p) => p.coin.id));
  for (const p of pts) {
    if (!topIds.has(p.coin.id) && p.coin.id !== selectedId && !p.matchesSearch) continue;
    const shadowY = floorY + 7 + (1 - (p.y - pad.top) / Math.max(1, ph)) * 8;
    const pinGrad = ctx.createLinearGradient(p.x, p.y, p.x, shadowY);
    pinGrad.addColorStop(0, p.pal.glow);
    pinGrad.addColorStop(1, 'rgba(148, 163, 184, 0.06)');
    ctx.strokeStyle = pinGrad;
    ctx.lineWidth = p.coin.id === selectedId || p.matchesSearch ? 1.8 : 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y + p.r);
    ctx.lineTo(p.x, shadowY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.62)';
    ctx.beginPath();
    ctx.ellipse(p.x, shadowY, p.r * 0.9, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const p of pts) {
    const isSel = p.coin.id === selectedId || p.matchesSearch;
    const dimmed = highlightQuery && !p.matchesSearch;
    ctx.save();
    if (dimmed) ctx.globalAlpha = 0.25;
    ctx.shadowColor = isSel ? '#FFFFFF' : p.pal.glow;
    ctx.shadowBlur = isSel ? 24 : 12;

    const grad = ctx.createRadialGradient(
      p.x - p.r * 0.34,
      p.y - p.r * 0.36,
      p.r * 0.1,
      p.x,
      p.y,
      p.r
    );
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.24, p.pal.light);
    grad.addColorStop(0.62, p.pal.main);
    grad.addColorStop(1, p.pal.dark);

    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();

    if (isSel) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + 4, 0, Math.PI * 2);
      ctx.strokeStyle = p.matchesSearch ? '#FBBF24' : '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.save();
    if (dimmed) ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.ellipse(p.x - p.r * 0.28, p.y - p.r * 0.32, p.r * 0.26, p.r * 0.15, -0.6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
    ctx.fill();
    ctx.restore();
  }

  // Odkolizyjne rozmieszczanie etykiet (w pełnym ekranie do 55 etykiet z wieloma kandydatami pozycji i linią prowadzącą!)
  const labeledBoxes = [];
  const labelLimit = isFull ? 58 : 16;
  const labelCandidates = pts.slice().reverse().slice(0, labelLimit);
  ctx.font = isFull ? '700 11px "Plus Jakarta Sans", sans-serif' : '700 10.5px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';

  const offsets = isFull
    ? [
        [0, -1],
        [0, 1.35],
        [1.35, -0.4],
        [-1.35, -0.4],
        [1.4, 0.9],
        [-1.4, 0.9],
        [0, -2.2],
        [2.0, -1.2],
        [-2.0, -1.2]
      ]
    : [[0, -1]];

  for (const p of labelCandidates) {
    const labelText = isFull ? `${p.coin.symbol} +${p.coin.prediction.expectedAmplitudeMax}%` : p.coin.symbol;
    const tw = ctx.measureText(labelText).width + 10;
    const th = isFull ? 16 : 14;
    let placed = null;

    for (const [ox, oy] of offsets) {
      const lx = p.x + ox * (p.r + tw * 0.32);
      const ly = p.y + (oy < 0 ? oy * (p.r + 12) : oy * (p.r + 14));
      const box = { x1: lx - tw / 2, y1: ly - th + 3, x2: lx + tw / 2, y2: ly + 3 };
      if (box.x1 < pad.left + 2 || box.x2 > pad.left + pw - 2 || box.y1 < pad.top + 4 || box.y2 > floorY - 4) {
        continue;
      }
      const collides = labeledBoxes.some(
        (b) => !(box.x2 + 3 < b.x1 || box.x1 - 3 > b.x2 || box.y2 + 2 < b.y1 || box.y1 - 2 > b.y2)
      );
      if (!collides || p.matchesSearch) {
        placed = { lx, ly, box, dist: Math.hypot(lx - p.x, ly - p.y) };
        break;
      }
    }

    if (!placed) continue;
    labeledBoxes.push(placed.box);

    if (isFull && placed.dist > p.r + 18) {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(placed.lx, placed.ly - 4);
      ctx.stroke();
    }

    ctx.fillStyle = p.matchesSearch ? 'rgba(180, 83, 9, 0.94)' : 'rgba(4, 8, 16, 0.88)';
    ctx.beginPath();
    ctx.roundRect(placed.box.x1, placed.box.y1, tw, th, 4);
    ctx.fill();
    ctx.strokeStyle = p.matchesSearch || p.coin.id === selectedId ? '#FBBF24' : 'rgba(148, 163, 184, 0.34)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(labelText, placed.lx, placed.ly - 1);
  }

  canvas.onmousemove = (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    let hit = null;
    let bestDist = Infinity;
    for (const p of pts) {
      const d = Math.hypot(mx - p.x, my - p.y);
      if (d <= p.r + 6 && d < bestDist) {
        bestDist = d;
        hit = p;
      }
    }
    if (hit && tooltipEl) {
      canvas.style.cursor = 'pointer';
      const c = hit.coin;
      tooltipEl.innerHTML = `
        <strong>${c.name} (${c.symbol}) · Kapitalizacja #${c.rank}</strong>
        Cena: ${fmtPrice(c.price)} (${c.change24h >= 0 ? '+' : ''}${c.change24h}% / 24h)<br/>
        Indeks radaru: <b>${c.scores.composite}/100 pkt</b> · RSI: <b>${c.technical.rsi14}</b><br/>
        Szansa w górę: <b style="color:#34D399">${c.prediction.upwardChance}%</b><br/>
        Prognozowana amplituda: <b style="color:#60A5FA">+${c.prediction.expectedAmplitudeMin}% do +${c.prediction.expectedAmplitudeMax}%</b><br/>
        ${isFull ? 'Kliknij kulę, aby otworzyć Profil Cenowy 3D' : 'Kliknij wykres, aby powiększyć na cały ekran'}
      `;
      tooltipEl.classList.remove('hidden');
      tooltipEl.style.left = `${Math.min(rect.width - 245, Math.max(10, mx + 14))}px`;
      tooltipEl.style.top = `${Math.min(rect.height - 135, Math.max(10, my - 16))}px`;
    } else {
      canvas.style.cursor = isFull ? 'default' : 'zoom-in';
      if (tooltipEl) tooltipEl.classList.add('hidden');
    }
  };
  canvas.onmouseleave = () => {
    if (tooltipEl) tooltipEl.classList.add('hidden');
  };
  canvas.onclick = (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    let hit = null;
    let bestDist = Infinity;
    for (const p of pts) {
      const d = Math.hypot(mx - p.x, my - p.y);
      if (d <= p.r + 6 && d < bestDist) {
        bestDist = d;
        hit = p;
      }
    }
    if (!isFull && options.onExpand) {
      options.onExpand(hit ? hit.coin : null);
      return;
    }
    if (hit && onSelect) onSelect(hit.coin);
  };
}

/* ==========================================================================
   2. WYKRES 3D: PROJEKTY Z NAJWIĘKSZĄ KAPITALIZACJĄ + POZYCJE KANDYDATÓW TOP 8
   ========================================================================== */
export function drawMarketCap3DChart(canvas, topByCap, top8List, onSelect) {
  const setup = setupHiDPI(canvas);
  if (!setup || !topByCap?.length) return;
  const { ctx, width, height } = setup;

  const pad = { top: 26, right: 20, bottom: 78, left: 48 };
  const pw = width - pad.left - pad.right;
  const ph = height - pad.top - pad.bottom;

  const items = topByCap.slice(0, 10);
  const top8IndexById = new Map((top8List || []).map((c, idx) => [c.id, idx + 1]));

  // Skala logarytmiczna, żeby mniejsze projekty poza BTC też miały wyraziste kolumny 3D
  const maxLog = Math.log10(Math.max(1e9, items[0].marketCap || 1e9));
  const minLog = Math.log10(Math.max(1e8, items[items.length - 1].marketCap || 1e8)) - 0.55;

  // 3D podłoga pod kolumnami
  const floorY = pad.top + ph;
  const fGrad = ctx.createLinearGradient(0, floorY - 6, 0, floorY + 20);
  fGrad.addColorStop(0, 'rgba(59, 130, 246, 0.16)');
  fGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = fGrad;
  ctx.fillRect(pad.left, floorY, pw, 16);

  // Linie siatki
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  for (let i = 0; i <= 3; i++) {
    const y = pad.top + (ph * i) / 3;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + pw, y);
    ctx.stroke();
  }

  const slotW = pw / items.length;
  const barW = Math.min(34, slotW * 0.54);
  const hitRects = [];

  items.forEach((c, i) => {
    const norm = Math.max(0.12, (Math.log10(Math.max(1e8, c.marketCap || 1e8)) - minLog) / Math.max(0.2, maxLog - minLog));
    const h = norm * (ph - 12);
    const x = pad.left + slotW * i + (slotW - barW) / 2 - 4;
    const y = floorY - h;
    const top8Pos = top8IndexById.get(c.id);
    const baseColor = top8Pos ? '#10B981' : '#3B82F6';

    draw3DBox(ctx, x, y, barW, h, 8, 6, baseColor, top8Pos ? 0.42 : 0.25);

    // Złoto-szmaragdowa korona dla projektu obecnego w Top 8 kandydatów
    if (top8Pos) {
      ctx.fillStyle = '#6EE7B7';
      ctx.font = '800 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`★T8 #${top8Pos}`, x + barW / 2 + 4, y - 12);
    } else {
      ctx.fillStyle = '#CBD5E1';
      ctx.font = '600 9.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(fmtUsdCompact(c.marketCap).replace(' mld', 'B').replace(' bln', 'T'), x + barW / 2 + 4, y - 10);
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(c.symbol, x + barW / 2 + 3, floorY + 16);

    ctx.fillStyle = top8Pos ? PALETTE.up : PALETTE.muted;
    ctx.font = '600 9.5px "JetBrains Mono", monospace';
    ctx.fillText(`#${c.rank}`, x + barW / 2 + 3, floorY + 29);

    hitRects.push({ coin: c, x: x - 4, y: pad.top, w: barW + 16, h: ph + 32 });
  });

  // Dolna przestrzennie podświetlona oś pozycji 1–100 ze znacznikami wszystkich 8 kandydatów Top 8
  const axisY = height - 22;
  const axGrad = ctx.createLinearGradient(pad.left, axisY, pad.left + pw, axisY);
  axGrad.addColorStop(0, 'rgba(59, 130, 246, 0.55)');
  axGrad.addColorStop(1, 'rgba(16, 185, 129, 0.55)');
  ctx.fillStyle = axGrad;
  ctx.beginPath();
  ctx.roundRect(pad.left, axisY - 3, pw, 6, 3);
  ctx.fill();

  ctx.fillStyle = PALETTE.muted;
  ctx.font = '600 9.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('#1 (największa kap.)', pad.left, axisY + 14);
  ctx.textAlign = 'right';
  ctx.fillText('#100 na liście kapitalizacji', pad.left + pw, axisY + 14);

  (top8List || []).forEach((c, idx) => {
    const px = pad.left + ((Math.max(1, Math.min(100, c.rank || 50)) - 1) / 99) * pw;
    ctx.save();
    ctx.shadowColor = 'rgba(52, 211, 153, 0.8)';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(px, axisY, 5.2, 0, Math.PI * 2);
    ctx.fillStyle = idx === 0 ? '#FBBF24' : '#34D399';
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  });

  canvas.style.cursor = 'pointer';
  canvas.onclick = (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const hit = hitRects.find((r) => mx >= r.x && mx <= r.x + r.w);
    if (hit && onSelect) onSelect(hit.coin);
  };
}

/* ==========================================================================
   3. SZYBKI WYKRES PROGNOZY 3D (WSTĘGA ŚWIETLNA + STOŻEK PROGNOZY W GÓRĘ)
      Z DOKŁADNYM WYRÓWNANIEM OSI X POD WSKAŹNIKI RSI, MACD I EMA NA PEŁNEJ SZEROKOŚCI
   ========================================================================== */
export const QUICK_PAD = { top: 22, right: 76, bottom: 28, left: 16 };
export const DETAIL_PAD = { top: 28, right: 86, bottom: 34, left: 18 };

function getResponsivePad(basePad, width) {
  if (width < 520) {
    return {
      top: basePad.top,
      bottom: basePad.bottom,
      left: Math.min(basePad.left, 10),
      right: Math.min(basePad.right, 62)
    };
  }
  return basePad;
}

export function drawQuickForecast3D(canvas, coin, hoverIdx = null, onHoverIdx = null) {
  const setup = setupHiDPI(canvas);
  if (!setup || !coin?.sparkline?.length) return;
  const { ctx, width, height } = setup;
  const pad = getResponsivePad(QUICK_PAD, width);
  const pw = width - pad.left - pad.right;
  const ph = height - pad.top - pad.bottom;

  const hist = coin.sparkline;
  const lastPrice = coin.price || hist[hist.length - 1];
  const projSteps = 10;
  const ampMin = coin.prediction.expectedAmplitudeMin / 100;
  const ampMax = coin.prediction.expectedAmplitudeMax / 100;
  const ampMid = (ampMin + ampMax) / 2;

  const projUpper = [];
  const projBase = [];
  const projLower = [];
  for (let i = 1; i <= projSteps; i++) {
    const p = Math.pow(i / projSteps, 0.8);
    projUpper.push(lastPrice * (1 + ampMax * p));
    projBase.push(lastPrice * (1 + ampMid * p * 0.75));
    projLower.push(lastPrice * (1 + ampMin * p * 0.2 - 0.015 * Math.sqrt(p)));
  }

  const allVals = [...hist, ...projUpper, ...projLower, coin.technical.supportPrice].filter(Number.isFinite);
  const minV = Math.min(...allVals) * 0.992;
  const maxV = Math.max(...allVals) * 1.008;
  const totalSlots = hist.length + projSteps;

  const xOf = (idx) => pad.left + ((idx + 0.5) / totalSlots) * pw;
  const yOf = (v) => pad.top + ph - ((v - minV) / Math.max(1e-9, maxV - minV)) * ph;

  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  ctx.font = '500 10.5px "JetBrains Mono", monospace';
  ctx.fillStyle = PALETTE.muted;
  ctx.textAlign = 'left';

  for (let i = 0; i <= 3; i++) {
    const val = minV + ((maxV - minV) * i) / 3;
    const y = yOf(val);
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + pw, y);
    ctx.stroke();
    ctx.fillText(fmtPrice(val), pad.left + pw + 7, y + 3);
  }

  const splitX = xOf(hist.length - 0.5);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(splitX, pad.top);
  ctx.lineTo(splitX, pad.top + ph);
  ctx.stroke();
  ctx.setLineDash([]);

  const areaGrad = ctx.createLinearGradient(0, pad.top, 0, pad.top + ph);
  areaGrad.addColorStop(0, 'rgba(59, 130, 246, 0.36)');
  areaGrad.addColorStop(0.65, 'rgba(37, 99, 235, 0.10)');
  areaGrad.addColorStop(1, 'rgba(2, 6, 18, 0.0)');
  ctx.beginPath();
  hist.forEach((v, i) => (i === 0 ? ctx.moveTo(xOf(i), yOf(v)) : ctx.lineTo(xOf(i), yOf(v))));
  ctx.lineTo(xOf(hist.length - 1), pad.top + ph);
  ctx.lineTo(xOf(0), pad.top + ph);
  ctx.closePath();
  ctx.fillStyle = areaGrad;
  ctx.fill();

  ctx.beginPath();
  hist.forEach((v, i) => (i === 0 ? ctx.moveTo(xOf(i), yOf(v) + 5) : ctx.lineTo(xOf(i), yOf(v) + 5)));
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.72)';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.save();
  ctx.shadowColor = 'rgba(96, 165, 250, 0.75)';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  hist.forEach((v, i) => (i === 0 ? ctx.moveTo(xOf(i), yOf(v)) : ctx.lineTo(xOf(i), yOf(v))));
  ctx.strokeStyle = '#93C5FD';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.restore();

  // Średnia krocząca z 21 ostatnich cen (EMA 21) na wykresie cenowym projektu
  const quickEma21 = coin.technical?.miniIndicators?.ema21;
  if (Array.isArray(quickEma21) && quickEma21.length >= 2) {
    const n21 = Math.min(hist.length, quickEma21.length);
    ctx.beginPath();
    for (let i = 0; i < n21; i++) {
      if (i === 0) ctx.moveTo(xOf(i), yOf(quickEma21[i]));
      else ctx.lineTo(xOf(i), yOf(quickEma21[i]));
    }
    ctx.strokeStyle = 'rgba(2, 6, 16, 0.85)';
    ctx.lineWidth = 4.4;
    ctx.stroke();

    ctx.save();
    ctx.shadowColor = 'rgba(251, 191, 36, 0.85)';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    for (let i = 0; i < n21; i++) {
      if (i === 0) ctx.moveTo(xOf(i), yOf(quickEma21[i]));
      else ctx.lineTo(xOf(i), yOf(quickEma21[i]));
    }
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 2.3;
    ctx.stroke();
    ctx.restore();
  }

  const coneGrad = ctx.createLinearGradient(splitX, pad.top + ph, pad.left + pw, pad.top);
  coneGrad.addColorStop(0, 'rgba(16, 185, 129, 0.14)');
  coneGrad.addColorStop(0.6, 'rgba(52, 211, 153, 0.32)');
  coneGrad.addColorStop(1, 'rgba(167, 243, 208, 0.42)');
  ctx.beginPath();
  ctx.moveTo(xOf(hist.length - 1), yOf(lastPrice));
  projUpper.forEach((v, i) => ctx.lineTo(xOf(hist.length + i), yOf(v)));
  for (let i = projLower.length - 1; i >= 0; i--) {
    ctx.lineTo(xOf(hist.length + i), yOf(projLower[i]));
  }
  ctx.closePath();
  ctx.fillStyle = coneGrad;
  ctx.fill();

  ctx.save();
  ctx.shadowColor = 'rgba(52, 211, 153, 0.85)';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(xOf(hist.length - 1), yOf(lastPrice));
  projBase.forEach((v, i) => ctx.lineTo(xOf(hist.length + i), yOf(v)));
  ctx.strokeStyle = PALETTE.up;
  ctx.lineWidth = 2.6;
  ctx.setLineDash([6, 4]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  const topEndX = xOf(totalSlots - 1);
  const topEndY = yOf(projUpper[projUpper.length - 1]);
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(topEndX, topEndY, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.upBright;
  ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`Potencjał 3D do +${coin.prediction.expectedAmplitudeMax}%`, topEndX - 8, Math.max(pad.top + 13, topEndY - 7));

  ctx.fillStyle = PALETTE.muted;
  ctx.font = '500 10.5px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Ostatnie 7 dni (zsynchronizowana oś ze wskaźnikami poniżej)', pad.left, height - 8);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.up;
  ctx.fillText('Prognoza 3D', pad.left + pw, height - 8);

  // Zsynchronizowany pionowy celownik
  if (hoverIdx != null && hoverIdx >= 0 && hoverIdx < hist.length) {
    const hx = xOf(hoverIdx);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(hx, pad.top);
    ctx.lineTo(hx, pad.top + ph);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(hx, yOf(hist[hoverIdx]), 4, 0, Math.PI * 2);
    ctx.fill();
  }

  if (onHoverIdx) {
    let lastEmit = hoverIdx ?? null;
    let rafHover = 0;
    const emit = (next) => {
      if (next === lastEmit) return;
      lastEmit = next;
      onHoverIdx(next);
    };
    const updateIdxAtX = (clientX) => {
      if (rafHover) return;
      rafHover = requestAnimationFrame(() => {
        rafHover = 0;
        const rect = canvas.getBoundingClientRect();
        const mx = clientX - rect.left;
        if (mx < pad.left || mx > pad.left + pw) return emit(null);
        const idx = Math.floor(((mx - pad.left) / pw) * totalSlots);
        emit(idx >= 0 && idx < hist.length ? idx : null);
      });
    };
    canvas.onmousemove = (e) => updateIdxAtX(e.clientX);
    canvas.onmouseleave = () => emit(null);
    canvas.ontouchstart = (e) => {
      if (e.touches?.[0]) updateIdxAtX(e.touches[0].clientX);
    };
    canvas.ontouchmove = (e) => {
      if (e.touches?.[0]) updateIdxAtX(e.touches[0].clientX);
    };
    canvas.ontouchend = () => emit(null);
  }
}

/* ==========================================================================
   4. PROFIL CENOWY 3D — WYKRES LINIOWY 3D LUB SŁUPKOWY 3D (DZIENNY / GODZINOWY)
      Z WYRAŹNYM MAX I MIN Z KAŻDEJ DOBY + ZSYNCHRONIZOWANA OŚ X ZE WSKAŹNIKAMI
   ========================================================================== */
export function drawPriceProfile3DChart(
  priceCanvas,
  rsiCanvas,
  tooltipEl,
  detail,
  style = 'line',
  hoverIdx = null,
  onHoverIdx = null,
  toolConfig = {}
) {
  const setup = setupHiDPI(priceCanvas);
  if (!setup || !detail?.candles?.length) return;
  const { ctx, width, height } = setup;
  const pad = getResponsivePad(DETAIL_PAD, width);
  const pw = width - pad.left - pad.right;
  const ph = height - pad.top - pad.bottom;

  const cfg =
    typeof toolConfig === 'boolean'
      ? { showFibOverlay: toolConfig }
      : {
          showFibOverlay: true,
          showDivergences: true,
          scaleMode: 'linear', // 'linear' | 'log'
          showParabolicSar: false,
          showSupplyDemand: true,
          showAutoTrendFib: false,
          showAutoElliott: false,
          activeTool: 'cursor',
          userDrawings: [],
          pendingPoints: [],
          onCanvasPointClick: null,
          ...toolConfig
        };

  const candles = detail.candles;
  const forecast = detail.forecast || [];
  const ema9 = detail.indicators?.ema9 || [];
  const ema21 = detail.indicators?.ema21 || [];
  const levels = detail.levels || {};
  const isDaily = detail.interval === '1d';
  const totalSlots = candles.length + Math.min(10, forecast.length);
  const usedForecast = forecast.slice(0, Math.min(10, forecast.length));

  const allPrices = [];
  candles.forEach((c) => allPrices.push(c.h, c.l));
  usedForecast.forEach((f) => allPrices.push(f.upper, f.lower));
  if (levels.support) allPrices.push(levels.support);
  if (levels.resistance) allPrices.push(levels.resistance);
  if (cfg.showAutoTrendFib && detail.chartTools321?.autoTrendFib?.levels) {
    detail.chartTools321.autoTrendFib.levels.forEach((lv) => {
      if (lv.ratio <= 1.272) allPrices.push(lv.price);
    });
  }

  const minP = Math.max(1e-9, Math.min(...allPrices) * 0.985);
  const maxP = Math.max(minP * 1.01, Math.max(...allPrices) * 1.015);
  const maxVol = Math.max(1, ...candles.map((c) => c.v || 0));
  const isLog = cfg.scaleMode === 'log';
  const logMin = Math.log(minP);
  const logMax = Math.log(maxP);

  const xOf = (idx) => pad.left + ((idx + 0.5) / totalSlots) * pw;
  const yOf = (p) => {
    const safeP = Math.max(1e-9, p);
    if (isLog) {
      return pad.top + ph - ((Math.log(safeP) - logMin) / Math.max(1e-9, logMax - logMin)) * ph;
    }
    return pad.top + ph - ((safeP - minP) / Math.max(1e-9, maxP - minP)) * ph;
  };
  const priceFromY = (py) => {
    const frac = Math.max(0, Math.min(1, (pad.top + ph - py) / Math.max(1, ph)));
    if (isLog) return Math.exp(logMin + frac * (logMax - logMin));
    return minP + frac * (maxP - minP);
  };

  // Siatka ceny (liniowa lub logarytmiczna — 321 Crypto skala LOG!)
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  ctx.font = '500 10.5px "JetBrains Mono", monospace';
  ctx.fillStyle = PALETTE.muted;
  ctx.textAlign = 'left';

  for (let i = 0; i <= 5; i++) {
    const frac = i / 5;
    const v = isLog ? Math.exp(logMin + frac * (logMax - logMin)) : minP + frac * (maxP - minP);
    const y = yOf(v);
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + pw, y);
    ctx.stroke();
    ctx.fillText(fmtPrice(v), pad.left + pw + 8, y + 4);
  }

  // Strefa prognozy
  const splitX = xOf(candles.length - 0.5);
  const fBg = ctx.createLinearGradient(splitX, pad.top, pad.left + pw, pad.top);
  fBg.addColorStop(0, 'rgba(16, 185, 129, 0.09)');
  fBg.addColorStop(1, 'rgba(16, 185, 129, 0.02)');
  ctx.fillStyle = fBg;
  ctx.fillRect(splitX, pad.top, pad.left + pw - splitX, ph);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(splitX, pad.top);
  ctx.lineTo(splitX, pad.top + ph);
  ctx.stroke();
  ctx.setLineDash([]);

  // Słupki wolumenu 3D u dołu
  const volH = ph * 0.16;
  const slotPx = pw / totalSlots;
  const barW = Math.max(4, Math.min(22, slotPx * 0.62));
  candles.forEach((c, i) => {
    const vh = ((c.v || 0) / maxVol) * volH;
    const vx = xOf(i) - barW / 2;
    const vy = pad.top + ph - vh;
    ctx.fillStyle = c.c >= c.o ? 'rgba(16, 185, 129, 0.22)' : 'rgba(239, 68, 68, 0.18)';
    ctx.fillRect(vx, vy, barW, vh);
    ctx.fillStyle = c.c >= c.o ? 'rgba(110, 231, 183, 0.45)' : 'rgba(252, 165, 165, 0.35)';
    ctx.fillRect(vx, vy, barW, 2);
  });

  // Globalny rejestr odkolizyjny etykiet na wykresie (eliminuje nakładanie nawet przy wszystkich 6 nakładkach naraz!)
  const chartLabelBoxes = [];
  const collidesBox = (x, y, w, h, margin = 3) =>
    chartLabelBoxes.some(
      (b) => !(x + w + margin < b.x || x - margin > b.x + b.w || y + h + margin < b.y || y - margin > b.y + b.h)
    );
  const placeChartLabel = (x, y, w, h, preferUp = true, allowSkip = false) => {
    const cx = Math.max(pad.left + 3, Math.min(pad.left + pw - w - 3, x));
    const minY = pad.top + 3;
    const maxY = pad.top + ph - h - 3;
    const base = Math.max(minY, Math.min(maxY, y));
    const step = h + 3;
    const offsets = [0];
    for (let k = 1; k <= 6; k++) {
      if (preferUp) offsets.push(-k * step, k * step);
      else offsets.push(k * step, -k * step);
    }
    for (const dy of offsets) {
      const cy = Math.max(minY, Math.min(maxY, base + dy));
      if (!collidesBox(cx, cy, w, h, 3)) {
        const box = { x: cx, y: cy, w, h };
        chartLabelBoxes.push(box);
        return box;
      }
    }
    if (allowSkip) return null;
    const fallback = { x: cx, y: base, w, h };
    chartLabelBoxes.push(fallback);
    return fallback;
  };

  // Linie Wsparcia i Oporu — gdy aktywny Trend-Fib, lewa kolumna (pad.left + 8), bez kolizji z prawą strefą Fib!
  const drawLevel = (price, label, color) => {
    if (!price || price < minP || price > maxP) return;
    const y = yOf(price);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.15;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + pw, y);
    ctx.stroke();
    ctx.setLineDash([]);

    const text = `${label}: ${fmtPrice(price)}`;
    ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
    const tw = ctx.measureText(text).width + 10;
    const rawLx = cfg.showAutoTrendFib ? pad.left + 8 : Math.max(splitX + 8, Math.min(pad.left + pw - tw - 4, splitX + 8));
    const pos = placeChartLabel(rawLx, y - 16, tw, 15, true, false);
    ctx.fillStyle = 'rgba(4, 8, 16, 0.92)';
    ctx.beginPath();
    ctx.roundRect(pos.x, pos.y, tw, 15, 4);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.85;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.textAlign = 'left';
    ctx.fillText(text, pos.x + 5, pos.y + 11);
  };
  drawLevel(levels.support, 'Wsparcie', PALETTE.up);
  drawLevel(levels.resistance, 'Opór', PALETTE.down);

  // Nakładka 321 Crypto „Szybki Start #8”: Strefa Golden Pocket (Fibonacci 0.618–0.650)
  const fib = cfg.showFibOverlay ? detail.szybkiStart?.fib : null;
  if (fib && fib.goldenPocketHigh >= minP && fib.goldenPocketLow <= maxP) {
    const yGpTop = yOf(Math.min(maxP, fib.goldenPocketHigh));
    const yGpBot = yOf(Math.max(minP, fib.goldenPocketLow));
    const gpH = Math.max(4, yGpBot - yGpTop);
    const gpGrad = ctx.createLinearGradient(pad.left, yGpTop, pad.left + pw, yGpBot);
    gpGrad.addColorStop(0, 'rgba(251, 191, 36, 0.22)');
    gpGrad.addColorStop(1, 'rgba(245, 158, 11, 0.08)');
    ctx.fillStyle = gpGrad;
    ctx.fillRect(pad.left, yGpTop, splitX - pad.left, gpH);

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
    ctx.lineWidth = 0.9;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(pad.left, yGpTop);
    ctx.lineTo(splitX, yGpTop);
    ctx.moveTo(pad.left, yGpBot);
    ctx.lineTo(splitX, yGpBot);
    ctx.stroke();
    ctx.setLineDash([]);

    const gpTxt = 'Golden Pocket 0.618–0.65';
    ctx.font = '700 9.5px "JetBrains Mono", monospace';
    const gpTw = ctx.measureText(gpTxt).width + 8;
    const gpPos = placeChartLabel(pad.left + 6, yGpTop - 14, gpTw, 13, true, false);
    ctx.fillStyle = 'rgba(4, 8, 16, 0.78)';
    ctx.beginPath();
    ctx.roundRect(gpPos.x, gpPos.y, gpTw, 13, 3);
    ctx.fill();
    ctx.fillStyle = '#FDE68A';
    ctx.textAlign = 'left';
    ctx.fillText(gpTxt, gpPos.x + 4, gpPos.y + 9.5);
  }

  // NAKŁADKA 321 CRYPTO (2:28 / 3:03 / 6:15): AUTO STREFY PODAŻY / POPYTU I FVG (etykieta po lewej krawędzi strefy, nigdy w prognozie!)
  if (cfg.showSupplyDemand && detail.chartTools321?.supplyDemandZones?.length) {
    detail.chartTools321.supplyDemandZones.forEach((z) => {
      if (z.top < minP || z.bottom > maxP) return;
      const zx = xOf(Math.max(0, z.startIdx));
      const zy1 = yOf(Math.min(maxP, z.top));
      const zy2 = yOf(Math.max(minP, z.bottom));
      const zh = Math.max(5, zy2 - zy1);
      const isSup = z.type === 'supply';
      ctx.fillStyle = isSup ? 'rgba(239, 68, 68, 0.16)' : 'rgba(16, 185, 129, 0.18)';
      ctx.fillRect(zx, zy1, pad.left + pw - zx, zh);
      ctx.strokeStyle = isSup ? 'rgba(248, 113, 113, 0.42)' : 'rgba(52, 211, 153, 0.48)';
      ctx.lineWidth = 0.9;
      ctx.strokeRect(zx, zy1, pad.left + pw - zx, zh);

      ctx.font = '700 9px "Plus Jakarta Sans", sans-serif';
      const ztw = ctx.measureText(z.kind).width + 8;
      const zLx = Math.min(splitX - ztw - 6, zx + 6);
      const zPos = placeChartLabel(zLx, zy1 + 2, ztw, 13, isSup, true);
      if (zPos) {
        ctx.fillStyle = isSup ? 'rgba(69, 10, 10, 0.82)' : 'rgba(6, 78, 59, 0.82)';
        ctx.beginPath();
        ctx.roundRect(zPos.x, zPos.y, ztw, 13, 3);
        ctx.fill();
        ctx.fillStyle = isSup ? '#FCA5A5' : '#A7F3D0';
        ctx.textAlign = 'left';
        ctx.fillText(z.kind, zPos.x + 4, zPos.y + 9.5);
      }
    });
  }

  // NAKŁADKA 321 CRYPTO (klatka 6:15): AUTO TREND-BASED FIB EXTENSION (0 / 0.618 / 0.66 / 1.0 / 1.272 / 1.414 / 1.618)
  const drawTrendFibObj = (tf) => {
    if (!tf?.pA || !tf?.pB || !tf?.pC) return;
    const xA = xOf(tf.pA.idx);
    const yA = yOf(tf.pA.price);
    const xB = xOf(tf.pB.idx);
    const yB = yOf(tf.pB.price);
    const xC = xOf(tf.pC.idx);
    const yC = yOf(tf.pC.price);

    // Ukośna linia przerywana A → B → C (jak na klatce 6:15)
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(xA, yA);
    ctx.lineTo(xB, yB);
    ctx.lineTo(xC, yC);
    ctx.stroke();
    ctx.setLineDash([]);

    const wave = tf.pB.price - tf.pA.price;
    const ratios = tf.levels
      ? tf.levels
      : [0, 0.618, 0.66, 1.0, 1.272, 1.414, 1.618].map((r) => ({
          ratio: r,
          price: tf.pC.price + wave * r,
          color:
            r === 0.618 || r === 0.66
              ? '#FBBF24'
              : r === 1.0 || r === 1.272
              ? '#34D399'
              : r === 1.414
              ? '#F87171'
              : r === 1.618
              ? '#FDE047'
              : '#94A3B8'
        }));

    // Zielona strefa docelowa korekty ABC między 1.0 a 1.272 (zaznaczona zielonym markerem na 6:15!)
    const lv1 = ratios.find((r) => r.ratio === 1.0);
    const lv127 = ratios.find((r) => r.ratio === 1.272);
    if (lv1 && lv127) {
      const topTarget = Math.max(lv1.price, lv127.price);
      const botTarget = Math.min(lv1.price, lv127.price);
      if (topTarget >= minP && botTarget <= maxP) {
        const yT1 = yOf(Math.min(maxP, topTarget));
        const yT2 = yOf(Math.max(minP, botTarget));
        ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
        ctx.fillRect(xC, yT1, pad.left + pw - xC, Math.max(3, yT2 - yT1));
      }
    }

    // Najpierw rysujemy wszystkie linie poziome Fib
    ratios.forEach((lv) => {
      if (lv.price < minP || lv.price > maxP) return;
      const ly = yOf(lv.price);
      ctx.strokeStyle = lv.color;
      ctx.lineWidth = lv.ratio === 1.0 || lv.ratio === 1.272 || lv.ratio === 0.618 ? 1.35 : 0.9;
      ctx.beginPath();
      ctx.moveTo(xC, ly);
      ctx.lineTo(pad.left + pw, ly);
      ctx.stroke();
    });

    // Etykiety poziomów Fib wg priorytetu (1.272, 1.0, 0.618, 1.618, 0, 1.414, 0.66) — bez żadnego nakładania!
    const priorityOrder = [1.272, 1.0, 0.618, 1.618, 0, 1.414, 0.66];
    const sortedForLabels = ratios
      .filter((lv) => lv.price >= minP && lv.price <= maxP)
      .sort((a, b) => {
        const ia = priorityOrder.indexOf(a.ratio);
        const ib = priorityOrder.indexOf(b.ratio);
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      });

    sortedForLabels.forEach((lv) => {
      const ly = yOf(lv.price);
      const labelTxt = `${lv.ratio} (${fmtPrice(lv.price)})`;
      ctx.font = '700 9.2px "JetBrains Mono", monospace';
      const tw = ctx.measureText(labelTxt).width + 6;
      const lx = Math.max(splitX + 4, Math.min(pad.left + pw - tw - 4, xC + 4));
      if (collidesBox(lx, ly - 11.5, tw, 11.5, 2)) return;
      chartLabelBoxes.push({ x: lx, y: ly - 11.5, w: tw, h: 11.5 });

      ctx.fillStyle = 'rgba(4, 8, 16, 0.84)';
      ctx.beginPath();
      ctx.roundRect(lx, ly - 11.5, tw, 11.5, 3);
      ctx.fill();
      ctx.fillStyle = lv.color;
      ctx.textAlign = 'left';
      ctx.fillText(labelTxt, lx + 3, ly - 2.8);
    });
  };
  if (cfg.showAutoTrendFib && detail.chartTools321?.autoTrendFib) {
    drawTrendFibObj(detail.chartTools321.autoTrendFib);
  }

  // Znajdź absolutne maksimum i minimum w widocznym okresie (do wyraźnych etykiet MAX/MIN)
  let maxIdx = 0;
  let minIdx = 0;
  candles.forEach((c, i) => {
    if (c.h > candles[maxIdx].h) maxIdx = i;
    if (c.l < candles[minIdx].l) minIdx = i;
  });

  if (style === 'bars') {
    // TRYB SŁUPKOWY 3D: 1 kolumna 3D = 1 dzień (lub 1 godzina) obejmująca pełny zakres [MIN -> MAX]
    const dx = Math.min(6, Math.max(3, barW * 0.28));
    const dy = Math.min(5, Math.max(2.5, barW * 0.22));
    candles.forEach((c, i) => {
      const x = xOf(i) - barW / 2;
      const yTop = yOf(c.h);
      const yBot = yOf(c.l);
      const colH = Math.max(4, yBot - yTop);
      const isUp = c.c >= c.o;
      const colColor = isUp ? '#10B981' : '#EF4444';

      draw3DBox(ctx, x, yTop, barW, colH, dx, dy, colColor, 0.34);

      // Jasna poprzeczka ceny zamknięcia wewnątrz 3D kolumny
      const yClose = yOf(c.c);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(x - 1, yClose - 1.2, barW + 2, 2.4);

      // Kryształowe znaczniki MAX (góra) i MIN (dół) na każdej kolumnie
      ctx.fillStyle = '#A7F3D0';
      ctx.beginPath();
      ctx.arc(x + barW / 2 + dx * 0.4, yTop - dy * 0.4, 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FCA5A5';
      ctx.beginPath();
      ctx.arc(x + barW / 2, yBot, 2, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    // TRYB LINIOWY 3D: Wstęga 3D zamknięcia + wyraźna koperta zakresu [MIN - MAX] z każdej doby/godziny
    const envGrad = ctx.createLinearGradient(0, pad.top, 0, pad.top + ph);
    envGrad.addColorStop(0, 'rgba(52, 211, 153, 0.22)');
    envGrad.addColorStop(0.5, 'rgba(59, 130, 246, 0.15)');
    envGrad.addColorStop(1, 'rgba(248, 113, 113, 0.20)');

    ctx.beginPath();
    candles.forEach((c, i) => (i === 0 ? ctx.moveTo(xOf(i), yOf(c.h)) : ctx.lineTo(xOf(i), yOf(c.h))));
    for (let i = candles.length - 1; i >= 0; i--) {
      ctx.lineTo(xOf(i), yOf(candles[i].l));
    }
    ctx.closePath();
    ctx.fillStyle = envGrad;
    ctx.fill();

    // Delikatne słupki rozpiętości [MIN – MAX] dla każdej doby/godziny + punkty MAX/MIN
    candles.forEach((c, i) => {
      const cx = xOf(i);
      const yH = yOf(c.h);
      const yL = yOf(c.l);
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.34)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx, yH);
      ctx.lineTo(cx, yL);
      ctx.stroke();

      // Punkt MAX doby
      ctx.fillStyle = PALETTE.up;
      ctx.beginPath();
      ctx.arc(cx, yH, 2.6, 0, Math.PI * 2);
      ctx.fill();

      // Punkt MIN doby
      ctx.fillStyle = PALETTE.down;
      ctx.beginPath();
      ctx.arc(cx, yL, 2.6, 0, Math.PI * 2);
      ctx.fill();
    });

    // Górna linia MAX i dolna linia MIN
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.65)';
    ctx.lineWidth = 1.1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    candles.forEach((c, i) => (i === 0 ? ctx.moveTo(xOf(i), yOf(c.h)) : ctx.lineTo(xOf(i), yOf(c.h))));
    ctx.stroke();

    ctx.strokeStyle = 'rgba(248, 113, 113, 0.65)';
    ctx.beginPath();
    candles.forEach((c, i) => (i === 0 ? ctx.moveTo(xOf(i), yOf(c.l)) : ctx.lineTo(xOf(i), yOf(c.l))));
    ctx.stroke();
    ctx.setLineDash([]);

    // Rzutowany cień głównej wstęgi 3D
    ctx.beginPath();
    candles.forEach((c, i) => (i === 0 ? ctx.moveTo(xOf(i), yOf(c.c) + 5) : ctx.lineTo(xOf(i), yOf(c.c) + 5)));
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.72)';
    ctx.lineWidth = 5;
    ctx.stroke();

    // Główna świetlista wstęga 3D ceny zamknięcia
    ctx.save();
    ctx.shadowColor = 'rgba(96, 165, 250, 0.85)';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    candles.forEach((c, i) => (i === 0 ? ctx.moveTo(xOf(i), yOf(c.c)) : ctx.lineTo(xOf(i), yOf(c.c))));
    ctx.strokeStyle = '#93C5FD';
    ctx.lineWidth = 2.8;
    ctx.stroke();
    ctx.restore();
  }

  // Wyróżnienie ekstremum MAX i MIN okresu etykietami 3D (odkolizyjnie)
  const drawExtremeBadge = (idx, price, label, isHigh) => {
    const bx = xOf(idx);
    const by = yOf(price);
    const text = `${label}: ${fmtPrice(price)}`;
    ctx.font = '700 10px "JetBrains Mono", monospace';
    const tw = ctx.measureText(text).width + 12;
    const rawRx = Math.max(pad.left + 4, Math.min(splitX - tw - 6, bx - tw / 2));
    const rawRy = isHigh ? by - 22 : by + 8;
    const pos = placeChartLabel(rawRx, rawRy, tw, 16, isHigh, false);
    ctx.fillStyle = isHigh ? 'rgba(6, 78, 59, 0.92)' : 'rgba(127, 29, 29, 0.92)';
    ctx.strokeStyle = isHigh ? PALETTE.up : PALETTE.down;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(pos.x, pos.y, tw, 16, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'left';
    ctx.fillText(text, pos.x + 6, pos.y + 11.5);
  };
  drawExtremeBadge(maxIdx, candles[maxIdx].h, isDaily ? 'MAX okresu' : 'MAX', true);
  drawExtremeBadge(minIdx, candles[minIdx].l, isDaily ? 'MIN okresu' : 'MIN', false);

  // Średnia krocząca z 21 ostatnich cen (EMA 21) — jedyna średnia na głównym wykresie cen projektu
  if (ema21.length) {
    ctx.beginPath();
    ema21.forEach((v, i) => (i === 0 ? ctx.moveTo(xOf(i), yOf(v)) : ctx.lineTo(xOf(i), yOf(v))));
    ctx.strokeStyle = 'rgba(2, 6, 16, 0.88)';
    ctx.lineWidth = 4.8;
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.save();
    ctx.shadowColor = 'rgba(251, 191, 36, 0.90)';
    ctx.shadowBlur = 11;
    ctx.beginPath();
    ema21.forEach((v, i) => (i === 0 ? ctx.moveTo(xOf(i), yOf(v)) : ctx.lineTo(xOf(i), yOf(v))));
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();

    const lastE21 = ema21[ema21.length - 1];
    if (Number.isFinite(lastE21)) {
      const ex = Math.min(pad.left + pw - 56, xOf(ema21.length - 1) + 6);
      const ePos = placeChartLabel(ex, yOf(lastE21) - 8, 52, 15, true, false);
      ctx.fillStyle = 'rgba(4, 8, 16, 0.92)';
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.roundRect(ePos.x, ePos.y, 52, 15, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PALETTE.amberBright;
      ctx.font = '700 9.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText('EMA 21', ePos.x + 6, ePos.y + 10.5);
    }
  }

  // ZAZNACZENIE WSZYSTKICH WYKRYTYCH DYWERGENCJI (RSI & MACD) BEZPOŚREDNIO NA WYKRESIE CENY 3D
  const divs = cfg.showDivergences !== false ? (detail.divergences || []) : [];
  if (divs.length > 0) {
    divs.forEach((d) => {
      if (d.idx1 >= candles.length || d.idx2 >= candles.length) return;
      const x1 = xOf(d.idx1);
      const y1 = yOf(d.price1);
      const x2 = xOf(d.idx2);
      const y2 = yOf(d.price2);
      const isBull = d.direction === 'bullish';
      const col = isBull ? '#34D399' : '#F87171';
      const glow = isBull ? 'rgba(52, 211, 153, 0.90)' : 'rgba(248, 113, 113, 0.90)';

      ctx.save();
      ctx.shadowColor = glow;
      ctx.shadowBlur = 10;
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.2;
      if (d.kind === 'hidden') ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.setLineDash([]);

      [
        [x1, y1],
        [x2, y2]
      ].forEach(([px, py]) => {
        ctx.beginPath();
        ctx.arc(px, py, 4.4, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      });
      ctx.restore();

      const lbl = d.shortLabel;
      ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
      const tw = ctx.measureText(lbl).width + 10;
      const th = 15;
      const rawLx = Math.max(pad.left + 4, Math.min(splitX - tw - 4, (x1 + x2) / 2 - tw / 2));
      const rawLy = isBull ? Math.max(y1, y2) + 8 : Math.min(y1, y2) - th - 8;
      const pos = placeChartLabel(rawLx, rawLy, tw, th, !isBull, false);

      ctx.fillStyle = isBull ? 'rgba(6, 78, 59, 0.94)' : 'rgba(127, 29, 29, 0.94)';
      ctx.strokeStyle = col;
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.roundRect(pos.x, pos.y, tw, th, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'left';
      ctx.fillText(lbl, pos.x + 5, pos.y + 10.8);
    });
  }

  // 3D Stożek prognozy w górę
  if (usedForecast.length) {
    const lastC = candles[candles.length - 1];
    const coneGrad = ctx.createLinearGradient(splitX, pad.top + ph, pad.left + pw, pad.top);
    coneGrad.addColorStop(0, 'rgba(16, 185, 129, 0.16)');
    coneGrad.addColorStop(1, 'rgba(52, 211, 153, 0.38)');
    ctx.beginPath();
    ctx.moveTo(xOf(candles.length - 1), yOf(lastC.c));
    usedForecast.forEach((f, i) => ctx.lineTo(xOf(candles.length + i), yOf(f.upper)));
    for (let i = usedForecast.length - 1; i >= 0; i--) {
      ctx.lineTo(xOf(candles.length + i), yOf(usedForecast[i].lower));
    }
    ctx.closePath();
    ctx.fillStyle = coneGrad;
    ctx.fill();

    ctx.save();
    ctx.shadowColor = 'rgba(52, 211, 153, 0.9)';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(xOf(candles.length - 1), yOf(lastC.c));
    usedForecast.forEach((f, i) => ctx.lineTo(xOf(candles.length + i), yOf(f.base)));
    ctx.strokeStyle = PALETTE.up;
    ctx.lineWidth = 2.4;
    ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Oś czasu bez przycinania i stykania etykiet (4 równe znaczniki w trybie godzinowym, 5 w dziennym)
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '500 10px "JetBrains Mono", monospace';
  const timeTicks = isDaily ? 5 : 4;
  for (let i = 0; i <= timeTicks; i++) {
    const idx = Math.min(totalSlots - 1, Math.floor((i / timeTicks) * (totalSlots - 1)));
    const item = idx < candles.length ? candles[idx] : usedForecast[idx - candles.length];
    if (!item) continue;
    const label = fmtDateLabel(item.t, detail.interval);
    if (i === 0) {
      ctx.textAlign = 'left';
      ctx.fillText(label, pad.left, height - 10);
    } else if (i === timeTicks) {
      ctx.textAlign = 'right';
      ctx.fillText(label, pad.left + pw, height - 10);
    } else {
      ctx.textAlign = 'center';
      ctx.fillText(label, xOf(idx), height - 10);
    }
  }

  // NAKŁADKA 321 CRYPTO (klatka 3:03): PARABOLIC SAR (złoto-pomarańczowe kropki nad/pod świecami)
  if (cfg.showParabolicSar && detail.chartTools321?.parabolicSar?.length) {
    detail.chartTools321.parabolicSar.forEach((pt, i) => {
      if (!pt || pt.val < minP || pt.val > maxP) return;
      ctx.save();
      ctx.shadowColor = pt.bull ? 'rgba(52, 211, 153, 0.8)' : 'rgba(251, 191, 36, 0.85)';
      ctx.shadowBlur = 5;
      ctx.fillStyle = pt.bull ? '#34D399' : '#FBBF24';
      ctx.beginPath();
      ctx.arc(xOf(i), yOf(pt.val), 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  // NAKŁADKA 321 CRYPTO (klatki 5:34 / 6:15): AUTO FALE ELLIOTTA (A – B – C – D – E)
  if (cfg.showAutoElliott && detail.chartTools321?.elliottWaves?.length >= 2) {
    const ew = detail.chartTools321.elliottWaves;
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.32)';
    ctx.lineWidth = 1.1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ew.forEach((p, idx) => (idx === 0 ? ctx.moveTo(xOf(p.idx), yOf(p.price)) : ctx.lineTo(xOf(p.idx), yOf(p.price))));
    ctx.stroke();
    ctx.setLineDash([]);

    ew.forEach((p) => {
      const px = xOf(p.idx);
      const py = yOf(p.price);
      const rawY = p.type === 'high' ? py - 24 : py + 8;
      const ePos = placeChartLabel(px - 9, rawY, 18, 18, p.type === 'high', false);
      const cx = ePos.x + 9;
      const cy = ePos.y + 9;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(p.label, cx, cy + 3.5);
    });
  }

  // INTERAKTYWNE RYSUNKI UŻYTKOWNIKA (Pasek narzędzi 321 Crypto: Trend-Fib, Fib Retrace, Linia trendu, Strefy, Fale Elliotta, Linia pionowa, Pomiar)
  const drawUserDrawings = () => {
    const drawings = cfg.userDrawings || [];
    drawings.forEach((dr) => {
      if (dr.type === 'trend_fib' && dr.points?.length === 3) {
        drawTrendFibObj({ pA: dr.points[0], pB: dr.points[1], pC: dr.points[2] });
      } else if (dr.type === 'fib_retrace' && dr.points?.length === 2) {
        const [p1, p2] = dr.points;
        const x1 = xOf(Math.min(p1.idx, p2.idx));
        const x2 = pad.left + pw;
        const span = p2.price - p1.price;
        const lvls = [0, 0.236, 0.382, 0.5, 0.618, 0.66, 0.786, 1];
        const y618 = yOf(p2.price - span * 0.618);
        const y66 = yOf(p2.price - span * 0.66);
        ctx.fillStyle = 'rgba(251, 191, 36, 0.18)';
        ctx.fillRect(x1, Math.min(y618, y66), x2 - x1, Math.max(3, Math.abs(y66 - y618)));
        lvls.forEach((r) => {
          const val = p2.price - span * r;
          if (val < minP || val > maxP) return;
          const ly = yOf(val);
          ctx.strokeStyle = r === 0.618 || r === 0.66 ? '#FBBF24' : 'rgba(96, 165, 250, 0.68)';
          ctx.lineWidth = r === 0.618 || r === 0.66 ? 1.4 : 0.9;
          ctx.beginPath();
          ctx.moveTo(x1, ly);
          ctx.lineTo(x2, ly);
          ctx.stroke();
          ctx.fillStyle = r === 0.618 || r === 0.66 ? '#FDE68A' : '#93C5FD';
          ctx.font = '700 9.5px "JetBrains Mono", monospace';
          ctx.textAlign = 'left';
          ctx.fillText(`Fib ${r} (${fmtPrice(val)})`, x1 + 5, ly - 3);
        });
      } else if (dr.type === 'trendline' && dr.points?.length === 2) {
        const [p1, p2] = dr.points;
        ctx.save();
        ctx.shadowColor = 'rgba(56, 189, 248, 0.85)';
        ctx.shadowBlur = 9;
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(xOf(p1.idx), yOf(p1.price));
        ctx.lineTo(xOf(p2.idx), yOf(p2.price));
        ctx.stroke();
        ctx.restore();
      } else if ((dr.type === 'zone_demand' || dr.type === 'zone_supply') && dr.points?.length === 2) {
        const [p1, p2] = dr.points;
        const zx1 = xOf(Math.min(p1.idx, p2.idx));
        const zx2 = Math.max(xOf(Math.max(p1.idx, p2.idx)), zx1 + 28);
        const zy1 = Math.min(yOf(p1.price), yOf(p2.price));
        const zy2 = Math.max(yOf(p1.price), yOf(p2.price));
        const isDem = dr.type === 'zone_demand';
        ctx.fillStyle = isDem ? 'rgba(16, 185, 129, 0.24)' : 'rgba(239, 68, 68, 0.22)';
        ctx.fillRect(zx1, zy1, zx2 - zx1, Math.max(8, zy2 - zy1));
        ctx.strokeStyle = isDem ? '#34D399' : '#F87171';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(zx1, zy1, zx2 - zx1, Math.max(8, zy2 - zy1));
      } else if (dr.type === 'elliott' && dr.points?.length >= 1) {
        const seq = ['1', '2', '3', '4', '5'];
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        dr.points.forEach((p, k) => (k === 0 ? ctx.moveTo(xOf(p.idx), yOf(p.price)) : ctx.lineTo(xOf(p.idx), yOf(p.price))));
        ctx.stroke();
        dr.points.forEach((p, k) => {
          const px = xOf(p.idx);
          const py = yOf(p.price);
          ctx.fillStyle = '#1D4ED8';
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(px, py - 12, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '800 10.5px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(seq[k] || `${k + 1}`, px, py - 8.5);
        });
      } else if (dr.type === 'vline' && dr.points?.length === 1) {
        const vx = xOf(dr.points[0].idx);
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 1.3;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(vx, pad.top);
        ctx.lineTo(vx, pad.top + ph);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.save();
        ctx.translate(vx + 11, pad.top + ph * 0.55);
        ctx.rotate(-Math.PI / 2);
        ctx.fillStyle = '#F8FAFC';
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(dr.label || 'WYDARZENIE / FED FOMC', 0, 0);
        ctx.restore();
      } else if (dr.type === 'measure' && dr.points?.length === 2) {
        const [p1, p2] = dr.points;
        const x1 = xOf(p1.idx);
        const y1 = yOf(p1.price);
        const x2 = xOf(p2.idx);
        const y2 = yOf(p2.price);
        const pct = p1.price > 0 ? ((p2.price - p1.price) / p1.price) * 100 : 0;
        const bars = Math.abs(p2.idx - p1.idx);
        const isUp = pct >= 0;
        ctx.fillStyle = isUp ? 'rgba(16, 185, 129, 0.22)' : 'rgba(239, 68, 68, 0.22)';
        ctx.fillRect(Math.min(x1, x2), Math.min(y1, y2), Math.max(4, Math.abs(x2 - x1)), Math.max(4, Math.abs(y2 - y1)));
        ctx.strokeStyle = isUp ? '#34D399' : '#F87171';
        ctx.lineWidth = 1.3;
        ctx.strokeRect(Math.min(x1, x2), Math.min(y1, y2), Math.max(4, Math.abs(x2 - x1)), Math.max(4, Math.abs(y2 - y1)));
        const txt = `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}% · ${bars} św.`;
        ctx.font = '700 10.5px "JetBrains Mono", monospace';
        const tw = ctx.measureText(txt).width + 12;
        const mx = (x1 + x2) / 2 - tw / 2;
        const my = Math.max(pad.top + 4, Math.min(y1, y2) - 20);
        ctx.fillStyle = isUp ? 'rgba(6, 78, 59, 0.95)' : 'rgba(127, 29, 29, 0.95)';
        ctx.beginPath();
        ctx.roundRect(mx, my, tw, 17, 4);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'left';
        ctx.fillText(txt, mx + 6, my + 12);
      }
    });

    // Punkty w trakcie rysowania (pendingPoints)
    (cfg.pendingPoints || []).forEach((pt, idx) => {
      const px = xOf(pt.idx);
      const py = yOf(pt.price);
      ctx.fillStyle = '#FBBF24';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FDE68A';
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`P${idx + 1}`, px, py - 9);
    });
  };
  drawUserDrawings();

  // Zsynchronizowany pionowy celownik przechodzący przez Profil Cenowy i wszystkie 3 wskaźniki poniżej
  if (hoverIdx != null && hoverIdx >= 0 && hoverIdx < totalSlots) {
    const hx = xOf(hoverIdx);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.48)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(hx, pad.top);
    ctx.lineTo(hx, pad.top + ph);
    ctx.stroke();
    ctx.setLineDash([]);
    if (hoverIdx < candles.length) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(hx, yOf(candles[hoverIdx].c), 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Interaktywny tooltip + deduplikowana synchronizacja celownika z RSI, MACD i Średnimi kroczącymi (zero lagów!)
  let lastPriceHover = hoverIdx ?? null;
  const emitPriceHover = (next) => {
    if (!onHoverIdx || next === lastPriceHover) return;
    lastPriceHover = next;
    onHoverIdx(next);
  };
  let priceHoverRaf = 0;
  priceCanvas.onmousemove = (e) => {
    const clientX = e.clientX;
    const clientY = e.clientY;
    if (priceHoverRaf) return;
    priceHoverRaf = requestAnimationFrame(() => {
      priceHoverRaf = 0;
      const rect = priceCanvas.getBoundingClientRect();
      const mx = clientX - rect.left;
      const my = clientY - rect.top;
      if (mx < pad.left || mx > pad.left + pw) {
        if (tooltipEl) tooltipEl.classList.add('hidden');
        emitPriceHover(null);
        return;
      }
      const idx = Math.max(0, Math.min(totalSlots - 1, Math.floor(((mx - pad.left) / pw) * totalSlots)));
      emitPriceHover(idx);
      if (!tooltipEl) return;
      if (idx < candles.length) {
        const c = candles[idx];
        const rangePct = c.l > 0 ? (((c.h - c.l) / c.l) * 100).toFixed(2) : '0.00';
        const rsiVal = detail.indicators?.rsi?.[idx];
        const macdH = detail.indicators?.histogram?.[idx];
        const periodTitle = isDaily
          ? 'Doba'
          : detail.interval === '15m'
          ? 'Świeca 15m'
          : detail.interval === '4h'
          ? 'Świeca 4H'
          : 'Godzina';
        tooltipEl.innerHTML = `
          <strong>${periodTitle}: ${fmtDateLabel(c.t, detail.interval)}</strong>
          MAX ${isDaily ? 'doby' : 'okresu'}: <b style="color:#34D399">${fmtPrice(c.h)}</b><br/>
          MIN ${isDaily ? 'doby' : 'okresu'}: <b style="color:#F87171">${fmtPrice(c.l)}</b><br/>
          Amplituda ${isDaily ? 'dobowa' : 'okresu'}: <b style="color:#60A5FA">+${rangePct}%</b><br/>
          Zamknięcie: <b>${fmtPrice(c.c)}</b> · Średnia EMA 21: <b style="color:#FBBF24">${fmtPrice(ema21[idx])}</b><br/>
          RSI (14): <b>${rsiVal != null ? rsiVal.toFixed(1) : '—'}</b> · MACD hist: <b>${macdH != null ? macdH.toFixed(4) : '—'}</b>
        `;
      } else {
        const f = usedForecast[idx - candles.length];
        tooltipEl.innerHTML = `
          <strong>Prognoza 3D · ${fmtDateLabel(f.t, detail.interval)}</strong>
          Górna amplituda: <b style="color:#34D399">${fmtPrice(f.upper)}</b><br/>
          Ścieżka bazowa: <b>${fmtPrice(f.base)}</b><br/>
          Bufor dolny: ${fmtPrice(f.lower)}
        `;
      }
      tooltipEl.classList.remove('hidden');
      tooltipEl.style.left = `${Math.min(rect.width - 245, Math.max(10, mx + 14))}px`;
      tooltipEl.style.top = `${Math.min(rect.height - 140, Math.max(10, my - 12))}px`;
    });
  };
  priceCanvas.style.cursor = cfg.activeTool && cfg.activeTool !== 'cursor' ? 'crosshair' : 'default';
  priceCanvas.onclick = (e) => {
    if (!cfg.activeTool || cfg.activeTool === 'cursor' || !cfg.onCanvasPointClick) return;
    const rect = priceCanvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    if (mx < pad.left || mx > pad.left + pw || my < pad.top || my > pad.top + ph) return;
    const idx = Math.max(0, Math.min(totalSlots - 1, Math.floor(((mx - pad.left) / pw) * totalSlots)));
    const price = priceFromY(my);
    cfg.onCanvasPointClick({ idx, price });
  };
  priceCanvas.onmouseleave = () => {
    if (tooltipEl) tooltipEl.classList.add('hidden');
    emitPriceHover(null);
  };
  priceCanvas.ontouchstart = (e) => {
    if (!e.touches?.[0] || !onHoverIdx) return;
    const rect = priceCanvas.getBoundingClientRect();
    const mx = e.touches[0].clientX - rect.left;
    if (mx < pad.left || mx > pad.left + pw) return;
    const idx = Math.max(0, Math.min(totalSlots - 1, Math.floor(((mx - pad.left) / pw) * totalSlots)));
    emitPriceHover(idx);
  };
  priceCanvas.ontouchmove = (e) => {
    if (!e.touches?.[0] || !onHoverIdx) return;
    const rect = priceCanvas.getBoundingClientRect();
    const mx = e.touches[0].clientX - rect.left;
    if (mx < pad.left || mx > pad.left + pw) return;
    const idx = Math.max(0, Math.min(totalSlots - 1, Math.floor(((mx - pad.left) / pw) * totalSlots)));
    emitPriceHover(idx);
  };
  priceCanvas.ontouchend = () => {
    if (tooltipEl) tooltipEl.classList.add('hidden');
  };

  // Podwykres RSI (14) 3D
  if (rsiCanvas && detail.indicators?.rsi) {
    const rSetup = setupHiDPI(rsiCanvas);
    if (!rSetup) return;
    const { ctx: rCtx, width: rw, height: rh } = rSetup;
    const rPad = { top: 8, right: 86, bottom: 16, left: 18 };
    const rpw = rw - rPad.left - rPad.right;
    const rph = rh - rPad.top - rPad.bottom;
    const ry = (val) => rPad.top + rph - (val / 100) * rph;
    const rx = (idx) => rPad.left + ((idx + 0.5) / totalSlots) * rpw;

    rCtx.fillStyle = 'rgba(239, 68, 68, 0.12)';
    rCtx.fillRect(rPad.left, ry(100), rpw, ry(70) - ry(100));
    rCtx.fillStyle = 'rgba(16, 185, 129, 0.14)';
    rCtx.fillRect(rPad.left, ry(30), rpw, ry(0) - ry(30));

    [30, 50, 70].forEach((lvl) => {
      rCtx.strokeStyle = lvl === 50 ? PALETTE.grid : lvl === 30 ? 'rgba(52,211,153,0.45)' : 'rgba(248,113,113,0.45)';
      rCtx.setLineDash([4, 4]);
      rCtx.beginPath();
      rCtx.moveTo(rPad.left, ry(lvl));
      rCtx.lineTo(rPad.left + rpw, ry(lvl));
      rCtx.stroke();
      rCtx.setLineDash([]);
      rCtx.fillStyle = PALETTE.muted;
      rCtx.font = '500 10px "JetBrains Mono", monospace';
      rCtx.textAlign = 'left';
      rCtx.fillText(`${lvl}`, rPad.left + rpw + 8, ry(lvl) + 3);
    });

    rCtx.save();
    rCtx.shadowColor = 'rgba(167, 139, 250, 0.85)';
    rCtx.shadowBlur = 10;
    rCtx.beginPath();
    let started = false;
    detail.indicators.rsi.forEach((val, i) => {
      if (val == null) return;
      if (!started) { rCtx.moveTo(rx(i), ry(val)); started = true; }
      else rCtx.lineTo(rx(i), ry(val));
    });
    rCtx.strokeStyle = PALETTE.purple;
    rCtx.lineWidth = 2.2;
    rCtx.stroke();
    rCtx.restore();
  }
}

/* ==========================================================================
   5. BRYŁA 3D — 4 FILARY OCENY (WYPUKŁY RADAR 3D Z CIENIEM I KULKAMI)
   ========================================================================== */
export function drawRadar3D(canvas, scores) {
  const setup = setupHiDPI(canvas);
  if (!setup || !scores) return;
  const { ctx, width, height } = setup;
  const cx = width / 2;
  const cy = height / 2 + 4;
  const radius = Math.min(width, height) * 0.32;

  const axes = [
    { label: 'Trend bieżący', val: scores.trend, color: '#34D399' },
    { label: 'Historia i amplituda', val: scores.history, color: '#60A5FA' },
    { label: 'Wolumen i giełdy', val: scores.volume, color: '#A78BFA' },
    { label: 'Wiadomości', val: scores.news, color: '#FBBF24' }
  ];

  // Pierścienie podstawy w głębi 3D
  [0.25, 0.5, 0.75, 1].forEach((lvl) => {
    ctx.beginPath();
    axes.forEach((_, i) => {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / axes.length;
      const x = cx + Math.cos(ang) * radius * lvl;
      const y = cy + Math.sin(ang) * radius * lvl * 0.88 + 6;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.strokeStyle = lvl === 1 ? 'rgba(148, 163, 184, 0.34)' : PALETTE.grid;
    ctx.lineWidth = 1;
    ctx.stroke();
  });

  // Osie i etykiety
  axes.forEach((ax, i) => {
    const ang = -Math.PI / 2 + (i * Math.PI * 2) / axes.length;
    const x = cx + Math.cos(ang) * radius;
    const y = cy + Math.sin(ang) * radius * 0.88;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(x, y);
    ctx.strokeStyle = PALETTE.grid;
    ctx.stroke();

    const lx = cx + Math.cos(ang) * (radius + 26);
    const ly = cy + Math.sin(ang) * (radius * 0.88 + 20);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = Math.cos(ang) > 0.2 ? 'left' : Math.cos(ang) < -0.2 ? 'right' : 'center';
    ctx.fillText(ax.label, lx, ly);
    ctx.fillStyle = ax.color;
    ctx.font = '700 11.5px "JetBrains Mono", monospace';
    ctx.fillText(`${ax.val} pkt`, lx, ly + 14);
  });

  const polyPts = axes.map((ax, i) => {
    const ang = -Math.PI / 2 + (i * Math.PI * 2) / axes.length;
    const r = (ax.val / 100) * radius;
    return { x: cx + Math.cos(ang) * r, y: cy + Math.sin(ang) * r * 0.88, color: ax.color };
  });

  // Rzutowany cień bryły 3D (przesunięty w dół)
  ctx.beginPath();
  polyPts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y + 12) : ctx.lineTo(p.x, p.y + 12)));
  ctx.closePath();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.fill();

  // Boczne ściany ekstrudowanej bryły 3D
  for (let i = 0; i < polyPts.length; i++) {
    const a = polyPts[i];
    const b = polyPts[(i + 1) % polyPts.length];
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(b.x, b.y + 8);
    ctx.lineTo(a.x, a.y + 8);
    ctx.closePath();
    ctx.fillStyle = 'rgba(30, 64, 175, 0.55)';
    ctx.fill();
  }

  // Górna rozświetlona powierzchnia bryły 3D
  const topGrad = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
  topGrad.addColorStop(0, 'rgba(96, 165, 250, 0.52)');
  topGrad.addColorStop(0.5, 'rgba(52, 211, 153, 0.34)');
  topGrad.addColorStop(1, 'rgba(139, 92, 246, 0.36)');
  ctx.beginPath();
  polyPts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.fillStyle = topGrad;
  ctx.fill();
  ctx.strokeStyle = '#BFDBFE';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 3D świecące kulki na wierzchołkach
  polyPts.forEach((p) => {
    const g = ctx.createRadialGradient(p.x - 2, p.y - 2, 1, p.x, p.y, 6.5);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.45, p.color);
    g.addColorStop(1, '#0F172A');
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5.8, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
  });
}

/* ==========================================================================
   6. PIERŚCIEŃ 3D (EXTRUDED 3D DONUT / TORUS) — WIADOMOŚCI I PORTFEL
   ========================================================================== */
export function drawDonut3D(canvas, segments, centerTop, centerSub) {
  const setup = setupHiDPI(canvas);
  if (!setup) return;
  const { ctx, width, height } = setup;

  const cx = width / 2;
  const cy = height / 2 - 4;
  const rx = Math.min(width * 0.44, height * 0.44);
  const ry = rx * 0.78; // Pochylenie perspektywiczne 3D
  const innerRx = rx * 0.62;
  const innerRy = ry * 0.62;
  const depth = Math.max(12, Math.round(rx * 0.22));

  const total = segments.reduce((s, x) => s + Math.max(0, x.value), 0);
  const activeSegs =
    total > 0
      ? segments.filter((s) => s.value > 0)
      : [{ label: 'Brak', value: 1, color: '#334155' }];
  const denom = total > 0 ? total : 1;

  // Miękki cień pod 3D pierścieniem
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + depth + 8, rx * 0.96, ry * 0.88, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Ekstruzja 3D warstwowa (tworzy gładką, głęboką ściankę boczną w cieniu)
  for (let d = depth; d >= 1; d--) {
    let start = -Math.PI / 2;
    for (const seg of activeSegs) {
      const slice = (seg.value / denom) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy + d, rx, ry, 0, start, start + slice);
      ctx.ellipse(cx, cy + d, innerRx, innerRy, 0, start + slice, start, true);
      ctx.closePath();
      const shade = 0.34 + (1 - d / depth) * 0.28;
      ctx.fillStyle = shadeHex(seg.color, shade);
      ctx.fill();
      start += slice;
    }
  }

  // Górna rozświetlona faza 3D z kierunkowym gradientem światła
  let start = -Math.PI / 2;
  for (const seg of activeSegs) {
    const slice = (seg.value / denom) * Math.PI * 2;
    const grad = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
    grad.addColorStop(0, tintHex(seg.color, 0.42));
    grad.addColorStop(0.5, seg.color);
    grad.addColorStop(1, shadeHex(seg.color, 0.65));

    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, start, start + slice);
    ctx.ellipse(cx, cy, innerRx, innerRy, 0, start + slice, start, true);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    start += slice;
  }

  // Centralny opis
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 19px "JetBrains Mono", monospace';
  ctx.fillText(centerTop, cx, cy + 4);
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(centerSub, cx, cy + 18);
}

/* ==========================================================================
   7. KOLUMNY 3D — PORÓWNANIE 5 LEGALNYCH GIEŁD MiCA
   ========================================================================== */
export function drawExchanges3DPillars(canvas, exchanges) {
  const setup = setupHiDPI(canvas);
  if (!setup || !exchanges?.length) return;
  const { ctx, width, height } = setup;
  const pad = { top: 30, right: 24, bottom: 54, left: 52 };
  const pw = width - pad.left - pad.right;
  const ph = height - pad.top - pad.bottom;

  const maxAssets = Math.max(100, ...exchanges.map((e) => e.listedAssetsCount || 0));
  const floorY = pad.top + ph;

  // Podłoga 3D
  const floorGrad = ctx.createLinearGradient(0, floorY - 8, 0, floorY + 24);
  floorGrad.addColorStop(0, 'rgba(56, 189, 248, 0.16)');
  floorGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(pad.left, floorY, pw, 22);

  // Siatka pozioma
  ctx.strokeStyle = PALETTE.grid;
  ctx.font = '500 10.5px "JetBrains Mono", monospace';
  ctx.fillStyle = PALETTE.muted;
  for (let i = 0; i <= 4; i++) {
    const val = Math.round((maxAssets / 4) * i);
    const y = floorY - (i / 4) * ph;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + pw, y);
    ctx.stroke();
    ctx.textAlign = 'right';
    ctx.fillText(`${val}`, pad.left - 8, y + 3);
  }

  const slotW = pw / exchanges.length;
  const barW = Math.min(48, slotW * 0.48);

  exchanges.forEach((ex, i) => {
    const cx = pad.left + slotW * i + slotW / 2;
    const h = Math.max(10, ((ex.listedAssetsCount || 0) / maxAssets) * (ph - 12));
    const x = cx - barW / 2 - 5;
    const y = floorY - h;

    draw3DBox(ctx, x, y, barW, h, 12, 8, ex.accentColor || '#3B82F6', 0.36);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 11.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${ex.listedAssetsCount} akt.`, cx + 2, y - 14);

    ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(ex.shortName, cx, floorY + 20);
    ctx.fillStyle = PALETTE.up;
    ctx.font = '600 10.5px "JetBrains Mono", monospace';
    ctx.fillText(ex.btcPrice ? fmtPrice(ex.btcPrice) : 'offline', cx, floorY + 36);
  });
}

/* ==========================================================================
   8. TRZY NAJSILNIEJSZE WSKAŹNIKI NA PEŁNĄ SZEROKOŚĆ Z DOKŁADNYM POKRYCIEM OSI X
      (RSI 14 · MACD 12/26/9 · ŚREDNIE KROCZĄCE EMA 9/21/50)
   ========================================================================== */
function drawAlignedGuides(ctx, pad, pw, ph, historyLen, totalSlots, hoverIdx, timeTicks = 5) {
  const rx = (i) => pad.left + ((i + 0.5) / Math.max(1, totalSlots)) * pw;
  // Pionowe linie siatki czasowej zsynchronizowane 1:1 z głównym wykresem ceny
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.10)';
  ctx.lineWidth = 1;
  for (let i = 1; i < timeTicks; i++) {
    const idx = Math.min(totalSlots - 1, Math.floor((i / timeTicks) * (totalSlots - 1)));
    const gx = rx(idx);
    ctx.beginPath();
    ctx.moveTo(gx, pad.top);
    ctx.lineTo(gx, pad.top + ph);
    ctx.stroke();
  }
  if (totalSlots > historyLen) {
    const splitX = rx(historyLen - 0.5);
    ctx.fillStyle = 'rgba(16, 185, 129, 0.05)';
    ctx.fillRect(splitX, pad.top, pad.left + pw - splitX, ph);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.36)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(splitX, pad.top);
    ctx.lineTo(splitX, pad.top + ph);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (hoverIdx != null && hoverIdx >= 0 && hoverIdx < totalSlots) {
    const hx = rx(hoverIdx);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.5)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(hx, pad.top);
    ctx.lineTo(hx, pad.top + ph);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function attachAlignedHover(canvas, pad, pw, totalSlots, maxIdx, onHoverIdx) {
  if (!onHoverIdx) return;
  let lastEmit = undefined;
  let rafId = 0;
  const emit = (next) => {
    if (next === lastEmit) return;
    lastEmit = next;
    onHoverIdx(next);
  };
  const updateFromClientX = (clientX) => {
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      const rect = canvas.getBoundingClientRect();
      const mx = clientX - rect.left;
      if (mx < pad.left || mx > pad.left + pw) return emit(null);
      const idx = Math.floor(((mx - pad.left) / pw) * totalSlots);
      emit(idx >= 0 && idx < maxIdx ? idx : null);
    });
  };
  canvas.onmousemove = (e) => updateFromClientX(e.clientX);
  canvas.onmouseleave = () => emit(null);
  canvas.ontouchstart = (e) => {
    if (e.touches?.[0]) updateFromClientX(e.touches[0].clientX);
  };
  canvas.ontouchmove = (e) => {
    if (e.touches?.[0]) updateFromClientX(e.touches[0].clientX);
  };
  canvas.ontouchend = () => emit(null);
}

export function drawRsi3D(canvas, rsiArr, opts = {}) {
  const setup = setupHiDPI(canvas);
  if (!setup || !rsiArr?.length) return;
  const { ctx, width, height } = setup;
  const pad = getResponsivePad(
    { top: 10, right: opts.padRight ?? DETAIL_PAD.right, bottom: 10, left: opts.padLeft ?? DETAIL_PAD.left },
    width
  );
  const pw = width - pad.left - pad.right;
  const ph = height - pad.top - pad.bottom;
  const slots = opts.totalSlots || rsiArr.length;
  const rx = (i) => pad.left + ((i + 0.5) / Math.max(1, slots)) * pw;

  // Dynamiczne rozciągnięcie pionowe osi Y wokół realnego zakresu RSI (z zachowaniem stref 30 / 50 / 70), aby krzywa wypełniała wysokość panelu
  const validVals = rsiArr.filter((v) => v != null && Number.isFinite(v));
  const dataMin = validVals.length ? Math.min(...validVals) : 30;
  const dataMax = validVals.length ? Math.max(...validVals) : 70;
  const yMin = Math.max(0, Math.min(22, Math.floor(dataMin - 6)));
  const yMax = Math.min(100, Math.max(78, Math.ceil(dataMax + 6)));
  const ry = (v) => pad.top + ph - ((Math.max(yMin, Math.min(yMax, v)) - yMin) / Math.max(1, yMax - yMin)) * ph;

  ctx.fillStyle = 'rgba(239, 68, 68, 0.13)';
  ctx.fillRect(pad.left, ry(yMax), pw, Math.max(0, ry(70) - ry(yMax)));
  ctx.fillStyle = 'rgba(16, 185, 129, 0.15)';
  ctx.fillRect(pad.left, ry(30), pw, Math.max(0, ry(yMin) - ry(30)));

  const levels = height >= 150 ? [30, 44, 50, 70] : [30, 50, 70];
  levels.forEach((lvl) => {
    ctx.strokeStyle =
      lvl === 50
        ? PALETTE.gridBright
        : lvl === 44
        ? 'rgba(251, 191, 36, 0.42)'
        : lvl === 30
        ? 'rgba(52,211,153,0.52)'
        : 'rgba(248,113,113,0.52)';
    ctx.lineWidth = lvl === 44 ? 1 : 1.1;
    ctx.setLineDash(lvl === 50 ? [3, 3] : [5, 4]);
    ctx.beginPath();
    ctx.moveTo(pad.left, ry(lvl));
    ctx.lineTo(pad.left + pw, ry(lvl));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = lvl === 44 ? PALETTE.amber : PALETTE.muted;
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(lvl === 44 ? 'Wyj. 44' : `RSI ${lvl}`, pad.left + pw + 8, ry(lvl) + 3);
  });

  drawAlignedGuides(ctx, pad, pw, ph, rsiArr.length, slots, opts.hoverIdx);

  // Delikatne wypełnienie 3D pod linią RSI dla lepszej separacji wizualnej
  const validPts = [];
  rsiArr.forEach((v, i) => {
    if (v != null && Number.isFinite(v)) validPts.push({ x: rx(i), y: ry(v), v });
  });
  if (validPts.length >= 2) {
    const areaGrad = ctx.createLinearGradient(0, pad.top, 0, pad.top + ph);
    areaGrad.addColorStop(0, 'rgba(196, 181, 253, 0.30)');
    areaGrad.addColorStop(0.55, 'rgba(167, 139, 250, 0.12)');
    areaGrad.addColorStop(1, 'rgba(15, 23, 42, 0.0)');
    ctx.beginPath();
    ctx.moveTo(validPts[0].x, validPts[0].y);
    validPts.forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.lineTo(validPts[validPts.length - 1].x, pad.top + ph);
    ctx.lineTo(validPts[0].x, pad.top + ph);
    ctx.closePath();
    ctx.fillStyle = areaGrad;
    ctx.fill();

    // Ciemna otoczka 3D eliminująca zlewanie z tłem
    ctx.beginPath();
    validPts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y + 2.5) : ctx.lineTo(p.x, p.y + 2.5)));
    ctx.strokeStyle = 'rgba(2, 6, 16, 0.85)';
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.save();
    ctx.shadowColor = 'rgba(196, 181, 253, 0.9)';
    ctx.shadowBlur = 11;
    ctx.beginPath();
    validPts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.strokeStyle = '#E9D5FF';
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();

    const lastPt = validPts[validPts.length - 1];
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(lastPt.x, lastPt.y, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  if (opts.hoverIdx != null && rsiArr[opts.hoverIdx] != null) {
    const hv = rsiArr[opts.hoverIdx];
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(rx(opts.hoverIdx), ry(hv), 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Zaznaczenie wykrytych dywergencji RSI bezpośrednio na wykresie RSI (odkolizyjne etykiety)
  const rsiDivs = (opts.divergences || []).filter((d) => d.indicator === 'RSI');
  const rsiLblBoxes = [];
  rsiDivs.forEach((d) => {
    if (rsiArr[d.idx1] == null || rsiArr[d.idx2] == null) return;
    const isBull = d.direction === 'bullish';
    const col = isBull ? '#34D399' : '#F87171';
    const x1 = rx(d.idx1);
    const y1 = ry(rsiArr[d.idx1]);
    const x2 = rx(d.idx2);
    const y2 = ry(rsiArr[d.idx2]);
    ctx.save();
    ctx.shadowColor = col;
    ctx.shadowBlur = 9;
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.2;
    if (d.kind === 'hidden') ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);
    [
      [x1, y1],
      [x2, y2]
    ].forEach(([px, py]) => {
      ctx.beginPath();
      ctx.arc(px, py, 3.8, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1;
      ctx.stroke();
    });
    ctx.restore();
    const txt = isBull ? '↗ Dyw. RSI ↑' : '↘ Dyw. RSI ↓';
    ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
    const tw = ctx.measureText(txt).width + 8;
    const cx = Math.max(pad.left + tw / 2, Math.min(pad.left + pw - tw / 2, (x1 + x2) / 2));
    let cy = isBull ? Math.min(pad.top + ph - 3, Math.max(y1, y2) + 12) : Math.max(pad.top + 10, Math.min(y1, y2) - 6);
    if (rsiLblBoxes.some((b) => Math.abs(cx - b.cx) < (tw + b.tw) / 2 + 4 && Math.abs(cy - b.cy) < 13)) {
      cy = isBull ? Math.max(pad.top + 11, Math.min(y1, y2) - 7) : Math.min(pad.top + ph - 3, Math.max(y1, y2) + 12);
    }
    rsiLblBoxes.push({ cx, cy, tw });
    ctx.fillStyle = col;
    ctx.textAlign = 'center';
    ctx.fillText(txt, cx, cy);
  });

  attachAlignedHover(canvas, pad, pw, slots, rsiArr.length, opts.onHoverIdx);
}

export function drawMacd3D(canvas, macdArr, signalArr, histArr, opts = {}) {
  const setup = setupHiDPI(canvas);
  if (!setup || !histArr?.length) return;
  const { ctx, width, height } = setup;
  const pad = getResponsivePad(
    { top: 10, right: opts.padRight ?? DETAIL_PAD.right, bottom: 10, left: opts.padLeft ?? DETAIL_PAD.left },
    width
  );
  const pw = width - pad.left - pad.right;
  const ph = height - pad.top - pad.bottom;
  const slots = opts.totalSlots || histArr.length;

  const allVals = [...(macdArr || []), ...(signalArr || []), ...(histArr || [])].filter(Number.isFinite);
  const maxAbs = Math.max(1e-9, ...allVals.map((v) => Math.abs(v))) * 1.08;
  const rx = (i) => pad.left + ((i + 0.5) / Math.max(1, slots)) * pw;
  const ry = (v) => pad.top + ph / 2 - (v / maxAbs) * (ph / 2);
  const zeroY = ry(0);

  ctx.strokeStyle = PALETTE.gridBright;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(pad.left, zeroY);
  ctx.lineTo(pad.left + pw, zeroY);
  ctx.stroke();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '600 10px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('0,00', pad.left + pw + 8, zeroY + 3);
  ctx.fillStyle = PALETTE.up;
  ctx.fillText('+pęd', pad.left + pw + 8, pad.top + 10);
  ctx.fillStyle = PALETTE.down;
  ctx.fillText('−pęd', pad.left + pw + 8, pad.top + ph - 2);

  drawAlignedGuides(ctx, pad, pw, ph, histArr.length, slots, opts.hoverIdx);

  // Słupki histogramu 3D półprzezroczyste w tle, aby linie MACD i Sygnał były zawsze ostro oddzielone
  const bw = Math.max(3, Math.min(14, (pw / Math.max(1, slots)) * 0.56));
  ctx.save();
  ctx.globalAlpha = 0.72;
  histArr.forEach((v, i) => {
    if (!Number.isFinite(v)) return;
    const x = rx(i) - bw / 2;
    const y = ry(v);
    const top = Math.min(y, zeroY);
    const h = Math.max(2, Math.abs(zeroY - y));
    const isPos = v >= 0;
    const grad = ctx.createLinearGradient(x, top, x + bw, top + h);
    if (isPos) {
      grad.addColorStop(0, '#6EE7B7');
      grad.addColorStop(0.5, '#10B981');
      grad.addColorStop(1, '#065F46');
    } else {
      grad.addColorStop(0, '#991B1B');
      grad.addColorStop(0.5, '#EF4444');
      grad.addColorStop(1, '#FCA5A5');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(x, top, bw, h);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(x + bw, top + 1, 2, h);
  });
  ctx.restore();

  // Linie MACD (ciągła błękitna) i Sygnał (przerywana złota) z ciemną otoczką 3D, żeby nigdy się nie zlewały
  const drawCrispLine = (arr, color, glow, widthPx, dash = []) => {
    if (!arr?.length) return;
    ctx.save();
    ctx.beginPath();
    arr.forEach((v, i) => {
      if (!Number.isFinite(v)) return;
      if (i === 0) ctx.moveTo(rx(i), ry(v));
      else ctx.lineTo(rx(i), ry(v));
    });
    ctx.strokeStyle = 'rgba(2, 6, 16, 0.90)';
    ctx.lineWidth = widthPx + 2.6;
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.shadowColor = glow;
    ctx.shadowBlur = 9;
    ctx.setLineDash(dash);
    ctx.strokeStyle = color;
    ctx.lineWidth = widthPx;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  };
  drawCrispLine(signalArr, '#FBBF24', 'rgba(251, 191, 36, 0.78)', 2.2, [7, 4]);
  drawCrispLine(macdArr, '#38BDF8', 'rgba(56, 189, 248, 0.90)', 2.7, []);

  if (opts.hoverIdx != null && Number.isFinite(macdArr?.[opts.hoverIdx])) {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(rx(opts.hoverIdx), ry(macdArr[opts.hoverIdx]), 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Zaznaczenie wykrytych dywergencji MACD bezpośrednio na histogramie MACD (odkolizyjne etykiety)
  const macdDivs = (opts.divergences || []).filter((d) => d.indicator === 'MACD');
  const macdLblBoxes = [];
  macdDivs.forEach((d) => {
    if (!Number.isFinite(histArr[d.idx1]) || !Number.isFinite(histArr[d.idx2])) return;
    const isBull = d.direction === 'bullish';
    const col = isBull ? '#34D399' : '#F87171';
    const x1 = rx(d.idx1);
    const y1 = ry(histArr[d.idx1]);
    const x2 = rx(d.idx2);
    const y2 = ry(histArr[d.idx2]);
    ctx.save();
    ctx.shadowColor = col;
    ctx.shadowBlur = 9;
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    [
      [x1, y1],
      [x2, y2]
    ].forEach(([px, py]) => {
      ctx.beginPath();
      ctx.arc(px, py, 3.8, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1;
      ctx.stroke();
    });
    ctx.restore();
    const txt = isBull ? '↗ Dyw. MACD ↑' : '↘ Dyw. MACD ↓';
    ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
    const tw = ctx.measureText(txt).width + 8;
    const cx = Math.max(pad.left + tw / 2, Math.min(pad.left + pw - tw / 2, (x1 + x2) / 2));
    let cy = isBull ? Math.min(pad.top + ph - 3, Math.max(y1, y2) + 12) : Math.max(pad.top + 10, Math.min(y1, y2) - 6);
    if (macdLblBoxes.some((b) => Math.abs(cx - b.cx) < (tw + b.tw) / 2 + 4 && Math.abs(cy - b.cy) < 13)) {
      cy = isBull ? Math.max(pad.top + 11, Math.min(y1, y2) - 7) : Math.min(pad.top + ph - 3, Math.max(y1, y2) + 12);
    }
    macdLblBoxes.push({ cx, cy, tw });
    ctx.fillStyle = col;
    ctx.textAlign = 'center';
    ctx.fillText(txt, cx, cy);
  });

  attachAlignedHover(canvas, pad, pw, slots, histArr.length, opts.onHoverIdx);
}

export function drawMovingAverages3D(canvas, pricesArr, ema9Arr, ema21Arr, ema50Arr, opts = {}) {
  const setup = setupHiDPI(canvas);
  if (!setup || !ema9Arr?.length || !ema21Arr?.length) return;
  const { ctx, width, height } = setup;
  const showTimeAxis = Boolean(opts.candles?.length);
  const pad = getResponsivePad(
    {
      top: 10,
      right: opts.padRight ?? DETAIL_PAD.right,
      bottom: showTimeAxis ? 24 : 10,
      left: opts.padLeft ?? DETAIL_PAD.left
    },
    width
  );
  const pw = width - pad.left - pad.right;
  const ph = height - pad.top - pad.bottom;

  const n = Math.min(ema9Arr.length, ema21Arr.length);
  const slots = opts.totalSlots || n;
  const all = [...(pricesArr || []), ...ema9Arr, ...ema21Arr, ...(ema50Arr || [])].filter(Number.isFinite);
  if (!all.length) return;
  const rawMin = Math.min(...all);
  const rawMax = Math.max(...all);
  const spread = Math.max(rawMax - rawMin, rawMin * 0.008);
  const minV = rawMin - spread * 0.05;
  const maxV = rawMax + spread * 0.05;
  const rx = (i) => pad.left + ((i + 0.5) / Math.max(1, slots)) * pw;
  const ry = (v) => pad.top + ph - ((v - minV) / Math.max(1e-9, maxV - minV)) * ph;

  ctx.strokeStyle = PALETTE.grid;
  const gridSteps = height >= 160 ? 3 : 2;
  for (let i = 0; i <= gridSteps; i++) {
    const val = minV + ((maxV - minV) * i) / gridSteps;
    const y = ry(val);
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + pw, y);
    ctx.stroke();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(fmtPrice(val), pad.left + pw + 8, y + 3);
  }

  drawAlignedGuides(ctx, pad, pw, ph, n, slots, opts.hoverIdx);

  // Subtelna półprzezroczysta wstęga między EMA 9 i EMA 21 (nie zasłania linii)
  for (let i = 1; i < n; i++) {
    const bullish = ema9Arr[i] >= ema21Arr[i];
    ctx.beginPath();
    ctx.moveTo(rx(i - 1), ry(ema9Arr[i - 1]));
    ctx.lineTo(rx(i), ry(ema9Arr[i]));
    ctx.lineTo(rx(i), ry(ema21Arr[i]));
    ctx.lineTo(rx(i - 1), ry(ema21Arr[i - 1]));
    ctx.closePath();
    ctx.fillStyle = bullish ? 'rgba(16, 185, 129, 0.17)' : 'rgba(239, 68, 68, 0.16)';
    ctx.fill();
  }

  // Wyraźna separacja każdej linii: ciemna otoczka + odmienne grubości i styl kreskowania
  const drawS = (arr, color, wPx, glow, dash = [], casing = true) => {
    if (!arr?.length) return;
    ctx.save();
    ctx.beginPath();
    arr.slice(0, n).forEach((v, i) => {
      if (!Number.isFinite(v)) return;
      if (i === 0) ctx.moveTo(rx(i), ry(v));
      else ctx.lineTo(rx(i), ry(v));
    });
    if (casing) {
      ctx.strokeStyle = 'rgba(2, 6, 16, 0.90)';
      ctx.lineWidth = wPx + 2.6;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
    if (glow) {
      ctx.shadowColor = glow;
      ctx.shadowBlur = 9;
    }
    ctx.setLineDash(dash);
    ctx.strokeStyle = color;
    ctx.lineWidth = wPx;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  };

  drawS(pricesArr, 'rgba(226, 232, 240, 0.44)', 1.2, null, [2, 3], false);
  drawS(ema50Arr, '#FBBF24', 2.1, 'rgba(251, 191, 36, 0.60)', [9, 4], true);
  drawS(ema21Arr, '#38BDF8', 2.4, 'rgba(56, 189, 248, 0.78)', [], true);
  drawS(ema9Arr, '#34D399', 2.9, 'rgba(52, 211, 153, 0.92)', [], true);

  // Odkolizyjne znaczniki końcowe EMA 9 / EMA 21 / EMA 50 przy końcu serii
  const endIdx = n - 1;
  const endLabels = [
    { name: 'EMA9', val: ema9Arr[endIdx], color: '#34D399' },
    { name: 'EMA21', val: ema21Arr[endIdx], color: '#38BDF8' },
    { name: 'EMA50', val: ema50Arr?.[endIdx], color: '#FBBF24' }
  ]
    .filter((x) => Number.isFinite(x.val))
    .map((x) => ({ ...x, y: ry(x.val) }))
    .sort((a, b) => a.y - b.y);

  for (let i = 1; i < endLabels.length; i++) {
    if (endLabels[i].y - endLabels[i - 1].y < 14) {
      endLabels[i].y = Math.min(pad.top + ph - 4, endLabels[i - 1].y + 14);
    }
  }
  const endX = rx(endIdx);
  ctx.font = '700 9.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  endLabels.forEach((lbl) => {
    const lx = Math.min(pad.left + pw - 38, endX + 6);
    ctx.fillStyle = 'rgba(4, 8, 16, 0.90)';
    ctx.beginPath();
    ctx.roundRect(lx - 2, lbl.y - 8, 38, 13, 3);
    ctx.fill();
    ctx.fillStyle = lbl.color;
    ctx.fillText(lbl.name, lx + 1, lbl.y + 2);
  });

  if (opts.hoverIdx != null && Number.isFinite(ema9Arr?.[opts.hoverIdx])) {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(rx(opts.hoverIdx), ry(ema9Arr[opts.hoverIdx]), 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Wspólna oś czasu X na spodzie Trendu kroczącego (1:1 z głównym wykresem ceny)
  if (showTimeAxis) {
    const candles = opts.candles;
    const forecast = opts.forecast || [];
    const timeTicks = opts.interval === '1d' ? 5 : 4;
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '500 10px "JetBrains Mono", monospace';
    for (let i = 0; i <= timeTicks; i++) {
      const idx = Math.min(slots - 1, Math.floor((i / timeTicks) * (slots - 1)));
      const item = idx < candles.length ? candles[idx] : forecast[idx - candles.length];
      if (!item) continue;
      const label = fmtDateLabel(item.t, opts.interval || '1d');
      ctx.textAlign = i === 0 ? 'left' : i === timeTicks ? 'right' : 'center';
      ctx.fillText(label, i === 0 ? pad.left : i === timeTicks ? pad.left + pw : rx(idx), height - 7);
    }
  }
  attachAlignedHover(canvas, pad, pw, slots, n, opts.onHoverIdx);
}

/* ==========================================================================
   9. WYKRES 3D POWTARZALNOŚCI HISTORYCZNYCH FAL WZROSTOWYCH (90–180 DNI)
   ========================================================================== */
export function drawHistoricalWaves3D(canvas, wavesData) {
  const setup = setupHiDPI(canvas);
  if (!setup) return;
  const { ctx, width, height } = setup;
  const waves = wavesData?.waves || [];

  if (!waves.length) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Brak ukończonych fal wzrostowych > +7% w tym oknie historii.', width / 2, height / 2);
    return;
  }

  const pad = { top: 28, right: 20, bottom: 44, left: 48 };
  const pw = width - pad.left - pad.right;
  const ph = height - pad.top - pad.bottom;
  const floorY = pad.top + ph;
  const maxGain = Math.max(15, Math.ceil(Math.max(...waves.map((w) => w.gainPct)) / 10) * 10 + 5);

  ctx.strokeStyle = PALETTE.grid;
  ctx.font = '500 10px "JetBrains Mono", monospace';
  ctx.fillStyle = PALETTE.muted;
  for (let i = 0; i <= 3; i++) {
    const val = (maxGain / 3) * i;
    const y = floorY - (i / 3) * ph;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + pw, y);
    ctx.stroke();
    ctx.textAlign = 'right';
    ctx.fillText(`+${val.toFixed(0)}%`, pad.left - 8, y + 3);
  }

  // Średnia fala wzrostowa (złota linia + czysta odznaka w górnym lewym rogu bez nachodzenia na słupki)
  if (wavesData.avgRallyPct > 0) {
    const avgY = floorY - (wavesData.avgRallyPct / maxGain) * ph;
    ctx.strokeStyle = PALETTE.amber;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(pad.left, avgY);
    ctx.lineTo(pad.left + pw, avgY);
    ctx.stroke();
    ctx.setLineDash([]);

    const avgLabel = `Średnia fala: +${wavesData.avgRallyPct}%`;
    ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
    const tw = ctx.measureText(avgLabel).width + 12;
    ctx.fillStyle = 'rgba(4, 8, 16, 0.9)';
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.roundRect(pad.left + 4, 6, tw, 16, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.amberBright;
    ctx.textAlign = 'left';
    ctx.fillText(avgLabel, pad.left + 10, 17);
  }

  const slotW = pw / waves.length;
  const barW = Math.min(36, Math.max(14, slotW * 0.54));

  waves.forEach((w, i) => {
    const cx = pad.left + slotW * i + slotW / 2;
    const h = Math.max(8, (w.gainPct / maxGain) * (ph - 8));
    const x = cx - barW / 2 - 4;
    const y = floorY - h;

    draw3DBox(ctx, x, y, barW, h, 8, 6, w.active ? '#3B82F6' : '#10B981', 0.38);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`+${w.gainPct}%`, cx + 2, y - 10);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.fillText(w.label, cx, floorY + 15);
    ctx.fillStyle = PALETTE.up;
    ctx.fillText(`${w.durationDays}d`, cx, floorY + 29);
  });
}

/* ==========================================================================
   10. WYKRES 3D TRAFNOŚCI PROGNOZ (TREND TYGODNIOWY 7 DNI + LINIA PROGU 80%)
   ========================================================================== */
export function drawAccuracyTrend3D(canvas, accuracyReport) {
  const setup = setupHiDPI(canvas);
  if (!setup || !accuracyReport?.dailySeries?.length) return;
  const { ctx, width, height } = setup;

  const series = accuracyReport.dailySeries;
  const threshold = accuracyReport.thresholdPct ?? 80;
  const pad = { top: 34, right: 24, bottom: 50, left: 48 };
  const pw = width - pad.left - pad.right;
  const ph = height - pad.top - pad.bottom;
  const floorY = pad.top + ph;
  const yOf = (pct) => floorY - (Math.max(0, Math.min(100, pct)) / 100) * ph;

  // Strefy: powyżej 80% szmaragdowa (akceptowalna), poniżej 80% delikatna czerwień (wymagane douczanie)
  const y80 = yOf(threshold);
  const aboveGrad = ctx.createLinearGradient(0, pad.top, 0, y80);
  aboveGrad.addColorStop(0, 'rgba(16, 185, 129, 0.20)');
  aboveGrad.addColorStop(1, 'rgba(16, 185, 129, 0.05)');
  ctx.fillStyle = aboveGrad;
  ctx.fillRect(pad.left, pad.top, pw, y80 - pad.top);

  const belowGrad = ctx.createLinearGradient(0, y80, 0, floorY);
  belowGrad.addColorStop(0, 'rgba(239, 68, 68, 0.08)');
  belowGrad.addColorStop(1, 'rgba(239, 68, 68, 0.02)');
  ctx.fillStyle = belowGrad;
  ctx.fillRect(pad.left, y80, pw, floorY - y80);

  // Perspektywiczna podłoga 3D
  const floorGrad = ctx.createLinearGradient(0, floorY - 4, 0, floorY + 22);
  floorGrad.addColorStop(0, 'rgba(96, 165, 250, 0.16)');
  floorGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(pad.left, floorY, pw, 20);

  // Siatka 0% .. 100%
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  ctx.font = '500 10.5px "JetBrains Mono", monospace';
  ctx.fillStyle = PALETTE.muted;
  [0, 25, 50, 75, 100].forEach((lvl) => {
    const y = yOf(lvl);
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + pw, y);
    ctx.stroke();
    ctx.textAlign = 'right';
    ctx.fillText(`${lvl}%`, pad.left - 8, y + 3.5);
  });

  // 7 dziennych kolumn 3D
  const slotW = pw / series.length;
  const barW = Math.min(46, Math.max(20, slotW * 0.48));
  const tops = [];

  series.forEach((d, i) => {
    const cx = pad.left + slotW * i + slotW / 2;
    const val = Math.max(0, Math.min(100, d.accuracyPct || 0));
    const h = Math.max(6, (val / 100) * ph);
    const x = cx - barW / 2 - 5;
    const y = floorY - h;

    const colHex = val >= threshold ? '#10B981' : val >= 60 ? '#F59E0B' : '#EF4444';
    draw3DBox(ctx, x, y, barW, h, 10, 7, colHex, val >= threshold ? 0.42 : 0.28);

    tops.push({ x: cx, y: y - 4, val });

    // Wartość % nad słupkiem
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 11.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${val}%`, cx + 2, Math.max(pad.top + 10, y - 12));

    // Dzień + stosunek trafień pod osią
    ctx.fillStyle = i === series.length - 1 ? '#FFFFFF' : '#CBD5E1';
    ctx.font = i === series.length - 1 ? '700 11px "Plus Jakarta Sans", sans-serif' : '600 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(d.shortDate || d.dateLabel, cx, floorY + 18);

    ctx.fillStyle = val >= threshold ? PALETTE.up : PALETTE.muted;
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.fillText(`${d.hits}/${d.total}`, cx, floorY + 33);
  });

  // Świetlista wstęga 3D trendu tygodniowego nad kolumnami
  if (tops.length >= 2) {
    const isPos = accuracyReport.weeklyTrendDirection === 'positive';
    const isNeg = accuracyReport.weeklyTrendDirection === 'negative';
    const ribbonColor = isPos ? '#6EE7B7' : isNeg ? '#FCA5A5' : '#93C5FD';

    ctx.save();
    ctx.shadowColor = isPos ? 'rgba(52, 211, 153, 0.9)' : isNeg ? 'rgba(248, 113, 113, 0.9)' : 'rgba(96, 165, 250, 0.85)';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    tops.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.strokeStyle = ribbonColor;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.restore();

    tops.forEach((p) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.6, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Wyraźna świetlista belka progu minimum 80%
  ctx.save();
  ctx.shadowColor = 'rgba(251, 191, 36, 0.85)';
  ctx.shadowBlur = 10;
  ctx.strokeStyle = '#FBBF24';
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 4]);
  ctx.beginPath();
  ctx.moveTo(pad.left, y80);
  ctx.lineTo(pad.left + pw, y80);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Odznaka progu 80% w prawym górnym rogu
  const thLabel = `Próg minimum: ${threshold}% (3 dni z rzędu odblokowują Top 8)`;
  ctx.font = '700 10.5px "Plus Jakarta Sans", sans-serif';
  const tw = ctx.measureText(thLabel).width + 14;
  const rx = pad.left + pw - tw - 2;
  const ry = 6;
  ctx.fillStyle = 'rgba(6, 10, 18, 0.92)';
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(rx, ry, tw, 18, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FDE68A';
  ctx.textAlign = 'left';
  ctx.fillText(thLabel, rx + 7, ry + 12.5);

  // Odznaka kierunku trendu tygodniowego w lewym górnym rogu
  const dirLabel =
    accuracyReport.weeklyTrendDirection === 'positive'
      ? `↗ Trend 7d: POZYTYWNY (+${accuracyReport.weeklyTrendDeltaPct} pp)`
      : accuracyReport.weeklyTrendDirection === 'negative'
      ? `↘ Trend 7d: NEGATYWNY (${accuracyReport.weeklyTrendDeltaPct} pp)`
      : '→ Trend 7d: STABILNY';
  const dtw = ctx.measureText(dirLabel).width + 14;
  const dCol =
    accuracyReport.weeklyTrendDirection === 'positive'
      ? PALETTE.up
      : accuracyReport.weeklyTrendDirection === 'negative'
      ? PALETTE.down
      : PALETTE.accent;
  ctx.fillStyle = 'rgba(6, 10, 18, 0.92)';
  ctx.strokeStyle = dCol;
  ctx.beginPath();
  ctx.roundRect(pad.left + 2, ry, dtw, 18, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = dCol;
  ctx.fillText(dirLabel, pad.left + 9, ry + 12.5);
}

/* ==========================================================================
   11. WYKRES PORÓWNAWCZY 3D: S&P 500 (^GSPC) VS BITCOIN (BTC) — KONTEKST MAKRO 321 CRYPTO
   ========================================================================== */
export function drawSp500VsBtc3D(canvas, macroContext) {
  const setup = setupHiDPI(canvas);
  const series = macroContext?.sp500VsBtc?.series || [];
  if (!setup) return;
  const { ctx, width, height } = setup;

  if (series.length < 4) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Pobieranie zsynchronizowanych sesji S&P 500 vs Bitcoin (BTC)…', width / 2, height / 2);
    return;
  }

  const pad = { top: 30, right: 82, bottom: 34, left: 18 };
  const pw = width - pad.left - pad.right;
  const ph = height - pad.top - pad.bottom;

  const allVals = series.flatMap((p) => [p.sp500Idx, p.btcIdx, 100]);
  const rawMin = Math.min(...allVals);
  const rawMax = Math.max(...allVals);
  const span = Math.max(4, rawMax - rawMin);
  const minV = rawMin - span * 0.1;
  const maxV = rawMax + span * 0.1;

  const rx = (i) => pad.left + (i / Math.max(1, series.length - 1)) * pw;
  const ry = (v) => pad.top + ph - ((v - minV) / Math.max(1e-9, maxV - minV)) * ph;

  // Siatka % zmiany względem początku okna (Baza = 100 → 0%)
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  ctx.font = '500 10px "JetBrains Mono", monospace';
  ctx.fillStyle = PALETTE.muted;
  ctx.textAlign = 'left';
  for (let i = 0; i <= 4; i++) {
    const v = minV + ((maxV - minV) * i) / 4;
    const y = ry(v);
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + pw, y);
    ctx.stroke();
    const rel = v - 100;
    ctx.fillText(`${rel >= 0 ? '+' : ''}${rel.toFixed(1)}%`, pad.left + pw + 8, y + 3.5);
  }

  // Linia bazowa 0% (100 pkt)
  const y0 = ry(100);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(pad.left, y0);
  ctx.lineTo(pad.left + pw, y0);
  ctx.stroke();
  ctx.setLineDash([]);

  // Cieniowana strefa rozbieżności (spread S&P 500 vs BTC)
  for (let i = 1; i < series.length; i++) {
    const btcAhead = series[i].btcIdx >= series[i].sp500Idx;
    ctx.beginPath();
    ctx.moveTo(rx(i - 1), ry(series[i - 1].btcIdx));
    ctx.lineTo(rx(i), ry(series[i].btcIdx));
    ctx.lineTo(rx(i), ry(series[i].sp500Idx));
    ctx.lineTo(rx(i - 1), ry(series[i - 1].sp500Idx));
    ctx.closePath();
    ctx.fillStyle = btcAhead ? 'rgba(16, 185, 129, 0.16)' : 'rgba(251, 191, 36, 0.15)';
    ctx.fill();
  }

  // Rysowanie obu wstęg 3D z ciemną otoczką (zero zlewania!)
  const drawRibbon = (key, color, glow, widthPx) => {
    ctx.beginPath();
    series.forEach((p, i) => (i === 0 ? ctx.moveTo(rx(i), ry(p[key]) + 3) : ctx.lineTo(rx(i), ry(p[key]) + 3)));
    ctx.strokeStyle = 'rgba(2, 6, 16, 0.88)';
    ctx.lineWidth = widthPx + 2.8;
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.save();
    ctx.shadowColor = glow;
    ctx.shadowBlur = 11;
    ctx.beginPath();
    series.forEach((p, i) => (i === 0 ? ctx.moveTo(rx(i), ry(p[key])) : ctx.lineTo(rx(i), ry(p[key]))));
    ctx.strokeStyle = color;
    ctx.lineWidth = widthPx;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  };

  drawRibbon('sp500Idx', '#FBBF24', 'rgba(251, 191, 36, 0.85)', 2.5);
  drawRibbon('btcIdx', '#34D399', 'rgba(52, 211, 153, 0.90)', 2.8);

  // Odkolizyjne znaczniki końcowe S&P 500 i BTC
  const last = series[series.length - 1];
  const tags = [
    { name: `S&P 500 ${macroContext.sp500VsBtc.sp500PeriodPct >= 0 ? '+' : ''}${macroContext.sp500VsBtc.sp500PeriodPct}%`, y: ry(last.sp500Idx), color: '#FBBF24' },
    { name: `BTC ${macroContext.sp500VsBtc.btcPeriodPct >= 0 ? '+' : ''}${macroContext.sp500VsBtc.btcPeriodPct}%`, y: ry(last.btcIdx), color: '#34D399' }
  ].sort((a, b) => a.y - b.y);
  if (tags[1].y - tags[0].y < 16) {
    tags[1].y = Math.min(pad.top + ph - 4, tags[0].y + 16);
  }
  ctx.font = '700 10px "JetBrains Mono", monospace';
  tags.forEach((tg) => {
    const tw = ctx.measureText(tg.name).width + 10;
    const lx = pad.left + pw - tw - 4;
    ctx.fillStyle = 'rgba(4, 8, 16, 0.92)';
    ctx.strokeStyle = tg.color;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.roundRect(lx, tg.y - 8, tw, 15, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = tg.color;
    ctx.textAlign = 'left';
    ctx.fillText(tg.name, lx + 5, tg.y + 2.5);
  });

  // Oś dat na dole (bez przycinania)
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '500 10px "JetBrains Mono", monospace';
  const ticks = 4;
  for (let i = 0; i <= ticks; i++) {
    const idx = Math.floor((i / ticks) * (series.length - 1));
    ctx.textAlign = i === 0 ? 'left' : i === ticks ? 'right' : 'center';
    ctx.fillText(series[idx].label, rx(idx), height - 10);
  }

  // Górna odznaka korelacji 30d
  const corr = macroContext.sp500VsBtc.corr30d;
  const corrTxt = `Korelacja 30d (S&P 500 ↔ BTC): ${corr != null ? corr.toFixed(2) : '—'}`;
  ctx.font = '700 10.5px "Plus Jakarta Sans", sans-serif';
  const ctw = ctx.measureText(corrTxt).width + 14;
  ctx.fillStyle = 'rgba(4, 8, 16, 0.92)';
  ctx.strokeStyle = 'rgba(96, 165, 250, 0.55)';
  ctx.beginPath();
  ctx.roundRect(pad.left + 2, 6, ctw, 18, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#BFDBFE';
  ctx.textAlign = 'left';
  ctx.fillText(corrTxt, pad.left + 9, 18.5);
}

/* ==========================================================================
   12. OSCYLATOR CYKLI 3D (DOLNA FIOLETOWA KRZYWA CYKLICZNA — 321 CRYPTO 2:28)
   ========================================================================== */
export function drawCycleWave3D(canvas, cycleArr, opts = {}) {
  const setup = setupHiDPI(canvas);
  if (!setup || !cycleArr?.length) return;
  const { ctx, width, height } = setup;
  const pad = getResponsivePad(
    { top: 12, right: opts.padRight ?? DETAIL_PAD.right, bottom: 12, left: opts.padLeft ?? DETAIL_PAD.left },
    width
  );
  const pw = width - pad.left - pad.right;
  const ph = height - pad.top - pad.bottom;
  const slots = opts.totalSlots || cycleArr.length;
  const rx = (i) => pad.left + ((i + 0.5) / Math.max(1, slots)) * pw;
  const ry = (v) => pad.top + ph - (Math.max(0, Math.min(100, v)) / 100) * ph;

  ctx.fillStyle = 'rgba(239, 68, 68, 0.11)';
  ctx.fillRect(pad.left, ry(100), pw, ry(80) - ry(100));
  ctx.fillStyle = 'rgba(16, 185, 129, 0.13)';
  ctx.fillRect(pad.left, ry(20), pw, ry(0) - ry(20));

  [20, 50, 80].forEach((lvl) => {
    ctx.strokeStyle = lvl === 50 ? PALETTE.grid : lvl === 20 ? 'rgba(52,211,153,0.45)' : 'rgba(248,113,113,0.45)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(pad.left, ry(lvl));
    ctx.lineTo(pad.left + pw, ry(lvl));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`Cykl ${lvl}`, pad.left + pw + 8, ry(lvl) + 3);
  });

  drawAlignedGuides(ctx, pad, pw, ph, cycleArr.length, slots, opts.hoverIdx);

  const pts = [];
  cycleArr.forEach((v, i) => {
    if (v != null && Number.isFinite(v)) pts.push({ x: rx(i), y: ry(v) });
  });
  if (pts.length >= 2) {
    const grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + ph);
    grad.addColorStop(0, 'rgba(168, 85, 247, 0.30)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0.0)');
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    pts.forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.lineTo(pts[pts.length - 1].x, pad.top + ph);
    ctx.lineTo(pts[0].x, pad.top + ph);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.save();
    ctx.shadowColor = 'rgba(192, 132, 252, 0.92)';
    ctx.shadowBlur = 11;
    ctx.beginPath();
    pts.forEach((p, k) => (k === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.strokeStyle = '#C084FC';
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  }

  if (opts.hoverIdx != null && cycleArr[opts.hoverIdx] != null) {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(rx(opts.hoverIdx), ry(cycleArr[opts.hoverIdx]), 4, 0, Math.PI * 2);
    ctx.fill();
  }
  attachAlignedHover(canvas, pad, pw, slots, cycleArr.length, opts.onHoverIdx);
}

/* ==========================================================================
   13. PRZYSPIESZENIE I SPOWOLNIENIE RUCHU 3D (PRĘDKOŚĆ v + AKCELERACJA a = dv/dt)
   ========================================================================== */
export function computeMotionKinematics(pricesArr) {
  if (!Array.isArray(pricesArr) || pricesArr.length < 4) {
    return {
      velocity: [],
      accel: [],
      phases: [],
      inflections: [],
      last: { velocity: 0, accel: 0, phaseKey: 'neutral', phaseLabel: 'Neutralny', status: 'neutral' }
    };
  }
  const n = pricesArr.length;
  // Surowa prędkość (%/okres) z okna 2-świecowego (odporna na pojedynczy tick)
  const rawVel = new Array(n).fill(0);
  for (let i = 1; i < n; i++) {
    const prevIdx = Math.max(0, i - 2);
    const p0 = Number(pricesArr[prevIdx]);
    const p1 = Number(pricesArr[i]);
    const step = i - prevIdx;
    rawVel[i] = p0 > 1e-12 && Number.isFinite(p1) ? (((p1 - p0) / p0) * 100) / step : 0;
  }

  // Wygładzenie prędkości (EMA 3)
  const velocity = new Array(n).fill(0);
  const kV = 2 / (3 + 1);
  velocity[0] = rawVel[0];
  for (let i = 1; i < n; i++) {
    velocity[i] = rawVel[i] * kV + velocity[i - 1] * (1 - kV);
  }

  // Surowe przyspieszenie (druga pochodna a = dv/dt) wygładzone EMA 2
  const rawAcc = new Array(n).fill(0);
  for (let i = 1; i < n; i++) {
    rawAcc[i] = velocity[i] - velocity[i - 1];
  }
  const accel = new Array(n).fill(0);
  const kA = 2 / (2 + 1);
  accel[0] = rawAcc[0];
  for (let i = 1; i < n; i++) {
    accel[i] = rawAcc[i] * kA + accel[i - 1] * (1 - kA);
  }

  const phases = new Array(n);
  const inflections = [];
  for (let i = 0; i < n; i++) {
    const v = velocity[i];
    const a = accel[i];
    let phaseKey = 'accel_up';
    let phaseLabel = 'Przyspieszenie wzrostu';
    let status = 'up';
    if (v >= 0 && a >= 0) {
      phaseKey = 'accel_up';
      phaseLabel = '⚡ Przyspieszenie wzrostu';
      status = 'up';
    } else if (v >= 0 && a < 0) {
      phaseKey = 'decel_up';
      phaseLabel = '⚠ Spowolnienie wzrostu';
      status = 'warn';
    } else if (v < 0 && a >= 0) {
      phaseKey = 'decel_down';
      phaseLabel = '↺ Hamowanie spadku';
      status = 'accent';
    } else {
      phaseKey = 'accel_down';
      phaseLabel = '↓ Przyspieszenie spadku';
      status = 'down';
    }
    phases[i] = { phaseKey, phaseLabel, status };

    if (i >= 2) {
      const prevA = accel[i - 1];
      if (prevA <= 0 && a > 0.03) {
        inflections.push({ idx: i, type: 'accel_start', label: 'Przysp. ▲' });
      } else if (prevA >= 0 && a < -0.03) {
        inflections.push({ idx: i, type: 'decel_start', label: 'Spowol. ▼' });
      }
    }
  }

  const lastIdx = n - 1;
  return {
    velocity,
    accel,
    phases,
    inflections,
    last: {
      velocity: Number(velocity[lastIdx].toFixed(2)),
      accel: Number(accel[lastIdx].toFixed(2)),
      ...phases[lastIdx]
    }
  };
}

export function drawAcceleration3D(canvas, pricesArr, opts = {}) {
  const setup = setupHiDPI(canvas);
  if (!setup || !pricesArr || pricesArr.length < 4) return;
  const { ctx, width, height } = setup;
  const pad = getResponsivePad(
    { top: 20, right: opts.padRight ?? DETAIL_PAD.right, bottom: 14, left: opts.padLeft ?? DETAIL_PAD.left },
    width
  );
  const pw = width - pad.left - pad.right;
  const ph = height - pad.top - pad.bottom;

  const kin = computeMotionKinematics(pricesArr);
  const { velocity, accel, phases, inflections } = kin;
  const n = pricesArr.length;
  const slots = opts.totalSlots || n;
  const rx = (i) => pad.left + ((i + 0.5) / Math.max(1, slots)) * pw;

  const absAccMax = Math.max(0.15, ...accel.map((x) => Math.abs(x))) * 1.18;
  const absVelMax = Math.max(0.25, ...velocity.map((x) => Math.abs(x))) * 1.15;
  const ryAcc = (v) => pad.top + ph * 0.5 - (v / absAccMax) * (ph * 0.44);
  const ryVel = (v) => pad.top + ph * 0.5 - (v / absVelMax) * (ph * 0.40);
  const zeroY = pad.top + ph * 0.5;

  // Subtelne strefy tła (góra = przyspieszenie / dół = spowolnienie)
  ctx.fillStyle = 'rgba(16, 185, 129, 0.06)';
  ctx.fillRect(pad.left, pad.top, pw, ph * 0.5);
  ctx.fillStyle = 'rgba(245, 158, 11, 0.05)';
  ctx.fillRect(pad.left, zeroY, pw, ph * 0.5);

  drawAlignedGuides(ctx, pad, pw, ph, n, slots, opts.hoverIdx);

  // Linia zerowa (granica przyspieszenie / spowolnienie) + opisy osi Y po prawej
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.36)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(pad.left, zeroY);
  ctx.lineTo(pad.left + pw, zeroY);
  ctx.stroke();

  const yTicks = [
    { val: absAccMax * 0.78, txt: `+${(absAccMax * 0.78).toFixed(1)}%`, col: '#6EE7B7' },
    { val: 0, txt: '0,0%', col: '#CBD5E1' },
    { val: -absAccMax * 0.78, txt: `-${(absAccMax * 0.78).toFixed(1)}%`, col: '#FCD34D' }
  ];
  ctx.font = '600 9.8px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  for (const tk of yTicks) {
    const yy = ryAcc(tk.val);
    if (tk.val !== 0) {
      ctx.strokeStyle = PALETTE.grid;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(pad.left, yy);
      ctx.lineTo(pad.left + pw, yy);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.fillStyle = tk.col;
    ctx.fillText(tk.txt, pad.left + pw + 7, yy + 3);
  }

  // 3D słupki przyspieszenia / spowolnienia (4 kolory fizycznych faz ruchu)
  const PHASE_COLORS = {
    accel_up: ['#6EE7B7', '#10B981', '#047857'],
    decel_up: ['#FDE68A', '#F59E0B', '#B45309'],
    decel_down: ['#93C5FD', '#3B82F6', '#1D4ED8'],
    accel_down: ['#FDA4AF', '#F43F5E', '#9F1239']
  };
  const barW = Math.max(2.6, Math.min(14, (pw / Math.max(1, slots)) * 0.62));
  const depthDx = Math.min(3.5, barW * 0.28);

  for (let i = 1; i < n; i++) {
    const a = accel[i];
    const x = rx(i) - barW / 2;
    const yEnd = ryAcc(a);
    const yTop = Math.min(zeroY, yEnd);
    const hBar = Math.max(1.8, Math.abs(yEnd - zeroY));
    const cols = PHASE_COLORS[phases[i].phaseKey] || PHASE_COLORS.accel_up;

    const grad = ctx.createLinearGradient(x, yTop, x + barW, yTop + hBar);
    grad.addColorStop(0, cols[0]);
    grad.addColorStop(0.55, cols[1]);
    grad.addColorStop(1, cols[2]);
    ctx.fillStyle = grad;
    ctx.fillRect(x, yTop, barW, hBar);

    // Prawa ścianka 3D dla przestrzennej głębi słupków
    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.beginPath();
    ctx.moveTo(x + barW, yTop);
    ctx.lineTo(x + barW + depthDx, yTop - depthDx * 0.6);
    ctx.lineTo(x + barW + depthDx, yTop + hBar - depthDx * 0.6);
    ctx.lineTo(x + barW, yTop + hBar);
    ctx.closePath();
    ctx.fill();

    // Górny błysk światła na czole słupka
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.fillRect(x, a >= 0 ? yTop : yTop + hBar - 1.5, barW, 1.5);
  }

  // Krzywa prędkości ruchu ceny (v — linia biało-fioletowa z poświatą 3D)
  ctx.save();
  ctx.shadowColor = 'rgba(224, 231, 255, 0.85)';
  ctx.shadowBlur = 9;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const x = rx(i);
    const y = ryVel(velocity[i]);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = '#E0E7FF';
  ctx.lineWidth = 2.1;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();

  // Punkty zwrotne przyspieszenia / spowolnienia (przejścia przez zero)
  const shownInf = inflections.slice(-4);
  for (const inf of shownInf) {
    const ix = rx(inf.idx);
    const iy = zeroY;
    ctx.save();
    ctx.translate(ix, iy);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = inf.type === 'accel_start' ? '#34D399' : '#FBBF24';
    ctx.fillRect(-3.4, -3.4, 6.8, 6.8);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1;
    ctx.strokeRect(-3.4, -3.4, 6.8, 6.8);
    ctx.restore();
  }

  // Kompaktowa legenda 4 faz w lewym górnym rogu wykresu
  ctx.font = '600 9.6px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'left';
  const items = [
    ['■ Przysp. wzrostu', '#6EE7B7'],
    ['■ Spowoln. wzrostu', '#FDE68A'],
    ['■ Hamow. spadku', '#93C5FD'],
    ['■ Przysp. spadku', '#FDA4AF'],
    ['— Prędkość v', '#E0E7FF']
  ];
  let lx = pad.left + 4;
  for (const [txt, col] of items) {
    const wTxt = ctx.measureText(txt).width + 10;
    if (lx + wTxt > pad.left + pw) break;
    ctx.fillStyle = col;
    ctx.fillText(txt, lx, pad.top - 6);
    lx += wTxt;
  }

  // Celownik synchronizowany z wykresem ceny
  if (opts.hoverIdx != null && opts.hoverIdx >= 0 && opts.hoverIdx < n) {
    const hx = rx(opts.hoverIdx);
    const hyV = ryVel(velocity[opts.hoverIdx]);
    const hyA = ryAcc(accel[opts.hoverIdx]);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(hx, hyV, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#60A5FA';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(hx, hyA, 4.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  attachAlignedHover(canvas, pad, pw, slots, n, opts.onHoverIdx);
}

/* MINI SPARKLINE 3D (Z POŚWIATĄ I GRADIENTEM) DO TABELI TOP 100 */
export function makeSparklinePoints(points, w = 74, h = 24) {
  if (!points || points.length < 2) return '';
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = Math.max(1e-9, max - min);
  return points
    .map((v, i) => {
      const x = (i / (points.length - 1)) * w;
      const y = h - 3 - ((v - min) / span) * (h - 6);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}
