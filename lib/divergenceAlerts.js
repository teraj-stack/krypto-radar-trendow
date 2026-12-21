import { buildMarketOverview } from './analyzer';
import { fetchHistoricalCandles } from './exchanges';
import {
  emaArr,
  rsiArr,
  macdHistArr,
  detectChartPatternAroundEma21,
  countBullishIndicatorDays3to7,
  fetch4hMovingAverageSupport
} from './learningEngine';
import { detectAllChartDivergences } from './macro321';
import { dispatchDailyEmailReport } from './mailer';
import { upsertSubscriber } from './authSession';

const SCAN_CACHE_TTL_MS = 10 * 60 * 1000; // 10 min
let scanCache = { ts: 0, payload: null };

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function fmtUsd(v) {
  if (!Number.isFinite(v)) return '—';
  if (v >= 1000) return `$${v.toLocaleString('pl-PL', { maximumFractionDigits: 0 })}`;
  if (v >= 10) return `$${v.toFixed(2)}`;
  if (v >= 0.1) return `$${v.toFixed(4)}`;
  return `$${v.toFixed(6)}`;
}

/**
 * Skaner silnych dywergencji i okazji wzrostowych z ostatnich 14 dni:
 * - Pobiera realne dzienne świece (70 dni = 14 dni analizy + pełna rozgrzewka RSI/MACD/EMA)
 *   dla czołowych projektów Top 100 notowanych na 5 legalnych giełdach MiCA.
 * - Wykrywa wyraźne bycze dywergencje RSI i MACD w oknie 14 ostatnich dni (w tym podwójne RSI+MACD).
 * - Wylicza prawdopodobieństwo wzrostu 14d (niska baza 14d, brak przegrzania 5–7d, wsparcie 4H, kształt EMA 21).
 */
export async function scanStrongDivergences14d({ force = false, minProbability14d = 60 } = {}) {
  const now = Date.now();
  if (!force && scanCache.payload && now - scanCache.ts < SCAN_CACHE_TTL_MS) {
    return scanCache.payload;
  }

  const overview = await buildMarketOverview(false);
  const tradable = (overview.coins || []).filter(
    (c) => !c.isStableOrWrapped && Array.isArray(c.exchanges) && c.exchanges.length > 0
  );

  // Wybieramy 24 najważniejsze kandydaty (Top 20 wg modelu + BTC, ETH, SOL, XRP jeśli nie było)
  const pickedMap = new Map();
  tradable.slice(0, 20).forEach((c) => pickedMap.set(c.id, c));
  ['bitcoin', 'ethereum', 'solana', 'ripple', 'ethena', 'bittensor'].forEach((id) => {
    const found = tradable.find((c) => c.id === id);
    if (found) pickedMap.set(found.id, found);
  });
  const pool = Array.from(pickedMap.values()).slice(0, 24);

  const evaluated = [];
  for (let i = 0; i < pool.length; i += 6) {
    const batch = pool.slice(i, i + 6);
    const batchRes = await Promise.all(
      batch.map(async (coin) => {
        try {
          const hist = await fetchHistoricalCandles(coin.symbol, '1d', 70);
          const candles = hist?.candles || [];
          if (candles.length < 28) return null;

          const closes = candles.map((c) => c.c);
          const fullEma9 = emaArr(closes, 9);
          const fullEma21 = emaArr(closes, 21);
          const fullRsi = rsiArr(closes, 14);
          const fullMacdH = macdHistArr(closes);

          // Ostatnie 30 dni do wykrycia formacji, ale filtrujemy aktywne dywergencje kończące się w ostatnich 14 dniach!
          const visCount = Math.min(30, candles.length);
          const sliceStart = candles.length - visCount;
          const visCandles = candles.slice(sliceStart);
          const visRsi = fullRsi.slice(sliceStart);
          const visMacd = fullMacdH.slice(sliceStart);

          const allDivs = detectAllChartDivergences(visCandles, visRsi, visMacd);
          // Wymagamy świeżej i wyraźnej byczej dywergencji w ostatnich 10 dniach (z priorytetem dla klasycznych RSI/MACD o realnej sile)
          const recent14Bullish = allDivs.filter((d) => {
            if (d.direction !== 'bullish' || d.idx2 < visCandles.length - 10) return false;
            if (d.indicator === 'RSI') {
              return d.kind === 'regular' ? Number(d.strength || 0) >= 4.2 : Number(d.strength || 0) >= 6.5;
            }
            return true;
          });
          const recent14Bearish = allDivs.filter(
            (d) => d.direction === 'bearish' && d.idx2 >= visCandles.length - 10
          );

          const bullRsiList = recent14Bullish.filter((d) => d.indicator === 'RSI');
          const bullMacdList = recent14Bullish.filter((d) => d.indicator === 'MACD');
          const hasBullRsi = bullRsiList.length > 0;
          const hasBullMacd = bullMacdList.length > 0;
          const hasRegularRsi = bullRsiList.some((d) => d.kind === 'regular');
          const isDoubleDiv = hasBullRsi && hasBullMacd;

          const latestDivIdx = recent14Bullish.length
            ? Math.max(...recent14Bullish.map((d) => d.idx2))
            : -1;
          const recencyBonus = latestDivIdx >= visCandles.length - 3 ? 12 : latestDivIdx >= visCandles.length - 6 ? 6 : 0;

          let divStrength = 0;
          if (hasBullRsi) {
            const bestRsi = Math.max(...bullRsiList.map((d) => Number(d.strength || 3)));
            divStrength += (hasRegularRsi ? 34 : 24) + Math.min(22, Math.round(bestRsi * 1.9));
          }
          if (hasBullMacd) {
            divStrength += 26;
          }
          if (isDoubleDiv) {
            divStrength += 10;
          }
          divStrength += recencyBonus;
          if (recent14Bearish.length > 0) {
            divStrength = Math.max(0, divStrength - (isDoubleDiv ? 12 : 22));
          }
          divStrength = Math.round(clamp(divStrength, 0, 99));

          // Analiza 14 ostatnich dni (niska baza, korekta 5–7d, kształt EMA 21, spójność 3–7d RSI/MACD)
          const last14 = candles.slice(-14);
          const high14 = Math.max(...last14.map((c) => c.h));
          const low14 = Math.min(...last14.map((c) => c.l));
          const lastBar = last14[last14.length - 1];
          const ch14dPct = last14[0].c > 0 ? ((lastBar.c - last14[0].c) / last14[0].c) * 100 : 0;
          const distFrom14dLowPct = low14 > 0 ? ((lastBar.c - low14) / low14) * 100 : 0;
          const drawdown14dPct = high14 > 0 ? ((high14 - lastBar.c) / high14) * 100 : 0;

          const lastIdx = candles.length - 1;
          const emaPattern = detectChartPatternAroundEma21(candles, fullEma21, lastIdx);
          const persist3to7 = countBullishIndicatorDays3to7(fullRsi, fullMacdH, lastIdx);

          const curRsi = fullRsi[lastIdx] ?? coin.technical?.rsi14 ?? 50;
          const curMacd = fullMacdH[lastIdx] ?? 0;
          const prevMacd = fullMacdH[Math.max(0, lastIdx - 1)] ?? curMacd;
          const ema9Now = fullEma9[lastIdx] || lastBar.c;
          const ema21Now = fullEma21[lastIdx] || lastBar.c;

          // Prawdopodobieństwo wzrostu wg analizy 14 ostatnich dni (0–96%)
          let prob14d = 40;
          if (divStrength >= 75) prob14d += 24;
          else if (divStrength >= 42) prob14d += 16;
          if (curRsi >= 28 && curRsi <= 56) prob14d += 8;
          else if (curRsi >= 70) prob14d -= 14;
          if (curMacd > prevMacd) prob14d += 7;
          if (persist3to7.both3to7Days) prob14d += 9;
          else if (persist3to7.rsiPosDays >= 3 || persist3to7.macdPosDays >= 3) prob14d += 4;
          if (emaPattern?.ema21Breakout) prob14d += 7;
          if (distFrom14dLowPct <= 12 && drawdown14dPct >= 5) prob14d += 7; // niska baza 14d
          if (coin.isOverextendedRally) prob14d -= 18; // filtr anty-korekcyjny po 5–7 dniach wzrostów
          if (coin.isDelayedAnomaly) prob14d += 6;
          prob14d += Math.round(((coin.scores?.composite || 55) - 55) * 0.28);
          prob14d = Math.round(clamp(prob14d, 15, 95));

          const divergenceLabel = isDoubleDiv
            ? '🔥 Podwójna silna dywergencja (RSI + MACD)'
            : hasBullRsi
            ? '↗ Silna bycza dywergencja RSI (14d)'
            : hasBullMacd
            ? '↗ Silna bycza dywergencja MACD (14d)'
            : 'Brak byczej dywergencji w ostatnich 14 dniach';

          const combinedPriority = Math.round(divStrength * 0.55 + prob14d * 0.45);
          const isStrongDivergence = divStrength >= 58;

          return {
            id: coin.id,
            rank: coin.rank,
            symbol: coin.symbol,
            name: coin.name,
            image: coin.image,
            price: coin.price,
            change24h: coin.change24h,
            ch14dPct: Number(ch14dPct.toFixed(1)),
            drawdown14dPct: Number(drawdown14dPct.toFixed(1)),
            distFrom14dLowPct: Number(distFrom14dLowPct.toFixed(1)),
            rsi14: Number(curRsi.toFixed(1)),
            macdRising: curMacd > prevMacd,
            ema9Above21: ema9Now >= ema21Now,
            emaPatternLabel: emaPattern?.label || 'Konsolidacja 14d',
            ema21Breakout: Boolean(emaPattern?.ema21Breakout),
            persistDays: { rsi: persist3to7.rsiPosDays, macd: persist3to7.macdPosDays },
            divergences: recent14Bullish.map((d) => ({
              indicator: d.indicator,
              kind: d.kind,
              shortLabel: d.shortLabel,
              detail: d.detail
            })),
            isDoubleDiv,
            isStrongDivergence,
            divStrength,
            divergenceLabel,
            probability14dPct: prob14d,
            expectedAmplitudeMin: coin.prediction.expectedAmplitudeMin,
            expectedAmplitudeMax: coin.prediction.expectedAmplitudeMax,
            horizonLabel: coin.prediction.estimatedHorizonLabel,
            exchanges: coin.exchanges,
            combinedPriority,
            worthAttention: isStrongDivergence && prob14d >= minProbability14d,
            tier:
              isDoubleDiv && prob14d >= 66
                ? 'very_strong'
                : isStrongDivergence && prob14d >= minProbability14d
                ? 'strong'
                : prob14d >= 68
                ? 'watch_14d'
                : 'neutral'
          };
        } catch {
          return null;
        }
      })
    );
    batchRes.forEach((item) => {
      if (item) evaluated.push(item);
    });
  }

  // Wzbogacenie czołowych 6 projektów o realne wsparcie 4H (EMA 9 / EMA 21 4H)
  evaluated.sort((a, b) => b.combinedPriority - a.combinedPriority || b.probability14dPct - a.probability14dPct);
  const top6 = evaluated.slice(0, 6);
  const sup4hList = await Promise.all(top6.map((c) => fetch4hMovingAverageSupport(c.symbol, false).catch(() => null)));
  top6.forEach((c, idx) => {
    const s4 = sup4hList[idx];
    if (s4) {
      c.support4hConfirmed = Boolean(s4.confirmed);
      c.support4hLabel = s4.label;
      if (s4.confirmed) {
        c.probability14dPct = Math.min(96, c.probability14dPct + 4);
      }
    }
  });

  const strongMatches = evaluated
    .filter((c) => c.isStrongDivergence && c.probability14dPct >= minProbability14d)
    .slice(0, 8);
  const watchMatches = evaluated
    .filter((c) => !strongMatches.some((s) => s.id === c.id) && (c.divStrength >= 35 || c.probability14dPct >= 66))
    .slice(0, 6);

  const payload = {
    ok: true,
    scannedAt: new Date().toISOString(),
    scannedCount: evaluated.length,
    minProbability14d,
    strongMatches,
    watchMatches,
    allCandidates: evaluated.slice(0, 12),
    summaryLine:
      strongMatches.length > 0
        ? `Wykryto ${strongMatches.length} projekt${strongMatches.length === 1 ? '' : strongMatches.length < 5 ? 'y' : 'ów'} z silną byczą dywergencją i prawdopodobieństwem wzrostu 14d ≥ ${minProbability14d}% (lider: ${strongMatches[0].name} ${strongMatches[0].symbol}, ${strongMatches[0].probability14dPct}%).`
        : `Przeskanowano ${evaluated.length} projektów z Top 100 (5 giełd MiCA) — obecnie brak projektów z jednoczesną bardzo silną dywergencją i szansą 14d ≥ ${minProbability14d}%.`
  };

  scanCache = { ts: Date.now(), payload };
  return payload;
}

export function buildDivergenceDigestEmail({ recipientEmail, recipientName = 'Użytkowniku', scanResult }) {
  const nowStr = new Date().toLocaleString('pl-PL');
  const strong = scanResult?.strongMatches || [];
  const watch = scanResult?.watchMatches || [];
  const hasStrong = strong.length > 0;

  const pluralProjects =
    strong.length === 1
      ? 'projekt z silną dywergencją'
      : strong.length >= 2 && strong.length <= 4
      ? 'projekty z silnymi dywergencjami'
      : 'projektów z silnymi dywergencjami';

  const subject = hasStrong
    ? `[KryptoRadar PL] 🔥 ${strong.length} ${pluralProjects} i wysoką szansą wzrostu (14d)`
    : `[KryptoRadar PL] Skan 14d i dywergencji (${nowStr.slice(0, 10)}) — rynek w obserwacji`;

  const formatRowText = (c, idx) =>
    `${idx + 1}. ${c.name} (${c.symbol}) [Kap. #${c.rank}] | Cena: ${fmtUsd(c.price)} | Szansa wzrostu (14d): ${c.probability14dPct}% | Amplituda: +${c.expectedAmplitudeMin}% do +${c.expectedAmplitudeMax}% | ${c.divergenceLabel} (siła ${c.divStrength}/100) | RSI: ${c.rsi14} | 14d zmiana: ${c.ch14dPct >= 0 ? '+' : ''}${c.ch14dPct}% | Formacja: ${c.emaPatternLabel}${c.support4hLabel ? ` | 4H: ${c.support4hLabel}` : ''} | Giełdy MiCA: ${c.exchanges.join(', ').toUpperCase()}`;

  const textLines = [
    `Cześć ${recipientName},`,
    '',
    `RAPORT SILNYCH DYWERGENCJI I ANALIZY 14 DNI (${nowStr})`,
    scanResult.summaryLine,
    ''
  ];

  if (hasStrong) {
    textLines.push('PROJEKTY WARTE UWAGI (WYRAŹNE SILNE DYWERGENCJE + ANALIZA 14 DNI):');
    strong.slice(0, 8).forEach((c, idx) => textLines.push(formatRowText(c, idx)));
  } else {
    textLines.push('OBECNIE BRAK PROJEKTÓW SPEŁNIAJĄCYCH OBA RYGORYSTYCZNE WARUNKI NARAZ.');
    if (watch.length > 0) {
      textLines.push('', 'NAJBLIŻEJ SYGNAŁU (DO OBSERWACJI):');
      watch.slice(0, 4).forEach((c, idx) => textLines.push(formatRowText(c, idx)));
    }
  }

  textLines.push(
    '',
    'Zasady zarządzania pozycją (KryptoRadar PL):',
    '- Zweryfikuj wybicie / obronę wsparcia 4H (EMA 9 / EMA 21 4H) przed wejściem.',
    '- Obserwuj pogorszenie MACD, RSI (< 44) i spadek pod EMA 21 jako sygnał wyjścia.',
    '',
    '— KryptoRadar PL (Materiał analityczno-informacyjny, nie stanowi porady inwestycyjnej)'
  );

  const htmlRows = (hasStrong ? strong.slice(0, 8) : watch.slice(0, 4))
    .map(
      (c, idx) => `
      <tr style="border-bottom:1px solid #1e293b;">
        <td style="padding:10px 8px;font-weight:700;color:#ffffff;">${idx + 1}. ${c.name} (${c.symbol})<br/><span style="font-size:11px;color:#94a3b8;font-weight:400;">#${c.rank} · ${c.exchanges.join(', ').toUpperCase()}</span></td>
        <td style="padding:10px 8px;color:#34d399;font-weight:700;">${c.probability14dPct}%<br/><span style="font-size:11px;color:#93c5fd;">+${c.expectedAmplitudeMin}% – +${c.expectedAmplitudeMax}%</span></td>
        <td style="padding:10px 8px;color:#fde68a;font-size:12px;">${c.divergenceLabel}<br/><span style="font-size:11px;color:#cbd5e1;">RSI ${c.rsi14} · ${c.emaPatternLabel}</span></td>
        <td style="padding:10px 8px;color:#f8fafc;font-family:monospace;">${fmtUsd(c.price)}</td>
      </tr>`
    )
    .join('');

  const html = `
  <div style="background:#04070d;color:#e2e8f0;font-family:Arial,sans-serif;padding:24px;border-radius:12px;max-width:720px;margin:0 auto;">
    <h2 style="margin:0 0 8px;color:#ffffff;">KryptoRadar PL — Raport silnych dywergencji i analizy 14 dni</h2>
    <p style="margin:0 0 16px;color:#93c5fd;font-size:13px;">${scanResult.summaryLine}</p>
    ${
      htmlRows
        ? `<table style="width:100%;border-collapse:collapse;background:#0a101d;border:1px solid #1e293b;border-radius:8px;overflow:hidden;">
            <thead>
              <tr style="background:#0f172a;text-align:left;font-size:11px;color:#94a3b8;">
                <th style="padding:9px 8px;">Projekt (MiCA)</th>
                <th style="padding:9px 8px;">Szansa 14d / Amp.</th>
                <th style="padding:9px 8px;">Dywergencja / 14d</th>
                <th style="padding:9px 8px;">Cena</th>
              </tr>
            </thead>
            <tbody>${htmlRows}</tbody>
          </table>`
        : ''
    }
    <p style="margin:16px 0 0;font-size:11px;color:#64748b;">
      Raport wygenerowano automatycznie na podstawie analizy 14 ostatnich dni i skanera dywergencji RSI/MACD. Treść ma charakter wyłącznie informacyjno-edukacyjny i nie stanowi porady inwestycyjnej.
    </p>
  </div>`;

  return {
    reportType: hasStrong ? 'divergence_14d_alert' : 'divergence_14d_quiet',
    unlocked: hasStrong,
    to: recipientEmail,
    subject,
    text: textLines.join('\n'),
    html
  };
}

export async function sendDivergenceDigestForUser({
  email,
  name,
  minProbability14d = 60,
  sendWhenEmpty = true,
  forceScan = false
}) {
  const scanResult = await scanStrongDivergences14d({ force: forceScan, minProbability14d });
  const hasStrong = (scanResult.strongMatches || []).length > 0;
  if (!hasStrong && !sendWhenEmpty) {
    return { ok: true, skipped: true, reason: 'Brak silnych dywergencji powyżej progu — pominięto wysyłkę.', scanResult, emailRecord: null };
  }

  const emailPayload = buildDivergenceDigestEmail({
    recipientEmail: email,
    recipientName: name || email.split('@')[0],
    scanResult
  });
  const emailRecord = await dispatchDailyEmailReport(emailPayload);
  await upsertSubscriber({
    email,
    name,
    minProbability14d,
    sendWhenEmpty,
    divergenceAlertsEnabled: true,
    lastDigestAt: new Date().toISOString()
  });

  return { ok: true, skipped: false, scanResult, emailRecord };
}
