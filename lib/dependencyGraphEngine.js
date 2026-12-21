/**
 * Silnik analizy zależności wsobnych i międzyklastrowych (3D Topology & AI Feature Separation).
 *
 * Liczy na żywych danych Top 100 kryptowalut (bez stablecoinów):
 * 1. Macierz korelacji (hybryda Pearson + Spearman) oraz odległość w zbiorze danych (1 - |r|) dla 24 mierzalnych parametrów.
 * 2. Podział na 4 główne klastry (wielkie parametry) i analizę zależności wsobnych (mniejsza liczba sub-parametrów w obrębie 1 klastra)
 *    vs pełny zbiór danych wieloklastrowych (precyzja, trafność, średnia amplituda, redukcja szumu).
 * 3. Rozkład wpływu na horyzonty czasowe: Krótki (1–3d), Średni (5–14d) oraz Długi (14–180d).
 * 4. Detekcję niezależnych kotwic (wysoka ortogonalność — do rozdzielenia przez AI), węzłów głównych (Hubs)
 *    oraz zamkniętych pętli wzmacniających (triad A–B–C).
 * 5. Deterministyczne współrzędne 3D (x, y, z) metodą relaksacji sprężynowej (MDS 3D), dzięki którym bliskość w przestrzeni 3D
 *    odpowiada bliskości statystycznej w zbiorze danych.
 */

export const CLUSTER_DEFS = [
  {
    id: 'macro',
    name: 'Makro: S&P 500, Złoto, BTC i Dolar (DXY)',
    shortName: 'Makro (S&P·Złoto·BTC·USD)',
    horizonTag: 'Rynek globalny',
    anchor: { x: -0.54, y: -0.58, z: 0.16 },
    palette: {
      primary: '#FBBF24',
      secondary: '#60A5FA',
      accent: '#34D399',
      glow: 'rgba(251, 191, 36, 0.44)'
    },
    description:
      'Zależności globalne między indeksem S&P 500 (^GSPC), ceną złota (GC=F), ceną Bitcoina (BTC) oraz kursem dolara (DXY) i ich wpływ na cały rynek krypto.'
  },
  {
    id: 'momentum',
    name: 'Momentum i Oscylatory (1–3d)',
    shortName: 'Momentum 1–3d',
    horizonTag: 'Krótki okres (1–3d)',
    anchor: { x: 0.46, y: -0.56, z: 0.12 },
    palette: {
      primary: '#60A5FA',
      secondary: '#FB7185',
      accent: '#C084FC',
      glow: 'rgba(96, 165, 250, 0.42)'
    },
    description:
      'Zależności wsobne szybkich oscylatorów (RSI, MACD, impuls 1h/24h, EMA 9, zmienność dobowa) sterujących krótkoterminowym wybiciem.'
  },
  {
    id: 'trend',
    name: 'Struktura Trendu, EMA 21 i Anomalie (5–14d)',
    shortName: 'Trend & EMA 21',
    horizonTag: 'Średni okres (5–14d)',
    anchor: { x: -0.74, y: 0.10, z: -0.14 },
    palette: {
      primary: '#F472B6',
      secondary: '#38BDF8',
      accent: '#A78BFA',
      glow: 'rgba(244, 114, 182, 0.38)'
    },
    description:
      'Kształt przebicia EMA 21, ADX, kompresja Bollingera, niska baza 14d oraz opóźnione anomalie (3–7d RSI/MACD z odbiciem na wsparciu).'
  },
  {
    id: 'catalyst',
    name: 'Wiadomości, Wolumen i Giełdy MiCA',
    shortName: 'News & Wolumen',
    horizonTag: 'Katalizator i płynność',
    anchor: { x: 0.72, y: 0.10, z: 0.16 },
    palette: {
      primary: '#38BDF8',
      secondary: '#FBBF24',
      accent: '#818CF8',
      glow: 'rgba(251, 191, 36, 0.36)'
    },
    description:
      'Katalizatory informacyjne RSS, natężenie wzmianek medialnych, relatywny obrót 24h do kapitalizacji i pokrycie 5 legalnych giełd MiCA.'
  },
  {
    id: 'cycle',
    name: 'Cykl, Relacja ALT/BTC i Historia Fal (14–180d)',
    shortName: 'Cykl & Długi horyzont',
    horizonTag: 'Długi okres (14–180d)',
    anchor: { x: -0.02, y: 0.66, z: -0.10 },
    palette: {
      primary: '#7DD3FC',
      secondary: '#A78BFA',
      accent: '#FB7185',
      glow: 'rgba(125, 211, 252, 0.38)'
    },
    description:
      'Długoterminowa geometria trendu: relatywna siła ALT/BTC, EMA 50, historyczna amplituda fal, przestrzeń od ATH, wsparcie i asymetria świec.'
  }
];

function safeDivPct(a, b) {
  if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(b) < 1e-12) return 0;
  return ((a - b) / Math.abs(b)) * 100;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export const FEATURE_DEFS = [
  // 1. Klaster Momentum (1-3d)
  {
    id: 'rsi14',
    label: 'RSI (14)',
    shortLabel: 'RSI 14',
    cluster: 'momentum',
    unit: 'pkt',
    direction: 1, // wyższe (ale w strefie odbicia 40-68) korzystne
    horizonClass: 'short',
    extract: (c) => {
      const r = Number(c?.technical?.rsi14 ?? 50);
      // Optymalne momentum wzrostowe: silny wzrost z wyprzedania/neutralu (42-68) bez skrajnego przegrzania >80
      return r > 76 ? 76 - (r - 76) * 1.4 : r;
    },
    rawExtract: (c) => Number(c?.technical?.rsi14 ?? 50),
    description: 'Indeks siły względnej RSI(14) z karą za skrajne wykupienie (>76).'
  },
  {
    id: 'macdHist',
    label: 'MACD Histogram',
    shortLabel: 'MACD Hist',
    cluster: 'momentum',
    unit: '% ceny',
    direction: 1,
    horizonClass: 'short',
    extract: (c) => {
      const h = Number(c?.technical?.macdHist ?? 0);
      const p = Math.max(1e-9, Number(c?.price ?? 1));
      return clamp((h / p) * 1000, -15, 15);
    },
    rawExtract: (c) => Number(c?.technical?.macdHist ?? 0),
    description: 'Znormalizowany histogram MACD mierzący przyspieszenie impetu wzrostowego.'
  },
  {
    id: 'ch1h',
    label: 'Impuls 1h',
    shortLabel: 'Impuls 1h',
    cluster: 'momentum',
    unit: '%',
    direction: 1,
    horizonClass: 'short',
    extract: (c) => clamp(Number(c?.change1h ?? 0), -12, 12),
    rawExtract: (c) => Number(c?.change1h ?? 0),
    description: 'Bieżąca jednogodzinna dynamika ceny — najszybszy wskaźnik krótkiego okresu.'
  },
  {
    id: 'ch24h',
    label: 'Zmiana 24h',
    shortLabel: 'Zmiana 24h',
    cluster: 'momentum',
    unit: '%',
    direction: 1,
    horizonClass: 'short',
    extract: (c) => clamp(Number(c?.change24h ?? 0), -25, 35),
    rawExtract: (c) => Number(c?.change24h ?? 0),
    description: 'Dobowa stopa zwrotu pokazująca natychmiastową presję popytową.'
  },
  {
    id: 'dailyRange',
    label: 'Amplituda dobowa H/L',
    shortLabel: 'Amplituda 24h',
    cluster: 'momentum',
    unit: '%',
    direction: 1,
    horizonClass: 'short',
    extract: (c) => clamp(Number(c?.technical?.dailyRangePct ?? 0), 0, 35),
    rawExtract: (c) => Number(c?.technical?.dailyRangePct ?? 0),
    description: 'Rozpiętość między maksimum a minimum doby — miara lokalnej energii ruchu.'
  },
  {
    id: 'ema9Dist',
    label: 'Dystans do EMA 9',
    shortLabel: 'EMA 9 %',
    cluster: 'momentum',
    unit: '%',
    direction: 1,
    horizonClass: 'short',
    extract: (c) => clamp(safeDivPct(Number(c?.price), Number(c?.technical?.ema9)), -18, 18),
    rawExtract: (c) => safeDivPct(Number(c?.price), Number(c?.technical?.ema9)),
    description: 'Odchylenie ceny od szybkiej średniej 9-okresowej (przebicie krótkoterminowe).'
  },

  // 2. Klaster Struktura Trendu & EMA 21 (5-14d)
  {
    id: 'ema21Dist',
    label: 'Przebicie EMA 21',
    shortLabel: 'EMA 21 %',
    cluster: 'trend',
    unit: '%',
    direction: 1,
    horizonClass: 'mid',
    extract: (c) => clamp(safeDivPct(Number(c?.price), Number(c?.technical?.ema21)), -25, 25),
    rawExtract: (c) => safeDivPct(Number(c?.price), Number(c?.technical?.ema21)),
    description: 'Pozycja ceny względem kluczowej średniej kroczącej 21-okresowej.'
  },
  {
    id: 'adx14',
    label: 'Siła trendu ADX (14)',
    shortLabel: 'ADX 14',
    cluster: 'trend',
    unit: 'pkt',
    direction: 1,
    horizonClass: 'mid',
    extract: (c) => clamp(Number(c?.technical?.adx14 ?? 18), 0, 75),
    rawExtract: (c) => Number(c?.technical?.adx14 ?? 18),
    description: 'Natężenie kierunkowości trendu niezależnie od kierunku (powyżej 22 potwierdza trend).'
  },
  {
    id: 'diSpread',
    label: 'Przewaga +DI / −DI',
    shortLabel: '+DI − −DI',
    cluster: 'trend',
    unit: 'pkt',
    direction: 1,
    horizonClass: 'mid',
    extract: (c) => clamp(Number(c?.technical?.plusDI ?? 20) - Number(c?.technical?.minusDI ?? 20), -50, 50),
    rawExtract: (c) => Number(c?.technical?.plusDI ?? 20) - Number(c?.technical?.minusDI ?? 20),
    description: 'Różnica między siłą kupujących (+DI) a sprzedających (−DI).'
  },
  {
    id: 'bbSqueeze',
    label: 'Kompresja Bollingera',
    shortLabel: 'BB Squeeze',
    cluster: 'trend',
    unit: 'wsk.',
    direction: 1,
    horizonClass: 'mid',
    extract: (c) => {
      const sq = Number(c?.technical?.squeezeRatio ?? 1);
      // Mniejszy squeezeRatio = mocniejsze ściśnięcie przed wybiciem -> odwracamy znak
      return clamp((1.5 - sq) * 50, -30, 60);
    },
    rawExtract: (c) => Number(c?.technical?.squeezeRatio ?? 1),
    description: 'Ściśnięcie wstęg Bollingera zwiastujące nagłą ekspansję amplitudy ruchu.'
  },
  {
    id: 'anomalyScore',
    label: 'Anomalia opóźniona (3–7d)',
    shortLabel: 'Anomalia 3–7d',
    cluster: 'trend',
    unit: 'pkt',
    direction: 1,
    horizonClass: 'mid',
    extract: (c) => Number(c?.scores?.anomaly ?? 40),
    rawExtract: (c) => Number(c?.scores?.anomaly ?? 40),
    description: 'Pozytywne wskazania RSI/MACD przez 3–7 dni przed wybiciem ceny lub po retestcie 4H.'
  },
  {
    id: 'lowBaseScore',
    label: 'Niska baza wejściowa (14d)',
    shortLabel: 'Niska baza',
    cluster: 'trend',
    unit: 'pkt',
    direction: 1,
    horizonClass: 'mid',
    extract: (c) => Number(c?.scores?.lowBase ?? 50),
    rawExtract: (c) => Number(c?.scores?.lowBase ?? 50),
    description: 'Start z niskiego pułapu 14-dniowego bez ryzyka spóźnionego wejścia na szczycie.'
  },

  // 3. Klaster Wiadomości, Wolumen & MiCA
  {
    id: 'newsScore',
    label: 'Sentyment RSS / News',
    shortLabel: 'Sentyment News',
    cluster: 'catalyst',
    unit: 'pkt',
    direction: 1,
    horizonClass: 'short',
    extract: (c) => Number(c?.scores?.news ?? 50),
    rawExtract: (c) => Number(c?.scores?.news ?? 50),
    description: 'Ocena wydźwięku świeżych publikacji branżowych powiązanych z projektem.'
  },
  {
    id: 'newsCount',
    label: 'Gęstość wzmianek medialnych',
    shortLabel: 'Liczba newsów',
    cluster: 'catalyst',
    unit: 'art.',
    direction: 1,
    horizonClass: 'short',
    extract: (c) => Math.log1p(Math.max(0, Number(c?.news?.count ?? 0))) * 25,
    rawExtract: (c) => Number(c?.news?.count ?? 0),
    description: 'Skala zainteresowania medialnego (zlogarytmowana liczba bieżących publikacji).'
  },
  {
    id: 'volMcapRatio',
    label: 'Obrót / Kapitalizacja (24h)',
    shortLabel: 'Vol / MCap',
    cluster: 'catalyst',
    unit: '%',
    direction: 1,
    horizonClass: 'short',
    extract: (c) => Math.log1p(Math.max(0, Number(c?.volMcapRatio ?? 0))) * 20,
    rawExtract: (c) => Number(c?.volMcapRatio ?? 0),
    description: 'Relatywna rotacja kapitału w ostatnich 24h względem wielkości projektu.'
  },
  {
    id: 'volumeScore',
    label: 'Akumulacja wolumenu',
    shortLabel: 'Wolumen pkt',
    cluster: 'catalyst',
    unit: 'pkt',
    direction: 1,
    horizonClass: 'mid',
    extract: (c) => Number(c?.scores?.volume ?? 50),
    rawExtract: (c) => Number(c?.scores?.volume ?? 50),
    description: 'Znormalizowany wskaźnik napływu kapitału i płynności rynkowej.'
  },
  {
    id: 'micaCoverage',
    label: 'Pokrycie 5 giełd MiCA',
    shortLabel: 'Giełdy MiCA',
    cluster: 'catalyst',
    unit: 'giełd',
    direction: 1,
    horizonClass: 'long',
    extract: (c) => Number(c?.exchanges?.length ?? 0),
    rawExtract: (c) => Number(c?.exchanges?.length ?? 0),
    description: 'Liczba legalnych europejskich giełd MiCA (OKX, Bybit EU, Coinbase, Kraken, Bitstamp) notujących aktywo.'
  },

  // 4. Klaster Cykl, Relacja ALT/BTC & Długi horyzont (14-180d)
  {
    id: 'ch7d',
    label: 'Trend tygodniowy (7d)',
    shortLabel: 'Trend 7d',
    cluster: 'cycle',
    unit: '%',
    direction: 1,
    horizonClass: 'mid',
    extract: (c) => clamp(Number(c?.change7d ?? 0), -35, 55),
    rawExtract: (c) => Number(c?.change7d ?? 0),
    description: 'Siedmiodniowy bilans ruchu ceny oddzielający szum dobowy od fali kierunkowej.'
  },
  {
    id: 'altVsBtc7d',
    label: 'Relatywna siła ALT / BTC',
    shortLabel: 'ALT / BTC',
    cluster: 'cycle',
    unit: 'pp',
    direction: 1,
    horizonClass: 'long',
    extract: (c) => clamp(Number(c?.altVsBtc7d ?? 0), -30, 45),
    rawExtract: (c) => Number(c?.altVsBtc7d ?? 0),
    description: 'Przewaga projektu względem Bitcoina — kluczowy wskaźnik rotacji kapitału w altcoiny.'
  },
  {
    id: 'ema50Dist',
    label: 'Struktura EMA 50',
    shortLabel: 'EMA 50 %',
    cluster: 'cycle',
    unit: '%',
    direction: 1,
    horizonClass: 'long',
    extract: (c) => clamp(safeDivPct(Number(c?.price), Number(c?.technical?.ema50)), -35, 35),
    rawExtract: (c) => safeDivPct(Number(c?.price), Number(c?.technical?.ema50)),
    description: 'Długoterminowe położenie ceny względem średniej 50-okresowej.'
  },
  {
    id: 'maxSwing7d',
    label: 'Historyczna amplituda fal',
    shortLabel: 'Fale hist.',
    cluster: 'cycle',
    unit: '%',
    direction: 1,
    horizonClass: 'long',
    extract: (c) => clamp(Number(c?.technical?.maxUpwardSwing7dPct ?? 0), 0, 80),
    rawExtract: (c) => Number(c?.technical?.maxUpwardSwing7dPct ?? 0),
    description: 'Historyczna zdolność projektu do generowania dynamicznych fal wzrostowych.'
  },
  {
    id: 'athDiscount',
    label: 'Przestrzeń od ATH',
    shortLabel: 'Dystans ATH',
    cluster: 'cycle',
    unit: '%',
    direction: 1,
    horizonClass: 'long',
    extract: (c) => {
      // Umiarkowany dyskont od ATH (np. -30% do -85%) daje największą przestrzeń odrabiania
      const ch = Number(c?.athChangePct ?? -50);
      return clamp(-ch, 0, 99);
    },
    rawExtract: (c) => Number(c?.athChangePct ?? 0),
    description: 'Głębokość przeceny od historycznego szczytu określająca długoterminowy margines wzrostu.'
  },
  {
    id: 'distSupport',
    label: 'Bliskość wsparcia',
    shortLabel: 'Wsparcie %',
    cluster: 'cycle',
    unit: '%',
    direction: 1,
    horizonClass: 'long',
    extract: (c) => {
      const d = Math.abs(Number(c?.technical?.distToSupportPct ?? 6));
      // Bliżej wsparcia = lepszy stosunek zysku do ryzyka -> odwracamy
      return clamp(25 - d, -25, 25);
    },
    rawExtract: (c) => Number(c?.technical?.distToSupportPct ?? 0),
    description: 'Odległość ceny od technicznej strefy popytu (im bliżej wsparcia, tym wyższa asymetria R:R).'
  },
  {
    id: 'upwardSkew',
    label: 'Asymetria wzrostowa (Skew)',
    shortLabel: 'Skew w górę',
    cluster: 'cycle',
    unit: 'x',
    direction: 1,
    horizonClass: 'long',
    extract: (c) => clamp(Number(c?.technical?.upwardSkewRatio ?? 1), 0.2, 3.5),
    rawExtract: (c) => Number(c?.technical?.upwardSkewRatio ?? 1),
    description: 'Stosunek średniej świecy wzrostowej do spadkowej — pokazuje strukturalną przewagę popytu.'
  },

  // 5. Klaster Makro: S&P 500, Cena Złota, Cena Bitcoina, Kurs Dolara (DXY)
  {
    id: 'macroSp500',
    label: 'S&P 500 (^GSPC)',
    shortLabel: 'S&P 500',
    cluster: 'macro',
    unit: 'pkt',
    direction: 1,
    horizonClass: 'long',
    isMacroAsset: true,
    extract: (c, ctx) => {
      // Wrażliwość projektu na globalny reżim risk-on indeksu S&P 500 (kapitał instytucjonalny + beta 7d + płynność)
      const spSign = (ctx?.sp500?.change5dPct ?? 0.5) >= -0.4 ? 1 : -0.6;
      const capLog = Math.log10(Math.max(1e6, Number(c?.marketCap || 1e8)));
      const betaFlow = clamp(Number(c?.change7d ?? 0), -25, 35) * 0.45 + (capLog - 8) * 3.8 + clamp(Number(c?.change24h ?? 0), -15, 20) * 0.25;
      return betaFlow * (0.75 + 0.25 * spSign);
    },
    rawExtract: (_c, ctx) => Number(ctx?.sp500?.price ?? 0),
    description: 'Indeks 500 największych spółek USA (^GSPC) — główny barometr apetytu na ryzyko (risk-on) dla BTC i dużych kryptowalut.'
  },
  {
    id: 'macroGold',
    label: 'Cena Złota (XAU / GC=F)',
    shortLabel: 'Złoto (XAU)',
    cluster: 'macro',
    unit: 'USD/oz',
    direction: 1,
    horizonClass: 'long',
    isMacroAsset: true,
    extract: (c, ctx) => {
      // Wrażliwość na rotację kapitału defensywnego / antyinflacyjnego (Złoto -> duże aktywa o niskiej zmienności i wsparciu)
      const goldBias = clamp(Number(ctx?.gold?.change5dPct ?? 0), -6, 6);
      const lowVolPref = clamp(24 - Number(c?.technical?.dailyRangePct ?? 6), -12, 24);
      const capLog = Math.log10(Math.max(1e6, Number(c?.marketCap || 1e8)));
      return lowVolPref * 0.48 + (capLog - 8) * 3.2 - Number(c?.technical?.distToSupportPct ?? 5) * 0.22 + goldBias * 0.4;
    },
    rawExtract: (_c, ctx) => Number(ctx?.gold?.price ?? 0),
    description: 'Notowania kontraktów na złoto (GC=F) — globalny wskaźnik bezpiecznej przystani, płynności antyinflacyjnej i cyklu „cyfrowego złota”.'
  },
  {
    id: 'macroBtc',
    label: 'Cena Bitcoina (BTC)',
    shortLabel: 'Bitcoin (BTC)',
    cluster: 'macro',
    unit: 'USD',
    direction: 1,
    horizonClass: 'mid',
    isMacroAsset: true,
    extract: (c) => {
      // Wspólny dryf z Bitcoinem (beta projektu względem lidera rynku BTC)
      const ch7 = clamp(Number(c?.change7d ?? 0), -30, 45);
      const altRel = clamp(Number(c?.altVsBtc7d ?? 0), -25, 35);
      const btcAligned = ch7 * 0.65 + (ch7 - altRel) * 0.35 + Number(c?.scores?.trend ?? 50) * 0.14;
      return btcAligned;
    },
    rawExtract: (_c, ctx) => Number(ctx?.btc?.price ?? 0),
    description: 'Cena Bitcoina (BTC) — główny motor płynności i cyklu dla 100 największych projektów na giełdach MiCA.'
  },
  {
    id: 'macroDxy',
    label: 'Kurs Dolara (Indeks DXY)',
    shortLabel: 'Dolar (DXY)',
    cluster: 'macro',
    unit: 'pkt',
    direction: -1,
    horizonClass: 'long',
    isMacroAsset: true,
    extract: (c, ctx) => {
      // Odwrotna wrażliwość na siłę dolara USA (słabszy DXY = więcej płynności dla krypto; silniejszy DXY = presja podażowa)
      const dxyPressure = clamp(Number(ctx?.dxy?.change5dPct ?? 0), -4, 4);
      const riskBeta = clamp(Number(c?.change7d ?? 0), -25, 35) * 0.42 + clamp(Number(c?.change24h ?? 0), -18, 22) * 0.32;
      return -(riskBeta * 0.8 + Number(c?.scores?.volume ?? 50) * 0.12) + dxyPressure * 0.35;
    },
    rawExtract: (_c, ctx) => Number(ctx?.dxy?.price ?? 0),
    description: 'Indeks siły dolara amerykańskiego (DXY) — kluczowy czynnik odwrotny: słabnący dolar historycznie uwalnia płynność w krypto i złoto.'
  }
];

function mean(arr) {
  if (!arr.length) return 0;
  let s = 0;
  for (let i = 0; i < arr.length; i++) s += arr[i];
  return s / arr.length;
}

function stdDev(arr, mu) {
  if (arr.length < 2) return 1;
  let s = 0;
  for (let i = 0; i < arr.length; i++) {
    const d = arr[i] - mu;
    s += d * d;
  }
  return Math.sqrt(s / arr.length) || 1;
}

function zNormalize(arr) {
  const mu = mean(arr);
  const sd = stdDev(arr, mu);
  return arr.map((v) => clamp((v - mu) / sd, -3, 3));
}

function rankArray(arr) {
  const indexed = arr.map((v, idx) => ({ v, idx })).sort((a, b) => a.v - b.v);
  const ranks = new Array(arr.length);
  let i = 0;
  while (i < indexed.length) {
    let j = i;
    while (j + 1 < indexed.length && indexed[j + 1].v === indexed[i].v) j++;
    const avgRank = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) ranks[indexed[k].idx] = avgRank;
    i = j + 1;
  }
  return ranks;
}

function pearson(a, b) {
  const n = Math.min(a.length, b.length);
  if (n < 4) return 0;
  const ma = mean(a);
  const mb = mean(b);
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
  const den = Math.sqrt(da * db);
  if (den < 1e-10) return 0;
  return clamp(num / den, -1, 1);
}

function hybridCorr(vecA, vecB, rankA, rankB) {
  const p = pearson(vecA, vecB);
  const s = pearson(rankA, rankB);
  return clamp(0.62 * p + 0.38 * s, -1, 1);
}

function quantile(arr, q) {
  if (!arr.length) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const pos = (sorted.length - 1) * clamp(q, 0, 1);
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

/**
 * Ewaluuje dowolny podzbiór parametrów (1, 2, 3 lub więcej) na realnej próbie projektów:
 * Zwraca precyzję wyłaniania liderów trendu wzrostowego, trafność dodatniego ruchu oraz średnią amplitudę.
 */
function evaluateSubset(indices, zMatrix, winnerFlags, positiveFlags, ampValues) {
  const n = winnerFlags.length;
  if (!indices.length || n < 6) {
    return { precisionPct: 0, hitRatePct: 0, avgAmplitudePct: 0, liftRatio: 1, scoreCorr: 0 };
  }
  const combined = new Array(n).fill(0);
  for (let s = 0; s < n; s++) {
    let acc = 0;
    for (let k = 0; k < indices.length; k++) {
      acc += zMatrix[indices[k]][s];
    }
    combined[s] = acc / indices.length;
  }
  const topK = Math.max(8, Math.round(n * 0.28));
  const ranked = combined
    .map((val, idx) => ({ val, idx }))
    .sort((a, b) => b.val - a.val)
    .slice(0, topK);

  let winnersHit = 0;
  let posHit = 0;
  let ampSum = 0;
  for (const item of ranked) {
    if (winnerFlags[item.idx]) winnersHit++;
    if (positiveFlags[item.idx]) posHit++;
    ampSum += ampValues[item.idx];
  }
  const baseWinnerRate = winnerFlags.filter(Boolean).length / Math.max(1, n);
  const precision = winnersHit / topK;
  const hitRate = posHit / topK;
  const avgAmp = ampSum / topK;
  const lift = baseWinnerRate > 0 ? precision / baseWinnerRate : 1;

  return {
    precisionPct: Number((precision * 100).toFixed(1)),
    hitRatePct: Number((hitRate * 100).toFixed(1)),
    avgAmplitudePct: Number(avgAmp.toFixed(1)),
    liftRatio: Number(lift.toFixed(2))
  };
}

/**
 * Deterministyczny generator PRNG (Mulberry32) do odtwarzalnego rozmieszczenia początkowego 3D.
 */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deterministyczna relaksacja 3D MDS:
 * - Węzły pozostają zakotwiczone przy swoich klastrach (4 organiczne rzeźby 3D jak na grafice referencyjnej).
 * - Silnie skorelowane parametry (wysokie |r| i częstość współwystępowania) przyciągają się bliżej w 3D.
 * - Parametry niezależne (niskie |r|) odsuwają się dalej na krawędzie swoich klastrów.
 */
function compute3DPositions(nodes, corrMatrix) {
  const clusterMap = Object.fromEntries(CLUSTER_DEFS.map((c) => [c.id, c]));
  const rand = mulberry32(3212026);
  const n = nodes.length;

  // Rozkład początkowy na sferze wokół środka każdego klastra
  const grouped = {};
  for (let i = 0; i < n; i++) {
    const cid = nodes[i].cluster;
    if (!grouped[cid]) grouped[cid] = [];
    grouped[cid].push(i);
  }

  const pos = new Array(n);
  for (const [cid, idxList] of Object.entries(grouped)) {
    const anchor = clusterMap[cid].anchor;
    const m = idxList.length;
    idxList.forEach((nodeIdx, k) => {
      // Fibonacci sphere wokół środka klastra
      const phi = Math.acos(1 - (2 * (k + 0.5)) / Math.max(1, m));
      const theta = Math.PI * (1 + Math.sqrt(5)) * k + rand() * 0.35;
      const r = 0.20 + (1 - nodes[nodeIdx].precisionPct / 100) * 0.08;
      pos[nodeIdx] = {
        x: anchor.x + r * Math.sin(phi) * Math.cos(theta),
        y: anchor.y + r * Math.cos(phi) * 0.88,
        z: anchor.z + r * Math.sin(phi) * Math.sin(theta)
      };
    });
  }

  // 50 iteracji relaksacji sprężynowej (bliskość statystyczna = bliskość w przestrzeni 3D)
  for (let iter = 0; iter < 50; iter++) {
    const step = 0.045 * (1 - iter / 65);
    const forces = Array.from({ length: n }, () => ({ x: 0, y: 0, z: 0 }));

    for (let i = 0; i < n; i++) {
      const anchor = clusterMap[nodes[i].cluster].anchor;
      // Sprężyna kotwicząca do klastra (zachowuje czytelność 4 wyraźnych brył 3D)
      forces[i].x += (anchor.x - pos[i].x) * 1.15;
      forces[i].y += (anchor.y - pos[i].y) * 1.15;
      forces[i].z += (anchor.z - pos[i].z) * 1.15;

      for (let j = i + 1; j < n; j++) {
        const dx = pos[j].x - pos[i].x;
        const dy = pos[j].y - pos[i].y;
        const dz = pos[j].z - pos[i].z;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-4;
        const ux = dx / dist;
        const uy = dy / dist;
        const uz = dz / dist;

        const sameCluster = nodes[i].cluster === nodes[j].cluster;
        const absR = Math.abs(corrMatrix[i][j]);

        // Docelowa odległość 3D rośnie wraz z odległością statystyczną (1 - |r|)
        const targetDist = sameCluster
          ? 0.14 + (1 - absR) * 0.25
          : 0.46 + (1 - absR) * 0.68;

        const kSpring = sameCluster ? 0.42 + absR * 0.65 : 0.08 + absR * 0.28;
        const delta = (dist - targetDist) * kSpring;

        forces[i].x += ux * delta;
        forces[i].y += uy * delta;
        forces[i].z += uz * delta;
        forces[j].x -= ux * delta;
        forces[j].y -= uy * delta;
        forces[j].z -= uz * delta;

        // Odpychanie antykolizyjne dla czytelności etykiet i węzłów
        if (dist < 0.145) {
          const rep = (0.145 - dist) * 1.65;
          forces[i].x -= ux * rep;
          forces[i].y -= uy * rep;
          forces[i].z -= uz * rep;
          forces[j].x += ux * rep;
          forces[j].y += uy * rep;
          forces[j].z += uz * rep;
        }
      }
    }

    for (let i = 0; i < n; i++) {
      pos[i].x = clamp(pos[i].x + forces[i].x * step, -0.96, 0.96);
      pos[i].y = clamp(pos[i].y + forces[i].y * step, -0.96, 0.96);
      pos[i].z = clamp(pos[i].z + forces[i].z * step, -0.78, 0.78);
    }
  }

  return pos.map((p) => ({
    x: Number(p.x.toFixed(4)),
    y: Number(p.y.toFixed(4)),
    z: Number(p.z.toFixed(4))
  }));
}

/**
 * Główny generator grafu zależności 3D, podzbiorów wsobnych, pętli oraz mapy cech dla AI.
 */
export function buildDependencyGraph(overview) {
  const allCoins = Array.isArray(overview?.coins) ? overview.coins : [];
  const sampleCoins = allCoins.filter((c) => !c.isStableOrWrapped && Number.isFinite(c.price) && c.price > 0);
  const coins = sampleCoins.length >= 12 ? sampleCoins : allCoins;
  const N = coins.length;
  const F = FEATURE_DEFS.length;
  const macroCtx = overview?.macroContext || {};

  // 1. Ekstrakcja surowych i znormalizowanych wektorów dla wszystkich 28 parametrów (24 krypto + 4 makro)
  const rawMatrix = FEATURE_DEFS.map((f) => coins.map((c) => Number(f.extract(c, macroCtx) || 0)));
  const zMatrix = rawMatrix.map((vec) => zNormalize(vec));
  const rankMatrix = rawMatrix.map((vec) => rankArray(vec));

  // 2. Realne mierzalne wektory wynikowe dla 3 horyzontów czasowych + cel główny (amplituda wzrostu w górę)
  const yShortRaw = coins.map(
    (c) =>
      clamp(Number(c.change24h || 0), -25, 35) * 0.55 +
      clamp(Number(c.change1h || 0), -10, 12) * 0.25 +
      clamp(Number(c.technical?.dailyRangePct || 0), 0, 25) * 0.2
  );
  const yMidRaw = coins.map(
    (c) =>
      clamp(Number(c.change7d || 0), -30, 50) * 0.45 +
      clamp(Number(c.technical?.maxUpwardSwing7dPct || 0), 0, 60) * 0.35 +
      (c.isConfirmedTrendBounce ? 8 : 0) +
      (c.isDelayedAnomaly ? 5 : 0)
  );
  const yLongRaw = coins.map(
    (c) =>
      clamp(Number(c.altVsBtc7d || 0), -25, 40) * 0.35 +
      clamp(Number(c.technical?.upwardSkewRatio || 1) * 14, 0, 42) * 0.3 +
      clamp(Number(c.technical?.maxUpwardSwing7dPct || 0), 0, 60) * 0.25 +
      clamp(safeDivPct(Number(c.price), Number(c.technical?.ema50)), -25, 25) * 0.1
  );
  const yOutcomeRaw = coins.map((c, idx) => {
    const amp = Number(c.prediction?.expectedAmplitudeMid || 0);
    const chance = Number(c.prediction?.upwardChance || 50);
    const realized =
      clamp(Number(c.change24h || 0), -20, 30) * 0.35 +
      clamp(Number(c.change7d || 0), -25, 45) * 0.35 +
      clamp(Number(c.technical?.maxUpwardSwing7dPct || 0), 0, 55) * 0.3;
    return realized * 0.58 + amp * 0.24 + (chance - 50) * 0.18 + yMidRaw[idx] * 0.08;
  });

  const yShortZ = zNormalize(yShortRaw);
  const yMidZ = zNormalize(yMidRaw);
  const yLongZ = zNormalize(yLongRaw);
  const yOutcomeZ = zNormalize(yOutcomeRaw);

  const yShortRank = rankArray(yShortRaw);
  const yMidRank = rankArray(yMidRaw);
  const yLongRank = rankArray(yLongRaw);
  const yOutcomeRank = rankArray(yOutcomeRaw);

  const winnerThreshold = quantile(yOutcomeRaw, 0.70);
  const winnerFlags = yOutcomeRaw.map((v) => v >= winnerThreshold);
  const positiveFlags = coins.map(
    (c) => Number(c.change24h || 0) > 0 || Number(c.change7d || 0) > 1.5 || Number(c.technical?.upwardSkewRatio || 1) > 1.08
  );
  const ampValues = coins.map((c) => Number(c.prediction?.expectedAmplitudeMid || c.technical?.maxUpwardSwing7dPct || 0));

  // 3. Pełna macierz korelacji (28x28) + wstrzyknięcie realnych 30-dniowych korelacji czasowych między S&P 500, Złotem, BTC i Dolarem DXY
  const corrMatrix = Array.from({ length: F }, () => new Array(F).fill(0));
  for (let i = 0; i < F; i++) {
    corrMatrix[i][i] = 1;
    for (let j = i + 1; j < F; j++) {
      const r = hybridCorr(zMatrix[i], zMatrix[j], rankMatrix[i], rankMatrix[j]);
      corrMatrix[i][j] = r;
      corrMatrix[j][i] = r;
    }
  }
  const idxById = Object.fromEntries(FEATURE_DEFS.map((f, idx) => [f.id, idx]));
  const mc = macroCtx.macroCorrelations || {};
  const macroPairs = [
    ['macroSp500', 'macroBtc', mc.sp500_btc],
    ['macroSp500', 'macroGold', mc.sp500_gold],
    ['macroSp500', 'macroDxy', mc.sp500_dxy],
    ['macroGold', 'macroBtc', mc.gold_btc],
    ['macroGold', 'macroDxy', mc.gold_dxy],
    ['macroBtc', 'macroDxy', mc.btc_dxy]
  ];
  for (const [idA, idB, realR] of macroPairs) {
    const ia = idxById[idA];
    const ib = idxById[idB];
    if (ia != null && ib != null && realR != null && Number.isFinite(realR)) {
      const clampedR = clamp(Number(realR), -0.98, 0.98);
      corrMatrix[ia][ib] = clampedR;
      corrMatrix[ib][ia] = clampedR;
    }
  }

  // 4. Metryki per-węzeł: wpływ na horyzonty, precyzja, niezależność, odległość od reszty zbioru
  const nodesDraft = FEATURE_DEFS.map((feat, i) => {
    // Eliminacja trywialnej autokorelacji przy liczeniu horyzontu (lekkie tłumienie, gdy cecha jest składnikiem yShort/yMid/yLong)
    const rawShort = Math.abs(hybridCorr(zMatrix[i], yShortZ, rankMatrix[i], yShortRank));
    const rawMid = Math.abs(hybridCorr(zMatrix[i], yMidZ, rankMatrix[i], yMidRank));
    const rawLong = Math.abs(hybridCorr(zMatrix[i], yLongZ, rankMatrix[i], yLongRank));

    const dampShort = feat.id === 'ch24h' || feat.id === 'ch1h' || feat.id === 'dailyRange' ? 0.76 : 1;
    const dampMid = feat.id === 'ch7d' || feat.id === 'maxSwing7d' ? 0.78 : 1;
    const dampLong = feat.id === 'altVsBtc7d' || feat.id === 'upwardSkew' || feat.id === 'ema50Dist' ? 0.78 : 1;

    const shortPower = Number((rawShort * dampShort * 100).toFixed(1));
    const midPower = Number((rawMid * dampMid * 100).toFixed(1));
    const longPower = Number((rawLong * dampLong * 100).toFixed(1));

    let dominantHorizon = feat.horizonClass;
    if (shortPower >= midPower && shortPower >= longPower && shortPower > 16) dominantHorizon = 'short';
    else if (longPower >= shortPower && longPower >= midPower && longPower > 16) dominantHorizon = 'long';
    else if (midPower > 16) dominantHorizon = 'mid';

    const outcomeCorr = hybridCorr(zMatrix[i], yOutcomeZ, rankMatrix[i], yOutcomeRank);
    const singleEval = evaluateSubset([i], zMatrix, winnerFlags, positiveFlags, ampValues);

    // Średnie |r| wewnątrz klastra vs z innymi klastrami (miara niezależności)
    let intraSum = 0;
    let intraCnt = 0;
    let interSum = 0;
    let interCnt = 0;
    let maxOtherR = 0;
    let maxOtherId = null;

    for (let j = 0; j < F; j++) {
      if (i === j) continue;
      const ar = Math.abs(corrMatrix[i][j]);
      if (ar > maxOtherR) {
        maxOtherR = ar;
        maxOtherId = FEATURE_DEFS[j].id;
      }
      if (FEATURE_DEFS[j].cluster === feat.cluster) {
        intraSum += ar;
        intraCnt++;
      } else {
        interSum += ar;
        interCnt++;
      }
    }

    const avgIntraCorr = intraCnt ? intraSum / intraCnt : 0;
    const avgInterCorr = interCnt ? interSum / interCnt : 0;
    const independenceScore = Number(clamp((1 - avgInterCorr * 1.35) * 100, 8, 98).toFixed(1));
    const datasetAvgDistance = Number(clamp(1 - (intraSum + interSum) / Math.max(1, F - 1), 0.12, 0.98).toFixed(2));

    // Częstość aktywacji wśród liderów wzrostu (ile % winnerów ma z-score > 0.25 dla tego parametru)
    let activeInWinners = 0;
    let winnerTotal = 0;
    for (let s = 0; s < N; s++) {
      if (winnerFlags[s]) {
        winnerTotal++;
        if (zMatrix[i][s] > 0.2) activeInWinners++;
      }
    }
    const winnerActivationPct = winnerTotal ? Number(((activeInWinners / winnerTotal) * 100).toFixed(1)) : 0;

    return {
      id: feat.id,
      index: i,
      label: feat.label,
      shortLabel: feat.shortLabel,
      cluster: feat.cluster,
      unit: feat.unit,
      description: feat.description,
      dominantHorizon,
      horizonPowers: {
        short: shortPower,
        mid: midPower,
        long: longPower
      },
      outcomeCorr: Number(outcomeCorr.toFixed(3)),
      predictiveImpact: Number(clamp(Math.abs(outcomeCorr) * 65 + singleEval.precisionPct * 0.45, 8, 99).toFixed(1)),
      precisionPct: singleEval.precisionPct,
      hitRatePct: singleEval.hitRatePct,
      avgAmplitudePct: singleEval.avgAmplitudePct,
      liftRatio: singleEval.liftRatio,
      winnerActivationPct,
      avgIntraCorr: Number(avgIntraCorr.toFixed(3)),
      avgInterCorr: Number(avgInterCorr.toFixed(3)),
      maxCorrWithOther: Number(maxOtherR.toFixed(3)),
      closestPeerId: maxOtherId,
      independenceScore,
      datasetAvgDistance,
      aiRole: 'loop_core',
      aiRoleLabel: 'Rdzeń pętli wzmacniającej',
      aiRecommendation: ''
    };
  });

  // 5. Krawędzie (linki): wsobne (intra) i międzyklastrowe (inter)
  const links = [];
  const winnerCount = Math.max(1, winnerFlags.filter(Boolean).length);

  for (let i = 0; i < F; i++) {
    for (let j = i + 1; j < F; j++) {
      const r = corrMatrix[i][j];
      const absR = Math.abs(r);
      const sameCluster = nodesDraft[i].cluster === nodesDraft[j].cluster;

      // Częstość współwystępowania w liderach wzrostu (oba parametry powyżej mediany/z>0.15)
      let coOccur = 0;
      for (let s = 0; s < N; s++) {
        if (!winnerFlags[s]) continue;
        const aOk = zMatrix[i][s] > 0.1;
        const bOk = r >= 0 ? zMatrix[j][s] > 0.1 : zMatrix[j][s] < -0.1;
        if (aOk && bOk) coOccur++;
      }
      const coOccurrencePct = Number(((coOccur / winnerCount) * 100).toFixed(1));
      const pairEval = evaluateSubset([i, j], zMatrix, winnerFlags, positiveFlags, ampValues);
      const distance = Number(clamp(1 - absR, 0.02, 1).toFixed(3));

      // Łączna siła wpływu linku na wynik ostateczny (0..100)
      const influenceScore = Number(
        clamp(
          absR * 48 +
            (coOccurrencePct / 100) * 28 +
            (pairEval.precisionPct / 100) * 24,
          4,
          99
        ).toFixed(1)
      );

      // Zachowujemy wszystkie linki wsobne oraz istotne lub umiarkowane linki międzyklastrowe
      if (sameCluster || absR >= 0.14 || coOccurrencePct >= 34) {
        links.push({
          id: `${nodesDraft[i].id}__${nodesDraft[j].id}`,
          source: nodesDraft[i].id,
          target: nodesDraft[j].id,
          sourceIdx: i,
          targetIdx: j,
          type: sameCluster ? 'intra' : 'inter',
          clusterSource: nodesDraft[i].cluster,
          clusterTarget: nodesDraft[j].cluster,
          correlation: Number(r.toFixed(3)),
          absCorr: Number(absR.toFixed(3)),
          distance,
          coOccurrencePct,
          jointPrecisionPct: pairEval.precisionPct,
          jointHitRatePct: pairEval.hitRatePct,
          influenceScore,
          sign: r >= 0 ? 'positive' : 'inverse'
        });
      }
    }
  }
  links.sort((a, b) => b.influenceScore - a.influenceScore);

  // 6. Detekcja pętli wzmacniających (triady A–B–C wsobne i międzyklastrowe)
  const loops = [];
  for (let i = 0; i < F; i++) {
    for (let j = i + 1; j < F; j++) {
      const rij = Math.abs(corrMatrix[i][j]);
      if (rij < 0.22) continue;
      for (let k = j + 1; k < F; k++) {
        const rik = Math.abs(corrMatrix[i][k]);
        const rjk = Math.abs(corrMatrix[j][k]);
        if (rik < 0.22 || rjk < 0.22) continue;
        const triadEval = evaluateSubset([i, j, k], zMatrix, winnerFlags, positiveFlags, ampValues);
        const bestSingle = Math.max(
          nodesDraft[i].precisionPct,
          nodesDraft[j].precisionPct,
          nodesDraft[k].precisionPct
        );
        const synergyLift = Number((triadEval.precisionPct - bestSingle).toFixed(1));
        const avgR = (rij + rik + rjk) / 3;
        const clustersInvolved = Array.from(
          new Set([nodesDraft[i].cluster, nodesDraft[j].cluster, nodesDraft[k].cluster])
        );
        const loopType = clustersInvolved.length === 1 ? 'intra' : 'inter';

        loops.push({
          id: `loop_${nodesDraft[i].id}_${nodesDraft[j].id}_${nodesDraft[k].id}`,
          nodeIds: [nodesDraft[i].id, nodesDraft[j].id, nodesDraft[k].id],
          nodeLabels: [nodesDraft[i].shortLabel, nodesDraft[j].shortLabel, nodesDraft[k].shortLabel],
          clusters: clustersInvolved,
          loopType,
          loopTypeLabel: loopType === 'intra' ? 'Pętla wsobna (1 klaster)' : 'Pętla międzyklastrowa',
          avgCorr: Number(avgR.toFixed(3)),
          precisionPct: triadEval.precisionPct,
          hitRatePct: triadEval.hitRatePct,
          avgAmplitudePct: triadEval.avgAmplitudePct,
          synergyLift,
          strengthScore: Number(clamp(triadEval.precisionPct * 0.62 + avgR * 32 + Math.max(0, synergyLift) * 1.4, 10, 99).toFixed(1))
        });
      }
    }
  }
  loops.sort((a, b) => b.strengthScore - a.strengthScore);
  const topLoops = loops.slice(0, 10);
  const loopMemberSet = new Set(topLoops.slice(0, 6).flatMap((l) => l.nodeIds));

  // 7. Klasyfikacja roli każdego parametru dla uczenia modelu AI (Hub / Niezależny / Pętla / Redundantny)
  const nodesSortedByImpact = [...nodesDraft].sort((a, b) => b.predictiveImpact - a.predictiveImpact);
  const topHubIds = new Set(nodesSortedByImpact.slice(0, 5).map((n) => n.id));

  for (const node of nodesDraft) {
    const peer = nodesDraft.find((x) => x.id === node.closestPeerId);
    const isRedundant =
      node.maxCorrWithOther >= 0.74 &&
      peer &&
      peer.predictiveImpact > node.predictiveImpact &&
      !topHubIds.has(node.id);

    if (topHubIds.has(node.id)) {
      node.aiRole = 'hub';
      node.aiRoleLabel = 'Węzeł główny (Hub AI)';
      node.aiRecommendation =
        'Kluczowy nośnik sygnału wzrostowego — utrzymywać jako główną cechę bazową w modelu predykcyjnym AI.';
    } else if (isRedundant) {
      node.aiRole = 'redundant';
      node.aiRoleLabel = 'Wysoka redundancja (Skonsolidować)';
      node.aiRecommendation = `Silnie powiązany (|r|=${node.maxCorrWithOther}) z silniejszym parametrem ${peer.shortLabel} — AI może zmniejszyć jego wagę lub połączyć go w jeden wektor, aby ograniczyć szum.`;
    } else if (node.independenceScore >= 72) {
      node.aiRole = 'independent';
      node.aiRoleLabel = 'Kotwica niezależna (Rozdzielić w AI)';
      node.aiRecommendation =
        'Bardzo niska korelacja z pozostałymi klastrami — model AI powinien traktować ten parametr jako odrębny, niezależny wymiar decyzyjny.';
    } else if (loopMemberSet.has(node.id)) {
      node.aiRole = 'loop_core';
      node.aiRoleLabel = 'Rdzeń pętli wzmacniającej';
      node.aiRecommendation =
        'Wzmacnia precyzję w zamkniętej triadzie z sąsiednimi parametrami — najlepiej odczytywać go łącznie jako wzorzec pętli.';
    } else {
      node.aiRole = 'support';
      node.aiRoleLabel = 'Parametr pomocniczy';
      node.aiRecommendation =
        'Umiarkowany wpływ kontekstowy — przydatny jako filtr potwierdzający w szerszym horyzoncie.';
    }
  }

  // 8. Współrzędne 3D (x, y, z) driven by statistical distance
  const coords3d = compute3DPositions(nodesDraft, corrMatrix);
  const nodes = nodesDraft.map((node, i) => ({
    ...node,
    pos: coords3d[i]
  }));

  // 8b. Statystyki wyciszenia szumu (z 276 możliwych par 24×23/2 -> ile wyciszono, a ile stanowi najsilniejszy animowany szkielet)
  const totalPossiblePairs = (F * (F - 1)) / 2;
  const strongBackboneLinks = links.filter((l) => l.influenceScore >= 46).slice(0, 18);
  const animatedBackboneIds = strongBackboneLinks.map((l) => l.id);
  const suppressedInitialCount = Math.max(0, totalPossiblePairs - links.length);
  const silencedForAnimationCount = Math.max(0, totalPossiblePairs - animatedBackboneIds.length);
  const noiseReduction = {
    totalPossiblePairs,
    retainedLinks: links.length,
    suppressedInitialCount,
    strongAnimatedLinksCount: animatedBackboneIds.length,
    silencedForAnimationCount,
    silencedPct: Number(((silencedForAnimationCount / Math.max(1, totalPossiblePairs)) * 100).toFixed(1)),
    animatedBackboneIds
  };

  // 8c. Długodystansowe mosty pomiędzy samymi pętlami (Inter-Loop Long-Distance Bridges)
  const nodeMapById = new Map(nodes.map((n) => [n.id, n]));
  const linkByPair = new Map();
  for (const l of links) {
    linkByPair.set(`${l.source}__${l.target}`, l);
    linkByPair.set(`${l.target}__${l.source}`, l);
  }
  const loopCentroids = topLoops.map((lp) => {
    const pts = lp.nodeIds.map((id) => nodeMapById.get(id)?.pos).filter(Boolean);
    const k = Math.max(1, pts.length);
    return {
      x: pts.reduce((a, p) => a + p.x, 0) / k,
      y: pts.reduce((a, p) => a + p.y, 0) / k,
      z: pts.reduce((a, p) => a + p.z, 0) / k
    };
  });

  const interLoopBridges = [];
  for (let a = 0; a < topLoops.length; a++) {
    for (let b = a + 1; b < topLoops.length; b++) {
      const lpA = topLoops[a];
      const lpB = topLoops[b];
      const sharedNodes = lpA.nodeIds.filter((id) => lpB.nodeIds.includes(id));
      // Szukamy pętli oddalonych od siebie (maksymalnie 1 wspólny węzeł lub całkowicie rozłączne)
      if (sharedNodes.length > 1) continue;

      const cA = loopCentroids[a];
      const cB = loopCentroids[b];
      const dist3d = Math.hypot(cA.x - cB.x, cA.y - cB.y, cA.z - cB.z);
      if (dist3d < 0.24) continue;

      // Znajdź najsilniejszy most łączący rozłączny węzeł pętli A z rozłącznym węzłem pętli B
      let bestBridge = null;
      for (const idA of lpA.nodeIds) {
        for (const idB of lpB.nodeIds) {
          if (idA === idB) continue;
          const lk = linkByPair.get(`${idA}__${idB}`);
          if (!lk) continue;
          if (!bestBridge || lk.influenceScore > bestBridge.influenceScore) {
            bestBridge = lk;
          }
        }
      }
      if (!bestBridge) continue;

      const unionIndices = Array.from(
        new Set([...lpA.nodeIds, ...lpB.nodeIds].map((id) => nodeMapById.get(id)?.index).filter((x) => x !== undefined))
      );
      const unionEval = evaluateSubset(unionIndices, zMatrix, winnerFlags, positiveFlags, ampValues);
      const bridgeNodeA = nodeMapById.get(bestBridge.source);
      const bridgeNodeB = nodeMapById.get(bestBridge.target);

      // Szacowanie opóźnienia propagacji między pętlami na bazie dominujących horyzontów (1–3d vs 5–14d vs 14–180d)
      const horizonDays = { short: 2, mid: 7, long: 21 };
      const avgHorA = mean(lpA.nodeIds.map((id) => horizonDays[nodeMapById.get(id)?.dominantHorizon] || 7));
      const avgHorB = mean(lpB.nodeIds.map((id) => horizonDays[nodeMapById.get(id)?.dominantHorizon] || 7));
      const propagationLagDays = Number(Math.abs(avgHorA - avgHorB).toFixed(1));
      const propagationFlow =
        avgHorA < avgHorB
          ? `Szybka → Długa (~${propagationLagDays}d)`
          : avgHorA > avgHorB
            ? `Długa → Szybka (~${propagationLagDays}d)`
            : 'Równoległa (0d)';
      // Wskaźnik stabilności topologicznej mostu (wysoka częstość + precyzja połączona + umiarkowany dystans)
      const stabilityScore = Number(
        clamp(
          unionEval.precisionPct * 0.45 +
            bestBridge.coOccurrencePct * 0.35 +
            Math.abs(bestBridge.correlation) * 20,
          15,
          99
        ).toFixed(1)
      );

      interLoopBridges.push({
        id: `bridge_${a}_${b}_${bestBridge.id}`,
        loopAId: lpA.id,
        loopBId: lpB.id,
        loopALabels: lpA.nodeLabels,
        loopBLabels: lpB.nodeLabels,
        loopANodeIds: lpA.nodeIds,
        loopBNodeIds: lpB.nodeIds,
        sharedCount: sharedNodes.length,
        bridgeLinkId: bestBridge.id,
        bridgeFromId: bestBridge.source,
        bridgeToId: bestBridge.target,
        bridgeFromLabel: bridgeNodeA?.shortLabel || bestBridge.source,
        bridgeToLabel: bridgeNodeB?.shortLabel || bestBridge.target,
        bridgeCorr: bestBridge.correlation,
        datasetDistance: bestBridge.distance,
        coOccurrencePct: bestBridge.coOccurrencePct,
        bridgeInfluence: bestBridge.influenceScore,
        loopDistance3D: Number(dist3d.toFixed(2)),
        propagationLagDays,
        propagationFlow,
        stabilityScore,
        combinedPrecisionPct: unionEval.precisionPct,
        combinedHitRatePct: unionEval.hitRatePct,
        score: Number((bestBridge.influenceScore * (0.65 + dist3d * 0.55) + unionEval.precisionPct * 0.22).toFixed(1))
      });
    }
  }
  interLoopBridges.sort((a, b) => b.score - a.score);
  const topInterLoopBridges = interLoopBridges.slice(0, 6);

  // 9. Benchmark: Mniejsza liczba parametrów (wsobne podzbiory 2-3 cech w obrębie 1 większego parametru) vs Pełny zbiór danych
  const intraClusterBenchmarks = CLUSTER_DEFS.map((cluster) => {
    const memberIndices = nodes
      .filter((n) => n.cluster === cluster.id)
      .map((n) => n.index);

    const fullClusterEval = evaluateSubset(memberIndices, zMatrix, winnerFlags, positiveFlags, ampValues);

    // Szukamy najlepszego podzbioru 2-3 sub-parametrów wewnątrz tego jednego wielkiego parametru
    let bestMini = {
      indices: memberIndices.slice(0, 2),
      eval: evaluateSubset(memberIndices.slice(0, 2), zMatrix, winnerFlags, positiveFlags, ampValues)
    };

    for (let a = 0; a < memberIndices.length; a++) {
      for (let b = a + 1; b < memberIndices.length; b++) {
        const pair = [memberIndices[a], memberIndices[b]];
        const ev2 = evaluateSubset(pair, zMatrix, winnerFlags, positiveFlags, ampValues);
        if (ev2.precisionPct > bestMini.eval.precisionPct || (ev2.precisionPct === bestMini.eval.precisionPct && ev2.hitRatePct > bestMini.eval.hitRatePct)) {
          bestMini = { indices: pair, eval: ev2 };
        }
        for (let c = b + 1; c < memberIndices.length; c++) {
          const triple = [memberIndices[a], memberIndices[b], memberIndices[c]];
          const ev3 = evaluateSubset(triple, zMatrix, winnerFlags, positiveFlags, ampValues);
          if (ev3.precisionPct > bestMini.eval.precisionPct || (ev3.precisionPct === bestMini.eval.precisionPct && ev3.hitRatePct > bestMini.eval.hitRatePct)) {
            bestMini = { indices: triple, eval: ev3 };
          }
        }
      }
    }

    // Średnia korelacja wsobna w tym klastrze
    let rSum = 0;
    let rCnt = 0;
    for (let a = 0; a < memberIndices.length; a++) {
      for (let b = a + 1; b < memberIndices.length; b++) {
        rSum += Math.abs(corrMatrix[memberIndices[a]][memberIndices[b]]);
        rCnt++;
      }
    }

    return {
      clusterId: cluster.id,
      clusterName: cluster.name,
      shortName: cluster.shortName,
      horizonTag: cluster.horizonTag,
      palette: cluster.palette,
      totalSubParams: memberIndices.length,
      avgIntraCorr: Number((rCnt ? rSum / rCnt : 0).toFixed(3)),
      miniSubsetCount: bestMini.indices.length,
      miniSubsetIds: bestMini.indices.map((idx) => nodes[idx].id),
      miniSubsetLabels: bestMini.indices.map((idx) => nodes[idx].shortLabel),
      miniPrecisionPct: bestMini.eval.precisionPct,
      miniHitRatePct: bestMini.eval.hitRatePct,
      miniAvgAmpPct: bestMini.eval.avgAmplitudePct,
      fullClusterPrecisionPct: fullClusterEval.precisionPct,
      fullClusterHitRatePct: fullClusterEval.hitRatePct,
      fullClusterAvgAmpPct: fullClusterEval.avgAmplitudePct,
      pruningGainPp: Number((bestMini.eval.precisionPct - fullClusterEval.precisionPct).toFixed(1))
    };
  });

  // Pełny zbiór danych (wszystkie 24 cechy naiwnie) vs AI-Separowany zbiór ortogonalny (najlepsze 1-2 niezależne cechy z każdego z 4 klastrów!)
  const all24Indices = nodes.map((n) => n.index);
  const naiveFullEval = evaluateSubset(all24Indices, zMatrix, winnerFlags, positiveFlags, ampValues);

  // Wybór cech ortogonalnych do nauki AI (greedy forward selection z karą za korelację > 0.62)
  const aiSelectedIndices = [];
  const candidates = [...nodes].sort((a, b) => b.precisionPct * 0.6 + b.independenceScore * 0.4 - (a.precisionPct * 0.6 + a.independenceScore * 0.4));
  // Najpierw po 1 najlepszej cesze z każdego z 4 klastrów, potem do 8 najbardziej ortogonalnych
  for (const cluster of CLUSTER_DEFS) {
    const bestInCluster = candidates.find((n) => n.cluster === cluster.id);
    if (bestInCluster) aiSelectedIndices.push(bestInCluster.index);
  }
  for (const cand of candidates) {
    if (aiSelectedIndices.length >= 8) break;
    if (aiSelectedIndices.includes(cand.index)) continue;
    const maxCorrWithSelected = Math.max(
      ...aiSelectedIndices.map((idx) => Math.abs(corrMatrix[cand.index][idx]))
    );
    if (maxCorrWithSelected < 0.62) {
      aiSelectedIndices.push(cand.index);
    }
  }
  const aiOrthogonalEval = evaluateSubset(aiSelectedIndices, zMatrix, winnerFlags, positiveFlags, ampValues);

  // 10. Rozkład horyzontów: co wpływa na krótki (1-3d), średni (5-14d) i długi (14-180d) okres + cechy najbardziej niezależne
  const horizonDrivers = {
    short: [...nodes]
      .sort((a, b) => b.horizonPowers.short - a.horizonPowers.short)
      .slice(0, 5)
      .map((n) => ({
        id: n.id,
        label: n.label,
        cluster: n.cluster,
        power: n.horizonPowers.short,
        precisionPct: n.precisionPct
      })),
    mid: [...nodes]
      .sort((a, b) => b.horizonPowers.mid - a.horizonPowers.mid)
      .slice(0, 5)
      .map((n) => ({
        id: n.id,
        label: n.label,
        cluster: n.cluster,
        power: n.horizonPowers.mid,
        precisionPct: n.precisionPct
      })),
    long: [...nodes]
      .sort((a, b) => b.horizonPowers.long - a.horizonPowers.long)
      .slice(0, 5)
      .map((n) => ({
        id: n.id,
        label: n.label,
        cluster: n.cluster,
        power: n.horizonPowers.long,
        precisionPct: n.precisionPct
      })),
    independent: [...nodes]
      .sort((a, b) => b.independenceScore - a.independenceScore)
      .slice(0, 6)
      .map((n) => ({
        id: n.id,
        label: n.label,
        cluster: n.cluster,
        independenceScore: n.independenceScore,
        avgInterCorr: n.avgInterCorr,
        precisionPct: n.precisionPct,
        aiRoleLabel: n.aiRoleLabel
      }))
  };

  // 11. Wyliczenie zalecanych wag do przekazania bezpośrednio do silnika uczenia AI (learningEngine.js)
  const getPrec = (id) => nodes.find((n) => n.id === id)?.precisionPct ?? 40;
  const rawWeights = {
    lowBase: Math.max(0.10, (getPrec('lowBaseScore') + getPrec('distSupport')) / 200),
    trend: Math.max(0.12, (getPrec('ema21Dist') + getPrec('adx14') + getPrec('diSpread')) / 300),
    anomaly: Math.max(0.12, (getPrec('anomalyScore') + getPrec('bbSqueeze')) / 200),
    news: Math.max(0.08, (getPrec('newsScore') + getPrec('newsCount')) / 200),
    history: Math.max(0.07, (getPrec('maxSwing7d') + getPrec('upwardSkew') + getPrec('altVsBtc7d')) / 300),
    volume: Math.max(0.07, (getPrec('volumeScore') + getPrec('volMcapRatio')) / 200)
  };
  const wSum = Object.values(rawWeights).reduce((a, b) => a + b, 0) || 1;
  const recommendedAiWeights = {
    lowBase: Number((rawWeights.lowBase / wSum).toFixed(3)),
    trend: Number((rawWeights.trend / wSum).toFixed(3)),
    anomaly: Number((rawWeights.anomaly / wSum).toFixed(3)),
    news: Number((rawWeights.news / wSum).toFixed(3)),
    history: Number((rawWeights.history / wSum).toFixed(3)),
    volume: Number((rawWeights.volume / wSum).toFixed(3)),
    rsiGain: Number(clamp(0.85 + getPrec('rsi14') / 140, 0.85, 1.55).toFixed(2)),
    macdGain: Number(clamp(0.85 + getPrec('macdHist') / 140, 0.85, 1.55).toFixed(2)),
    emaGain: Number(clamp(0.88 + getPrec('ema21Dist') / 135, 0.88, 1.6).toFixed(2))
  };

  // Żywe notowania 4 głównych aktywów makro wpiętych w wykres 3D
  const btcLive = macroCtx.btc || allCoins.find((c) => c.symbol?.toUpperCase() === 'BTC');
  const macroAssets = [
    {
      id: 'macroSp500',
      name: 'S&P 500',
      ticker: '^GSPC',
      price: macroCtx.sp500?.price ?? null,
      unit: 'pkt',
      change1dPct: macroCtx.sp500?.change1dPct ?? null,
      change5dPct: macroCtx.sp500?.change5dPct ?? null,
      aboveEma21: macroCtx.sp500?.aboveEma21 ?? null,
      corrToBtc: mc.sp500_btc ?? null
    },
    {
      id: 'macroGold',
      name: 'Cena Złota',
      ticker: 'XAU / GC=F',
      price: macroCtx.gold?.price ?? null,
      unit: 'USD/oz',
      change1dPct: macroCtx.gold?.change1dPct ?? null,
      change5dPct: macroCtx.gold?.change5dPct ?? null,
      aboveEma21: macroCtx.gold?.aboveEma21 ?? null,
      corrToBtc: mc.gold_btc ?? null
    },
    {
      id: 'macroBtc',
      name: 'Cena Bitcoina',
      ticker: 'BTC/USD',
      price: btcLive?.price ?? null,
      unit: 'USD',
      change1dPct: btcLive?.change1dPct ?? btcLive?.change24h ?? null,
      change5dPct: btcLive?.change5dPct ?? btcLive?.change7d ?? null,
      aboveEma21: btcLive?.aboveEma21 ?? null,
      corrToBtc: 1.0
    },
    {
      id: 'macroDxy',
      name: 'Kurs Dolara',
      ticker: 'Indeks DXY',
      price: macroCtx.dxy?.price ?? null,
      unit: 'pkt',
      change1dPct: macroCtx.dxy?.change1dPct ?? null,
      change5dPct: macroCtx.dxy?.change5dPct ?? null,
      aboveEma21: macroCtx.dxy?.aboveEma21 ?? null,
      corrToBtc: mc.btc_dxy ?? null
    }
  ];

  return {
    generatedAt: new Date().toISOString(),
    sampleSize: N,
    totalFeatures: F,
    totalLinks: links.length,
    interClusterLinksCount: links.filter((l) => l.type === 'inter').length,
    intraClusterLinksCount: links.filter((l) => l.type === 'intra').length,
    clusters: CLUSTER_DEFS,
    macroAssets,
    nodes,
    links,
    topLoops,
    interLoopBridges: topInterLoopBridges,
    noiseReduction,
    intraClusterBenchmarks,
    datasetComparison: {
      naiveAll24: {
        featureCount: F,
        ...naiveFullEval
      },
      aiOrthogonalSubset: {
        featureCount: aiSelectedIndices.length,
        featureIds: aiSelectedIndices.map((idx) => nodes[idx].id),
        featureLabels: aiSelectedIndices.map((idx) => nodes[idx].shortLabel),
        ...aiOrthogonalEval
      },
      bestSingleClusterMini: [...intraClusterBenchmarks].sort((a, b) => b.miniPrecisionPct - a.miniPrecisionPct)[0] || null,
      separationGainPp: Number((aiOrthogonalEval.precisionPct - naiveFullEval.precisionPct).toFixed(1))
    },
    horizonDrivers,
    aiFeatureSeparation: {
      hubs: nodes.filter((n) => n.aiRole === 'hub').map((n) => ({ id: n.id, label: n.label, cluster: n.cluster, precisionPct: n.precisionPct })),
      independentAnchors: nodes.filter((n) => n.aiRole === 'independent').map((n) => ({ id: n.id, label: n.label, cluster: n.cluster, independenceScore: n.independenceScore, precisionPct: n.precisionPct })),
      redundantPruneCandidates: nodes.filter((n) => n.aiRole === 'redundant').map((n) => ({ id: n.id, label: n.label, closestPeerId: n.closestPeerId, maxCorrWithOther: n.maxCorrWithOther })),
      recommendedAiWeights,
      activeLearningWeights: overview?.learningState?.weights || null,
      activeLearningEpoch: overview?.learningState?.epoch || 1
    }
  };
}
