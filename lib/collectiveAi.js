import fs from 'fs';
import path from 'path';
import { buildMarketOverview } from './analyzer';
import { getChannelForCollective, runSharedAiPrompt, YOUTUBE_CHANNELS } from './channel321';

const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minut
let memCache = { ts: 0, payload: null };

const ALL_CHANNEL_KEYS = ['c321', 'ec', 'itc', 'coinbureau', 'altcoindaily', 'phil', 'glassnode'];

function getCachePath() {
  const localDir = path.join(process.cwd(), '.data');
  try {
    if (!fs.existsSync(localDir)) fs.mkdirSync(localDir, { recursive: true });
    return path.join(localDir, 'collective-ai-cache-v2.json');
  } catch {
    return '/tmp/collective-ai-cache-v2.json';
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
 * Łączy na żywo:
 *  1) Top 100 projektów + 5 giełd MiCA + silnik 14d→5d (trafność, dywergencje, anomalie),
 *  2) Kontekst makro (S&P 500, DXY, WTI/CPI, BTC.D, Fear & Greed),
 *  3) 7 kluczowych kanałów YouTube: 321 Crypto, Encyklopedia Kryptowalut, Into The Cryptoverse (Benjamin Cowen),
 *     Coin Bureau, Altcoin Daily, Phil Konieczny oraz Glassnode (On-Chain).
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

  const [overview, ...channelResults] = await Promise.all([
    buildMarketOverview(false),
    ...ALL_CHANNEL_KEYS.map((key) => getChannelForCollective(key, force ? 16000 : 10000).catch(() => null))
  ]);

  const channelMap = {};
  ALL_CHANNEL_KEYS.forEach((k, idx) => {
    channelMap[k] = channelResults[idx] || null;
  });

  const activeChannels = ALL_CHANNEL_KEYS.map((k) => ({
    key: k,
    meta: YOUTUBE_CHANNELS[k],
    data: channelMap[k]
  })).filter((c) => c.data?.overviewSummary);

  const top5 = (overview?.topOpportunities || []).slice(0, 5);
  const pulse = overview?.marketPulse || {};
  const macro = overview?.macroContext || {};
  const acc = overview?.accuracyReport || {};

  // Wspólne tematy/aktywa pojawiające się w wielu kanałach (2+ kanały z 7)
  const topicAgg = new Map();
  activeChannels.forEach(({ data }) => {
    (data.overviewSummary?.topicRanking || []).forEach((t) => {
      const cur = topicAgg.get(t.key) || {
        key: t.key,
        label: t.label,
        coinId: t.coinId,
        channelsCount: 0,
        totalMentions: 0
      };
      cur.channelsCount += 1;
      cur.totalMentions += t.count || 0;
      if (!cur.coinId && t.coinId) cur.coinId = t.coinId;
      topicAgg.set(t.key, cur);
    });
  });

  const sharedTopics = Array.from(topicAgg.values())
    .filter((t) => t.channelsCount >= Math.min(2, activeChannels.length))
    .sort((a, b) => b.channelsCount * 20 + b.totalMentions - (a.channelsCount * 20 + a.totalMentions))
    .slice(0, 7);

  let totalVideos = 0;
  let totalCautious = 0;
  let totalBullish = 0;
  let totalNeutral = 0;

  const channelBreakdown = ALL_CHANNEL_KEYS.map((k) => {
    const meta = YOUTUBE_CHANNELS[k];
    const sum = channelMap[k]?.overviewSummary;
    const count = channelMap[k]?.videos?.length || 0;
    const cautious = sum?.sentimentCounts?.cautious || 0;
    const bullish = sum?.sentimentCounts?.bullish || 0;
    const neutral = sum?.sentimentCounts?.neutral || 0;
    totalVideos += count;
    totalCautious += cautious;
    totalBullish += bullish;
    totalNeutral += neutral;
    return {
      key: k,
      tabKey: meta.tabKey,
      name: meta.name,
      shortName: meta.shortName,
      videosCount: count,
      bullish,
      cautious,
      neutral
    };
  });

  const macroScore = macro?.regime?.score ?? 50;
  const avgRsi = pulse?.avgRsi ?? 50;
  const strongSignals = pulse?.strongSignalsCount ?? 0;
  const cautiousShare = totalVideos > 0 ? totalCautious / totalVideos : 0;

  let verdictKey = 'selective';
  let verdictLabel = 'Selektywna akumulacja i czujność makro';
  let verdictBadge = 'amber';
  if (macroScore >= 60 && strongSignals >= 18 && totalBullish >= totalCautious) {
    verdictKey = 'bullish';
    verdictLabel = 'Sprzyjające okno na selektywne wybicia w górę';
    verdictBadge = 'up';
  } else if (macroScore <= 42 || cautiousShare >= 0.52) {
    verdictKey = 'defensive';
    verdictLabel = 'Tryb obronny — wysokie ryzyko makro i zmienności';
    verdictBadge = 'down';
  }

  const channelsPromptBlock = activeChannels
    .map(
      ({ meta, data }, idx) =>
        `${idx + 3}. KANAŁ ${meta.name.toUpperCase()} (${data.videos.length} filmów): ${
          data.overviewSummary.aiExecutiveSummary?.slice(0, 220) || 'brak danych'
        }`
    )
    .join('\n');

  const prompt = `Jesteś zbiorczym silnikiem AI całej aplikacji KryptoRadar PL (Top 100 na 5 giełdach MiCA + makro + ${activeChannels.length} czołowych kanałów YouTube: ${activeChannels
    .map((c) => c.meta.shortName)
    .join(', ')}).
Napisz ZWIĘZŁY, KONKRETNY raport zbiorczy po polsku w jednym płynnym akapicie (dokładnie 4 kompletne zdania, ZWYKŁY TEKST bez gwiazdek ** i bez wypunktowań), syntetyzujący poniższe źródła danych na żywo:

1. RYNEK TOP 100 (5 giełd MiCA): silne sygnały ${strongSignals}, średnie RSI ${avgRsi}, MACD+ ${pulse.macdBullishCount || 0}/${pulse.tradableCount || 0}, Top 5 kandydatów: ${top5
    .map((c) => `${c.symbol} (${c.scores.composite} pkt, amp +${c.prediction.expectedAmplitudeMax}%, RSI ${c.technical.rsi14})`)
    .join(', ')}. Trafność modelu 7d: ${acc.weeklyAccuracyPct ?? 0}% (próg 80%).
2. MAKRO: reżim ${macro?.regime?.label || 'neutralny'} (${macroScore}/100), S&P 500 ${macro?.sp500?.price || '—'} (korelacja 30d z BTC: ${macro?.sp500VsBtc?.corr30d ?? '—'}), DXY ${macro?.dxy?.price || '—'}, BTC.D ${macro?.cryptoGlobal?.btcDominance || '—'}%, Fear & Greed ${macro?.fearGreed?.value || '—'}/100.
${channelsPromptBlock}

Zbiorcza synteza AI dla użytkownika aplikacji (4 pełne zdania po polsku, zwykły tekst):`;

  const aiRes = await runSharedAiPrompt(prompt, 520);

  const fallbackSummary = `Zbiorcza analiza całej aplikacji (Top 100 na 5 giełdach MiCA, makro S&P 500/DXY oraz ${totalVideos} filmów z ${activeChannels.length} czołowych kanałów YouTube, w tym 321 Crypto, EC, Into The Cryptoverse, Coin Bureau, Altcoin Daily, Phil Konieczny i Glassnode) wskazuje na fazę „${verdictLabel}”. Rynek wykazuje średnie RSI ${avgRsi} pkt i ${strongSignals} projektów z podwyższonym potencjałem (liderzy: ${top5
    .slice(0, 3)
    .map((c) => c.symbol)
    .join(', ')}), podczas gdy konsensus twórców pokazuje ${totalCautious} materiałów ostrzegawczych wobec ${totalBullish} pro-wzrostowych i ${totalNeutral} analitycznych. Wspólne motywy obejmują ${sharedTopics
    .slice(0, 4)
    .map((t) => t.label)
    .join(', ')}, łącząc analizę cykli i dominacji BTC.D z danymi on-chain ETF oraz dyscypliną wsparć 4H/EMA 21. Bramka jakości prognoz wymaga utrzymania trafności ≥ 80% przez 3 kolejne dni przed automatyczną wysyłką raportów Top 8.`;

  const keyInsights = [
    `Rynek Top 100 (MiCA): ${strongSignals} projektów z silnym potencjałem · liderzy amplitudy: ${top5
      .slice(0, 3)
      .map((c) => `${c.symbol} (+${c.prediction.expectedAmplitudeMax}%)`)
      .join(', ')}.`,
    `Makro 3D: ${macro?.regime?.label || 'Neutralny'} (${macroScore}/100) · BTC.D ${macro?.cryptoGlobal?.btcDominance ?? '—'}% · Fear & Greed ${macro?.fearGreed?.value ?? '—'}/100.`,
    `Konsensus ${totalVideos} filmów (${activeChannels.length} kanałów YT): ${totalCautious} ostrzegawczych, ${totalBullish} pro-wzrostowych, ${totalNeutral} analitycznych — wspólne wątki: ${sharedTopics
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
    modelLabel: aiRes?.modelUsed || 'Silnik hybrydowy KryptoRadar (Ollama / Gemini / Groq / OpenRouter)',
    provider: aiRes?.provider || 'hybrid',
    vercelReadyNote: process.env.GEMINI_API_KEY
      ? 'Aktywny klucz GEMINI_API_KEY — build produkcyjny Vercel używa Google Gemini 2.5 Flash.'
      : process.env.GROQ_API_KEY
      ? 'Aktywny klucz GROQ_API_KEY — build produkcyjny używa Groq Free Cloud.'
      : process.env.OPENROUTER_API_KEY
      ? 'Aktywny klucz OPENROUTER_API_KEY — build produkcyjny używa OpenRouter Free.'
      : 'Lokalnie działa Ollama llama3.1:8b; na Vercel dodaj GEMINI_API_KEY, GROQ_API_KEY lub OPENROUTER_API_KEY (darmowe tiery).',
    sourcesCount: {
      top100Coins: overview?.totalProjectsAnalyzed || 100,
      micaExchanges: 5,
      channelsCount: activeChannels.length,
      totalVideos,
      videos321: channelMap.c321?.videos?.length || 0,
      videosEc: channelMap.ec?.videos?.length || 0
    },
    channelBreakdown,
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
