import fs from 'fs';
import path from 'path';
import { fetchHistoricalCandles } from './exchanges';

const DATA_DIR = path.join(process.cwd(), '.data');
const LEARNING_FILE = path.join(DATA_DIR, 'learning-state.json');
const KV_KEY = 'kryptoradar:learning:v4';

export const DEFAULT_WEIGHTS = {
  lowBase: 0.22,  // Niskie wartości wyjściowo (dołek 14d, niski RSI, kompresja)
  trend: 0.22,    // Czynniki predykcyjne (przebicie EMA 21, kształt wykresu, 3–7d RSI/MACD)
  anomaly: 0.22,  // Anomalia opóźnionego wybicia (3–7d pozytywne RSI/MACD + brak wybicia LUB retest wsparcia 4H)
  news: 0.18,     // Wiadomości i katalizatory rynkowe
  history: 0.08,  // Historyczna amplituda fal
  volume: 0.08,   // Wolumen i akumulacja na 5 giełdach MiCA
  lowBaseGain: 1.15,
  anomalyGain: 1.30,
  rsiGain: 1.08,
  macdGain: 1.08,
  emaGain: 1.10
};

let memoryState = null;
let cohort14dCache = { ts: 0, items: [] };
let support4hCache = new Map(); // symbol -> { ts, data }

function hasRemoteKv() {
  return Boolean(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
}

async function kvRequest(commandPath, body = null) {
  const url = `${process.env.KV_REST_API_URL.replace(/\/$/, '')}${commandPath}`;
  const res = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: {
      Authorization: `Bearer ${process.env.KV_REST_API_TOKEN}`,
      ...(body ? { 'Content-Type': 'application/json' } : {})
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store'
  });
  if (!res.ok) throw new Error(`KV HTTP ${res.status}`);
  return res.json();
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function defaultState() {
  return {
    version: 4,
    mode: '14d_to_5d_anomalies_ema21_shapes_4h_support',
    epoch: 1,
    weights: { ...DEFAULT_WEIGHTS },
    lastLearnedAt: null,
    learningLog: [],
    lastEvaluatedAt: null
  };
}

function normalizeWeights(w) {
  const merged = { ...DEFAULT_WEIGHTS, ...(w || {}) };
  const sum =
    (merged.lowBase || 0.22) +
    (merged.trend || 0.22) +
    (merged.anomaly || 0.22) +
    (merged.news || 0.18) +
    (merged.history || 0.08) +
    (merged.volume || 0.08);
  const safe = Math.max(0.01, sum);
  return {
    lowBase: Number(((merged.lowBase || 0.22) / safe).toFixed(3)),
    trend: Number(((merged.trend || 0.22) / safe).toFixed(3)),
    anomaly: Number(((merged.anomaly || 0.22) / safe).toFixed(3)),
    news: Number(((merged.news || 0.18) / safe).toFixed(3)),
    history: Number(((merged.history || 0.08) / safe).toFixed(3)),
    volume: Number(((merged.volume || 0.08) / safe).toFixed(3)),
    lowBaseGain: Number(clamp(merged.lowBaseGain ?? 1.15, 0.7, 1.8).toFixed(2)),
    anomalyGain: Number(clamp(merged.anomalyGain ?? 1.30, 0.7, 1.9).toFixed(2)),
    rsiGain: Number(clamp(merged.rsiGain ?? 1.08, 0.7, 1.7).toFixed(2)),
    macdGain: Number(clamp(merged.macdGain ?? 1.08, 0.7, 1.7).toFixed(2)),
    emaGain: Number(clamp(merged.emaGain ?? 1.10, 0.7, 1.7).toFixed(2))
  };
}

export async function loadLearningState() {
  if (hasRemoteKv()) {
    try {
      const data = await kvRequest(`/get/${encodeURIComponent(KV_KEY)}`);
      if (data?.result) {
        const parsed = typeof data.result === 'string' ? JSON.parse(data.result) : data.result;
        if (parsed?.weights) {
          parsed.weights = normalizeWeights(parsed.weights);
          memoryState = parsed;
          return parsed;
        }
      }
    } catch {
      // fallback
    }
  }

  try {
    if (fs.existsSync(LEARNING_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(LEARNING_FILE, 'utf8'));
      if (parsed?.weights && parsed?.version === 4) {
        parsed.weights = normalizeWeights(parsed.weights);
        memoryState = parsed;
        return parsed;
      }
    }
  } catch {
    // ignore read-only FS
  }

  if (!memoryState || memoryState.version !== 4) memoryState = defaultState();
  return memoryState;
}

export async function saveLearningState(state) {
  const clean = { ...state, version: 4, weights: normalizeWeights(state.weights) };
  memoryState = clean;
  if (hasRemoteKv()) {
    try {
      await kvRequest(`/set/${encodeURIComponent(KV_KEY)}`, clean);
      return { storage: 'vercel-kv' };
    } catch {
      return { storage: 'memory' };
    }
  }
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
    fs.writeFileSync(LEARNING_FILE, JSON.stringify(clean, null, 2), { mode: 0o600 });
    return { storage: 'local-file' };
  } catch {
    return { storage: 'memory' };
  }
}

export function emaArr(values, period) {
  if (!values.length) return [];
  const k = 2 / (period + 1);
  const out = [values[0]];
  for (let i = 1; i < values.length; i++) {
    out.push(values[i] * k + out[i - 1] * (1 - k));
  }
  return out;
}

export function rsiArr(values, period = 14) {
  const out = new Array(values.length).fill(50);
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

export function macdHistArr(values) {
  const e12 = emaArr(values, 12);
  const e26 = emaArr(values, 26);
  const macd = e12.map((v, i) => v - e26[i]);
  const sig = emaArr(macd, 9);
  return macd.map((v, i) => (values[i] > 0 ? ((v - sig[i]) / values[i]) * 100 : 0));
}

function bbWidthArr(values, period = 14) {
  const out = new Array(values.length).fill(8);
  for (let i = period - 1; i < values.length; i++) {
    const sl = values.slice(i - period + 1, i + 1);
    const mean = sl.reduce((s, x) => s + x, 0) / period;
    const std = Math.sqrt(sl.reduce((s, x) => s + (x - mean) ** 2, 0) / period);
    out[i] = mean > 0 ? ((4 * std) / mean) * 100 : 8;
  }
  return out;
}

/**
 * Klasyfikator kształtów wykresu (analiza techniczna formacji na 14–21 świecach dziennych
 * w kontekście przebicia 21-dniowej średniej kroczącej EMA 21).
 */
export function detectChartPatternAroundEma21(candles, ema21Series, idx) {
  const start = Math.max(0, idx - 17);
  const win = candles.slice(start, idx + 1);
  if (win.length < 10) {
    return { key: 'neutral', label: 'Brak pełnej formacji', ema21Breakout: false, quality: 0 };
  }

  const c = candles[idx];
  const e21 = ema21Series[idx] ?? c.c;
  const lows = win.map((x) => x.l);
  const highs = win.map((x) => x.h);
  const minLow = Math.min(...lows);
  const maxHigh = Math.max(...highs);
  const spanPct = minLow > 0 ? ((maxHigh - minLow) / minLow) * 100 : 5;

  // Czy nastąpiło pozytywne przebicie dziennej średniej EMA 21 w ostatnich 1–5 dniach (lub retest z góry)?
  let ema21Breakout = false;
  let breakoutAgeDays = null;
  for (let k = Math.max(1, idx - 5); k <= idx; k++) {
    const prevBelow = candles[k - 1].c <= (ema21Series[k - 1] ?? candles[k - 1].c) * 1.002;
    const nowAbove = candles[k].c > (ema21Series[k] ?? candles[k].c) * 1.001;
    if (prevBelow && nowAbove) {
      ema21Breakout = true;
      breakoutAgeDays = idx - k;
    }
  }
  const holdingAboveEma21 = c.c >= e21 * 0.99;

  // Podział okna na 3 tercje do wykrycia kształtu geometrycznego
  const third = Math.max(3, Math.floor(win.length / 3));
  const seg1 = win.slice(0, third);
  const seg2 = win.slice(third, third * 2);
  const seg3 = win.slice(third * 2);

  const low1 = Math.min(...seg1.map((x) => x.l));
  const low2 = Math.min(...seg2.map((x) => x.l));
  const low3 = Math.min(...seg3.map((x) => x.l));
  const high1 = Math.max(...seg1.map((x) => x.h));
  const high2 = Math.max(...seg2.map((x) => x.h));
  const high3 = Math.max(...seg3.map((x) => x.h));
  const avg1 = seg1.reduce((s, x) => s + x.c, 0) / seg1.length;
  const avg2 = seg2.reduce((s, x) => s + x.c, 0) / seg2.length;
  const avg3 = seg3.reduce((s, x) => s + x.c, 0) / seg3.length;

  // 1. Podwójne dno (W): dwa zbliżone dołki w 1. i 3. lub 1. i 2. tercji oddzielone szczytem + wyjście w górę
  const doubleBottom13 =
    Math.abs(low1 - low3) / Math.max(1e-9, low1) <= 0.045 &&
    high2 > Math.max(low1, low3) * 1.035 &&
    c.c > (low3 + high2) * 0.5;
  const doubleBottom12 =
    Math.abs(low1 - low2) / Math.max(1e-9, low1) <= 0.04 &&
    low3 > low2 * 1.02 &&
    holdingAboveEma21;

  if (doubleBottom13 || doubleBottom12) {
    return {
      key: 'double_bottom',
      label: 'Podwójne dno (W)',
      ema21Breakout,
      breakoutAgeDays,
      quality: ema21Breakout ? 90 : 76
    };
  }

  // 2. Trójkąt zwyżkujący (rosnące wyższe dołki pod płaskim oporem)
  const risingLows = low2 > low1 * 1.012 && low3 > low2 * 1.01;
  const flatTop = Math.abs(high3 - Math.max(high1, high2)) / Math.max(1e-9, maxHigh) <= 0.055;
  if (risingLows && flatTop) {
    return {
      key: 'ascending_triangle',
      label: 'Trójkąt zwyżkujący (wyższe dołki)',
      ema21Breakout,
      breakoutAgeDays,
      quality: ema21Breakout ? 88 : 78
    };
  }

  // 3. Filiżanka / zaokrąglone dno (U): środek wyraźnie niżej niż lewy i prawy brzeg
  if (avg2 < avg1 * 0.975 && avg2 < avg3 * 0.975 && low2 <= low1 * 1.01 && low2 <= low3 * 1.01) {
    return {
      key: 'rounding_cup',
      label: 'Filiżanka / Zaokrąglone dno (U)',
      ema21Breakout,
      breakoutAgeDays,
      quality: ema21Breakout ? 86 : 74
    };
  }

  // 4. Flaga byka / retest EMA 21 po impulsie
  const hadImpulse = high2 > low1 * 1.06;
  const orderlyPullback = low3 >= e21 * 0.97 && high3 <= high2 * 1.03 && c.c >= c.o;
  if (hadImpulse && orderlyPullback && (ema21Breakout || holdingAboveEma21)) {
    return {
      key: 'bull_flag_retest',
      label: 'Flaga byka / Retest EMA 21',
      ema21Breakout,
      breakoutAgeDays,
      quality: 85
    };
  }

  // 5. Prostokąt akumulacji / wąska kompresja boczna
  if (spanPct <= 11.5) {
    return {
      key: 'accumulation_box',
      label: 'Kompresja / Prostokąt akumulacji',
      ema21Breakout,
      breakoutAgeDays,
      quality: ema21Breakout ? 82 : 72
    };
  }

  // 6. Zwrot z wyprzedania / przebicie z niskiej bazy
  if (ema21Breakout || (avg3 > avg2 && c.c >= e21 * 0.985)) {
    return {
      key: 'base_reclaim',
      label: 'Wybicie z niskiej bazy nad EMA 21',
      ema21Breakout,
      breakoutAgeDays,
      quality: 74
    };
  }

  return {
    key: 'consolidation',
    label: 'Konsolidacja / kanał spadkowy',
    ema21Breakout: false,
    breakoutAgeDays: null,
    quality: 42
  };
}

/**
 * Pobiera świece 4-godzinne (4H) i ocenia wsparcie na 4-godzinnych średnich kroczących (EMA 9 / EMA 21 4H).
 */
export async function fetch4hMovingAverageSupport(symbol, force = false) {
  const sym = symbol.toUpperCase();
  const cached = support4hCache.get(sym);
  const now = Date.now();
  if (!force && cached && now - cached.ts < 10 * 60 * 1000) {
    return cached.data;
  }

  try {
    const res = await fetchHistoricalCandles(sym, '4h', 48);
    if (!res?.candles || res.candles.length < 22) return null;
    const candles = res.candles;
    const closes = candles.map((c) => c.c);
    const e9 = emaArr(closes, 9);
    const e21 = emaArr(closes, 21);
    const e50 = emaArr(closes, 50);
    const n = candles.length;
    const last = candles[n - 1];
    const prev = candles[n - 2];
    const lastE9 = e9[n - 1];
    const lastE21 = e21[n - 1];
    const lastE50 = e50[n - 1];
    const distE21Pct = lastE21 > 0 ? ((last.c - lastE21) / lastE21) * 100 : 0;
    const distE9Pct = lastE9 > 0 ? ((last.c - lastE9) / lastE9) * 100 : 0;

    // Sprawdzamy, czy w ostatnich 6 świecach 4H (24h) nastąpił test wsparcia EMA 21 4H lub EMA 9 4H z pozytywnym odbiciem
    const recent6 = candles.slice(-6);
    const touched4hSupport = recent6.some((bar, k) => {
      const idx = n - 6 + k;
      return bar.l <= e21[idx] * 1.015 && bar.c >= e21[idx] * 0.992;
    });
    const bounced4h = last.c >= lastE21 * 0.995 && (last.c >= prev.c || last.c > last.o);
    const holdingAbove4h = last.c >= lastE21 && lastE9 >= lastE21 * 0.996;

    let status = 'below';
    let label = 'Poniżej wsparcia 4H (brak potwierdzenia)';
    let confirmed = false;

    if ((touched4hSupport && bounced4h) || (holdingAbove4h && distE21Pct <= 4.5)) {
      status = 'confirmed_bounce';
      label = touched4hSupport
        ? `✓ Odbicie potwierdzone na wsparciu EMA 21 (4H)`
        : `✓ Wsparcie 4H utrzymane nad EMA 21 (4H)`;
      confirmed = true;
    } else if (holdingAbove4h && distE21Pct > 4.5) {
      status = 'stretched_above';
      label = `Rozciągnięty +${distE21Pct.toFixed(1)}% nad EMA 21 (4H) — możliwy retest`;
      confirmed = false;
    } else if (distE21Pct >= -1.8) {
      status = 'testing';
      label = `⚡ Test strefy wsparcia EMA 21 (4H)`;
      confirmed = false;
    }

    const data = {
      symbol: sym,
      source: res.source,
      price4h: last.c,
      ema9_4h: lastE9,
      ema21_4h: lastE21,
      ema50_4h: lastE50,
      distEma21_4hPct: Number(distE21Pct.toFixed(2)),
      distEma9_4hPct: Number(distE9Pct.toFixed(2)),
      touched4hSupport,
      bounced4h,
      confirmed,
      status,
      label
    };
    support4hCache.set(sym, { ts: now, data });
    return data;
  } catch {
    return null;
  }
}

/**
 * Pobiera i cache'uje rzeczywiste dzienne świece (40 dni) + weryfikację wsparcia 4H dla czołowych projektów MiCA.
 */
export async function fetch14DayDailyCohort(rawCoins, marketsMap, newsScoreByCoinId = new Map(), force = false) {
  const now = Date.now();
  if (!force && now - cohort14dCache.ts < 15 * 60 * 1000 && cohort14dCache.items.length >= 12) {
    return cohort14dCache.items.map((item) => ({
      ...item,
      newsScore: newsScoreByCoinId.get(item.id)?.score ?? item.newsScore,
      newsCount: newsScoreByCoinId.get(item.id)?.count ?? item.newsCount,
      positiveNews: newsScoreByCoinId.get(item.id)?.positive ?? item.positiveNews
    }));
  }

  const tradable = (rawCoins || []).filter((c) => {
    const sym = (c.symbol || '').toUpperCase();
    const ex = marketsMap?.bySymbol?.[sym] || [];
    const isStable =
      /usd|eur|dai|usdt|usdc|paxg|xaut|wbtc|weth|steth|wsteth/i.test(c.id || '') ||
      (Math.abs((c.current_price || 0) - 1) < 0.015 &&
        Math.abs(c.price_change_percentage_7d_in_currency || 0) < 0.8);
    return !isStable && ex.length > 0;
  });

  const byMcap = tradable.slice(0, 14);
  const byActivity = tradable
    .slice(14)
    .sort((a, b) => Math.abs(b.price_change_percentage_7d_in_currency || 0) - Math.abs(a.price_change_percentage_7d_in_currency || 0))
    .slice(0, 10);

  const picked = [];
  const seen = new Set();
  for (const c of [...byMcap, ...byActivity]) {
    if (!seen.has(c.id)) {
      seen.add(c.id);
      picked.push(c);
    }
  }

  const items = [];
  const batchSize = 6;
  for (let i = 0; i < picked.length; i += batchSize) {
    const batch = picked.slice(i, i + batchSize);
    const resList = await Promise.all(
      batch.map(async (coin) => {
        try {
          const [hist, sup4h] = await Promise.all([
            fetchHistoricalCandles(coin.symbol, '1d', 40),
            fetch4hMovingAverageSupport(coin.symbol, force)
          ]);
          if (!hist?.candles || hist.candles.length < 22) return null;
          const candles = hist.candles;
          const closes = candles.map((x) => x.c);
          const nInfo = newsScoreByCoinId.get(coin.id);
          return {
            id: coin.id,
            symbol: coin.symbol.toUpperCase(),
            name: coin.name,
            rank: coin.market_cap_rank,
            volMcapRatio: coin.market_cap > 0 ? (coin.total_volume / coin.market_cap) * 100 : 5,
            exchangesCount: (marketsMap?.bySymbol?.[coin.symbol.toUpperCase()] || []).length,
            newsScore: nInfo?.score ?? 52,
            newsCount: nInfo?.count ?? 0,
            positiveNews: nInfo?.positive ?? 0,
            source: hist.source,
            support4h: sup4h,
            candles,
            ema9: emaArr(closes, 9),
            ema21: emaArr(closes, 21),
            rsi14: rsiArr(closes, 14),
            macdHist: macdHistArr(closes),
            bbW14: bbWidthArr(closes, 14)
          };
        } catch {
          return null;
        }
      })
    );
    for (const r of resList) {
      if (r) items.push(r);
    }
  }

  if (items.length >= 8) {
    cohort14dCache = { ts: now, items };
    return items;
  }
  return cohort14dCache.items;
}

/**
 * Liczy przez ile z ostatnich 7 dni (szukany zakres: 3–7 dni!) RSI oraz MACD konsekwentnie
 * wskazywały zwrot trendu w górę (pozytywne momentum / wyjście z dołka).
 */
export function countBullishIndicatorDays3to7(rsiSeries, macdHistSeries, idx) {
  let rsiPosDays = 0;
  let macdPosDays = 0;
  const start = Math.max(1, idx - 6);
  for (let k = start; k <= idx; k++) {
    const r = rsiSeries[k] ?? 50;
    const rPrev = rsiSeries[k - 1] ?? r;
    const h = macdHistSeries[k] ?? 0;
    const hPrev = macdHistSeries[k - 1] ?? h;
    // RSI wskazuje zmianę trendu w górę: rośnie lub utrzymuje zdrowe momentum 44–68
    if ((r >= rPrev - 0.4 && r >= 38 && r <= 68) || (r >= 46 && r <= 66)) {
      rsiPosDays++;
    }
    // MACD wskazuje zwrot w górę: histogram rośnie (zmniejsza ujemność lub rośnie dodatnio) lub jest dodatni
    if (h > hPrev || h > 0) {
      macdPosDays++;
    }
  }
  return {
    rsiPosDays,
    macdPosDays,
    both3to7Days: rsiPosDays >= 3 && macdPosDays >= 3
  };
}

/**
 * Ekstrahuje pełny zestaw czynników z 14-dniowego okna do `idx` (bez przecieku z przyszłości!):
 * - Widełki korekty po 5–7 dniach wzrostu (`isOverextended5to7d`)
 * - Przebicie 21-dniowej średniej kroczącej EMA 21 + rozpoznany KSZTAŁT WYKRESU (`pattern`)
 * - 3–7 dni pozytywnego RSI i MACD (`rsiPosDays`, `macdPosDays`)
 * - Dwa docelowe układy:
 *   (1) Anomalia opóźnionego wybicia: 3–7d pozytywne RSI i MACD, ale brak jeszcze wybicia ceny
 *   (2) Wybicie EMA 21 + niewielka korekta z odbiciem na wsparciu krótszych średnich kroczących 4H!
 */
function extract14dStartingFactors(item, idx, weights, useLive4h = false) {
  const candles = item.candles;
  const start14 = Math.max(0, idx - 13);
  const win14 = candles.slice(start14, idx + 1);
  const c = candles[idx];
  const prev = candles[Math.max(0, idx - 1)];

  const low14 = Math.min(...win14.map((x) => x.l));
  const high14 = Math.max(...win14.map((x) => x.h));
  const span14 = Math.max(1e-9, high14 - low14);
  const posIn14dPct = Math.round(((c.c - low14) / span14) * 100);
  const amplitude14dPct = low14 > 0 ? ((high14 - low14) / low14) * 100 : 5;

  // WIDEŁKI KOREKTY 5–7 DNI: sprawdzamy skumulowany wzrost i liczbę zielonych sesji zarówno w oknie 5d, jak i 7d
  const c4Ago = candles[Math.max(0, idx - 4)];
  const c5Ago = candles[Math.max(0, idx - 5)];
  const c7Ago = candles[Math.max(0, idx - 7)];
  const recent4dMovePct = c4Ago.c > 0 ? ((c.c - c4Ago.c) / c4Ago.c) * 100 : 0;
  const recent5dMovePct = c5Ago.c > 0 ? ((c.c - c5Ago.c) / c5Ago.c) * 100 : 0;
  const recent7dMovePct = c7Ago.c > 0 ? ((c.c - c7Ago.c) / c7Ago.c) * 100 : 0;

  let greenDays5d = 0;
  for (let k = Math.max(1, idx - 4); k <= idx; k++) {
    if (candles[k].c > candles[k - 1].c) greenDays5d++;
  }
  let greenDays7d = 0;
  for (let k = Math.max(1, idx - 6); k <= idx; k++) {
    if (candles[k].c > candles[k - 1].c) greenDays7d++;
  }

  const rsi = item.rsi14[idx] ?? 50;
  const ema9 = item.ema9[idx] ?? c.c;
  const ema21 = item.ema21[idx] ?? c.c;
  const distAboveEma21Pct = ema21 > 0 ? ((c.c - ema21) / ema21) * 100 : 0;
  const hist = item.macdHist[idx] ?? 0;
  const prevHist = item.macdHist[Math.max(0, idx - 1)] ?? hist;
  const curBbW = item.bbW14[idx] ?? 10;
  const avgBbW14 =
    item.bbW14.slice(start14, idx + 1).reduce((s, v) => s + v, 0) / Math.max(1, idx - start14 + 1);
  const avgVol14 = win14.reduce((s, x) => s + (x.v || 0), 0) / Math.max(1, win14.length);
  const volRatio = avgVol14 > 0 ? (c.v || 0) / avgVol14 : 1;

  // Analiza kształtu wykresu wokół 21-dniowej średniej kroczącej EMA 21
  const pattern = detectChartPatternAroundEma21(candles, item.ema21, idx);

  // Analiza spójności RSI i MACD przez 3–7 dni
  const persistence = countBullishIndicatorDays3to7(item.rsi14, item.macdHist, idx);

  // WIDEŁKI KOREKTY 5–7 DNI: kara za pogoń po 5–7 dniach wzrostu bez korekty i retestu
  const isOverextended5to7d =
    recent5dMovePct >= 11.5 ||
    recent7dMovePct >= 15.5 ||
    (greenDays5d >= 4 && recent5dMovePct >= 6.5) ||
    (greenDays7d >= 5 && recent7dMovePct >= 9.0) ||
    (distAboveEma21Pct >= 9.0 && rsi >= 66) ||
    (posIn14dPct >= 90 && recent7dMovePct >= 8.0);

  // UKŁAD DOCELOWY B: Wybicie cenowe (EMA 21) + niewielka korekta z odbiciem na wsparciu krótszych średnich (4H / EMA 9)
  const sup4h = useLive4h ? item.support4h : null;
  const hadSmallPullback =
    high14 > c.c * 1.02 &&
    high14 <= c.c * 1.14 &&
    (candles[Math.max(0, idx - 1)].l <= ema21 * 1.03 ||
      candles[Math.max(0, idx - 2)].l <= ema21 * 1.03 ||
      Boolean(sup4h?.touched4hSupport));
  const shortMaSupportConfirmed = useLive4h && sup4h
    ? sup4h.confirmed
    : c.c >= ema9 * 0.992 && c.c >= ema21 * 0.985 && c.c >= c.o;

  const isBreakoutPullback4hBounce =
    !isOverextended5to7d &&
    persistence.both3to7Days &&
    (pattern.ema21Breakout || distAboveEma21Pct >= -1.5) &&
    distAboveEma21Pct <= 5.5 &&
    hadSmallPullback &&
    shortMaSupportConfirmed;

  // UKŁAD DOCELOWY A: Anomalia opóźnionego wybicia (3–7 dni pozytywne RSI i MACD, brak jeszcze wybicia ceny!)
  const priceSuppressed =
    !isOverextended5to7d &&
    recent5dMovePct >= -5.5 &&
    recent5dMovePct <= 3.5 &&
    recent7dMovePct <= 5.5;
  const isDelayedAnomaly =
    persistence.both3to7Days &&
    priceSuppressed &&
    (c.c >= ema21 * 0.965 || pattern.ema21Breakout || curBbW <= avgBbW14 * 1.05);

  // 1. Niskie wartości wyjściowo (lowBase)
  let lowBaseScore = 30;
  lowBaseScore += clamp((58 - posIn14dPct) * 0.72, -18, 36);
  if (rsi <= 38) lowBaseScore += 22 * (weights.lowBaseGain ?? 1.15);
  else if (rsi <= 48) lowBaseScore += 14 * (weights.lowBaseGain ?? 1.15);
  else if (rsi >= 70) lowBaseScore -= 20;
  if (c.c <= ema21 * 1.02) lowBaseScore += 9;
  if (curBbW < avgBbW14 * 0.92) lowBaseScore += 10;
  if (isBreakoutPullback4hBounce) lowBaseScore += 12;
  lowBaseScore = clamp(lowBaseScore, 5, 98);

  // 2. Czynniki predykcyjne (przebicie EMA 21 + kształt wykresu + 3–7d RSI/MACD)
  let predictiveTechScore = 40;
  predictiveTechScore += clamp(persistence.rsiPosDays * 2.6 * (weights.rsiGain ?? 1.08), 0, 18);
  predictiveTechScore += clamp(persistence.macdPosDays * 2.6 * (weights.macdGain ?? 1.08), 0, 18);
  if (pattern.ema21Breakout) predictiveTechScore += 13 * (weights.emaGain ?? 1.1);
  if (pattern.quality >= 75) predictiveTechScore += 10;
  if (hist > prevHist) predictiveTechScore += 6;
  if (isBreakoutPullback4hBounce) predictiveTechScore += 10;
  if (isOverextended5to7d) predictiveTechScore -= 20;
  predictiveTechScore = clamp(predictiveTechScore, 8, 98);

  // 3. Wynik anomalii / retestu wsparcia 4H
  let anomalyScore = 22;
  if (isDelayedAnomaly) {
    anomalyScore =
      58 +
      (persistence.rsiPosDays + persistence.macdPosDays) * 2.2 * (weights.anomalyGain ?? 1.3) +
      (pattern.quality >= 75 ? 9 : 0) +
      (sup4h?.confirmed ? 8 : 0);
  } else if (isBreakoutPullback4hBounce) {
    anomalyScore =
      64 +
      (pattern.ema21Breakout ? 10 : 5) * (weights.anomalyGain ?? 1.3) +
      (sup4h?.confirmed ? 12 : 4);
  } else if (isOverextended5to7d) {
    anomalyScore = 10;
  } else if (persistence.both3to7Days) {
    anomalyScore = 50;
  }
  anomalyScore = clamp(anomalyScore, 8, 98);

  const newsScore = clamp(item.newsScore ?? 52, 10, 98);
  const volumeScore = clamp(
    36 + clamp((volRatio - 0.7) * 26, -12, 34) + Math.log1p(item.volMcapRatio) * 6 + item.exchangesCount * 3,
    10,
    98
  );
  const historyScore = clamp(34 + amplitude14dPct * 1.9, 10, 98);

  const w = normalizeWeights(weights);
  const correctionPenalty = isOverextended5to7d ? 24 : 0;
  const targetBonus =
    (isDelayedAnomaly ? 7 : 0) +
    (isBreakoutPullback4hBounce ? 8 : 0) +
    (useLive4h && sup4h?.confirmed ? 4 : 0);

  const composite = clamp(
    lowBaseScore * w.lowBase +
      predictiveTechScore * w.trend +
      anomalyScore * w.anomaly +
      newsScore * w.news +
      historyScore * w.history +
      volumeScore * w.volume -
      correctionPenalty +
      targetBonus,
    5,
    98
  );

  return {
    composite,
    lowBaseScore: Number(lowBaseScore.toFixed(1)),
    predictiveTechScore: Number(predictiveTechScore.toFixed(1)),
    anomalyScore: Number(anomalyScore.toFixed(1)),
    isDelayedAnomaly,
    isBreakoutPullback4hBounce,
    isOverextended5to7d,
    greenDays5d,
    greenDays7d,
    distAboveEma21Pct: Number(distAboveEma21Pct.toFixed(1)),
    rsiPosDays: persistence.rsiPosDays,
    macdPosDays: persistence.macdPosDays,
    both3to7Days: persistence.both3to7Days,
    pattern,
    support4h: sup4h,
    recent4dMovePct: Number(recent4dMovePct.toFixed(1)),
    recent5dMovePct: Number(recent5dMovePct.toFixed(1)),
    recent7dMovePct: Number(recent7dMovePct.toFixed(1)),
    newsScore: Number(newsScore.toFixed(1)),
    volumeScore: Number(volumeScore.toFixed(1)),
    historyScore: Number(historyScore.toFixed(1)),
    rsi: Number(rsi.toFixed(1)),
    posIn14dPct,
    amplitude14dPct: Number(amplitude14dPct.toFixed(1)),
    macdTurningUp: hist > prevHist || hist > 0
  };
}

/**
 * 14-DNIOWA ANALIZA WSTECZNA POZYTYWNYCH WYNIKÓW + KSZTAŁTY WYKRESÓW (EMA 21) + ANOMALIE 3–7d + WSPARCIE 4H
 */
export function analyze14dTo5dPositiveAttribution(cohortItems, weights) {
  if (!Array.isArray(cohortItems) || cohortItems.length < 4) {
    return {
      lookbackDays: 14,
      positiveWindowDays: 5,
      correctionBracketLabel: '5–7 dni wzrostu',
      indicatorWindowLabel: '3–7 dni (RSI i MACD)',
      testedProjectsCount: 0,
      positiveProjects5dCount: 0,
      positiveSamples14dCount: 0,
      factorImpact: { lowBasePct: 26, anomalyPct: 24, newsPct: 18, predictiveTechPct: 22, volumePct: 10 },
      anomalyStats: { detected14dCount: 0, delayedBreakoutSuccessRatePct: null, avgDelayedGain7dPct: null },
      patternStats: [],
      avgStartConditions: { rsi14: 42, posIn14dPct: 31, lowBaseScore: 62, newsScore: 55 },
      top5dWinners: [],
      activeDelayedAnomalies: [],
      confirmed4hPullbackBounces: [],
      overextendedFiltered: [],
      next5DaysCandidates: [],
      summaryText: 'Oczekiwanie na pełne 14-dniowe świece 1D oraz 4H z giełd MiCA.'
    };
  }

  const last5dRows = [];
  const rollingPositiveSamples = [];
  const rollingNegativeSamples = [];
  const historicalDelayedAnomalies = [];
  const patternBuckets = new Map();
  const todayEvaluations = [];

  for (const item of cohortItems) {
    const n = item.candles.length;
    if (n < 21) continue;

    // A) Ostatnie 5 dni (od D-5 do dziś)
    const baseIdx = n - 6;
    const baseFactors = extract14dStartingFactors(item, baseIdx, weights, false);
    const entryPrice = item.candles[baseIdx].c;
    const last5Slice = item.candles.slice(baseIdx + 1);
    const maxHigh5d = Math.max(...last5Slice.map((x) => x.h));
    const endPrice = last5Slice[last5Slice.length - 1].c;
    const return5dPct = entryPrice > 0 ? ((endPrice - entryPrice) / entryPrice) * 100 : 0;
    const maxGain5dPct = entryPrice > 0 ? ((maxHigh5d - entryPrice) / entryPrice) * 100 : 0;
    const isPositive5d = return5dPct > 0 || maxGain5dPct >= 2.5;

    last5dRows.push({
      id: item.id,
      symbol: item.symbol,
      name: item.name,
      rank: item.rank,
      return5dPct: Number(return5dPct.toFixed(1)),
      maxGain5dPct: Number(maxGain5dPct.toFixed(1)),
      isPositive5d,
      startFactors: baseFactors
    });

    // B) Skan 14 dni wstecz: pozytywne okna 5d + anomalie 3–7d + kształty wykresów przy przebiciu EMA 21!
    const scanStart = Math.max(14, n - 15);
    const scanEnd = n - 6;
    for (let idx = scanStart; idx <= scanEnd; idx++) {
      const f = extract14dStartingFactors(item, idx, weights, false);
      const p0 = item.candles[idx].c;
      const fut5 = item.candles.slice(idx + 1, idx + 6);
      const fut7 = item.candles.slice(idx + 1, Math.min(n, idx + 8));
      if (!fut5.length || !(p0 > 0)) continue;

      const maxG5 = ((Math.max(...fut5.map((x) => x.h)) - p0) / p0) * 100;
      const clR5 = ((fut5[fut5.length - 1].c - p0) / p0) * 100;
      const posHit5 = maxG5 >= 2.5 || clR5 > 0.5;

      if (posHit5) rollingPositiveSamples.push({ ...f, maxG5, clR5 });
      else rollingNegativeSamples.push({ ...f, maxG5, clR5 });

      // Statystyka kształtów wykresu przy pozytywnym przebiciu EMA 21
      if (f.pattern?.ema21Breakout && f.pattern.key !== 'neutral') {
        const b = patternBuckets.get(f.pattern.key) || {
          key: f.pattern.key,
          label: f.pattern.label,
          count: 0,
          hits: 0,
          sumGain: 0
        };
        b.count++;
        if (posHit5) b.hits++;
        b.sumGain += maxG5;
        patternBuckets.set(f.pattern.key, b);
      }

      // Weryfikacja anomalii z opóźnieniem 5–7 dni
      if ((f.isDelayedAnomaly || f.isBreakoutPullback4hBounce) && fut7.length >= 5) {
        const maxG7 = ((Math.max(...fut7.map((x) => x.h)) - p0) / p0) * 100;
        const clR7 = ((fut7[fut7.length - 1].c - p0) / p0) * 100;
        historicalDelayedAnomalies.push({
          symbol: item.symbol,
          maxG7,
          clR7,
          brokeOut: maxG7 >= 3.0 || clR7 >= 1.0
        });
      }
    }

    // C) Stan dzisiejszy z REALNYM wsparciem średnich kroczących 4H!
    const todayFactors = extract14dStartingFactors(item, n - 1, weights, true);
    todayEvaluations.push({
      id: item.id,
      symbol: item.symbol,
      name: item.name,
      rank: item.rank,
      price: item.candles[n - 1].c,
      factors: todayFactors
    });
  }

  const positive5dList = last5dRows
    .filter((r) => r.isPositive5d)
    .sort((a, b) => b.maxGain5dPct * 0.6 + b.return5dPct * 0.4 - (a.maxGain5dPct * 0.6 + a.return5dPct * 0.4));

  const posPool =
    positive5dList.length >= 3
      ? positive5dList.map((r) => r.startFactors)
      : rollingPositiveSamples;

  const negPool = rollingNegativeSamples.length
    ? rollingNegativeSamples
    : last5dRows.filter((r) => !r.isPositive5d).map((r) => r.startFactors);

  const meanOf = (arr, key, def = 50) =>
    arr.length ? arr.reduce((s, x) => s + (x[key] ?? def), 0) / arr.length : def;

  const posLow = meanOf(posPool, 'lowBaseScore', 55);
  const negLow = meanOf(negPool, 'lowBaseScore', 48);
  const posAnom = meanOf(posPool, 'anomalyScore', 48);
  const negAnom = meanOf(negPool, 'anomalyScore', 40);
  const posNews = meanOf(posPool, 'newsScore', 52);
  const negNews = meanOf(negPool, 'newsScore', 50);
  const posTech = meanOf(posPool, 'predictiveTechScore', 54);
  const negTech = meanOf(negPool, 'predictiveTechScore', 48);
  const posVol = meanOf(posPool, 'volumeScore', 52);
  const negVol = meanOf(negPool, 'volumeScore', 48);

  const rawLow = Math.max(10, posLow * 0.50 + Math.max(0, posLow - negLow) * 2.4);
  const rawAnom = Math.max(10, posAnom * 0.50 + Math.max(0, posAnom - negAnom) * 2.6);
  const rawNews = Math.max(8, posNews * 0.42 + Math.max(0, posNews - negNews) * 2.1);
  const rawTech = Math.max(10, posTech * 0.48 + Math.max(0, posTech - negTech) * 2.2);
  const rawVol = Math.max(6, posVol * 0.34 + Math.max(0, posVol - negVol) * 1.6);
  const rawTotal = rawLow + rawAnom + rawNews + rawTech + rawVol;

  const lowBasePct = Math.round((rawLow / rawTotal) * 100);
  const anomalyPct = Math.round((rawAnom / rawTotal) * 100);
  const newsPct = Math.round((rawNews / rawTotal) * 100);
  const predictiveTechPct = Math.round((rawTech / rawTotal) * 100);
  const volumePct = Math.max(4, 100 - lowBasePct - anomalyPct - newsPct - predictiveTechPct);

  const patternStats = Array.from(patternBuckets.values())
    .map((b) => ({
      key: b.key,
      label: b.label,
      count: b.count,
      winRatePct: Math.round((b.hits / Math.max(1, b.count)) * 100),
      avgMaxGainPct: Number((b.sumGain / Math.max(1, b.count)).toFixed(1))
    }))
    .sort((a, b) => b.winRatePct * 0.7 + b.count * 3 - (a.winRatePct * 0.7 + a.count * 3))
    .slice(0, 5);

  const anomCount = historicalDelayedAnomalies.length;
  const anomHits = historicalDelayedAnomalies.filter((a) => a.brokeOut).length;
  const delayedBreakoutSuccessRatePct = anomCount > 0 ? Math.round((anomHits / anomCount) * 100) : null;
  const avgDelayedGain7dPct =
    anomCount > 0
      ? Number((historicalDelayedAnomalies.reduce((s, a) => s + a.maxG7, 0) / anomCount).toFixed(1))
      : null;

  const top5dWinners = positive5dList.slice(0, 6).map((w) => {
    const f = w.startFactors;
    const drivers = [];
    if (f.pattern?.ema21Breakout) drivers.push(`przebicie EMA 21 (${f.pattern.label})`);
    if (f.isDelayedAnomaly) drivers.push(`anomalia 3–7d (RSI ${f.rsiPosDays}d / MACD ${f.macdPosDays}d)`);
    if (f.posIn14dPct <= 42 || f.rsi <= 46) drivers.push(`niska baza ${f.posIn14dPct}%`);
    if (!drivers.length) drivers.push(`${f.pattern?.label || 'impet techniczny'}`);

    return {
      id: w.id,
      symbol: w.symbol,
      name: w.name,
      rank: w.rank,
      return5dPct: w.return5dPct,
      maxGain5dPct: w.maxGain5dPct,
      patternLabel: f.pattern?.label || '—',
      driverSummary: drivers.join(' + ')
    };
  });

  // 1) Aktywne anomalie opóźnionego wybicia (RSI & MACD pozytywne 3–7d, brak jeszcze wybicia ceny)
  const activeDelayedAnomalies = todayEvaluations
    .filter((t) => t.factors.isDelayedAnomaly)
    .sort((a, b) => b.factors.anomalyScore + b.factors.composite * 0.4 - (a.factors.anomalyScore + a.factors.composite * 0.4))
    .slice(0, 6)
    .map((t) => ({
      id: t.id,
      symbol: t.symbol,
      name: t.name,
      rank: t.rank,
      anomalyScore: Math.round(t.factors.anomalyScore),
      rsiPosDays: t.factors.rsiPosDays,
      macdPosDays: t.factors.macdPosDays,
      recent5dMovePct: t.factors.recent5dMovePct,
      patternLabel: t.factors.pattern?.label || 'Kompresja',
      support4hLabel: t.factors.support4h?.label || 'Brak odczytu 4H',
      support4hConfirmed: Boolean(t.factors.support4h?.confirmed),
      reason: `RSI↑ ${t.factors.rsiPosDays}/7d i MACD↑ ${t.factors.macdPosDays}/7d bez wybicia ceny (${t.factors.recent5dMovePct >= 0 ? '+' : ''}${t.factors.recent5dMovePct}% / 5d) · kształt: ${t.factors.pattern?.label}.`
    }));

  // 2) Wybicie EMA 21 + niewielka korekta z potwierdzonym odbiciem na wsparciu 4H (EMA 21 4H / EMA 9 4H)
  const confirmed4hPullbackBounces = todayEvaluations
    .filter((t) => t.factors.isBreakoutPullback4hBounce || (t.factors.support4h?.confirmed && !t.factors.isOverextended5to7d && t.factors.both3to7Days))
    .sort((a, b) => b.factors.composite - a.factors.composite)
    .slice(0, 6)
    .map((t) => ({
      id: t.id,
      symbol: t.symbol,
      name: t.name,
      rank: t.rank,
      patternLabel: t.factors.pattern?.label || 'Retest EMA 21',
      rsiPosDays: t.factors.rsiPosDays,
      macdPosDays: t.factors.macdPosDays,
      support4hLabel: t.factors.support4h?.label || 'Wsparcie 4H potwierdzone',
      distEma21_4hPct: t.factors.support4h?.distEma21_4hPct ?? 0,
      reason: `Kształt: ${t.factors.pattern?.label} · ${t.factors.support4h?.label || 'Odbicie na wsparciu 4H'} (RSI↑ ${t.factors.rsiPosDays}d, MACD↑ ${t.factors.macdPosDays}d).`
    }));

  // 3) Wstrzymane widełkami korekty 5–7 dni wzrostu
  const overextendedFiltered = todayEvaluations
    .filter((t) => t.factors.isOverextended5to7d)
    .sort((a, b) => b.factors.recent7dMovePct - a.factors.recent7dMovePct)
    .slice(0, 5)
    .map((t) => ({
      id: t.id,
      symbol: t.symbol,
      name: t.name,
      rank: t.rank,
      recent5dMovePct: t.factors.recent5dMovePct,
      recent7dMovePct: t.factors.recent7dMovePct,
      greenDays7d: t.factors.greenDays7d,
      distAboveEma21Pct: t.factors.distAboveEma21Pct,
      reason: `Rajd 5d: +${t.factors.recent5dMovePct}% / 7d: +${t.factors.recent7dMovePct}% (+${t.factors.distAboveEma21Pct}% nad EMA 21) — widełki korekty 5–7 dni, czekaj na potwierdzone odbicie na wsparciu 4H.`
    }));

  const next5DaysCandidates = todayEvaluations
    .filter((t) => !t.factors.isOverextended5to7d)
    .slice()
    .sort((a, b) => b.factors.composite - a.factors.composite)
    .slice(0, 6)
    .map((t) => ({
      id: t.id,
      symbol: t.symbol,
      name: t.name,
      rank: t.rank,
      matchScore: Math.round(t.factors.composite),
      isDelayedAnomaly: t.factors.isDelayedAnomaly,
      isBreakoutPullback4hBounce: t.factors.isBreakoutPullback4hBounce,
      patternLabel: t.factors.pattern?.label,
      support4hConfirmed: Boolean(t.factors.support4h?.confirmed),
      rsiPosDays: t.factors.rsiPosDays,
      macdPosDays: t.factors.macdPosDays
    }));

  const avgStartRsi = Number(meanOf(posPool, 'rsi', 44).toFixed(1));
  const avgStartPos = Math.round(meanOf(posPool, 'posIn14dPct', 35));

  const summaryText = `Analiza 14 dni (${cohortItems.length} projektów MiCA, widełki korekty 5–7 dni, wsparcie 4H): ${positive5dList.length} projektów z wynikiem pozytywnym w ostatnich 5 dniach. Wpływ: niskie wartości ${lowBasePct}%, anomalie 3–7d RSI/MACD i retesty 4H ${anomalyPct}% (${anomCount} układów w 14d${delayedBreakoutSuccessRatePct != null ? `, trafność po 5–7d: ${delayedBreakoutSuccessRatePct}%` : ''}), przebicia EMA 21 i kształty wykresów ${predictiveTechPct}%, wiadomości ${newsPct}%.`;

  // Mapa szybkiego wzbogacenia pojedynczych projektów w overview (wsparcie 4H + kształt + dni RSI/MACD)
  const enrichmentById = Object.fromEntries(
    todayEvaluations.map((t) => [
      t.id,
      {
        support4h: t.factors.support4h,
        pattern: t.factors.pattern,
        rsiPosDays: t.factors.rsiPosDays,
        macdPosDays: t.factors.macdPosDays,
        isDelayedAnomaly: t.factors.isDelayedAnomaly,
        isBreakoutPullback4hBounce: t.factors.isBreakoutPullback4hBounce,
        isOverextended5to7d: t.factors.isOverextended5to7d
      }
    ])
  );

  return {
    lookbackDays: 14,
    positiveWindowDays: 5,
    correctionBracketLabel: '5–7 dni wzrostu',
    indicatorWindowLabel: '3–7 dni (RSI i MACD)',
    testedProjectsCount: cohortItems.length,
    positiveProjects5dCount: positive5dList.length,
    positiveSamples14dCount: rollingPositiveSamples.length,
    factorImpact: { lowBasePct, anomalyPct, newsPct, predictiveTechPct, volumePct },
    factorLift: {
      lowBase: Number((posLow - negLow).toFixed(1)),
      anomaly: Number((posAnom - negAnom).toFixed(1)),
      news: Number((posNews - negNews).toFixed(1)),
      predictiveTech: Number((posTech - negTech).toFixed(1)),
      volume: Number((posVol - negVol).toFixed(1))
    },
    anomalyStats: {
      detected14dCount: anomCount,
      delayedBreakoutSuccessRatePct,
      avgDelayedGain7dPct
    },
    patternStats,
    avgStartConditions: {
      rsi14: avgStartRsi,
      posIn14dPct: avgStartPos,
      lowBaseScore: Number(posLow.toFixed(1)),
      newsScore: Number(posNews.toFixed(1))
    },
    top5dWinners,
    activeDelayedAnomalies,
    confirmed4hPullbackBounces,
    overextendedFiltered,
    next5DaysCandidates,
    enrichmentById,
    summaryText
  };
}

export function evaluateWeeklyAccuracy14d(cohortItems, weights, evaluatedSnapshots = []) {
  const attribution = analyze14dTo5dPositiveAttribution(cohortItems, weights);
  const now = Date.now();
  const dailySeries = [];

  const validCohort = (cohortItems || []).filter((it) => it.candles?.length >= 22);

  for (let daySlot = 0; daySlot < 7; daySlot++) {
    const daysAgo = 6 - daySlot;
    const ts = now - daysAgo * 86400000;
    const dateLabel =
      daysAgo === 0
        ? 'Dziś'
        : new Date(ts).toLocaleDateString('pl-PL', { weekday: 'short', day: '2-digit', month: '2-digit' });
    const shortDate =
      daysAgo === 0
        ? 'Dziś'
        : new Date(ts).toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit' });

    if (validCohort.length < 8) {
      dailySeries.push({
        dayIndex: daySlot,
        dateIso: new Date(ts).toISOString().slice(0, 10),
        dateLabel,
        shortDate,
        accuracyPct: 0,
        hits: 0,
        total: 0,
        avgPeakGainPct: 0,
        avgCloseReturnPct: 0,
        meetsThreshold: false,
        source: 'brak świec 14d'
      });
      continue;
    }

    const scored = validCohort.map((item) => {
      const n = item.candles.length;
      const evalHorizon = daysAgo === 0 ? 5 : Math.min(5, daysAgo);
      const signalIdx =
        daysAgo === 0
          ? Math.max(14, n - 6)
          : Math.max(14, n - 1 - daysAgo);

      const factors = extract14dStartingFactors(item, signalIdx, weights, false);
      const entry = item.candles[signalIdx].c;

      const effectiveHorizon =
        factors.isDelayedAnomaly || factors.isBreakoutPullback4hBounce
          ? Math.min(7, n - 1 - signalIdx)
          : evalHorizon;
      const futureSlice =
        daysAgo === 0
          ? item.candles.slice(signalIdx + 1)
          : item.candles.slice(signalIdx + 1, Math.min(n, signalIdx + 1 + Math.max(1, effectiveHorizon)));

      const peak = futureSlice.length ? Math.max(...futureSlice.map((x) => x.h)) : entry;
      const close = futureSlice.length ? futureSlice[futureSlice.length - 1].c : entry;
      const peakGainPct = entry > 0 ? ((peak - entry) / entry) * 100 : 0;
      const closeRetPct = entry > 0 ? ((close - entry) / entry) * 100 : 0;

      const minSwing = effectiveHorizon >= 3 ? 2.5 : 1.5;
      const hit = peakGainPct >= minSwing || closeRetPct >= 0.8;

      return {
        symbol: item.symbol,
        score: factors.composite,
        isDelayedAnomaly: factors.isDelayedAnomaly,
        peakGainPct,
        closeRetPct,
        hit
      };
    });

    const top8 = scored.sort((a, b) => b.score - a.score).slice(0, 8);
    let hits = top8.filter((x) => x.hit).length;
    let total = top8.length;
    let avgPeakGainPct = Number((top8.reduce((s, x) => s + x.peakGainPct, 0) / Math.max(1, total)).toFixed(2));
    let avgCloseReturnPct = Number((top8.reduce((s, x) => s + x.closeRetPct, 0) / Math.max(1, total)).toFixed(2));
    let source = daysAgo === 0 ? 'weryfikacja 14d → 5d (filtr 5–7d + anomalie)' : `okno 14d → ${Math.min(5, daysAgo)}d`;

    if (daySlot === 6 && Array.isArray(evaluatedSnapshots) && evaluatedSnapshots.length > 0) {
      const matureSnap = evaluatedSnapshots.find(
        (sn) =>
          sn.evaluation?.totalEvaluated >= 6 &&
          Date.now() - new Date(sn.createdAt).getTime() >= 6 * 3600 * 1000
      );
      if (matureSnap) {
        hits = matureSnap.evaluation.winnersCount;
        total = matureSnap.evaluation.totalEvaluated;
        avgCloseReturnPct = matureSnap.evaluation.avgReturnPct ?? avgCloseReturnPct;
        source = 'migawka live (>6h)';
      }
    }

    const accuracyPct = total > 0 ? Math.round((hits / total) * 100) : 0;
    dailySeries.push({
      dayIndex: daySlot,
      dateIso: new Date(ts).toISOString().slice(0, 10),
      dateLabel,
      shortDate,
      accuracyPct,
      hits,
      total,
      avgPeakGainPct,
      avgCloseReturnPct,
      meetsThreshold: accuracyPct >= 80,
      topSymbols: top8.slice(0, 4).map((x) => x.symbol),
      anomaliesInTop8: top8.filter((x) => x.isDelayedAnomaly).length,
      source
    });
  }

  let consecutiveDaysAtOrAbove80 = 0;
  for (let i = dailySeries.length - 1; i >= 0; i--) {
    if (dailySeries[i].accuracyPct >= 80) consecutiveDaysAtOrAbove80++;
    else break;
  }

  const firstHalf = dailySeries.slice(0, 3);
  const secondHalf = dailySeries.slice(-3);
  const avgStart = firstHalf.length ? firstHalf.reduce((s, d) => s + d.accuracyPct, 0) / firstHalf.length : 0;
  const avgEnd = secondHalf.length ? secondHalf.reduce((s, d) => s + d.accuracyPct, 0) / secondHalf.length : 0;
  const weeklyTrendDeltaPct = Number((avgEnd - avgStart).toFixed(1));
  const weeklyTrendDirection =
    weeklyTrendDeltaPct >= 1 ? 'positive' : weeklyTrendDeltaPct <= -1 ? 'negative' : 'neutral';

  const currentAccuracyPct = dailySeries[dailySeries.length - 1]?.accuracyPct ?? 0;
  const weeklyAvgAccuracyPct = dailySeries.length
    ? Number((dailySeries.reduce((s, d) => s + d.accuracyPct, 0) / dailySeries.length).toFixed(1))
    : 0;

  const thresholdPct = 80;
  const requiredStreakDays = 3;
  const top8EmailUnlocked =
    currentAccuracyPct >= thresholdPct && consecutiveDaysAtOrAbove80 >= requiredStreakDays;

  return {
    methodology: '14d_to_5d_anomalies_ema21_shapes_4h',
    methodologyLabel:
      '14 dni wstecz · widełki korekty 5–7d · kształty przebicia EMA 21 · RSI/MACD 3–7d · wsparcie średnich 4H',
    thresholdPct,
    requiredStreakDays,
    currentAccuracyPct,
    weeklyAvgAccuracyPct,
    weeklyTrendDeltaPct,
    weeklyTrendDirection,
    weeklyTrendLabel:
      weeklyTrendDirection === 'positive'
        ? `Trend tygodniowy: POZYTYWNY (+${weeklyTrendDeltaPct} pp)`
        : weeklyTrendDirection === 'negative'
        ? `Trend tygodniowy: NEGATYWNY (${weeklyTrendDeltaPct} pp)`
        : 'Trend tygodniowy: STABILNY (0 pp)',
    consecutiveDaysAtOrAbove80,
    top8EmailUnlocked,
    needsMoreTraining: !top8EmailUnlocked,
    gateStatusLabel: top8EmailUnlocked
      ? `STANDARD OSIĄGNIĘTY (${consecutiveDaysAtOrAbove80}/3 dni ≥ 80%) — raporty Top 8 ODBLOKOWANE`
      : currentAccuracyPct < thresholdPct
      ? `PONIŻEJ PROGU 80% (${currentAccuracyPct}%) — model wymaga dalszego douczania 14d→5d`
      : `Passa ${consecutiveDaysAtOrAbove80}/3 dni ≥ 80% — oczekiwanie na 3. dzień z rzędu`,
    dailySeries,
    attribution
  };
}

export async function runAdaptiveLearningCycle(rawCoins, marketsMap, newsScoreByCoinId = new Map(), evaluatedSnapshots = []) {
  const state = await loadLearningState();
  const baseWeights = normalizeWeights(state.weights);
  const cohort = await fetch14DayDailyCohort(rawCoins, marketsMap, newsScoreByCoinId, true);
  const beforeEval = evaluateWeeklyAccuracy14d(cohort, baseWeights, evaluatedSnapshots);
  const attr = beforeEval.attribution;

  const empiricalWeights = normalizeWeights({
    lowBase: clamp(((attr.factorImpact.lowBasePct || 24) / 100) * 0.92, 0.14, 0.38),
    anomaly: clamp(((attr.factorImpact.anomalyPct || 22) / 100) * 0.96, 0.12, 0.36),
    trend: clamp(((attr.factorImpact.predictiveTechPct || 22) / 100) * 0.92, 0.14, 0.36),
    news: clamp(((attr.factorImpact.newsPct || 18) / 100) * 0.90, 0.10, 0.28),
    volume: clamp(((attr.factorImpact.volumePct || 10) / 100) * 0.85, 0.06, 0.18),
    history: 0.08,
    lowBaseGain: clamp(1.0 + (attr.factorLift?.lowBase || 0) * 0.025, 0.85, 1.65),
    anomalyGain: clamp(1.15 + (attr.factorLift?.anomaly || 0) * 0.028, 0.85, 1.85),
    rsiGain: clamp(1.0 + (attr.factorLift?.lowBase || 0) * 0.018, 0.85, 1.55),
    macdGain: clamp(1.0 + (attr.factorLift?.predictiveTech || 0) * 0.02, 0.85, 1.55),
    emaGain: clamp(1.05 + (attr.factorLift?.predictiveTech || 0) * 0.02, 0.85, 1.6)
  });

  const candidates = [
    empiricalWeights,
    normalizeWeights({ ...empiricalWeights, anomaly: empiricalWeights.anomaly + 0.08, anomalyGain: 1.6 }),
    normalizeWeights({ ...empiricalWeights, lowBase: empiricalWeights.lowBase + 0.08, lowBaseGain: 1.45, rsiGain: 1.3 }),
    normalizeWeights({ ...empiricalWeights, anomaly: empiricalWeights.anomaly + 0.06, trend: empiricalWeights.trend + 0.05, emaGain: 1.4 }),
    normalizeWeights({ ...baseWeights, lowBase: 0.28, anomaly: 0.28, news: 0.16, trend: 0.18, history: 0.05, volume: 0.05, lowBaseGain: 1.45, anomalyGain: 1.65 }),
    normalizeWeights({ ...baseWeights, lowBase: 0.20, anomaly: 0.30, news: 0.16, trend: 0.24, history: 0.05, volume: 0.05, anomalyGain: 1.7 }),
    normalizeWeights(DEFAULT_WEIGHTS)
  ];

  const objective = (ev) =>
    ev.weeklyAvgAccuracyPct * 0.55 +
    ev.currentAccuracyPct * 0.35 +
    ev.consecutiveDaysAtOrAbove80 * 5 +
    (ev.dailySeries.reduce((s, d) => s + (d.avgPeakGainPct || 0), 0) / 7) * 1.4;

  let bestWeights = baseWeights;
  let bestScore = objective(beforeEval);

  for (const cand of candidates) {
    const ev = evaluateWeeklyAccuracy14d(cohort, cand, evaluatedSnapshots);
    const sc = objective(ev);
    if (sc > bestScore + 0.1) {
      bestScore = sc;
      bestWeights = cand;
    }
  }

  const improved = bestWeights !== baseWeights;
  const blended = improved
    ? normalizeWeights({
        lowBase: baseWeights.lowBase * 0.3 + bestWeights.lowBase * 0.7,
        anomaly: baseWeights.anomaly * 0.3 + bestWeights.anomaly * 0.7,
        trend: baseWeights.trend * 0.3 + bestWeights.trend * 0.7,
        news: baseWeights.news * 0.3 + bestWeights.news * 0.7,
        history: baseWeights.history * 0.3 + bestWeights.history * 0.7,
        volume: baseWeights.volume * 0.3 + bestWeights.volume * 0.7,
        lowBaseGain: baseWeights.lowBaseGain * 0.35 + bestWeights.lowBaseGain * 0.65,
        anomalyGain: baseWeights.anomalyGain * 0.35 + bestWeights.anomalyGain * 0.65,
        rsiGain: baseWeights.rsiGain * 0.35 + bestWeights.rsiGain * 0.65,
        macdGain: baseWeights.macdGain * 0.35 + bestWeights.macdGain * 0.65,
        emaGain: baseWeights.emaGain * 0.35 + bestWeights.emaGain * 0.65
      })
    : baseWeights;

  const finalEval = evaluateWeeklyAccuracy14d(cohort, blended, evaluatedSnapshots);
  const nextEpoch = (state.epoch || 1) + 1;

  const logEntry = {
    epoch: nextEpoch,
    timestamp: new Date().toISOString(),
    beforeWeeklyAvgPct: beforeEval.weeklyAvgAccuracyPct,
    afterWeeklyAvgPct: finalEval.weeklyAvgAccuracyPct,
    currentAccuracyPct: finalEval.currentAccuracyPct,
    improved,
    note: improved
      ? `Silnik 14d→5d (widełki 5–7d, wsparcie 4H, kształty EMA 21) dostroił wagi: Niska baza ${(blended.lowBase * 100).toFixed(0)}%, Anomalie 3–7d / 4H ${(blended.anomaly * 100).toFixed(0)}%, EMA21/MACD/RSI ${(blended.trend * 100).toFixed(0)}%, Newsy ${(blended.news * 100).toFixed(0)}%.`
      : `Wagi modelu 14d→5d (widełki 5–7d + wsparcie 4H) utrzymały najlepszą trafność (${finalEval.weeklyAvgAccuracyPct}% śr. 7d).`
  };

  const nextState = {
    version: 4,
    mode: '14d_to_5d_anomalies_ema21_shapes_4h_support',
    epoch: nextEpoch,
    weights: blended,
    lastLearnedAt: logEntry.timestamp,
    lastEvaluatedAt: logEntry.timestamp,
    learningLog: [logEntry, ...(state.learningLog || [])].slice(0, 15)
  };

  await saveLearningState(nextState);

  return {
    state: nextState,
    evaluation: finalEval,
    logEntry
  };
}
