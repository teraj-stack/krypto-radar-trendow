/**
 * Silnik historycznego backtestu (walk-forward), detekcji powtarzalności fal wzrostowych
 * oraz analizy relatywnej siły względem Bitcoina (ALT/BTC) na bazie 90–180 dni świec dziennych.
 */

function emaSeries(values, period) {
  if (!values.length) return [];
  const k = 2 / (period + 1);
  const out = [values[0]];
  for (let i = 1; i < values.length; i++) {
    out.push(values[i] * k + out[i - 1] * (1 - k));
  }
  return out;
}

function rsiSeries(values, period = 14) {
  const out = new Array(values.length).fill(null);
  if (values.length <= period) return out;
  let g = 0;
  let l = 0;
  for (let i = 1; i <= period; i++) {
    const d = values[i] - values[i - 1];
    if (d >= 0) g += d;
    else l -= d;
  }
  let ag = g / period;
  let al = l / period;
  out[period] = al === 0 ? 95 : 100 - 100 / (1 + ag / al);
  for (let i = period + 1; i < values.length; i++) {
    const d = values[i] - values[i - 1];
    ag = (ag * (period - 1) + (d > 0 ? d : 0)) / period;
    al = (al * (period - 1) + (d < 0 ? -d : 0)) / period;
    out[i] = al === 0 ? 95 : 100 - 100 / (1 + ag / al);
  }
  return out;
}

function bollingerWidths(values, period = 20) {
  const widths = new Array(values.length).fill(null);
  for (let i = period - 1; i < values.length; i++) {
    const sl = values.slice(i - period + 1, i + 1);
    const mean = sl.reduce((a, b) => a + b, 0) / period;
    const std = Math.sqrt(sl.reduce((a, b) => a + (b - mean) ** 2, 0) / period);
    widths[i] = mean > 0 ? ((4 * std) / mean) * 100 : null;
  }
  return widths;
}

/**
 * Wykrywa historyczne fale wzrostowe (rajdy > minRallyPct% od lokalnego dołka do szczytu)
 * z wielomiesięcznych świec dziennych.
 */
export function detectHistoricalUpwardWaves(dailyCandles, minRallyPct = 7) {
  if (!Array.isArray(dailyCandles) || dailyCandles.length < 8) {
    return {
      waves: [],
      avgRallyPct: 0,
      maxRallyPct: 0,
      avgDurationDays: 0,
      wavesCount: 0
    };
  }

  const waves = [];
  let troughIdx = 0;
  let peakIdx = 0;
  let inRally = false;

  for (let i = 1; i < dailyCandles.length; i++) {
    const cur = dailyCandles[i];
    const trough = dailyCandles[troughIdx];
    const peak = dailyCandles[peakIdx];

    if (!inRally) {
      if (cur.l < trough.l) {
        troughIdx = i;
        peakIdx = i;
      } else if (trough.l > 0 && ((cur.h - trough.l) / trough.l) * 100 >= minRallyPct) {
        inRally = true;
        peakIdx = i;
      }
    } else {
      if (cur.h > peak.h) {
        peakIdx = i;
      } else if (peak.h > 0 && ((peak.h - cur.l) / peak.h) * 100 >= Math.max(5.5, minRallyPct * 0.65)) {
        const gainPct = ((peak.h - trough.l) / trough.l) * 100;
        const durationDays = Math.max(1, peakIdx - troughIdx);
        waves.push({
          startTs: trough.t,
          endTs: peak.t,
          startPrice: trough.l,
          peakPrice: peak.h,
          gainPct: Number(gainPct.toFixed(1)),
          durationDays,
          label: new Date(trough.t).toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit' })
        });
        troughIdx = i;
        peakIdx = i;
        inRally = false;
      }
    }
  }

  // Jeśli trwa aktywna fala na końcu okresu
  if (inRally && peakIdx > troughIdx) {
    const trough = dailyCandles[troughIdx];
    const peak = dailyCandles[peakIdx];
    const gainPct = ((peak.h - trough.l) / trough.l) * 100;
    if (gainPct >= minRallyPct) {
      waves.push({
        startTs: trough.t,
        endTs: peak.t,
        startPrice: trough.l,
        peakPrice: peak.h,
        gainPct: Number(gainPct.toFixed(1)),
        durationDays: Math.max(1, peakIdx - troughIdx),
        label: new Date(trough.t).toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit' }),
        active: true
      });
    }
  }

  const recentWaves = waves.slice(-10);
  const avgRallyPct = recentWaves.length
    ? Number((recentWaves.reduce((s, w) => s + w.gainPct, 0) / recentWaves.length).toFixed(1))
    : 0;
  const maxRallyPct = recentWaves.length
    ? Number(Math.max(...recentWaves.map((w) => w.gainPct)).toFixed(1))
    : 0;
  const avgDurationDays = recentWaves.length
    ? Number((recentWaves.reduce((s, w) => s + w.durationDays, 0) / recentWaves.length).toFixed(1))
    : 0;

  return {
    waves: recentWaves,
    avgRallyPct,
    maxRallyPct,
    avgDurationDays,
    wavesCount: waves.length
  };
}

/**
 * Walk-forward backtest na historycznych świecach dziennych (90–180 dni):
 * Sprawdza skuteczność 3 typów sygnałów:
 * 1) Odbicie ze strefy wyprzedania (RSI < 38 i zwrot dzienny > 0)
 * 2) Kompresja zmienności Bollingera + wybicie
 * 3) Przecięcie wzrostowe EMA 9 nad EMA 21
 */
export function runWalkForwardBacktest(dailyCandles) {
  if (!Array.isArray(dailyCandles) || dailyCandles.length < 30) {
    return {
      testedDays: dailyCandles?.length || 0,
      signalsCount: 0,
      winRate7dPct: null,
      avgMaxGain7dPct: null,
      avgCloseReturn7dPct: null,
      bestSignalGainPct: null,
      signals: []
    };
  }

  const closes = dailyCandles.map((c) => c.c);
  const ema9 = emaSeries(closes, 9);
  const ema21 = emaSeries(closes, 21);
  const rsi = rsiSeries(closes, 14);
  const bbW = bollingerWidths(closes, 20);

  const validWidths = bbW.filter((v) => v != null);
  const medianWidth = validWidths.length
    ? validWidths.slice().sort((a, b) => a - b)[Math.floor(validWidths.length / 2)]
    : 12;

  const signals = [];
  let lastSigIdx = -5;

  for (let i = 21; i < dailyCandles.length - 7; i++) {
    if (i - lastSigIdx < 4) continue; // unikanie dublowania sąsiednich dni
    const c = dailyCandles[i];
    const prev = dailyCandles[i - 1];
    const curRsi = rsi[i] ?? 50;
    const curW = bbW[i] ?? medianWidth;

    let setupType = null;
    if (curRsi <= 39 && c.c > c.o && c.c > prev.c) {
      setupType = 'Odbicie ze strefy RSI';
    } else if (ema9[i] > ema21[i] && ema9[i - 1] <= ema21[i - 1]) {
      setupType = 'Przecięcie wzrostowe EMA 9/21';
    } else if (curW < medianWidth * 0.82 && c.c > c.o && ((c.c - prev.c) / prev.c) * 100 > 1.5) {
      setupType = 'Wybicie z kompresji zmienności';
    }

    if (!setupType) continue;

    lastSigIdx = i;
    const entry = c.c;
    const next7 = dailyCandles.slice(i + 1, i + 8);
    const maxHigh7d = Math.max(...next7.map((x) => x.h));
    const close7d = next7[next7.length - 1].c;
    const maxGain7dPct = ((maxHigh7d - entry) / entry) * 100;
    const closeRet7dPct = ((close7d - entry) / entry) * 100;

    signals.push({
      ts: c.t,
      dateLabel: new Date(c.t).toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit' }),
      setupType,
      entryPrice: entry,
      maxGain7dPct: Number(maxGain7dPct.toFixed(1)),
      closeRet7dPct: Number(closeRet7dPct.toFixed(1)),
      hit: maxGain7dPct >= 4.0
    });
  }

  const hits = signals.filter((s) => s.hit).length;
  const winRate7dPct = signals.length ? Math.round((hits / signals.length) * 100) : null;
  const avgMaxGain7dPct = signals.length
    ? Number((signals.reduce((s, x) => s + x.maxGain7dPct, 0) / signals.length).toFixed(1))
    : null;
  const avgCloseReturn7dPct = signals.length
    ? Number((signals.reduce((s, x) => s + x.closeRet7dPct, 0) / signals.length).toFixed(1))
    : null;
  const bestSignalGainPct = signals.length
    ? Number(Math.max(...signals.map((x) => x.maxGain7dPct)).toFixed(1))
    : null;

  return {
    testedDays: dailyCandles.length,
    signalsCount: signals.length,
    winRate7dPct,
    avgMaxGain7dPct,
    avgCloseReturn7dPct,
    bestSignalGainPct,
    signals: signals.slice(-8).reverse()
  };
}

/**
 * Oblicza relatywną siłę projektu względem Bitcoina (ALT/BTC) na 30d i 90d oraz korelację dziennych stóp zwrotu.
 */
export function computeRelativeToBtc(assetDaily, btcDaily, symbol) {
  if (symbol.toUpperCase() === 'BTC') {
    return {
      isBtc: true,
      outperformance30dPct: 0,
      outperformance90dPct: 0,
      correlationWithBtc: 1,
      relativeLabel: 'Benchmark rynku (Bitcoin)'
    };
  }
  if (!assetDaily?.length || !btcDaily?.length) {
    return {
      isBtc: false,
      outperformance30dPct: null,
      outperformance90dPct: null,
      correlationWithBtc: null,
      relativeLabel: 'Brak pełnego porównania ALT/BTC'
    };
  }

  const btcByDay = new Map(
    btcDaily.map((c) => [new Date(c.t).toISOString().slice(0, 10), c.c])
  );
  const aligned = [];
  for (const c of assetDaily) {
    const dayKey = new Date(c.t).toISOString().slice(0, 10);
    const btcP = btcByDay.get(dayKey);
    if (btcP && btcP > 0 && c.c > 0) {
      aligned.push({ t: c.t, asset: c.c, btc: btcP, ratio: c.c / btcP });
    }
  }

  if (aligned.length < 10) {
    return {
      isBtc: false,
      outperformance30dPct: null,
      outperformance90dPct: null,
      correlationWithBtc: null,
      relativeLabel: 'Zbyt krótka historia do porównania z BTC'
    };
  }

  const last = aligned[aligned.length - 1];
  const idx30 = Math.max(0, aligned.length - 31);
  const idx90 = Math.max(0, aligned.length - 91);
  const out30 = ((last.ratio - aligned[idx30].ratio) / aligned[idx30].ratio) * 100;
  const out90 = ((last.ratio - aligned[idx90].ratio) / aligned[idx90].ratio) * 100;

  // Korelacja Pearsona dziennych stóp zwrotu
  const ra = [];
  const rb = [];
  for (let i = 1; i < aligned.length; i++) {
    ra.push((aligned[i].asset - aligned[i - 1].asset) / aligned[i - 1].asset);
    rb.push((aligned[i].btc - aligned[i - 1].btc) / aligned[i - 1].btc);
  }
  const meanA = ra.reduce((s, x) => s + x, 0) / ra.length;
  const meanB = rb.reduce((s, x) => s + x, 0) / rb.length;
  let num = 0;
  let denA = 0;
  let denB = 0;
  for (let i = 0; i < ra.length; i++) {
    const da = ra[i] - meanA;
    const db = rb[i] - meanB;
    num += da * db;
    denA += da * da;
    denB += db * db;
  }
  const corr = denA > 0 && denB > 0 ? num / Math.sqrt(denA * denB) : 0;

  let relativeLabel = 'Zbliżony do Bitcoina';
  if (out30 >= 8) relativeLabel = 'Wyraźnie silniejszy od BTC (lider rotacji)';
  else if (out30 >= 2) relativeLabel = 'Lekka przewaga nad BTC';
  else if (out30 <= -8) relativeLabel = 'Wyprzedany względem BTC (potencjał nadrabiania)';

  return {
    isBtc: false,
    outperformance30dPct: Number(out30.toFixed(1)),
    outperformance90dPct: Number(out90.toFixed(1)),
    correlationWithBtc: Number(corr.toFixed(2)),
    relativeLabel
  };
}

/**
 * Analiza historycznych horyzontów wzrostu: 1 dzień, 7 dni (1 tydzień), 10 dni oraz 14 dni (2 tygodnie).
 * Wyznacza okres, w którym na danych historycznych dany projekt najczęściej realizuje największy,
 * powtarzalny ruch w górę po pojawieniu się sygnału wzrostowego (RSI / EMA / kompresja).
 */
export function analyzeOptimalHorizons(dailyCandles) {
  const specs = [
    { days: 1, key: '1d', label: 'Dzienny (1 dzień)', shortLabel: '1 dzień', hitThreshold: 1.5 },
    { days: 7, key: '7d', label: 'Jednotygodniowy (7 dni)', shortLabel: '1 tydzień (7d)', hitThreshold: 4.0 },
    { days: 10, key: '10d', label: 'Dziesięciodniowy (10 dni)', shortLabel: '10 dni', hitThreshold: 5.5 },
    { days: 14, key: '14d', label: 'Dwutygodniowy (14 dni)', shortLabel: '2 tygodnie (14d)', hitThreshold: 7.0 }
  ];

  if (!Array.isArray(dailyCandles) || dailyCandles.length < 28) {
    const fallback = specs.map((s) => ({
      ...s,
      signalsTested: 0,
      hitRatePct: null,
      avgMaxGainPct: null,
      avgCloseReturnPct: null,
      avgPeakDay: s.days,
      score: 0
    }));
    return {
      testedDays: dailyCandles?.length || 0,
      horizons: fallback,
      bestHorizon: fallback[1],
      recommendationText:
        'Zbyt krótka historia dzienna (poniżej 28 dni) na pełną kalibrację horyzontu — domyślny horyzont bazowy: 7 dni.'
    };
  }

  const closes = dailyCandles.map((c) => c.c);
  const ema9 = emaSeries(closes, 9);
  const ema21 = emaSeries(closes, 21);
  const rsi = rsiSeries(closes, 14);
  const bbW = bollingerWidths(closes, 20);
  const validWidths = bbW.filter((v) => v != null);
  const medianWidth = validWidths.length
    ? validWidths.slice().sort((a, b) => a - b)[Math.floor(validWidths.length / 2)]
    : 12;

  // Wykrywanie punktów wejścia w danych historycznych
  const entryIndices = [];
  let lastIdx = -4;
  for (let i = 21; i < dailyCandles.length - 14; i++) {
    if (i - lastIdx < 3) continue;
    const c = dailyCandles[i];
    const prev = dailyCandles[i - 1];
    const curRsi = rsi[i] ?? 50;
    const curW = bbW[i] ?? medianWidth;
    const isSetup =
      (curRsi <= 42 && c.c > c.o && c.c >= prev.c) ||
      (ema9[i] > ema21[i] && ema9[i - 1] <= ema21[i - 1]) ||
      (curW < medianWidth * 0.85 && c.c > c.o && ((c.c - prev.c) / Math.max(1e-9, prev.c)) * 100 > 1.2) ||
      (ema9[i] > ema21[i] && curRsi >= 46 && curRsi <= 64 && c.c > prev.c);

    if (isSetup) {
      entryIndices.push(i);
      lastIdx = i;
    }
  }

  // Jeśli w historii było bardzo mało ostrych sygnałów, uzupełniamy co 5. dniem z dodatnim zamknięciem
  if (entryIndices.length < 4) {
    for (let i = 21; i < dailyCandles.length - 14; i += 5) {
      if (dailyCandles[i].c >= dailyCandles[i].o) entryIndices.push(i);
    }
  }

  const horizons = specs.map((spec) => {
    let hits = 0;
    let sumMaxGain = 0;
    let sumCloseRet = 0;
    let sumPeakDay = 0;
    let count = 0;

    for (const idx of entryIndices) {
      const slice = dailyCandles.slice(idx + 1, idx + 1 + spec.days);
      if (slice.length < spec.days) continue;
      const entry = dailyCandles[idx].c;
      if (!(entry > 0)) continue;

      let bestHigh = slice[0].h;
      let peakOffset = 1;
      for (let k = 0; k < slice.length; k++) {
        if (slice[k].h > bestHigh) {
          bestHigh = slice[k].h;
          peakOffset = k + 1;
        }
      }
      const maxGainPct = ((bestHigh - entry) / entry) * 100;
      const closeRetPct = ((slice[slice.length - 1].c - entry) / entry) * 100;

      if (maxGainPct >= spec.hitThreshold) hits++;
      sumMaxGain += maxGainPct;
      sumCloseRet += closeRetPct;
      sumPeakDay += peakOffset;
      count++;
    }

    const hitRatePct = count ? Math.round((hits / count) * 100) : null;
    const avgMaxGainPct = count ? Number((sumMaxGain / count).toFixed(1)) : null;
    const avgCloseReturnPct = count ? Number((sumCloseRet / count).toFixed(1)) : null;
    const avgPeakDay = count ? Number((sumPeakDay / count).toFixed(1)) : spec.days;

    // Ocena efektywności (bilans trafności, amplitudy i jakości zamknięcia)
    const score =
      count > 0
        ? Number(
            (
              (hitRatePct || 0) * 0.52 +
              Math.min(35, Math.max(0, avgMaxGainPct || 0)) * 1.45 +
              Math.max(-10, Math.min(20, avgCloseReturnPct || 0)) * 0.9 -
              spec.days * 0.25
            ).toFixed(1)
          )
        : 0;

    return {
      ...spec,
      signalsTested: count,
      hitRatePct,
      avgMaxGainPct,
      avgCloseReturnPct,
      avgPeakDay,
      score
    };
  });

  const bestHorizon = horizons
    .slice()
    .sort((a, b) => b.score - a.score)[0];

  const recommendationText = bestHorizon && bestHorizon.signalsTested > 0
    ? `Historycznie (${dailyCandles.length} dni, ${bestHorizon.signalsTested} układów) największą powtarzalność wzrostu daje horyzont ${bestHorizon.shortLabel}: trafność ${bestHorizon.hitRatePct}%, średni maksymalny ruch +${bestHorizon.avgMaxGainPct}% (szczyt średnio w ${bestHorizon.avgPeakDay}. dniu).`
    : 'Niewystarczająca liczba historycznych sygnałów do wyznaczenia optymalnego horyzontu.';

  return {
    testedDays: dailyCandles.length,
    horizons,
    bestHorizon,
    recommendationText
  };
}

/**
 * Ocena reguł wyjścia z pozycji w oparciu o pogorszenie kluczowych wskaźników:
 * Średnie kroczące (EMA 9 / 21 / 50), MACD (12, 26, 9) oraz RSI (14).
 */
export function evaluateExitSignal({
  price,
  ema9,
  ema21,
  ema50,
  rsi14,
  macdHist,
  prevMacdHist = null,
  supportPrice,
  momentum6hPct = 0,
  change24h = 0
}) {
  const safePrice = Number(price || 0);
  const safeEma9 = Number(ema9 || safePrice);
  const safeEma21 = Number(ema21 || safePrice);
  const safeEma50 = Number(ema50 || safePrice);
  const safeRsi = Number(rsi14 ?? 50);
  const safeHist = Number(macdHist ?? 0);
  const prevHist = prevMacdHist != null ? Number(prevMacdHist) : safeHist;

  let riskScore = 0;
  const conditions = [];

  // 1. Średnie kroczące EMA 9 / 21 / 50
  if (safeEma9 < safeEma21 && safePrice < safeEma21) {
    riskScore += 36;
    conditions.push({
      indicator: 'Średnie kroczące (EMA 9/21/50)',
      status: 'exit',
      detail: 'EMA 9 spadła poniżej EMA 21, a cena znajduje się pod obiema średnimi — utrata trendu wzrostowego.'
    });
  } else if (safeEma9 < safeEma21 || safePrice < safeEma9) {
    riskScore += 18;
    conditions.push({
      indicator: 'Średnie kroczące (EMA 9/21/50)',
      status: 'warn',
      detail: 'Cena lub EMA 9 traci przewagę nad EMA 21 — przygotuj poziom wyjścia (stop pod EMA 21).'
    });
  } else {
    conditions.push({
      indicator: 'Średnie kroczące (EMA 9/21/50)',
      status: 'ok',
      detail:
        safePrice >= safeEma50
          ? 'Pełny układ wzrostowy (EMA 9 > EMA 21, cena nad EMA 50) — trend nadal aktywny.'
          : 'Krótkoterminowy układ wzrostowy (EMA 9 > EMA 21) utrzymany.'
    });
  }

  // 2. MACD (12, 26, 9)
  if (safeHist < 0 && safeHist <= prevHist) {
    riskScore += 32;
    conditions.push({
      indicator: 'MACD (12, 26, 9)',
      status: 'exit',
      detail: 'Histogram MACD jest ujemny i pogłębia spadek — popyt wygasł, przewaga sprzedających.'
    });
  } else if (safeHist < 0 || (safeHist > 0 && safeHist < prevHist * 0.85)) {
    riskScore += 16;
    conditions.push({
      indicator: 'MACD (12, 26, 9)',
      status: 'warn',
      detail:
        safeHist < 0
          ? 'MACD poniżej zera, choć presja słabnie — brak pełnego potwierdzenia kontynuacji.'
          : 'Histogram MACD zaczyna się kurczyć po szczycie — słabnące momentum wzrostowe.'
    });
  } else {
    conditions.push({
      indicator: 'MACD (12, 26, 9)',
      status: 'ok',
      detail: 'Dodatni i utrzymany histogram MACD wspiera dalszy ruch w górę.'
    });
  }

  // 3. RSI (14)
  if (safeRsi >= 76) {
    riskScore += 28;
    conditions.push({
      indicator: 'RSI (14)',
      status: 'warn',
      detail: `RSI = ${safeRsi.toFixed(1)} (silne wykupienie > 76) — strefa realizacji zysku przed korektą.`
    });
  } else if (safeRsi < 42 && momentum6hPct < -0.5) {
    riskScore += 26;
    conditions.push({
      indicator: 'RSI (14)',
      status: 'exit',
      detail: `RSI spadł do ${safeRsi.toFixed(1)} przy ujemnym impie (${momentum6hPct}%) — brak siły popytu.`
    });
  } else if (safeRsi < 46) {
    riskScore += 12;
    conditions.push({
      indicator: 'RSI (14)',
      status: 'warn',
      detail: `RSI = ${safeRsi.toFixed(1)} — poniżej granicy 50; obserwuj, czy popyt obroni wsparcie.`
    });
  } else {
    conditions.push({
      indicator: 'RSI (14)',
      status: 'ok',
      detail: `RSI = ${safeRsi.toFixed(1)} — zdrowa strefa przewagi kupujących (46–72).`
    });
  }

  // 4. Naruszenie lokalnego wsparcia
  if (supportPrice > 0 && safePrice < supportPrice * 0.995) {
    riskScore += 18;
    conditions.push({
      indicator: 'Poziom wsparcia',
      status: 'exit',
      detail: 'Cena zamknęła się poniżej lokalnego wsparcia — sygnał obrony kapitału.'
    });
  }

  riskScore = Math.min(100, riskScore);

  let action = 'HOLD';
  let actionLabel = 'TRZYMAJ / POTENCJAŁ AKTYWNY';
  let badgeType = 'up';
  let summary =
    'Średnie EMA, MACD oraz RSI nadal wspierają scenariusz wzrostowy — nie ma jeszcze technicznego sygnału do przedwczesnego wyjścia.';

  if (riskScore >= 58) {
    action = 'EXIT';
    actionLabel = 'SYGNAŁ WYJŚCIA — POGORSZENIE PARAMETRÓW';
    badgeType = 'down';
    summary =
      'Kluczowe wskaźniki (EMA, MACD i/lub RSI) pogorszyły się na tyle, że dalsze czekanie na silny wzrost wiąże się z wysokim ryzykiem korekty. Zalecane zamknięcie lub ochrona pozycji.';
  } else if (riskScore >= 28 || safeRsi >= 75) {
    action = 'WATCH';
    actionLabel = 'OSTROŻNIE / REALIZACJA CZĘŚCI ZYSKU';
    badgeType = 'amber';
    summary =
      safeRsi >= 75
        ? 'Rynek wszedł w strefę przegrzania RSI (>75) — rozważ częściową realizację zysku i przesunięcie stop-loss pod EMA 9/21.'
        : 'Widoczne osłabienie impetu na co najmniej jednym z filarów (EMA / MACD / RSI). Jeśli kolejny słupek potwierdzi spadek pod EMA 21 lub MACD < 0, zamknij pozycję.';
  }

  const exitChecklist = [
    `Wyjdź, gdy cena zamknie się poniżej EMA 21 (aktualnie ~${safeEma21 >= 10 ? '$' + safeEma21.toFixed(2) : '$' + safeEma21.toPrecision(4)}) lub EMA 9 przetnie EMA 21 w dół.`,
    'Wyjdź, gdy histogram MACD zejdzie poniżej 0 przez 2 kolejne okresy (wygaśnięcie popytu).',
    'Zrealizuj zysk lub wyjdź, gdy RSI (14) po przekroczeniu 75 cofnie się poniżej 68, albo gdy w trendzie spadnie poniżej 44.',
    supportPrice > 0
      ? `Twarda granica bezpieczeństwa (wsparcie): spadek poniżej ${supportPrice >= 10 ? '$' + supportPrice.toFixed(2) : '$' + supportPrice.toPrecision(4)} unieważnia układ wybicia.`
      : 'Unieważnienie układu przy naruszeniu ostatniego dołka 24h.'
  ];

  return {
    action,
    actionLabel,
    badgeType,
    riskScore,
    summary,
    conditions,
    exitChecklist,
    change24h
  };
}
