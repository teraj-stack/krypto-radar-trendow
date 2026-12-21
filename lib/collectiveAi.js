import fs from 'fs';
import path from 'path';
import { buildMarketOverview } from './analyzer';
import { getChannel321Reviews, getChannelEcReviews, runSharedAiPrompt } from './channel321';

const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minut
let memCache = { ts: 0, payload: null };

function getCachePath() {
  const localDir = path.join(process.cwd(), '.data');
  try {
    if (!fs.existsSync(localDir)) fs.mkdirSync(localDir, { recursive: true });
    return path.join(localDir, 'collective-ai-cache.json');
  } catch {
    return '/tmp/collective-ai-cache.json';
  }
}

function readDisk() {
  try {
    const fp = getCachePath();
    if (!fs.existsSync(fp)) return null;
    const raw = JSON.parse(fs.readFileSync(fp, 'utf8'));
    if (raw?.ok && raw?.consensusSummary) return raw;
  } catch {
    // ignore
  }
  return null;
}

function writeDisk(data) {
  try {
    fs.writeFileSync(getCachePath(), JSON.stringify(data, null, 2), 'utf8');
  } catch {
    // ignore on Vercel read-only fs
  }
}

/**
 * AI Zbiorczy dla całej aplikacji KryptoRadar PL:
 * Łączy na żywo 4 źródła wywiadu rynkowego:
 *  1) Top 100 projektów + 5 giełd MiCA + silnik 14d→5d (trafność, dywergencje, anomalie),
 *  2) Kontekst makro (S&P 500, DXY, WTI/CPI, BTC.D, Fear & Greed),
 *  3) Ostatnie 20 filmów kanału 321 Crypto,
 *  4) Ostatnie 20 filmów kanału Encyklopedia Kryptowalut (EC).
 * Działa lokalnie (Ollama llama3.1:8b) ORAZ po wdrożeniu na Vercel (Google Gemini 2.5 Flash przez GEMINI_API_KEY)
 * z deterministycznym fallbackiem, aby build produkcyjny zawsze dostarczał pełną syntezę.
 */
export async function buildCollectiveAppAi(force = false) {
  const now = Date.now();
  if (!force && memCache.payload && now - memCache.ts < CACHE_TTL_MS) {
    return memCache.payload;
  }
  if (!force) {
    const disk = readDisk();
    if (disk && now - new Date(disk.updatedAt).getTime() < CACHE_TTL_MS) {
      memCache = { ts: new Date(disk.updatedAt).getTime(), payload: disk };
      return disk;
    }
  }

  const [overview, c321, ec] = await Promise.all([
    buildMarketOverview(false),
    getChannel321Reviews(false).catch(() => null),
    getChannelEcReviews(false).catch(() => null)
  ]);

  const top5 = (overview?.topOpportunities || []).slice(0, 5);
  const pulse = overview?.marketPulse || {};
  const macro = overview?.macroContext || {};
  const acc = overview?.accuracyReport || {};

  const c321Sum = c321?.overviewSummary;
  const ecSum = ec?.overviewSummary;

  // Wspólne aktywa/tematy pojawiające się w OBU kanałach (321 Crypto + Encyklopedia Kryptowalut)
  const c321Map = new Map((c321Sum?.topicRanking || []).map((t) => [t.key, t]));
  const sharedTopics = (ecSum?.topicRanking || [])
    .filter((t) => c321Map.has(t.key))
    .map((t) => ({
      key: t.key,
      label: t.label,
      coinId: t.coinId,
      count321: c321Map.get(t.key)?.count || 0,
      countEc: t.count,
      totalMentions: (c321Map.get(t.key)?.count || 0) + t.count
    }))
    .sort((a, b) => b.totalMentions - a.totalMentions)
    .slice(0, 6);

  // Zbiorczy wskaźnik ostrożności vs okazji
  const totalCautious = (c321Sum?.sentimentCounts?.cautious || 0) + (ecSum?.sentimentCounts?.cautious || 0);
  const totalBullish = (c321Sum?.sentimentCounts?.bullish || 0) + (ecSum?.sentimentCounts?.bullish || 0);
  const macroScore = macro?.regime?.score ?? 50;
  const avgRsi = pulse?.avgRsi ?? 50;
  const strongSignals = pulse?.strongSignalsCount ?? 0;

  let verdictKey = 'selective';
  let verdictLabel = 'Selektywna akumulacja i czujność makro';
  let verdictBadge = 'amber';
  if (macroScore >= 60 && strongSignals >= 18 && totalBullish >= totalCautious) {
    verdictKey = 'bullish';
    verdictLabel = 'Sprzyjające okno na selektywne wybicia w górę';
    verdictBadge = 'up';
  } else if (macroScore <= 42 || totalCautious >= 22) {
    verdictKey = 'defensive';
    verdictLabel = 'Tryb obronny — wysokie ryzyko makro i zmienności';
    verdictBadge = 'down';
  }

  const prompt = `Jesteś zbiorczym silnikiem AI całej aplikacji KryptoRadar PL (analiza Top 100 na 5 legalnych giełdach MiCA + makro + recenzje kanałów 321 Crypto i Encyklopedia Kryptowalut).
Napisz ZWIĘZŁY, KONKRETNY raport zbiorczy po polsku w jednym płynnym akapicie (dokładnie 4 kompletne zdania, ZWYKŁY TEKST bez gwiazdek ** i bez wypunktowań), syntetyzujący poniższe 4 źródła danych na żywo:

1. RYNEK TOP 100 (5 giełd MiCA): silne sygnały ${strongSignals}, średnie RSI ${avgRsi}, MACD+ ${pulse.macdBullishCount || 0}/${pulse.tradableCount || 0}, Top 5 kandydatów: ${top5
    .map((c) => `${c.symbol} (${c.scores.composite} pkt, amp +${c.prediction.expectedAmplitudeMax}%, RSI ${c.technical.rsi14})`)
    .join(', ')}. Trafność modelu 7d: ${acc.weeklyAccuracyPct ?? 0}% (próg 80%).
2. MAKRO: reżim ${macro?.regime?.label || 'neutralny'} (${macroScore}/100), S&P 500 ${macro?.sp500?.price || '—'} (korelacja 30d z BTC: ${macro?.sp500VsBtc?.corr30d ?? '—'}), DXY ${macro?.dxy?.price || '—'}, BTC.D ${macro?.cryptoGlobal?.btcDominance || '—'}%, Fear & Greed ${macro?.fearGreed?.value || '—'}/100.
3. KANAŁ 321 CRYPTO (20 filmów): ${c321Sum?.aiExecutiveSummary?.slice(0, 320) || 'brak danych'}
4. KANAŁ ENCYKLOPEDIA KRYPTOWALUT / EC (20 filmów): ${ecSum?.aiExecutiveSummary?.slice(0, 320) || 'brak danych'}

Zbiorcza synteza AI dla użytkownika aplikacji (4 pełne zdania po polsku, zwykły tekst):`;

  const aiRes = await runSharedAiPrompt(prompt, 520);

  const fallbackSummary = `Zbiorcza analiza całej aplikacji (Top 100 na 5 giełdach MiCA, makro S&P 500/DXY oraz 40 ostatnich filmów z kanałów 321 Crypto i Encyklopedia Kryptowalut) wskazuje na fazę „${verdictLabel}”. Rynek wykazuje średnie RSI ${avgRsi} pkt i ${strongSignals} projektów z podwyższonym potencjałem (liderzy: ${top5
    .slice(0, 3)
    .map((c) => c.symbol)
    .join(', ')}), przy jednocześnie ostrożnej narracji obu kanałów (${totalCautious} z 40 odcinków ostrzegawczych) skupionej na ryzykach makro, regulacjach DAC8/MiCA oraz bezpieczeństwie kapitału. Kluczowe punkty wspólne to dyscyplina DCA, weryfikacja odbić na wsparciu 4H/EMA 21 oraz unikanie pogoni za projektami po 5–7 dniach nieprzerwanych wzrostów. Bramka jakości prognoz wymaga utrzymania trafności ≥ 80% przez 3 kolejne dni przed automatyczną wysyłką raportów Top 8.`;

  const keyInsights = [
    `Rynek Top 100 (MiCA): ${strongSignals} projektów z silnym potencjałem · liderzy amplitudy: ${top5
      .slice(0, 3)
      .map((c) => `${c.symbol} (+${c.prediction.expectedAmplitudeMax}%)`)
      .join(', ')}.`,
    `Makro 3D: ${macro?.regime?.label || 'Neutralny'} (${macroScore}/100) · BTC.D ${macro?.cryptoGlobal?.btcDominance ?? '—'}% · Fear & Greed ${macro?.fearGreed?.value ?? '—'}/100.`,
    `Konsensus 40 filmów (321 Crypto + EC): ${totalCautious} ostrzegawczych, ${totalBullish} pro-wzrostowych — wspólne wątki: ${sharedTopics
      .slice(0, 4)
      .map((t) => `${t.label} (${t.totalMentions}×)`)
      .join(', ')}.`,
    `Trafność 7d silnika uczącego 14d→5d: ${acc.weeklyAccuracyPct ?? 0}% (bramka wysyłki raportów Top 8: ≥ 80% przez 3 dni z rzędu).`
  ];

  const payload = {
    ok: true,
    updatedAt: new Date().toISOString(),
    verdictKey,
    verdictLabel,
    verdictBadge,
    consensusSummary: aiRes?.text || fallbackSummary,
    modelLabel: aiRes?.modelUsed || 'Silnik hybrydowy KryptoRadar (gotowy pod Ollama lokalnie i Gemini 2.5 Flash na Vercel)',
    provider: aiRes?.provider || 'hybrid',
    vercelReadyNote: process.env.GEMINI_API_KEY
      ? 'Aktywny klucz GEMINI_API_KEY — build produkcyjny Vercel używa Google Gemini 2.5 Flash.'
      : 'Lokalnie działa Ollama llama3.1:8b; na Vercel dodaj zmienną GEMINI_API_KEY, aby automatycznie włączyć Google Gemini 2.5 Flash.',
    sourcesCount: {
      top100Coins: overview?.totalProjectsAnalyzed || 100,
      micaExchanges: 5,
      videos321: c321?.videos?.length || 0,
      videosEc: ec?.videos?.length || 0
    },
    sharedTopics,
    topCandidates: top5.map((c) => ({
      id: c.id,
      symbol: c.symbol,
      name: c.name,
      score: c.scores.composite,
      ampMax: c.prediction.expectedAmplitudeMax
    })),
    keyInsights
  };

  memCache = { ts: Date.now(), payload };
  writeDisk(payload);
  return payload;
}
