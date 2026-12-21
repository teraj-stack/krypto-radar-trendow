import { fetchJson } from './exchanges';
import { emaArr } from './learningEngine';

let macroCache = { ts: 0, data: null };

async function fetchYahooDaily(symbol, range = '3mo') {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    symbol
  )}?interval=1d&range=${encodeURIComponent(range)}`;
  const res = await fetchJson(
    url,
    {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'
      }
    },
    9000
  );
  const result = res.ok ? res.json?.chart?.result?.[0] : null;
  if (!result?.timestamp?.length) return null;
  const ts = result.timestamp;
  const q = result.indicators?.quote?.[0] || {};
  const candles = [];
  for (let i = 0; i < ts.length; i++) {
    const c = q.close?.[i];
    if (c == null || !Number.isFinite(c)) continue;
    candles.push({
      t: ts[i] * 1000,
      dayKey: new Date(ts[i] * 1000).toISOString().slice(0, 10),
      o: q.open?.[i] ?? c,
      h: q.high?.[i] ?? c,
      l: q.low?.[i] ?? c,
      c
    });
  }
  const last = candles[candles.length - 1];
  const prev = candles[candles.length - 2] || last;
  const prev5 = candles[Math.max(0, candles.length - 6)] || last;
  const closes = candles.map((x) => x.c);
  const e21 = emaArr(closes, 21);
  const e50 = emaArr(closes, 50);
  const lastE21 = e21[e21.length - 1] ?? last?.c ?? 0;
  const lastE50 = e50[e50.length - 1] ?? last?.c ?? 0;

  return {
    symbol,
    price: Number((result.meta?.regularMarketPrice ?? last?.c ?? 0).toFixed(2)),
    change1dPct: prev?.c > 0 ? Number((((last.c - prev.c) / prev.c) * 100).toFixed(2)) : 0,
    change5dPct: prev5?.c > 0 ? Number((((last.c - prev5.c) / prev5.c) * 100).toFixed(2)) : 0,
    ema21: Number(lastE21.toFixed(2)),
    ema50: Number(lastE50.toFixed(2)),
    aboveEma21: last ? last.c >= lastE21 : false,
    aboveEma50: last ? last.c >= lastE50 : false,
    candles
  };
}

function pearsonCorr(a, b) {
  const n = Math.min(a.length, b.length);
  if (n < 6) return null;
  const ma = a.reduce((s, x) => s + x, 0) / n;
  const mb = b.reduce((s, x) => s + x, 0) / n;
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < n; i++) {
    const xa = a[i] - ma;
    const xb = b[i] - mb;
    num += xa * xb;
    da += xa * xa;
    db += xb * xb;
  }
  if (da <= 0 || db <= 0) return 0;
  return Number((num / Math.sqrt(da * db)).toFixed(2));
}

/**
 * Pobiera na żywo pełny kontekst makro omawiany w analizach 321 Crypto (w tym film 1cM3pqfDOY4):
 * - S&P 500 (^GSPC) w zestawieniu z Bitcoinem (BTC) — znormalizowana seria porównawcza + korelacja 30d/60d
 * - DXY (Indeks Dolara USA) — siła dolara vs aktywa ryzykowne
 * - Ropa WTI (CL=F) — wpływ cen ropy na inflację CPI i decyzje Fed
 * - Dominacja Bitcoina (BTC.D), ETH.D, TOTAL kapitalizacja krypto
 * - Crypto Fear & Greed Index (psychologia rynku i strefy skrajnego strachu)
 */
export async function fetchMacro321Context(btcDailyCandles = [], scoredCoins = [], force = false) {
  const now = Date.now();
  if (
    !force &&
    macroCache.data &&
    macroCache.data.cryptoGlobal?.btcDominance != null &&
    now - macroCache.ts < 12 * 60 * 1000
  ) {
    return macroCache.data;
  }

  const [sp500, dxy, oil, gold, cgGlobal, fngRes] = await Promise.all([
    fetchYahooDaily('^GSPC', '3mo').catch(() => null),
    fetchYahooDaily('DX-Y.NYB', '3mo').catch(() => null),
    fetchYahooDaily('CL=F', '3mo').catch(() => null),
    fetchYahooDaily('GC=F', '3mo').catch(() => null),
    fetchJson('https://api.coingecko.com/api/v3/global', {}, 8000).catch(() => ({ ok: false })),
    fetchJson('https://api.alternative.me/fng/?limit=7', {}, 8000).catch(() => ({ ok: false }))
  ]);

  // Realne 30-dniowe korelacje dziennych stóp zwrotu pomiędzy 4 głównymi aktywami makro: S&P 500, Złoto, BTC, Dolar (DXY)
  const dailyRetMap = (candlesArr) => {
    const m = new Map();
    if (!Array.isArray(candlesArr) || candlesArr.length < 3) return m;
    for (let i = 1; i < candlesArr.length; i++) {
      const prev = candlesArr[i - 1]?.c;
      const cur = candlesArr[i]?.c;
      const key = candlesArr[i]?.dayKey || new Date(candlesArr[i].t).toISOString().slice(0, 10);
      if (prev > 0 && cur > 0) m.set(key, (cur - prev) / prev);
    }
    return m;
  };
  const pairCorr30d = (mapA, mapB) => {
    const keys = [...mapA.keys()].filter((k) => mapB.has(k)).sort().slice(-32);
    if (keys.length < 6) return null;
    return pearsonCorr(keys.map((k) => mapA.get(k)), keys.map((k) => mapB.get(k)));
  };
  const retSp = dailyRetMap(sp500?.candles);
  const retGold = dailyRetMap(gold?.candles);
  const retDxy = dailyRetMap(dxy?.candles);
  const retBtc = dailyRetMap(
    (btcDailyCandles || []).map((c) => ({
      ...c,
      dayKey: new Date(c.t).toISOString().slice(0, 10)
    }))
  );
  const macroCorrelations = {
    sp500_btc: pairCorr30d(retSp, retBtc),
    sp500_gold: pairCorr30d(retSp, retGold),
    sp500_dxy: pairCorr30d(retSp, retDxy),
    gold_btc: pairCorr30d(retGold, retBtc),
    gold_dxy: pairCorr30d(retGold, retDxy),
    btc_dxy: pairCorr30d(retBtc, retDxy)
  };

  // Wyrównanie serii dziennych S&P 500 vs BTC po datach sesji (ostatnie 45–60 wspólnych dni giełdowych)
  const btcByDay = new Map(
    (btcDailyCandles || []).map((c) => [new Date(c.t).toISOString().slice(0, 10), c.c])
  );

  const aligned = [];
  if (sp500?.candles?.length) {
    for (const bar of sp500.candles) {
      const btcClose = btcByDay.get(bar.dayKey);
      if (btcClose && btcClose > 0 && bar.c > 0) {
        aligned.push({
          t: bar.t,
          dayKey: bar.dayKey,
          label: new Date(bar.t).toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit' }),
          sp500: bar.c,
          btc: btcClose
        });
      }
    }
  }

  const series = aligned.slice(-50);
  let normalizedSeries = [];
  let corr30d = null;
  let sp500PeriodPct = 0;
  let btcPeriodPct = 0;
  let relativeSpreadPct = 0;

  if (series.length >= 8) {
    const baseSp = series[0].sp500;
    const baseBtc = series[0].btc;
    normalizedSeries = series.map((pt) => ({
      label: pt.label,
      dayKey: pt.dayKey,
      sp500Idx: Number(((pt.sp500 / baseSp) * 100).toFixed(2)),
      btcIdx: Number(((pt.btc / baseBtc) * 100).toFixed(2)),
      sp500Raw: pt.sp500,
      btcRaw: pt.btc
    }));

    const last = normalizedSeries[normalizedSeries.length - 1];
    sp500PeriodPct = Number((last.sp500Idx - 100).toFixed(1));
    btcPeriodPct = Number((last.btcIdx - 100).toFixed(1));
    relativeSpreadPct = Number((btcPeriodPct - sp500PeriodPct).toFixed(1));

    const recent = series.slice(-31);
    const rSp = [];
    const rBtc = [];
    for (let i = 1; i < recent.length; i++) {
      rSp.push((recent[i].sp500 - recent[i - 1].sp500) / recent[i - 1].sp500);
      rBtc.push((recent[i].btc - recent[i - 1].btc) / recent[i - 1].btc);
    }
    corr30d = pearsonCorr(rSp, rBtc);
  }

  const gData = cgGlobal.ok ? cgGlobal.json?.data : null;
  // Fallback z realnych kapitalizacji Top 100 (gdy CoinGecko /global zwróci limit HTTP 429)
  const top100CapSum = (scoredCoins || []).reduce((s, c) => s + (c.marketCap || 0), 0);
  const btcCoin = (scoredCoins || []).find((c) => c.symbol?.toUpperCase() === 'BTC');
  const ethCoin = (scoredCoins || []).find((c) => c.symbol?.toUpperCase() === 'ETH');
  const estTotalCap = top100CapSum > 0 ? top100CapSum / 0.925 : null;

  const totalMarketCapUsd = gData?.total_market_cap?.usd || estTotalCap;
  const btcDominance = gData?.market_cap_percentage?.btc
    ? Number(gData.market_cap_percentage.btc.toFixed(2))
    : btcCoin?.marketCap && totalMarketCapUsd > 0
    ? Number(((btcCoin.marketCap / totalMarketCapUsd) * 100).toFixed(2))
    : null;
  const ethDominance = gData?.market_cap_percentage?.eth
    ? Number(gData.market_cap_percentage.eth.toFixed(2))
    : ethCoin?.marketCap && totalMarketCapUsd > 0
    ? Number(((ethCoin.marketCap / totalMarketCapUsd) * 100).toFixed(2))
    : null;

  const fngList = fngRes.ok && Array.isArray(fngRes.json?.data) ? fngRes.json.data : [];
  const fngValue = fngList[0]?.value != null ? Number(fngList[0].value) : null;
  const fngPrev = fngList[3]?.value != null ? Number(fngList[3].value) : fngValue;
  const fngLabelPl =
    fngValue == null
      ? 'Brak danych'
      : fngValue <= 24
      ? 'Skrajny strach (strefa akumulacji)'
      : fngValue <= 44
      ? 'Strach'
      : fngValue <= 56
      ? 'Neutralny'
      : fngValue <= 75
      ? 'Chciwość'
      : 'Skrajna chciwość (ryzyko korekty)';

  // Ocena reżimu makro (Risk-On vs Risk-Off) w stylu analiz 321 Crypto (S&P 500 + DXY + Ropa/CPI + Fear & Greed)
  let macroScore = 50;
  if (sp500?.aboveEma21) macroScore += 14;
  else if (sp500) macroScore -= 12;
  if (sp500?.aboveEma50) macroScore += 8;
  if (dxy) {
    if (dxy.change5dPct < -0.4 || !dxy.aboveEma21) macroScore += 10;
    else if (dxy.price > 105 && dxy.change5dPct > 0.3) macroScore -= 10;
  }
  if (oil) {
    // Spadająca ropa chłodzi inflację CPI i wspiera łagodniejszy Fed (wątek z filmu 1cM3pqfDOY4)
    if (oil.change5dPct < -1.5) macroScore += 8;
    else if (oil.change5dPct > 4.0) macroScore -= 8;
  }
  if (fngValue != null && fngValue <= 24 && fngValue >= (fngPrev ?? fngValue)) {
    macroScore += 8; // kontrariańskie odbicie ze skrajnego strachu
  }
  macroScore = Math.max(10, Math.min(92, macroScore));

  let regimeKey = 'neutral';
  let regimeLabel = 'NEUTRALNY / SELEKTYWNY';
  let regimeNote =
    'S&P 500 i rynek krypto wysyłają mieszane sygnały — wymagane selektywne wejścia (anomalie 3–7d, wsparcie 4H, ścisły Stop Loss).';

  if (macroScore >= 62) {
    regimeKey = 'risk_on';
    regimeLabel = 'RISK-ON (S&P 500 wspiera krypto)';
    regimeNote =
      'S&P 500 utrzymuje pozytywną strukturę nad średnimi, co sprzyja napływowi kapitału do BTC i altcoinów z potwierdzonym wsparciem.';
  } else if (macroScore <= 40) {
    regimeKey = 'risk_off';
    regimeLabel = 'RISK-OFF (presja makro S&P 500 / DXY)';
    regimeNote =
      'Osłabienie S&P 500 lub silny dolar (DXY) zwiększają ryzyko zmienności na BTC — priorytetem jest ochrona kapitału, strefy Golden Pocket i twardy Stop Loss.';
  }

  let altRotationLabel = 'Równowaga BTC vs Altcoiny';
  if (btcDominance != null) {
    if (btcDominance >= 57) altRotationLabel = 'Wysoka dominacja BTC — kapitał defensywny w Bitcoinie';
    else if (btcDominance <= 51) altRotationLabel = 'Niższa dominacja BTC — sprzyja rotacji w altcoiny (Altseason)';
    else altRotationLabel = 'Strefa przejściowa BTC.D — selektywne wybicie najsilniejszych altów';
  }

  const data = {
    updatedAt: new Date().toISOString(),
    sp500: sp500
      ? {
          price: sp500.price,
          change1dPct: sp500.change1dPct,
          change5dPct: sp500.change5dPct,
          ema21: sp500.ema21,
          ema50: sp500.ema50,
          aboveEma21: sp500.aboveEma21,
          aboveEma50: sp500.aboveEma50
        }
      : null,
    dxy: dxy
      ? {
          price: dxy.price,
          change1dPct: dxy.change1dPct,
          change5dPct: dxy.change5dPct,
          aboveEma21: dxy.aboveEma21
        }
      : null,
    gold: gold
      ? {
          price: gold.price,
          change1dPct: gold.change1dPct,
          change5dPct: gold.change5dPct,
          ema21: gold.ema21,
          ema50: gold.ema50,
          aboveEma21: gold.aboveEma21,
          aboveEma50: gold.aboveEma50
        }
      : null,
    btc: btcCoin
      ? {
          price: btcCoin.price,
          change1dPct: btcCoin.change24h,
          change5dPct: btcCoin.change7d,
          aboveEma21: btcCoin.price >= (btcCoin.technical?.ema21 || 0)
        }
      : null,
    macroCorrelations,
    oil: oil
      ? {
          price: oil.price,
          change1dPct: oil.change1dPct,
          change5dPct: oil.change5dPct,
          cpiHint:
            oil.change5dPct < -1
              ? 'Spadek ropy chłodzi presję inflacyjną CPI (korzystne dla Fed / S&P 500)'
              : oil.change5dPct > 2.5
              ? 'Wzrost ropy podbija presję CPI (ostrożność wobec Fed)'
              : 'Stabilna ropa — neutralny wpływ na CPI'
        }
      : null,
    cryptoGlobal: {
      btcDominance,
      ethDominance,
      totalMarketCapUsd,
      altRotationLabel
    },
    fearGreed: {
      value: fngValue,
      prevValue: fngPrev,
      label: fngLabelPl,
      trendingUp: fngValue != null && fngPrev != null && fngValue > fngPrev
    },
    sp500VsBtc: {
      corr30d,
      sp500PeriodPct,
      btcPeriodPct,
      relativeSpreadPct,
      decouplingNote:
        relativeSpreadPct <= -12
          ? `BTC jest opóźniony względem S&P 500 o ${Math.abs(relativeSpreadPct)} pp — potencjalny efekt doganiania (lag) lub dyskontowanie ryzyka makro.`
          : relativeSpreadPct >= 10
          ? `BTC wyprzedza S&P 500 o +${relativeSpreadPct} pp — silna relatywna siła rynku krypto.`
          : `BTC porusza się blisko dynamiki S&P 500 (różnica ${relativeSpreadPct >= 0 ? '+' : ''}${relativeSpreadPct} pp, korelacja 30d: ${corr30d ?? '—'}).`,
      series: normalizedSeries
    },
    regime: {
      key: regimeKey,
      score: macroScore,
      label: regimeLabel,
      note: regimeNote
    }
  };

  macroCache = { ts: now, data };
  return data;
}

/**
 * Skanuje cały widoczny wykres (świece + RSI + MACD histogram) i wykrywa WSZYSTKIE czytelne dywergencje:
 * - Bycze klasyczne RSI i MACD (niższy/równy dołek ceny, wyższy dołek wskaźnika)
 * - Bycze ukryte RSI (wyższy dołek ceny w trendzie, niższy dołek RSI — kontynuacja wzrostu wg 321 Crypto)
 * - Niedźwiedzie klasyczne RSI i MACD (wyższy/równy szczyt ceny, niższy szczyt wskaźnika)
 * Zwraca dokładne indeksy punktów (idx1, idx2) do bezpośredniego rysowania linii dywergencji na wykresach!
 */
export function detectAllChartDivergences(candles, rsiSeries = [], macdHistSeries = []) {
  if (!Array.isArray(candles) || candles.length < 12) return [];
  const n = candles.length;

  const lows = [];
  const highs = [];
  const r = n >= 40 ? 2 : 1;

  for (let i = r; i < n - r; i++) {
    let isLow = true;
    let isHigh = true;
    for (let k = i - r; k <= i + r; k++) {
      if (k === i) continue;
      if (candles[k].l < candles[i].l) isLow = false;
      if (candles[k].h > candles[i].h) isHigh = false;
    }
    if (isLow) lows.push(i);
    if (isHigh) highs.push(i);
  }
  // Uwzględnij także bieżącą świecę, jeśli właśnie rysuje się lokalny ekstremalny dołek/szczyt
  const lastI = n - 1;
  if (lastI >= 2 && candles[lastI].l <= candles[lastI - 1].l && !lows.includes(lastI)) lows.push(lastI);
  if (lastI >= 2 && candles[lastI].h >= candles[lastI - 1].h && !highs.includes(lastI)) highs.push(lastI);

  const found = [];

  // 1. Dywergencje na dołkach (Bycze klasyczne i ukryte — RSI oraz MACD)
  for (let a = 0; a < lows.length; a++) {
    for (let b = a + 1; b < lows.length; b++) {
      const i1 = lows[a];
      const i2 = lows[b];
      const gap = i2 - i1;
      if (gap < 3 || gap > 26) continue;
      const p1 = candles[i1].l;
      const p2 = candles[i2].l;
      const r1 = rsiSeries[i1];
      const r2 = rsiSeries[i2];
      const m1 = macdHistSeries[i1];
      const m2 = macdHistSeries[i2];

      if (r1 != null && r2 != null) {
        // Klasyczna bycza RSI: cena niżej/równo, RSI wyraźnie wyżej
        if (p2 <= p1 * 1.006 && r2 >= r1 + 2.8 && r1 <= 52) {
          found.push({
            id: `rsi-bull-${i1}-${i2}`,
            indicator: 'RSI',
            direction: 'bullish',
            kind: 'regular',
            idx1: i1,
            idx2: i2,
            price1: p1,
            price2: p2,
            ind1: r1,
            ind2: r2,
            strength: Number((r2 - r1).toFixed(1)),
            shortLabel: '↗ Dyw. bycza RSI',
            detail: `Bycza dywergencja RSI: cena zeszła niżej/równo, a RSI wzrósł z ${r1.toFixed(1)} na ${r2.toFixed(1)}.`
          });
        } else if (p2 >= p1 * 1.015 && r2 <= r1 - 3.5 && r2 <= 54) {
          // Ukryta bycza RSI: wyższy dołek ceny, niższy dołek RSI (kontynuacja trendu wzrostowego)
          found.push({
            id: `rsi-hbull-${i1}-${i2}`,
            indicator: 'RSI',
            direction: 'bullish',
            kind: 'hidden',
            idx1: i1,
            idx2: i2,
            price1: p1,
            price2: p2,
            ind1: r1,
            ind2: r2,
            strength: Number((r1 - r2).toFixed(1)),
            shortLabel: '↗ Ukryta bycza RSI',
            detail: `Ukryta bycza dywergencja RSI (kontynuacja trendu): wyższy dołek ceny przy schłodzonym RSI (${r1.toFixed(1)} → ${r2.toFixed(1)}).`
          });
        }
      }

      if (Number.isFinite(m1) && Number.isFinite(m2) && m1 < 0) {
        if (p2 <= p1 * 1.006 && m2 > m1 * 0.72 && m2 > m1) {
          found.push({
            id: `macd-bull-${i1}-${i2}`,
            indicator: 'MACD',
            direction: 'bullish',
            kind: 'regular',
            idx1: i1,
            idx2: i2,
            price1: p1,
            price2: p2,
            ind1: m1,
            ind2: m2,
            strength: Math.abs(m2 - m1) * 1000,
            shortLabel: '↗ Dyw. bycza MACD',
            detail: 'Bycza dywergencja MACD: niższy dołek ceny przy wyraźnie słabszym ujemnym histogramie MACD.'
          });
        }
      }
    }
  }

  // 2. Dywergencje na szczytach (Niedźwiedzie klasyczne — RSI oraz MACD)
  for (let a = 0; a < highs.length; a++) {
    for (let b = a + 1; b < highs.length; b++) {
      const i1 = highs[a];
      const i2 = highs[b];
      const gap = i2 - i1;
      if (gap < 3 || gap > 26) continue;
      const p1 = candles[i1].h;
      const p2 = candles[i2].h;
      const r1 = rsiSeries[i1];
      const r2 = rsiSeries[i2];
      const m1 = macdHistSeries[i1];
      const m2 = macdHistSeries[i2];

      if (r1 != null && r2 != null && p2 >= p1 * 0.994 && r2 <= r1 - 3.2 && r1 >= 55) {
        found.push({
          id: `rsi-bear-${i1}-${i2}`,
          indicator: 'RSI',
          direction: 'bearish',
          kind: 'regular',
          idx1: i1,
          idx2: i2,
          price1: p1,
          price2: p2,
          ind1: r1,
          ind2: r2,
          strength: Number((r1 - r2).toFixed(1)),
          shortLabel: '↘ Dyw. niedźw. RSI',
          detail: `Niedźwiedzia dywergencja RSI: wyższy szczyt ceny, a RSI spadł z ${r1.toFixed(1)} na ${r2.toFixed(1)} — ostrzeżenie przed korektą.`
        });
      }

      if (Number.isFinite(m1) && Number.isFinite(m2) && m1 > 0) {
        if (p2 >= p1 * 0.994 && m2 < m1 * 0.72 && m2 < m1) {
          found.push({
            id: `macd-bear-${i1}-${i2}`,
            indicator: 'MACD',
            direction: 'bearish',
            kind: 'regular',
            idx1: i1,
            idx2: i2,
            price1: p1,
            price2: p2,
            ind1: m1,
            ind2: m2,
            strength: Math.abs(m1 - m2) * 1000,
            shortLabel: '↘ Dyw. niedźw. MACD',
            detail: 'Niedźwiedzia dywergencja MACD: wyższy szczyt ceny przy wyraźnie niższym histogramie MACD — sygnał ostrożności.'
          });
        }
      }
    }
  }

  // Deduplikacja: preferujemy najświeższe i najczytelniejsze dywergencje (odstęp min. 9 świec, bez zlewania etykiet)
  found.sort((a, b) => b.idx2 - a.idx2 || b.strength - a.strength);
  const selected = [];
  for (const d of found) {
    const overlapsSame = selected.some(
      (s) =>
        s.indicator === d.indicator &&
        s.direction === d.direction &&
        Math.abs(s.idx2 - d.idx2) <= 9
    );
    const sameIndCount = selected.filter((s) => s.indicator === d.indicator).length;
    if (!overlapsSame && sameIndCount < 2) selected.push(d);
    if (selected.length >= 4) break;
  }

  return selected.sort((a, b) => a.idx2 - b.idx2);
}

/**
 * Zestaw praktycznych narzędzi z serii „Szybki Start” (321 Crypto) dla konkretnego projektu:
 * 1) Poziomy Fibonacciego (Szybki Start #8) + strefa Golden Pocket (0.618–0.650) + zasięgi 1.272 / 1.618
 * 2) Swing Failure Pattern (SFP — Szybki Start Update): fałszywe wybicie dołka/szczytu z powrotem korpusu
 * 3) Dywergencja RSI / MACD (zsynchronizowana z wykrytymi dywergencjami na wykresach)
 * 4) Zarządzanie ryzykiem (Stop Loss, Take Profit 1 & 2, stosunek Risk/Reward R:R)
 */
export function analyzeSzybkiStartToolkit(candles, rsiSeries = [], coin = null, chartDivergences = []) {
  if (!Array.isArray(candles) || candles.length < 14) {
    return null;
  }

  const n = candles.length;
  const lookback = Math.min(n, 45);
  const win = candles.slice(n - lookback);
  const last = candles[n - 1];
  const price = coin?.price || last.c;

  // 1. POZIOMY FIBONACCIEGO (Szybki Start #8: Fibonacci & Golden Pocket 0.618–0.650)
  let hiIdx = 0;
  let loIdx = 0;
  for (let i = 0; i < win.length; i++) {
    if (win[i].h > win[hiIdx].h) hiIdx = i;
    if (win[i].l < win[loIdx].l) loIdx = i;
  }
  const swingHigh = win[hiIdx].h;
  const swingLow = win[loIdx].l;
  const range = Math.max(1e-9, swingHigh - swingLow);

  const fib = {
    swingHigh,
    swingLow,
    retracement382: swingHigh - range * 0.382,
    retracement500: swingHigh - range * 0.5,
    goldenPocketHigh: swingHigh - range * 0.618,
    goldenPocketLow: swingHigh - range * 0.65,
    retracement786: swingHigh - range * 0.786,
    ext1272: swingLow + range * 1.272,
    ext1618: swingLow + range * 1.618
  };

  const inGoldenPocket =
    price >= fib.goldenPocketLow * 0.985 && price <= fib.goldenPocketHigh * 1.015;
  const fibZoneLabel = inGoldenPocket
    ? '★ W strefie Golden Pocket (0.618–0.650 Fib) — klasyczna strefa zwrotu 321 Crypto'
    : price > fib.retracement382
    ? 'Powyżej 0.382 Fib — górna strefa impulsu (uważaj na pogoń bez korekty)'
    : price >= fib.goldenPocketHigh
    ? 'Między 0.382 a 0.618 Fib — zdrowa strefa korekty'
    : price >= fib.retracement786
    ? 'Poniżej Golden Pocket (0.65–0.786 Fib) — głębokie dyskonto blisko obrony'
    : 'Blisko dołka zakresu (poniżej 0.786 Fib) — wysoka wrażliwość na SFP';

  // 2. SWING FAILURE PATTERN (SFP — Szybki Start Update: zebranie płynności knotem + powrót zamknięcia)
  let sfp = {
    type: 'none',
    label: 'Brak aktywnego SFP w ostatnich 5 świecach',
    detail: 'Rynek nie wybił jeszcze fałszywie lokalnej płynności pod dołkiem ani nad szczytem.'
  };

  const recentStart = Math.max(10, n - 5);
  for (let i = n - 1; i >= recentStart; i--) {
    const prior = candles.slice(Math.max(0, i - 14), i - 1);
    if (prior.length < 6) continue;
    const priorLow = Math.min(...prior.map((x) => x.l));
    const priorHigh = Math.max(...prior.map((x) => x.h));
    const bar = candles[i];

    // Byczy SFP: knot zszedł poniżej wcześniejszego dołka, ale świeca zamknęła się z powrotem POWYŻEJ tego dołka!
    if (bar.l < priorLow * 0.998 && bar.c > priorLow * 1.001) {
      sfp = {
        type: 'bullish',
        label: '✓ Byczy SFP (Swing Failure Pattern)',
        detail: `Knot zebrał płynność poniżej dołka (${priorLow.toPrecision(5)}), po czym zamknięcie wróciło powyżej wsparcia — silny sygnał odwrócenia w górę.`
      };
      break;
    }
    // Niedźwiedzi SFP: knot wyszedł nad wcześniejszy szczyt, ale zamknięcie wróciło poniżej szczytu
    if (bar.h > priorHigh * 1.002 && bar.c < priorHigh * 0.999) {
      sfp = {
        type: 'bearish',
        label: '⚠️ Niedźwiedzi SFP (pułapka na szczycie)',
        detail: `Knot wybił szczyt (${priorHigh.toPrecision(5)}), ale korpus wrócił poniżej — sygnał realizacji zysku / ostrożności przed korektą.`
      };
      break;
    }
  }

  // 3. DYWERGENCJA RSI / MACD (spójna z dywergencjami zaznaczonymi na wykresach!)
  let divergence = {
    type: 'none',
    label: 'Brak wyraźnej dywergencji w widocznym oknie',
    detail: 'Cena i wskaźniki RSI/MACD poruszają się obecnie zgodnie z kierunkiem trendu.'
  };

  if (Array.isArray(chartDivergences) && chartDivergences.length > 0) {
    const latest = chartDivergences[chartDivergences.length - 1];
    const bullCount = chartDivergences.filter((d) => d.direction === 'bullish').length;
    const bearCount = chartDivergences.filter((d) => d.direction === 'bearish').length;
    divergence = {
      type: latest.direction,
      label: `${latest.direction === 'bullish' ? '✓' : '⚠️'} ${latest.shortLabel} (${chartDivergences.length} na wykresie)`,
      detail: `${latest.detail} (Łącznie zaznaczono: ${bullCount} byczych, ${bearCount} niedźwiedzich na wykresach ceny, RSI i MACD).`
    };
  } else if (rsiSeries.length === n && n >= 20) {
    const half = Math.floor(Math.min(24, n) / 2);
    const leftStart = n - half * 2;
    const mid = n - half;

    let lMinI = leftStart;
    let rMinI = mid;
    let lMaxI = leftStart;
    let rMaxI = mid;
    for (let i = leftStart; i < mid; i++) {
      if (candles[i].l < candles[lMinI].l) lMinI = i;
      if (candles[i].h > candles[lMaxI].h) lMaxI = i;
    }
    for (let i = mid; i < n; i++) {
      if (candles[i].l < candles[rMinI].l) rMinI = i;
      if (candles[i].h > candles[rMaxI].h) rMaxI = i;
    }

    const rLMin = rsiSeries[lMinI];
    const rRMin = rsiSeries[rMinI];
    const rLMax = rsiSeries[lMaxI];
    const rRMax = rsiSeries[rMaxI];

    if (rLMin != null && rRMin != null && candles[rMinI].l <= candles[lMinI].l * 1.005 && rRMin > rLMin + 3.5) {
      divergence = {
        type: 'bullish',
        label: '✓ Bycza dywergencja RSI',
        detail: `Cena zeszła do zbliżonego/niższego dołka, podczas gdy RSI wzrósł z ${rLMin.toFixed(1)} do ${rRMin.toFixed(1)} — klasyczny sygnał wyczerpania podaży.`
      };
    } else if (rLMax != null && rRMax != null && candles[rMaxI].h >= candles[lMaxI].h * 0.995 && rRMax < rLMax - 4.0) {
      divergence = {
        type: 'bearish',
        label: '⚠️ Niedźwiedzia dywergencja RSI',
        detail: `Cena wybiła wyższy szczyt, lecz RSI spadł z ${rLMax.toFixed(1)} do ${rRMax.toFixed(1)} — osłabienie impetu, chroń zysk Stop Lossem.`
      };
    }
  }

  // 4. ZARZĄDZANIE RYZYKIEM (STOP LOSS + TAKE PROFIT + RISK/REWARD R:R — zasada Szybki Start: min. 1:2)
  const recent8Low = Math.min(...candles.slice(-8).map((x) => x.l));
  const stopLoss = Math.min(price * 0.965, recent8Low * 0.992);
  const riskPct = price > 0 ? Math.max(1.2, ((price - stopLoss) / price) * 100) : 4;
  const ampMin = coin?.prediction?.expectedAmplitudeMin ?? 6;
  const ampMax = coin?.prediction?.expectedAmplitudeMax ?? 14;
  const tp1 = Math.max(price * (1 + ampMin / 100), swingHigh > price * 1.03 ? swingHigh : price * 1.07);
  const tp2 = Math.max(price * (1 + ampMax / 100), fib.ext1272 > tp1 ? fib.ext1272 : tp1 * 1.08);
  const reward1Pct = price > 0 ? ((tp1 - price) / price) * 100 : ampMin;
  const reward2Pct = price > 0 ? ((tp2 - price) / price) * 100 : ampMax;
  const rrRatio1 = Number((reward1Pct / Math.max(0.5, riskPct)).toFixed(2));
  const rrRatio2 = Number((reward2Pct / Math.max(0.5, riskPct)).toFixed(2));

  const riskPlan = {
    entryPrice: price,
    stopLoss,
    tp1,
    tp2,
    riskPct: Number(riskPct.toFixed(1)),
    reward1Pct: Number(reward1Pct.toFixed(1)),
    reward2Pct: Number(reward2Pct.toFixed(1)),
    rrRatio1,
    rrRatio2,
    attractiveRR: rrRatio2 >= 2.0,
    verdict:
      rrRatio2 >= 2.2
        ? `Atrakcyjny stosunek Risk/Reward (1 : ${rrRatio2}) — spełnia zasadę Szybki Start (min. 1:2, ryzyko maks. 1–2% kapitału na pozycję).`
        : `Niski stosunek R:R (1 : ${rrRatio2}) przy obecnej cenie — lepiej poczekać na korektę w stronę Golden Pocket lub wsparcia 4H.`
  };

  return {
    fib,
    inGoldenPocket,
    fibZoneLabel,
    sfp,
    divergence,
    riskPlan
  };
}

/**
 * =========================================================================
 * NARZĘDZIA Z FILMU 321 CRYPTO LIVE (RQdQKgRTb5Q, 2:00 – 7:27):
 * 1) Parabolic SAR (klatka 3:03)
 * 2) Strefy Podaży / Popytu i luki FVG (klatki 2:28, 3:03, 4:04, 6:15, 7:06)
 * 3) Auto Trend-Based Fib Extension 3-punktowe (0 / 0.618 / 0.66 / 1 / 1.272 / 1.414 / 1.618 — klatka 6:15)
 * 4) Auto Fale Elliotta (A–B–C–D–E / 1–2–3–4–5 — klatki 5:34, 6:15)
 * 5) Oscylator Cykli (fioletowa krzywa cykliczna — klatka 2:28)
 * =========================================================================
 */

export function calcParabolicSAR(candles, step = 0.02, maxStep = 0.2) {
  if (!Array.isArray(candles) || candles.length < 4) return [];
  const n = candles.length;
  const out = new Array(n).fill(null);

  let isBull = candles[1].c >= candles[0].c;
  let sar = isBull ? candles[0].l : candles[0].h;
  let ep = isBull ? candles[1].h : candles[1].l;
  let af = step;
  out[0] = { val: sar, bull: isBull };

  for (let i = 1; i < n; i++) {
    const c = candles[i];
    const prev = candles[i - 1];
    const prev2 = candles[Math.max(0, i - 2)];

    let nextSar = sar + af * (ep - sar);
    if (isBull) {
      nextSar = Math.min(nextSar, prev.l, prev2.l);
      if (c.l < nextSar) {
        isBull = false;
        nextSar = ep;
        ep = c.l;
        af = step;
      } else if (c.h > ep) {
        ep = c.h;
        af = Math.min(maxStep, af + step);
      }
    } else {
      nextSar = Math.max(nextSar, prev.h, prev2.h);
      if (c.h > nextSar) {
        isBull = true;
        nextSar = ep;
        ep = c.h;
        af = step;
      } else if (c.l < ep) {
        ep = c.l;
        af = Math.min(maxStep, af + step);
      }
    }
    sar = nextSar;
    out[i] = { val: sar, bull: isBull };
  }
  return out;
}

export function detectSupplyDemandFvgZones(candles) {
  if (!Array.isArray(candles) || candles.length < 10) return [];
  const n = candles.length;
  const lastPrice = candles[n - 1].c;
  const zones = [];

  // 1. Wykrywanie luk Fair Value Gap (FVG) z ostatnich świec (jak czerwone/zielone prostokąty 321 Crypto)
  for (let i = 2; i < n; i++) {
    const c0 = candles[i - 2];
    const c2 = candles[i];
    // Bearish FVG (strefa podaży nad ceną)
    if (c0.l > c2.h * 1.004) {
      const top = c0.l;
      const bot = c2.h;
      const mitigated = candles.slice(i + 1).some((x) => x.h >= top);
      if (!mitigated && bot >= lastPrice * 0.99) {
        zones.push({
          type: 'supply',
          kind: 'FVG podaży',
          startIdx: i - 2,
          top,
          bottom: bot
        });
      }
    }
    // Bullish FVG (strefa popytu pod ceną)
    if (c2.l > c0.h * 1.004) {
      const top = c2.l;
      const bot = c0.h;
      const mitigated = candles.slice(i + 1).some((x) => x.l <= bot);
      if (!mitigated && top <= lastPrice * 1.01) {
        zones.push({
          type: 'demand',
          kind: 'FVG popytu',
          startIdx: i - 2,
          top,
          bottom: bot
        });
      }
    }
  }

  // 2. Kluczowa strefa popytu (ostatni silny dołek) i podaży (ostatni lokalny szczyt)
  const look = Math.min(n, 36);
  const start = n - look;
  let lowIdx = start;
  let highIdx = start;
  for (let i = start; i < n; i++) {
    if (candles[i].l < candles[lowIdx].l) lowIdx = i;
    if (candles[i].h > candles[highIdx].h) highIdx = i;
  }

  const lowBar = candles[lowIdx];
  const highBar = candles[highIdx];
  const demandTop = Math.max(lowBar.l * 1.018, Math.min(lowBar.o, lowBar.c));
  zones.push({
    type: 'demand',
    kind: 'Strefa popytu',
    startIdx: lowIdx,
    top: Math.max(lowBar.l * 1.008, demandTop),
    bottom: lowBar.l
  });

  const supplyBot = Math.min(highBar.h * 0.982, Math.max(highBar.o, highBar.c));
  zones.push({
    type: 'supply',
    kind: 'Strefa podaży',
    startIdx: highIdx,
    top: highBar.h,
    bottom: Math.min(highBar.h * 0.992, supplyBot)
  });

  // Deduplikacja nakładających się stref tego samego typu (maks. 3 podaży + 2 popytu)
  const supplies = zones.filter((z) => z.type === 'supply').slice(-3);
  const demands = zones.filter((z) => z.type === 'demand').slice(-2);
  return [...supplies, ...demands];
}

export function detectAutoElliottWaves(candles) {
  if (!Array.isArray(candles) || candles.length < 12) return [];
  const n = candles.length;
  const allHigh = Math.max(...candles.map((c) => c.h));
  const allLow = Math.min(...candles.map((c) => c.l));
  const minSwingPct = Math.max(2.2, ((allHigh - allLow) / Math.max(1e-9, allLow)) * 100 * 0.14);

  const pivots = [];
  let dir = 0; // 1 = szukamy szczytu, -1 = szukamy dołka
  let extremeIdx = 0;

  for (let i = 1; i < n; i++) {
    const c = candles[i];
    if (dir === 0) {
      const upPct = ((c.h - candles[0].l) / Math.max(1e-9, candles[0].l)) * 100;
      const dnPct = ((candles[0].h - c.l) / Math.max(1e-9, candles[0].h)) * 100;
      if (upPct >= minSwingPct) {
        pivots.push({ idx: 0, price: candles[0].l, type: 'low' });
        dir = 1;
        extremeIdx = i;
      } else if (dnPct >= minSwingPct) {
        pivots.push({ idx: 0, price: candles[0].h, type: 'high' });
        dir = -1;
        extremeIdx = i;
      }
    } else if (dir === 1) {
      if (c.h >= candles[extremeIdx].h) {
        extremeIdx = i;
      } else {
        const dropPct = ((candles[extremeIdx].h - c.l) / Math.max(1e-9, candles[extremeIdx].h)) * 100;
        if (dropPct >= minSwingPct) {
          pivots.push({ idx: extremeIdx, price: candles[extremeIdx].h, type: 'high' });
          dir = -1;
          extremeIdx = i;
        }
      }
    } else {
      if (c.l <= candles[extremeIdx].l) {
        extremeIdx = i;
      } else {
        const risePct = ((c.h - candles[extremeIdx].l) / Math.max(1e-9, candles[extremeIdx].l)) * 100;
        if (risePct >= minSwingPct) {
          pivots.push({ idx: extremeIdx, price: candles[extremeIdx].l, type: 'low' });
          dir = 1;
          extremeIdx = i;
        }
      }
    }
  }
  if (dir !== 0 && extremeIdx !== pivots[pivots.length - 1]?.idx) {
    pivots.push({
      idx: extremeIdx,
      price: dir === 1 ? candles[extremeIdx].h : candles[extremeIdx].l,
      type: dir === 1 ? 'high' : 'low'
    });
  }

  const recent = pivots.slice(-5);
  const labels = recent.length >= 5 ? ['A', 'B', 'C', 'D', 'E'] : ['A', 'B', 'C', 'D'];
  return recent.map((p, idx) => ({
    ...p,
    label: labels[idx] || `${idx + 1}`
  }));
}

export function detectAutoTrendBasedFib(candles, elliottPivots = []) {
  if (!Array.isArray(candles) || candles.length < 14) return null;
  const n = candles.length;

  // Szukamy 3 ostatnich zwrotnych punktów A (dołek) → B (szczyt) → C (wyższy/korekcyjny dołek) jak na klatce 6:15!
  let pA = null;
  let pB = null;
  let pC = null;

  for (let i = elliottPivots.length - 1; i >= 2; i--) {
    const c = elliottPivots[i];
    const b = elliottPivots[i - 1];
    const a = elliottPivots[i - 2];
    if (a.type === 'low' && b.type === 'high' && c.type === 'low' && b.price > a.price * 1.02) {
      pA = a;
      pB = b;
      pC = c;
      break;
    }
  }

  if (!pA || !pB || !pC) {
    const win = candles.slice(Math.max(0, n - 24));
    const offset = n - win.length;
    let lo1 = 0;
    for (let i = 0; i < Math.floor(win.length * 0.55); i++) {
      if (win[i].l < win[lo1].l) lo1 = i;
    }
    let hi1 = lo1;
    for (let i = lo1; i < Math.floor(win.length * 0.85); i++) {
      if (win[i].h > win[hi1].h) hi1 = i;
    }
    let lo2 = hi1;
    for (let i = hi1; i < win.length; i++) {
      if (win[i].l < win[lo2].l) lo2 = i;
    }
    if (win[hi1].h <= win[lo1].l * 1.01) return null;
    pA = { idx: offset + lo1, price: win[lo1].l };
    pB = { idx: offset + hi1, price: win[hi1].h };
    pC = { idx: offset + lo2, price: win[lo2].l };
  }

  const wave = pB.price - pA.price;
  if (!(wave > 0)) return null;

  // Dokładne poziomy Trend-Based Fib Extension widoczne na klatce 6:15 (321 Crypto):
  // 0, 0.618, 0.66 (Golden Pocket), 1.0, 1.272 (strefa targetu ABC), 1.414, 1.618
  const ratios = [0, 0.618, 0.66, 1.0, 1.272, 1.414, 1.618];
  const levels = ratios.map((ratio) => ({
    ratio,
    price: pC.price + wave * ratio,
    color:
      ratio === 0.618 || ratio === 0.66
        ? '#FBBF24'
        : ratio === 1.0 || ratio === 1.272
        ? '#34D399'
        : ratio === 1.414
        ? '#F87171'
        : ratio === 1.618
        ? '#FDE047'
        : '#94A3B8'
  }));

  return { pA, pB, pC, levels };
}

/**
 * Oscylator cykli (fioletowa krzywa cykliczna 0–100 ze strefami 20 / 80 jak w dolnym panelu na klatce 2:28)
 */
export function calcCycleOscillator(candles, period = 10, smooth = 3) {
  if (!Array.isArray(candles) || candles.length < period) return [];
  const n = candles.length;
  const rawK = new Array(n).fill(null);

  for (let i = period - 1; i < n; i++) {
    let hi = -Infinity;
    let lo = Infinity;
    for (let k = i - period + 1; k <= i; k++) {
      if (candles[k].h > hi) hi = candles[k].h;
      if (candles[k].l < lo) lo = candles[k].l;
    }
    rawK[i] = hi > lo ? ((candles[i].c - lo) / (hi - lo)) * 100 : 50;
  }

  // Podwójne wygładzenie D-line daje czystą falę cykliczną 0–100 (wskazującą szczyty >80 i dołki <20 cyklu)
  const sm1 = new Array(n).fill(null);
  for (let i = period - 1; i < n; i++) {
    let s = 0;
    let cnt = 0;
    for (let k = Math.max(period - 1, i - smooth + 1); k <= i; k++) {
      if (rawK[k] != null) { s += rawK[k]; cnt++; }
    }
    sm1[i] = cnt ? s / cnt : null;
  }

  const out = new Array(n).fill(null);
  for (let i = period - 1; i < n; i++) {
    let s = 0;
    let cnt = 0;
    for (let k = Math.max(period - 1, i - smooth + 1); k <= i; k++) {
      if (sm1[k] != null) { s += sm1[k]; cnt++; }
    }
    out[i] = cnt ? Number((s / cnt).toFixed(1)) : null;
  }
  return out;
}

