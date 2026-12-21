import { fetchJson, getExchangeMarketsMap, fetchHistoricalCandles } from './exchanges';
import { fetchLiveCryptoNews, mapNewsToCoins, TOP_100_NEWS_DOMAINS } from './news';
import {
  detectHistoricalUpwardWaves,
  runWalkForwardBacktest,
  computeRelativeToBtc,
  analyzeOptimalHorizons,
  evaluateExitSignal
} from './backtest';
import {
  loadLearningState,
  fetch14DayDailyCohort,
  evaluateWeeklyAccuracy14d,
  detectChartPatternAroundEma21,
  countBullishIndicatorDays3to7,
  fetch4hMovingAverageSupport,
  emaArr,
  rsiArr,
  macdHistArr,
  DEFAULT_WEIGHTS
} from './learningEngine';
import { loadSnapshots, evaluateSnapshots } from './snapshotStore';
import {
  fetchMacro321Context,
  analyzeSzybkiStartToolkit,
  detectAllChartDivergences,
  calcParabolicSAR,
  detectSupplyDemandFvgZones,
  detectAutoElliottWaves,
  detectAutoTrendBasedFib,
  calcCycleOscillator
} from './macro321';

const STABLE_OR_WRAPPED = new Set([
  'USDT', 'USDC', 'USDS', 'DAI', 'FDUSD', 'PYUSD', 'USDE', 'BUSD', 'TUSD',
  'USD1', 'RLUSD', 'USDD', 'EURC', 'EURS', 'FRAX', 'CRVUSD', 'GHO', 'USDY',
  'SUSDS', 'SUSDE', 'USD0', 'USDTB', 'BUIDL', 'USDF', 'USYC', 'AUSD', 'USDP',
  'PAXG', 'XAUT', 'WBTC', 'WETH', 'STETH', 'WSTETH', 'WEETH', 'CBETH', 'RETH',
  'BETH', 'WBETH', 'BTCB', 'CBBTC', 'LBTC', 'EZETH', 'RSETH', 'SOLVBTC', 'WBNB',
  'JLP', 'JITOSOL', 'BNSOL', 'MSOL', 'FIGR_HELOC', 'HASH', 'BFUSD', 'USDG'
]);

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function calcEMA(values, period) {
  if (!values.length) return [];
  const k = 2 / (period + 1);
  const out = [values[0]];
  for (let i = 1; i < values.length; i++) {
    out.push(values[i] * k + out[i - 1] * (1 - k));
  }
  return out;
}

function calcRSISeries(values, period = 14) {
  const res = new Array(values.length).fill(null);
  if (values.length < 2) return res;
  let gains = 0;
  let losses = 0;
  const initLen = Math.min(period, values.length - 1);
  // Stopniowa rozgrzewka dla początkowych świec (gdy historia jest krótsza niż period + visible), żeby wykres nigdy nie miał pustej lewej strony
  res[0] = 50;
  for (let i = 1; i <= initLen; i++) {
    const d = values[i] - values[i - 1];
    if (d >= 0) gains += d;
    else losses -= d;
    const gAvg = gains / i;
    const lAvg = losses / i;
    res[i] = lAvg === 0 ? (gAvg === 0 ? 50 : 95) : 100 - 100 / (1 + gAvg / lAvg);
  }
  if (values.length <= period) return res;
  let avgGain = gains / period;
  let avgLoss = losses / period;
  res[period] = avgLoss === 0 ? 95 : 100 - 100 / (1 + avgGain / avgLoss);
  for (let i = period + 1; i < values.length; i++) {
    const d = values[i] - values[i - 1];
    avgGain = (avgGain * (period - 1) + (d > 0 ? d : 0)) / period;
    avgLoss = (avgLoss * (period - 1) + (d < 0 ? -d : 0)) / period;
    res[i] = avgLoss === 0 ? 95 : 100 - 100 / (1 + avgGain / avgLoss);
  }
  return res;
}

function calcMACDSeries(values) {
  const ema12 = calcEMA(values, 12);
  const ema26 = calcEMA(values, 26);
  const macd = ema12.map((v, i) => v - ema26[i]);
  const signal = calcEMA(macd, 9);
  const histogram = macd.map((v, i) => v - signal[i]);
  return { macd, signal, histogram };
}

/**
 * Oblicza serię ADX (14), +DI (siła kupujących) oraz -DI (siła sprzedających).
 * Akceptuje pełne świece OHLC lub samą serię cen (tworzy przybliżone pasma dla sparkline).
 */
function calcADXSeries(candlesOrPrices, period = 14) {
  const n = candlesOrPrices.length;
  const adx = new Array(n).fill(null);
  const plusDI = new Array(n).fill(null);
  const minusDI = new Array(n).fill(null);
  if (n < period * 2) return { adx, plusDI, minusDI };

  const bars =
    typeof candlesOrPrices[0] === 'number'
      ? candlesOrPrices.map((p, i, arr) => {
          const prev = i > 0 ? arr[i - 1] : p;
          return { h: Math.max(prev, p), l: Math.min(prev, p), c: p };
        })
      : candlesOrPrices;

  const tr = [0];
  const pDM = [0];
  const mDM = [0];

  for (let i = 1; i < n; i++) {
    const cur = bars[i];
    const prev = bars[i - 1];
    const upMove = cur.h - prev.h;
    const downMove = prev.l - cur.l;
    pDM.push(upMove > downMove && upMove > 0 ? upMove : 0);
    mDM.push(downMove > upMove && downMove > 0 ? downMove : 0);
    tr.push(
      Math.max(cur.h - cur.l, Math.abs(cur.h - prev.c), Math.abs(cur.l - prev.c))
    );
  }

  let smTR = 0;
  let smPDM = 0;
  let smMDM = 0;
  for (let i = 1; i <= period; i++) {
    smTR += tr[i];
    smPDM += pDM[i];
    smMDM += mDM[i];
  }

  const dxArr = new Array(n).fill(null);
  for (let i = period; i < n; i++) {
    if (i > period) {
      smTR = smTR - smTR / period + tr[i];
      smPDM = smPDM - smPDM / period + pDM[i];
      smMDM = smMDM - smMDM / period + mDM[i];
    }
    const pdi = smTR > 0 ? (smPDM / smTR) * 100 : 0;
    const mdi = smTR > 0 ? (smMDM / smTR) * 100 : 0;
    plusDI[i] = Number(pdi.toFixed(1));
    minusDI[i] = Number(mdi.toFixed(1));
    const sum = pdi + mdi;
    dxArr[i] = sum > 0 ? (Math.abs(pdi - mdi) / sum) * 100 : 0;
  }

  let adxSum = 0;
  let adxCount = 0;
  for (let i = period; i < period * 2 && i < n; i++) {
    if (dxArr[i] != null) {
      adxSum += dxArr[i];
      adxCount++;
    }
  }
  let prevAdx = adxCount > 0 ? adxSum / adxCount : 20;
  if (period * 2 - 1 < n) adx[period * 2 - 1] = Number(prevAdx.toFixed(1));
  for (let i = period * 2; i < n; i++) {
    prevAdx = (prevAdx * (period - 1) + (dxArr[i] ?? prevAdx)) / period;
    adx[i] = Number(prevAdx.toFixed(1));
  }

  return { adx, plusDI, minusDI };
}

function calcBollinger(values, period = 20, mult = 2) {
  const n = values.length;
  if (n < period) {
    const last = values[n - 1] || 0;
    return { mid: last, upper: last, lower: last, widthPct: 0, pctB: 0.5, series: [] };
  }
  const series = new Array(n).fill(null);
  for (let i = period - 1; i < n; i++) {
    const slice = values.slice(i - period + 1, i + 1);
    const mean = slice.reduce((a, b) => a + b, 0) / period;
    const std = Math.sqrt(slice.reduce((a, b) => a + (b - mean) ** 2, 0) / period);
    series[i] = { mid: mean, upper: mean + mult * std, lower: mean - mult * std };
  }
  const last = series[n - 1];
  const price = values[n - 1];
  const widthPct = last.mid > 0 ? ((last.upper - last.lower) / last.mid) * 100 : 0;
  const pctB = last.upper > last.lower ? (price - last.lower) / (last.upper - last.lower) : 0.5;
  return { ...last, widthPct, pctB, series };
}

function buildThreeIndicatorsSummary(rsiArr, macdObj, adxObj, price, ema9Arr = [], ema21Arr = [], ema50Arr = []) {
  const lastNonNull = (arr, def = 0) => {
    for (let i = arr.length - 1; i >= 0; i--) {
      if (arr[i] != null && Number.isFinite(arr[i])) return arr[i];
    }
    return def;
  };
  const rsiVal = Number(lastNonNull(rsiArr, 50).toFixed(1));
  const macdVal = lastNonNull(macdObj.macd, 0);
  const sigVal = lastNonNull(macdObj.signal, 0);
  const histVal = lastNonNull(macdObj.histogram, 0);
  const prevHist = macdObj.histogram.length >= 2 ? macdObj.histogram[macdObj.histogram.length - 2] : histVal;
  const histNormPct = price > 0 ? Number(((histVal / price) * 100).toFixed(3)) : 0;

  const adxVal = Number(lastNonNull(adxObj.adx, 20).toFixed(1));
  const pdiVal = Number(lastNonNull(adxObj.plusDI, 20).toFixed(1));
  const mdiVal = Number(lastNonNull(adxObj.minusDI, 20).toFixed(1));

  const e9 = lastNonNull(ema9Arr, price);
  const e21 = lastNonNull(ema21Arr, price);
  const e50 = lastNonNull(ema50Arr, price);
  const maSpreadPct = e21 > 0 ? Number((((e9 - e21) / e21) * 100).toFixed(2)) : 0;

  let maStatus = 'neutral';
  let maText = 'Średnie kroczące w konsolidacji';
  if (e9 > e21 && price >= e50) {
    maStatus = 'up';
    maText = 'Układ wzrostowy (EMA 9 > 21, cena nad EMA 50)';
  } else if (e9 > e21) {
    maStatus = 'up';
    maText = 'Złote przecięcie krótkoterminowe (EMA 9 > EMA 21)';
  } else if (price > e9 && e9 <= e21) {
    maStatus = 'warn';
    maText = 'Cena wychodzi nad EMA 9 — wczesna próba zwrotu';
  } else {
    maStatus = 'down';
    maText = 'Układ spadkowy (EMA 9 poniżej EMA 21)';
  }

  // Czytelne interpretacje po polsku dla 3 najsilniejszych wskaźników
  let rsiStatus = 'neutral';
  let rsiText = 'Strefa równowagi';
  if (rsiVal <= 35) {
    rsiStatus = 'up';
    rsiText = 'Wyprzedanie — strefa odbicia w górę';
  } else if (rsiVal > 48 && rsiVal <= 70) {
    rsiStatus = 'up';
    rsiText = 'Zdrowa przewaga kupujących';
  } else if (rsiVal > 72) {
    rsiStatus = 'warn';
    rsiText = 'Wykupienie — możliwe krótkie schłodzenie';
  } else {
    rsiStatus = 'neutral';
    rsiText = 'Budowanie bazy poniżej 50';
  }

  let macdStatus = 'neutral';
  let macdText = 'Neutralne przecięcie';
  if (histVal > 0 && histVal >= prevHist) {
    macdStatus = 'up';
    macdText = 'Rosnący pęd wzrostowy (nad sygnałem)';
  } else if (histVal > 0) {
    macdStatus = 'up';
    macdText = 'Dodatni MACD (utrzymany trend w górę)';
  } else if (histVal > prevHist) {
    macdStatus = 'warn';
    macdText = 'Słabnąca presja spadkowa (zwrot w górę)';
  } else {
    macdStatus = 'down';
    macdText = 'Poniżej linii sygnału (presja podaży)';
  }

  let adxStatus = 'neutral';
  let adxText = 'Konsolidacja (brak wyraźnego trendu)';
  if (adxVal >= 25 && pdiVal > mdiVal) {
    adxStatus = 'up';
    adxText = `Silny trend wzrostowy (+DI ${pdiVal} > -DI ${mdiVal})`;
  } else if (adxVal >= 20 && pdiVal > mdiVal) {
    adxStatus = 'up';
    adxText = `Rozwijający się trend wzrostowy (+DI > -DI)`;
  } else if (adxVal >= 25 && mdiVal > pdiVal) {
    adxStatus = 'down';
    adxText = `Silny trend spadkowy (-DI ${mdiVal} > +DI ${pdiVal})`;
  } else {
    adxStatus = 'warn';
    adxText = 'Niski ADX — kompresja przed wybiciem';
  }

  return {
    rsi: { value: rsiVal, status: rsiStatus, text: rsiText },
    macd: {
      value: Number(macdVal.toPrecision(4)),
      signal: Number(sigVal.toPrecision(4)),
      histogramPct: histNormPct,
      status: macdStatus,
      text: macdText
    },
    adx: {
      value: adxVal,
      plusDI: pdiVal,
      minusDI: mdiVal,
      status: adxStatus,
      text: adxText
    },
    ma: {
      ema9: e9,
      ema21: e21,
      ema50: e50,
      spreadPct: maSpreadPct,
      status: maStatus,
      text: maText
    }
  };
}

function downsampleArr(arr, targetLen = 42) {
  if (!arr?.length) return [];
  if (arr.length <= targetLen) return arr;
  const step = Math.max(1, Math.floor(arr.length / targetLen));
  const out = [];
  for (let i = 0; i < arr.length; i += step) out.push(arr[i]);
  if (out[out.length - 1] !== arr[arr.length - 1]) out.push(arr[arr.length - 1]);
  return out;
}

function analyzeHistoryStats(series, currentPrice) {
  if (!Array.isArray(series) || series.length < 16) {
    return {
      ema9: currentPrice,
      ema21: currentPrice,
      ema50: currentPrice,
      rsi14: 50,
      macdHist: 0,
      adx14: 20,
      plusDI: 20,
      minusDI: 20,
      bbWidthPct: 4,
      bbPctB: 0.5,
      squeezeRatio: 1,
      hourlyVolPct: 1.2,
      dailyRangePct: 4.5,
      maxUpwardSwing7dPct: 8,
      upwardSkewRatio: 1,
      supportPrice: currentPrice * 0.95,
      resistancePrice: currentPrice * 1.06,
      distToSupportPct: 5,
      distToResistancePct: 6,
      momentum6hPct: 0,
      miniIndicators: null,
      indicatorSummary: buildThreeIndicatorsSummary([50], { macd: [0], signal: [0], histogram: [0] }, { adx: [20], plusDI: [20], minusDI: [20] }, currentPrice)
    };
  }

  const ema9Arr = calcEMA(series, 9);
  const ema21Arr = calcEMA(series, 21);
  const ema50Arr = calcEMA(series, 50);
  const rsiArr = calcRSISeries(series, 14);
  const macdObj = calcMACDSeries(series);
  const adxObj = calcADXSeries(series, 14);
  const lastIdx = series.length - 1;
  const price = currentPrice || series[lastIdx];

  const indicatorSummary = buildThreeIndicatorsSummary(rsiArr, macdObj, adxObj, price, ema9Arr, ema21Arr, ema50Arr);
  const prevMacdHistPct =
    macdObj.histogram.length >= 2 && price > 0
      ? Number(((macdObj.histogram[macdObj.histogram.length - 2] / price) * 100).toFixed(3))
      : indicatorSummary.macd.histogramPct;
  const bb = calcBollinger(series, 20, 2);
  const widths = bb.series
    .filter(Boolean)
    .map((b) => (b.mid > 0 ? ((b.upper - b.lower) / b.mid) * 100 : 0));
  const avgWidth = widths.length ? widths.reduce((a, b) => a + b, 0) / widths.length : bb.widthPct || 4;
  const squeezeRatio = avgWidth > 0 ? bb.widthPct / avgWidth : 1;

  let upSum = 0;
  let downSum = 0;
  const returns = [];
  for (let i = 1; i < series.length; i++) {
    if (series[i - 1] > 0) {
      const r = ((series[i] - series[i - 1]) / series[i - 1]) * 100;
      returns.push(Math.abs(r));
      if (r > 0) upSum += r;
      else downSum += Math.abs(r);
    }
  }
  const hourlyVolPct = returns.length ? returns.reduce((a, b) => a + b, 0) / returns.length : 1;
  const upwardSkewRatio = downSum > 0.01 ? Number((upSum / downSum).toFixed(2)) : 1.5;

  let minSoFar = series[0];
  let maxUpwardSwing7dPct = 0;
  for (const p of series) {
    if (p < minSoFar) minSoFar = p;
    if (minSoFar > 0) {
      const swing = ((p - minSoFar) / minSoFar) * 100;
      if (swing > maxUpwardSwing7dPct) maxUpwardSwing7dPct = swing;
    }
  }

  const dailyRanges = [];
  for (let i = 0; i + 24 <= series.length; i += 12) {
    const win = series.slice(i, i + 24);
    const lo = Math.min(...win);
    const hi = Math.max(...win);
    if (lo > 0) dailyRanges.push(((hi - lo) / lo) * 100);
  }
  const dailyRangePct = dailyRanges.length
    ? dailyRanges.reduce((a, b) => a + b, 0) / dailyRanges.length
    : hourlyVolPct * 4.5;

  const recent = series.slice(-96).slice().sort((a, b) => a - b);
  const supportPrice = recent[Math.floor(recent.length * 0.1)] || Math.min(...recent);
  const resistancePrice = recent[Math.floor(recent.length * 0.92)] || Math.max(...recent);
  const distToSupportPct = price > 0 ? ((price - supportPrice) / price) * 100 : 0;
  const distToResistancePct = price > 0 ? ((resistancePrice - price) / price) * 100 : 0;
  const p6 = series[Math.max(0, lastIdx - 6)] || price;
  const momentum6hPct = p6 > 0 ? ((price - p6) / p6) * 100 : 0;

  return {
    ema9: ema9Arr[lastIdx],
    ema21: ema21Arr[lastIdx],
    ema50: ema50Arr[lastIdx],
    rsi14: indicatorSummary.rsi.value,
    macdHist: indicatorSummary.macd.histogramPct,
    prevMacdHist: prevMacdHistPct,
    adx14: indicatorSummary.adx.value,
    plusDI: indicatorSummary.adx.plusDI,
    minusDI: indicatorSummary.adx.minusDI,
    bbWidthPct: Number(bb.widthPct.toFixed(2)),
    bbPctB: Number(bb.pctB.toFixed(2)),
    squeezeRatio: Number(squeezeRatio.toFixed(2)),
    hourlyVolPct: Number(hourlyVolPct.toFixed(2)),
    dailyRangePct: Number(dailyRangePct.toFixed(2)),
    maxUpwardSwing7dPct: Number(maxUpwardSwing7dPct.toFixed(2)),
    upwardSkewRatio,
    supportPrice,
    resistancePrice,
    distToSupportPct: Number(distToSupportPct.toFixed(2)),
    distToResistancePct: Number(distToResistancePct.toFixed(2)),
    momentum6hPct: Number(momentum6hPct.toFixed(2)),
    indicatorSummary,
    miniIndicators: (() => {
      const visStart = series.length > 28 ? 14 : 0;
      return {
        prices: downsampleArr(series.slice(visStart), 42),
        ema9: downsampleArr(ema9Arr.slice(visStart), 42),
        ema21: downsampleArr(ema21Arr.slice(visStart), 42),
        ema50: downsampleArr(ema50Arr.slice(visStart), 42),
        rsi: downsampleArr(rsiArr.slice(visStart), 42),
        macd: downsampleArr(macdObj.macd.slice(visStart), 42),
        signal: downsampleArr(macdObj.signal.slice(visStart), 42),
        histogram: downsampleArr(macdObj.histogram.slice(visStart), 42),
        adx: downsampleArr(adxObj.adx.slice(visStart), 42),
        plusDI: downsampleArr(adxObj.plusDI.slice(visStart), 42),
        minusDI: downsampleArr(adxObj.minusDI.slice(visStart), 42)
      };
    })()
  };
}

function scoreCoin(
  coin,
  exchangesForCoin,
  newsEntry,
  marketSentimentIndex,
  btcChange7d = 0,
  weights = DEFAULT_WEIGHTS
) {
  const w = { ...DEFAULT_WEIGHTS, ...(weights || {}) };
  const sym = coin.symbol.toUpperCase();
  const isStableOrWrapped =
    STABLE_OR_WRAPPED.has(sym) ||
    /usd|eur|staked|wrapped/i.test(coin.id) ||
    (Math.abs(coin.current_price - 1) < 0.015 &&
      Math.abs(coin.price_change_percentage_7d_in_currency || 0) < 0.8);

  const series = coin.sparkline_in_7d?.price || [];
  const tech = analyzeHistoryStats(series, coin.current_price);
  const ch1h = Number(coin.price_change_percentage_1h_in_currency || 0);
  const ch24h = Number(coin.price_change_percentage_24h || 0);
  const ch7d = Number(coin.price_change_percentage_7d_in_currency || 0);
  const altVsBtc7d = sym === 'BTC' ? 0 : Number((ch7d - btcChange7d).toFixed(2));
  const volMcapRatio = coin.market_cap > 0 ? (coin.total_volume / coin.market_cap) * 100 : 0;

  let trendScore = 46;
  if (tech.ema9 > tech.ema21) trendScore += 12 * (w.emaGain ?? 1);
  else if (tech.momentum6hPct > 0.6) trendScore += 6 * (w.emaGain ?? 1);
  else trendScore -= 7 * (w.emaGain ?? 1);

  if (coin.current_price > tech.ema50) trendScore += 7 * (w.emaGain ?? 1);
  else if (tech.rsi14 < 38 && ch1h > 0) trendScore += 10 * (w.rsiGain ?? 1);

  if (tech.rsi14 >= 30 && tech.rsi14 <= 44 && ch1h > -0.2) trendScore += 13 * (w.rsiGain ?? 1);
  else if (tech.rsi14 > 44 && tech.rsi14 <= 66 && ch1h > 0) trendScore += 11 * (w.rsiGain ?? 1);
  else if (tech.rsi14 > 78) trendScore -= 12 * (w.rsiGain ?? 1);
  else if (tech.rsi14 < 28) trendScore += 9 * (w.rsiGain ?? 1);

  if (tech.macdHist > 0) trendScore += 7 * (w.macdGain ?? 1);
  if (tech.adx14 >= 22 && tech.plusDI > tech.minusDI) trendScore += 8;
  else if (tech.adx14 >= 25 && tech.minusDI > tech.plusDI) trendScore -= 6;

  trendScore += clamp(ch1h * 6.0, -14, 16);
  trendScore += clamp(tech.momentum6hPct * 2.0, -9, 12);
  trendScore = Math.round(clamp(trendScore, 8, 97));

  let historyScore = 39;
  historyScore += clamp(tech.maxUpwardSwing7dPct * 1.4, 0, 25);
  historyScore += clamp(tech.dailyRangePct * 2.2, 0, 17);
  if (tech.upwardSkewRatio >= 1.05) historyScore += clamp((tech.upwardSkewRatio - 1) * 18, 0, 10);
  if (altVsBtc7d > 3) historyScore += clamp(altVsBtc7d * 0.5, 0, 7);
  if (tech.squeezeRatio < 0.78) historyScore += 13;
  else if (tech.squeezeRatio < 0.92) historyScore += 6;
  if (tech.distToSupportPct >= 0 && tech.distToSupportPct <= 4.5 && tech.distToResistancePct >= 4) {
    historyScore += 13;
  } else if (tech.distToResistancePct > 8) {
    historyScore += 7;
  }
  const athChange = Number(coin.ath_change_percentage || 0);
  if (athChange < -35 && athChange > -90) historyScore += 6;
  historyScore = Math.round(clamp(historyScore, 10, 98));

  let volumeScore = 36;
  volumeScore += clamp(Math.log1p(volMcapRatio) * 17.5, 0, 44);
  volumeScore += exchangesForCoin.length * 4;
  if (ch24h > 1 && volMcapRatio > 8) volumeScore += 8;
  volumeScore = Math.round(clamp(volumeScore, 12, 98));

  let newsScore = Math.round(clamp(marketSentimentIndex * 0.92, 35, 62));
  let matchedNewsCount = 0;
  let positiveNewsCount = 0;
  let negativeNewsCount = 0;
  let catalysts = [];
  let relatedArticles = [];

  if (newsEntry && newsEntry.articles.length > 0) {
    matchedNewsCount = newsEntry.articles.length;
    positiveNewsCount = newsEntry.positiveCount;
    negativeNewsCount = newsEntry.negativeCount;
    catalysts = Array.from(newsEntry.catalysts).slice(0, 3);
    relatedArticles = newsEntry.articles.slice(0, 6).map((a) => ({
      title: a.title,
      source: a.source,
      lang: a.lang,
      link: a.link,
      publishedAt: a.publishedAt,
      sentiment: a.sentiment,
      sentimentLabel: a.sentimentLabel,
      tags: a.tags
    }));
    const avgSent = newsEntry.totalWeight > 0 ? newsEntry.weightedSentiment / newsEntry.totalWeight : 0;
    const buzzBonus = Math.min(12, matchedNewsCount * 3);
    newsScore = Math.round(
      clamp(54 + avgSent * 16 + (avgSent >= 0 ? buzzBonus : -buzzBonus * 0.6), 10, 97)
    );
  }

  // Niskie wartości wyjściowo (lowBase) + Filtr anty-korekcyjny po rajdzie 5d + Anomalia Opóźnionego Wybicia + Potwierdzone odbicie na EMA 21
  const distAboveEma21Pct = tech.ema21 > 0 ? ((coin.current_price - tech.ema21) / tech.ema21) * 100 : 0;
  const isOverextendedRally =
    !isStableOrWrapped &&
    (ch7d >= 13.5 || (ch24h >= 7.5 && ch7d >= 9.0) || (distAboveEma21Pct >= 8.5 && tech.rsi14 >= 66));

  const nearTrendLine = distAboveEma21Pct >= -3.5 && distAboveEma21Pct <= 4.0;
  const isConfirmedTrendBounce =
    !isStableOrWrapped &&
    !isOverextendedRally &&
    nearTrendLine &&
    ch7d >= 2.0 &&
    ch24h >= -1.0 &&
    ch1h > 0 &&
    (tech.macdHist >= (tech.prevMacdHist ?? tech.macdHist) || tech.rsi14 >= 44);

  let lowBaseScore = 32;
  if (tech.rsi14 <= 38) lowBaseScore += 24 * (w.lowBaseGain ?? 1.15);
  else if (tech.rsi14 <= 48) lowBaseScore += 14 * (w.lowBaseGain ?? 1.15);
  else if (tech.rsi14 >= 70) lowBaseScore -= 20;
  if (tech.distToSupportPct >= 0 && tech.distToSupportPct <= 5.5) lowBaseScore += 18;
  if (tech.squeezeRatio < 0.85) lowBaseScore += 13;
  if (coin.current_price <= tech.ema21 * 1.02) lowBaseScore += 8;
  if (isConfirmedTrendBounce) lowBaseScore += 12;
  lowBaseScore = Math.round(clamp(lowBaseScore, 8, 98));

  const rsiOk = tech.rsi14 >= 40 && tech.rsi14 <= 64;
  const macdOk = tech.macdHist > 0 || tech.macdHist > (tech.prevMacdHist ?? tech.macdHist);
  const trendOk = coin.current_price >= tech.ema21 * 0.975 || tech.ema9 >= tech.ema21 * 0.99;
  const priceSuppressed = !isOverextendedRally && ch24h >= -3.8 && ch24h <= 2.8 && ch7d >= -6.5 && ch7d <= 4.0;
  const bullishCount = (rsiOk ? 1 : 0) + (macdOk ? 1 : 0) + (trendOk ? 1 : 0);
  const isDelayedAnomaly = !isStableOrWrapped && bullishCount >= 2 && priceSuppressed;

  let anomalyScore = 24;
  if (isDelayedAnomaly) {
    anomalyScore = Math.round(
      clamp(58 + bullishCount * 11 * (w.anomalyGain ?? 1.25) + (tech.squeezeRatio < 0.9 ? 8 : 0), 35, 98)
    );
  } else if (isConfirmedTrendBounce) {
    anomalyScore = 74;
  } else if (isOverextendedRally) {
    anomalyScore = 12;
  } else if (bullishCount === 3) {
    anomalyScore = 56;
  }

  const wTotal =
    (w.lowBase || 0.24) +
    (w.trend || 0.24) +
    (w.anomaly || 0.18) +
    (w.news || 0.18) +
    (w.history || 0.08) +
    (w.volume || 0.08);
  const rawComposite =
    (lowBaseScore * (w.lowBase || 0.24) +
      trendScore * (w.trend || 0.24) +
      anomalyScore * (w.anomaly || 0.18) +
      newsScore * (w.news || 0.18) +
      historyScore * (w.history || 0.08) +
      volumeScore * (w.volume || 0.08)) /
    Math.max(0.01, wTotal);

  // Twardy filtr anty-korekcyjny: nie typujemy do Top 8 projektów tuż po 5-dniowym rajdzie bez potwierdzonego odbicia na EMA 21
  let compositeScore = Math.round(
    clamp(
      rawComposite - (isOverextendedRally ? 20 : 0) + (isDelayedAnomaly ? 7 : 0) + (isConfirmedTrendBounce ? 6 : 0),
      10,
      97
    )
  );

  let entryPhaseKey = 'base';
  let entryPhaseLabel = 'Budowanie bazy (14d)';
  if (isStableOrWrapped) {
    entryPhaseKey = 'stable';
    entryPhaseLabel = 'Stablecoin';
  } else if (isDelayedAnomaly) {
    entryPhaseKey = 'anomaly';
    entryPhaseLabel = '⚡ Anomalia opóźnionego wybicia';
  } else if (isConfirmedTrendBounce) {
    entryPhaseKey = 'bounce';
    entryPhaseLabel = '✓ Potwierdzone odbicie (EMA 21)';
  } else if (isOverextendedRally) {
    entryPhaseKey = 'correction_risk';
    entryPhaseLabel = '⏳ Po rajdzie — ryzyko korekty';
  }

  const baseVol = Math.max(2.2, tech.dailyRangePct * 0.85 + tech.maxUpwardSwing7dPct * 0.32);
  const boostFactor =
    0.72 +
    (compositeScore / 100) * 0.58 +
    (tech.squeezeRatio < 0.8 ? 0.14 : 0) +
    (volMcapRatio > 15 ? 0.12 : 0) +
    (positiveNewsCount > 0 ? 0.10 : 0);

  let expectedAmplitudeMin = Number(clamp(baseVol * boostFactor * 0.62, 1.8, 22).toFixed(1));
  let expectedAmplitudeMax = Number(
    clamp(baseVol * boostFactor * 1.28, expectedAmplitudeMin + 2.0, 38).toFixed(1)
  );
  let upwardChance = Math.round(clamp(22 + compositeScore * 0.68 + (ch1h > 0 ? 3 : -2), 18, 88));

  if (isStableOrWrapped) {
    compositeScore = Math.min(compositeScore, 24);
    upwardChance = 15;
    expectedAmplitudeMin = 0.1;
    expectedAmplitudeMax = 0.4;
  }

  let signalKey = 'neutral';
  let signalLabel = 'Neutralny / Obserwacja';
  if (isStableOrWrapped) {
    signalKey = 'stable';
    signalLabel = 'Stablecoin / Aktywo powiązane';
  } else if (compositeScore >= 72 && expectedAmplitudeMax >= 9) {
    signalKey = 'strong_up';
    signalLabel = 'Silny potencjał ruchu w górę';
  } else if (tech.squeezeRatio < 0.78 && compositeScore >= 60) {
    signalKey = 'squeeze';
    signalLabel = 'Kompresja przed wybiciem';
  } else if (tech.rsi14 <= 39 && ch1h >= 0 && compositeScore >= 58) {
    signalKey = 'rebound';
    signalLabel = 'Strefa odbicia ze wsparcia';
  } else if (compositeScore >= 62) {
    signalKey = 'momentum_up';
    signalLabel = 'Rosnące momentum wzrostowe';
  } else if (compositeScore < 42 || negativeNewsCount > positiveNewsCount + 1) {
    signalKey = 'risk';
    signalLabel = 'Podwyższone ryzyko spadku';
  }

  const reasons = [];
  if (isStableOrWrapped) {
    reasons.push('Aktywo stabilne lub odwzorowujące — niska amplituda zmian ceny.');
  } else {
    if (tech.maxUpwardSwing7dPct >= 9) {
      reasons.push(
        `Historia (7 dni) pokazuje wysoką amplitudę fal w górę do +${tech.maxUpwardSwing7dPct.toFixed(1)}% (siła względem BTC: ${altVsBtc7d >= 0 ? '+' : ''}${altVsBtc7d}%).`
      );
    }
    if (tech.squeezeRatio < 0.8) {
      reasons.push(
        `Kompresja pasm Bollingera (${tech.bbWidthPct}%) — układ często poprzedzający wybicie.`
      );
    }
    if (tech.adx14 >= 22 && tech.plusDI > tech.minusDI) {
      reasons.push(
        `Wskaźnik siły trendu ADX (${tech.adx14}) z przewagą kupujących (+DI ${tech.plusDI} > -DI ${tech.minusDI}) potwierdza trend wzrostowy.`
      );
    } else if (tech.rsi14 <= 38) {
      reasons.push(
        `Wskaźnik RSI (${tech.rsi14}) w strefie wyprzedania blisko wsparcia zwiększa szansę odbicia w górę.`
      );
    }
    if (tech.macdHist > 0) {
      reasons.push(`Dodatni histogram MACD potwierdza utrzymany impet popytu.`);
    }
    if (isDelayedAnomaly) {
      reasons.push(
        `Anomalia opóźnionego wybicia: pozytywne RSI (${tech.rsi14}), MACD i wsparcie EMA 21 przy chwilowo stłumionej cenie (${ch7d >= 0 ? '+' : ''}${ch7d.toFixed(1)}% / 7d) — celujemy w wybicie z opóźnieniem 5–7 dni.`
      );
    } else if (isConfirmedTrendBounce) {
      reasons.push(
        `Potwierdzone odbicie na linii trendu EMA 21 (${distAboveEma21Pct >= 0 ? '+' : ''}${distAboveEma21Pct.toFixed(1)}%) — popyt obronił trend po korekcie.`
      );
    } else if (isOverextendedRally) {
      reasons.push(
        `Filtr anty-korekcyjny: projekt po silnym rajdzie (+${ch7d.toFixed(1)}% / 7d, +${distAboveEma21Pct.toFixed(1)}% nad EMA 21) — oczekiwana korekta; wejście dopiero po potwierdzonym odbiciu od linii trendu.`
      );
    }
    if (positiveNewsCount > 0) {
      reasons.push(
        `Wykryto ${positiveNewsCount} pozytywn${positiveNewsCount === 1 ? 'ą wiadomość' : 'e wiadomości'} rynkowe${
          catalysts.length ? ` (${catalysts.join(', ')})` : ''
        }.`
      );
    }
  }

  const sparkMini = tech.miniIndicators?.prices?.length ? tech.miniIndicators.prices : downsampleArr(series, 42);

  // Szacunkowy horyzont oczekiwanego wzrostu (1 dzień / 7 dni / 10 dni / 14 dni) oraz sygnał wyjścia
  let estimatedHorizonDays = 7;
  let estimatedHorizonLabel = '1 tydzień (7 dni)';
  if (tech.dailyRangePct >= 7.5 && Math.abs(ch1h) >= 1.2) {
    estimatedHorizonDays = 1;
    estimatedHorizonLabel = '1 dzień (impuls dobowy)';
  } else if (tech.squeezeRatio < 0.78 || tech.adx14 >= 24) {
    estimatedHorizonDays = 7;
    estimatedHorizonLabel = '1 tydzień (7 dni)';
  } else if (tech.maxUpwardSwing7dPct >= 14) {
    estimatedHorizonDays = 10;
    estimatedHorizonLabel = '10 dni';
  } else {
    estimatedHorizonDays = 14;
    estimatedHorizonLabel = '2 tygodnie (14 dni)';
  }

  const exitSignal = evaluateExitSignal({
    price: coin.current_price,
    ema9: tech.ema9,
    ema21: tech.ema21,
    ema50: tech.ema50,
    rsi14: tech.rsi14,
    macdHist: tech.macdHist,
    prevMacdHist: tech.prevMacdHist,
    supportPrice: tech.supportPrice,
    momentum6hPct: tech.momentum6hPct,
    change24h: ch24h
  });

  return {
    id: coin.id,
    rank: coin.market_cap_rank,
    symbol: sym,
    name: coin.name,
    image: coin.image,
    isStableOrWrapped,
    price: coin.current_price,
    marketCap: coin.market_cap,
    volume24h: coin.total_volume,
    volMcapRatio: Number(volMcapRatio.toFixed(2)),
    change1h: Number(ch1h.toFixed(2)),
    change24h: Number(ch24h.toFixed(2)),
    change7d: Number(ch7d.toFixed(2)),
    altVsBtc7d,
    high24h: coin.high_24h,
    low24h: coin.low_24h,
    ath: coin.ath,
    athChangePct: Number((coin.ath_change_percentage || 0).toFixed(1)),
    exchanges: exchangesForCoin,
    scores: {
      composite: compositeScore,
      trend: trendScore,
      history: historyScore,
      volume: volumeScore,
      news: newsScore,
      lowBase: lowBaseScore,
      anomaly: anomalyScore
    },
    isDelayedAnomaly,
    isConfirmedTrendBounce,
    isOverextendedRally,
    entryPhaseKey,
    entryPhaseLabel,
    prediction: {
      upwardChance,
      expectedAmplitudeMin,
      expectedAmplitudeMax,
      expectedAmplitudeMid: Number(((expectedAmplitudeMin + expectedAmplitudeMax) / 2).toFixed(1)),
      targetBasePrice: coin.current_price * (1 + expectedAmplitudeMin / 100),
      targetHighPrice: coin.current_price * (1 + expectedAmplitudeMax / 100),
      signalKey,
      signalLabel,
      estimatedHorizonDays,
      estimatedHorizonLabel,
      reasons: reasons.slice(0, 4)
    },
    exitSignal,
    technical: {
      ema9: tech.ema9,
      ema21: tech.ema21,
      ema50: tech.ema50,
      rsi14: tech.rsi14,
      macdHist: tech.macdHist,
      adx14: tech.adx14,
      plusDI: tech.plusDI,
      minusDI: tech.minusDI,
      bbWidthPct: tech.bbWidthPct,
      squeezeRatio: tech.squeezeRatio,
      dailyRangePct: tech.dailyRangePct,
      maxUpwardSwing7dPct: tech.maxUpwardSwing7dPct,
      upwardSkewRatio: tech.upwardSkewRatio,
      supportPrice: tech.supportPrice,
      resistancePrice: tech.resistancePrice,
      distToSupportPct: tech.distToSupportPct,
      distToResistancePct: tech.distToResistancePct,
      indicatorSummary: tech.indicatorSummary,
      miniIndicators: tech.miniIndicators
    },
    news: {
      count: matchedNewsCount,
      positive: positiveNewsCount,
      negative: negativeNewsCount,
      catalysts,
      articles: relatedArticles
    },
    sparkline: sparkMini
  };
}

let overviewCache = { ts: 0, rawCoins: [] };

export async function fetchTop100Raw(force = false) {
  const now = Date.now();
  if (!force && now - overviewCache.ts < 120 * 1000 && overviewCache.rawCoins.length >= 50) {
    return overviewCache.rawCoins;
  }
  const url =
    'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=100&page=1&sparkline=true&price_change_percentage=1h,24h,7d';
  const res = await fetchJson(url, {}, 12000);
  if (res.ok && Array.isArray(res.json) && res.json.length > 0) {
    overviewCache.rawCoins = res.json;
    overviewCache.ts = now;
    return res.json;
  }
  if (overviewCache.rawCoins.length > 0) return overviewCache.rawCoins;
  throw new Error('Nie udało się pobrać listy Top 100 projektów z publicznego API rynkowego.');
}

export async function buildMarketOverview(force = false) {
  const [rawCoins, marketsMap, newsData, learningState, snapshots] = await Promise.all([
    fetchTop100Raw(force),
    getExchangeMarketsMap(),
    fetchLiveCryptoNews(force),
    loadLearningState(),
    loadSnapshots()
  ]);

  const activeWeights = learningState?.weights || DEFAULT_WEIGHTS;
  const btcRaw = rawCoins.find((c) => c.symbol?.toLowerCase() === 'btc');
  const btcChange7d = Number(btcRaw?.price_change_percentage_7d_in_currency || 0);

  const mappedNews = mapNewsToCoins(newsData.articles, rawCoins);
  const scoredCoins = rawCoins.map((c) => {
    const sym = c.symbol.toUpperCase();
    const exchanges = marketsMap.bySymbol?.[sym] || [];
    const newsEntry = mappedNews.byCoinId.get(c.id);
    return scoreCoin(
      c,
      exchanges,
      newsEntry,
      mappedNews.marketNewsSummary.sentimentIndex,
      btcChange7d,
      activeWeights
    );
  });

  const currentPriceById = Object.fromEntries(scoredCoins.map((c) => [c.id, c.price]));
  const evaluatedSnaps = evaluateSnapshots(snapshots, currentPriceById);
  const newsScoreByCoinId = new Map(
    scoredCoins.map((c) => [
      c.id,
      { score: c.scores.news, count: c.news.count, positive: c.news.positive }
    ])
  );
  const [cohort14d, btcDaily180] = await Promise.all([
    fetch14DayDailyCohort(rawCoins, marketsMap, newsScoreByCoinId, force),
    getBtcDaily180()
  ]);
  const [accuracyReport, macroContext] = await Promise.all([
    Promise.resolve(evaluateWeeklyAccuracy14d(cohort14d, activeWeights, evaluatedSnaps)),
    fetchMacro321Context(btcDaily180, scoredCoins, force)
  ]);
  const enrichMap = accuracyReport?.attribution?.enrichmentById || {};

  // Wzbogacenie projektów z kohorty 14d o realne wsparcie 4H, kształt wykresu EMA 21 i liczbę dni 3–7d RSI/MACD
  for (const c of scoredCoins) {
    const en = enrichMap[c.id];
    if (!en) continue;
    c.support4h = en.support4h || null;
    c.chartPattern = en.pattern || null;
    c.rsiPosDays7d = en.rsiPosDays ?? null;
    c.macdPosDays7d = en.macdPosDays ?? null;
    if (en.isOverextended5to7d) {
      c.isOverextendedRally = true;
      c.entryPhaseKey = 'correction_risk';
      c.entryPhaseLabel = '⏳ Widełki korekty 5–7d (czekaj na 4H)';
      c.scores.composite = Math.max(15, c.scores.composite - 14);
    } else if (en.isBreakoutPullback4hBounce) {
      c.isConfirmedTrendBounce = true;
      c.entryPhaseKey = 'bounce_4h';
      c.entryPhaseLabel = '✓ Retest EMA 21 + wsparcie 4H';
      c.scores.composite = Math.min(97, c.scores.composite + 8);
    } else if (en.isDelayedAnomaly) {
      c.isDelayedAnomaly = true;
      c.entryPhaseKey = 'anomaly';
      c.entryPhaseLabel = `⚡ Anomalia (${en.rsiPosDays}d RSI / ${en.macdPosDays}d MACD)`;
      c.scores.composite = Math.min(97, c.scores.composite + 7);
    }
  }

  const opportunities = scoredCoins
    .filter((c) => !c.isStableOrWrapped && c.exchanges.length > 0)
    .slice()
    .sort((a, b) => {
      const aPower = a.scores.composite * 0.65 + a.prediction.expectedAmplitudeMid * 2.2;
      const bPower = b.scores.composite * 0.65 + b.prediction.expectedAmplitudeMid * 2.2;
      return bPower - aPower;
    });

  const tradable = scoredCoins.filter((c) => !c.isStableOrWrapped);
  const gainers24h = tradable.filter((c) => c.change24h > 0).length;

  // Zbiorcze wskaźniki rynku dla głównego wykresu (średnie RSI, MACD+, ADX dla Top 100 nie-stable)
  const avgRsi = tradable.length
    ? Number((tradable.reduce((s, c) => s + c.technical.rsi14, 0) / tradable.length).toFixed(1))
    : 50;
  const macdBullishCount = tradable.filter((c) => c.technical.macdHist > 0).length;
  const adxBullishCount = tradable.filter(
    (c) => c.technical.adx14 >= 20 && c.technical.plusDI > c.technical.minusDI
  ).length;

  return {
    updatedAt: new Date().toISOString(),
    totalProjectsAnalyzed: scoredCoins.length,
    tradableOnMicaCount: scoredCoins.filter((c) => c.exchanges.length > 0).length,
    marketPulse: {
      totalMarketCap: scoredCoins.reduce((s, c) => s + (c.marketCap || 0), 0),
      totalVolume24h: scoredCoins.reduce((s, c) => s + (c.volume24h || 0), 0),
      gainers24h,
      losers24h: tradable.length - gainers24h,
      tradableCount: tradable.length,
      strongSignalsCount: opportunities.filter((c) => c.scores.composite >= 65).length,
      avgRsi,
      macdBullishCount,
      adxBullishCount,
      newsSummary: mappedNews.marketNewsSummary
    },
    topOpportunities: opportunities.slice(0, 12),
    coins: scoredCoins,
    latestNews: mappedNews.articles.slice(0, 45),
    newsSources: newsData.sourceStats,
    newsCatalogSize: newsData.catalogSize || TOP_100_NEWS_DOMAINS.length,
    accuracyReport,
    macroContext,
    learning: {
      epoch: learningState?.epoch || 1,
      weights: activeWeights,
      lastLearnedAt: learningState?.lastLearnedAt || null,
      learningLog: (learningState?.learningLog || []).slice(0, 6)
    }
  };
}

// Cache dziennych świec BTC do porównań relatywnych ALT/BTC
let btcDailyCache = { ts: 0, candles: [] };

async function getBtcDaily180() {
  const now = Date.now();
  if (now - btcDailyCache.ts < 10 * 60 * 1000 && btcDailyCache.candles.length >= 60) {
    return btcDailyCache.candles;
  }
  const res = await fetchHistoricalCandles('BTC', '1d', 180);
  if (res?.candles?.length) {
    btcDailyCache = { ts: now, candles: res.candles };
    return res.candles;
  }
  return btcDailyCache.candles;
}

export async function buildCoinDetail(coinId, interval = '1d', rangeDays = 30) {
  const overview = await buildMarketOverview(false);
  const coin =
    overview.coins.find(
      (c) => c.id === coinId || c.symbol.toLowerCase() === coinId.toLowerCase()
    ) ||
    overview.topOpportunities[0] ||
    overview.coins[0];

  if (!coin) throw new Error('Nie znaleziono projektu.');

  const clampedDays = Math.min(180, Math.max(14, Number(rangeDays) || 30));
  const visibleLimit =
    interval === '1d'
      ? Math.min(180, Math.max(30, clampedDays))
      : interval === '4h'
      ? 60
      : interval === '15m'
      ? 64
      : 48;
  // Pobieramy +50 dodatkowych świec rozgrzewkowych przed widocznym oknem, aby RSI(14), MACD(12,26,9) i EMA(9/21/50) miały 100% pokrycia od pierwszej świecy po lewej stronie!
  const fetchLimit =
    interval === '1d'
      ? Math.min(300, Math.max(180, visibleLimit + 50))
      : Math.min(200, visibleLimit + 50);

  // Równolegle pobieramy świece (z rozgrzewką), pełne 180 dni dla backtestu/kształtu EMA 21, BTC 180d ORAZ wsparcie na średnich kroczących 4H!
  const [histMain, histDaily180, btcDaily180, support4h] = await Promise.all([
    fetchHistoricalCandles(coin.symbol, interval, fetchLimit),
    interval === '1d' && fetchLimit >= 180
      ? Promise.resolve(null)
      : fetchHistoricalCandles(coin.symbol, '1d', 180),
    getBtcDaily180(),
    fetch4hMovingAverageSupport(coin.symbol, false)
  ]);

  let candles = histMain?.candles || [];
  const candleSource = histMain
    ? `${histMain.source} (${histMain.pair})`
    : 'Dane historyczne 7d (CoinGecko)';

  if (candles.length < 7) {
    const rawCoin = overviewCache.rawCoins.find((r) => r.id === coin.id);
    const sp = rawCoin?.sparkline_in_7d?.price || coin.sparkline || [];
    const now = Date.now();
    if (interval === '1d' && sp.length >= 14) {
      const perDay = Math.max(2, Math.floor(sp.length / 7));
      candles = [];
      for (let d = 0; d < 7; d++) {
        const sl = sp.slice(d * perDay, d === 6 ? sp.length : (d + 1) * perDay);
        if (!sl.length) continue;
        candles.push({
          t: now - (6 - d) * 86400000,
          o: sl[0],
          h: Math.max(...sl),
          l: Math.min(...sl),
          c: sl[sl.length - 1],
          v: coin.volume24h || 0
        });
      }
    } else {
      const stepMs = 3600 * 1000;
      candles = sp.slice(-48).map((p, idx, arr) => {
        const prev = idx > 0 ? arr[idx - 1] : p;
        return {
          t: now - (arr.length - 1 - idx) * stepMs,
          o: prev,
          h: Math.max(prev, p) * 1.003,
          l: Math.min(prev, p) * 0.997,
          c: p,
          v: (coin.volume24h || 0) / 24
        };
      });
    }
  }

  // Liczymy RSI(14), MACD(12,26,9), EMA(9/21/50), ADX i Oscylator Cykli na PEŁNEJ historii świec (z rozgrzewką),
  // a dopiero potem przycinamy wszystkie serie równo do widocznego okna — zero pustej lewej strony wykresu!
  const dailyLong =
    histDaily180?.candles?.length >= 20
      ? histDaily180.candles
      : interval === '1d'
      ? candles
      : candles;
  const fullCloses = candles.map((c) => c.c);
  const fullEma9 = calcEMA(fullCloses, 9);
  const fullEma21 = calcEMA(fullCloses, 21);
  const fullEma50 = calcEMA(fullCloses, 50);
  const fullRsi = calcRSISeries(fullCloses, 14);
  const fullMacd = calcMACDSeries(fullCloses);
  const fullAdx = calcADXSeries(candles, 14);
  const fullBb = calcBollinger(fullCloses, 20, 2);
  const fullCycle = calcCycleOscillator(candles, 10, 3);

  const visibleCount = Math.min(candles.length, visibleLimit);
  const sliceStart = Math.max(0, candles.length - visibleCount);
  const visibleCandles = candles.slice(sliceStart);
  const closes = fullCloses.slice(sliceStart);
  const ema9 = fullEma9.slice(sliceStart);
  const ema21 = fullEma21.slice(sliceStart);
  const ema50 = fullEma50.slice(sliceStart);
  const rsiSeries = fullRsi.slice(sliceStart);
  const macdObj = {
    macd: fullMacd.macd.slice(sliceStart),
    signal: fullMacd.signal.slice(sliceStart),
    histogram: fullMacd.histogram.slice(sliceStart)
  };
  const adxObj = {
    adx: fullAdx.adx.slice(sliceStart),
    plusDI: fullAdx.plusDI.slice(sliceStart),
    minusDI: fullAdx.minusDI.slice(sliceStart)
  };
  const bb = { ...fullBb, series: (fullBb.series || []).slice(sliceStart) };
  const detailedTech = analyzeHistoryStats(closes, coin.price);
  const indicatorSummary = buildThreeIndicatorsSummary(rsiSeries, macdObj, adxObj, coin.price, ema9, ema21, ema50);

  // Historyczne fale wzrostowe + Walk-Forward Backtest + Optymalne horyzonty (1d/7d/10d/14d) + Kształt wykresu (EMA 21) + 3–7d RSI/MACD + Wsparcie 4H + Reguły wyjścia + ALT/BTC
  const historicalWaves = detectHistoricalUpwardWaves(dailyLong, 7);
  const backtest = runWalkForwardBacktest(dailyLong);
  const optimalHorizons = analyzeOptimalHorizons(dailyLong);
  const relativeBtc = computeRelativeToBtc(dailyLong, btcDaily180, coin.symbol);

  const dailyCloses = dailyLong.map((c) => c.c);
  const dailyEma21 = emaArr(dailyCloses, 21);
  const dailyRsi14 = rsiArr(dailyCloses, 14);
  const dailyMacdH = macdHistArr(dailyCloses);
  const lastDIdx = Math.max(0, dailyLong.length - 1);
  const chartPattern = detectChartPatternAroundEma21(dailyLong, dailyEma21, lastDIdx);
  const indicatorPersistence3to7d = countBullishIndicatorDays3to7(dailyRsi14, dailyMacdH, lastDIdx);
  const divergences = detectAllChartDivergences(visibleCandles, rsiSeries, macdObj.histogram);
  const szybkiStart = analyzeSzybkiStartToolkit(visibleCandles, rsiSeries, coin, divergences);
  const parabolicSar = calcParabolicSAR(visibleCandles);
  const supplyDemandZones = detectSupplyDemandFvgZones(visibleCandles);
  const elliottWaves = detectAutoElliottWaves(visibleCandles);
  const autoTrendFib = detectAutoTrendBasedFib(visibleCandles, elliottWaves);
  const cycleWave = fullCycle.slice(sliceStart);
  const prevHistVal =
    macdObj.histogram.length >= 2 && coin.price > 0
      ? Number(((macdObj.histogram[macdObj.histogram.length - 2] / coin.price) * 100).toFixed(3))
      : indicatorSummary.macd.histogramPct;
  const exitSignal = evaluateExitSignal({
    price: coin.price,
    ema9: indicatorSummary.ma.ema9,
    ema21: indicatorSummary.ma.ema21,
    ema50: indicatorSummary.ma.ema50,
    rsi14: indicatorSummary.rsi.value,
    macdHist: indicatorSummary.macd.histogramPct,
    prevMacdHist: prevHistVal,
    supportPrice: detailedTech.supportPrice,
    momentum6hPct: detailedTech.momentum6hPct,
    change24h: coin.change24h
  });

  const lastCandle = visibleCandles[visibleCandles.length - 1];
  const stepMs =
    visibleCandles.length >= 2
      ? visibleCandles[visibleCandles.length - 1].t - visibleCandles[visibleCandles.length - 2].t
      : 86400000;
  const horizonSteps = 10;
  const ampMin = coin.prediction.expectedAmplitudeMin / 100;
  const ampMax = coin.prediction.expectedAmplitudeMax / 100;
  const ampMid = (ampMin + ampMax) / 2;
  const downBuffer = Math.max(0.015, detailedTech.dailyRangePct / 220);

  const forecast = [];
  for (let i = 1; i <= horizonSteps; i++) {
    const progress = Math.pow(i / horizonSteps, 0.78);
    const wave = Math.sin((i / horizonSteps) * Math.PI * 1.6) * 0.004;
    forecast.push({
      t: lastCandle.t + i * stepMs,
      base: Number((lastCandle.c * (1 + ampMid * progress * 0.72 + wave)).toPrecision(6)),
      upper: Number((lastCandle.c * (1 + ampMax * progress)).toPrecision(6)),
      lower: Number(
        (lastCandle.c * (1 - downBuffer * Math.sqrt(progress) + ampMin * progress * 0.25)).toPrecision(6)
      )
    });
  }

  return {
    coin,
    interval,
    rangeDays: clampedDays,
    candleSource,
    candles: visibleCandles,
    indicators: {
      prices: closes,
      ema9,
      ema21,
      ema50,
      rsi: rsiSeries,
      macd: macdObj.macd,
      signal: macdObj.signal,
      histogram: macdObj.histogram,
      adx: adxObj.adx,
      plusDI: adxObj.plusDI,
      minusDI: adxObj.minusDI,
      bollinger: bb.series,
      cycleWave,
      summary: indicatorSummary
    },
    chartTools321: {
      parabolicSar,
      supplyDemandZones,
      elliottWaves,
      autoTrendFib
    },
    levels: {
      support: detailedTech.supportPrice,
      resistance: detailedTech.resistancePrice,
      targetBase: coin.prediction.targetBasePrice,
      targetHigh: coin.prediction.targetHighPrice
    },
    historicalWaves,
    backtest,
    optimalHorizons,
    chartPattern,
    indicatorPersistence3to7d,
    support4h,
    szybkiStart,
    divergences,
    exitSignal,
    relativeBtc,
    forecast
  };
}
