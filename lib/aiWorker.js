import fs from 'fs';
import path from 'path';
import { buildMarketOverview, fetchTop100Raw } from './analyzer';
import { getExchangeMarketsMap } from './exchanges';
import { fetchLiveCryptoNews, mapNewsToCoins } from './news';
import { loadSnapshots, evaluateSnapshots, saveSnapshotRecord, buildSnapshotFromOverview } from './snapshotStore';
import { runAdaptiveLearningCycle, loadLearningState } from './learningEngine';
import { buildDailyEmailContent, dispatchDailyEmailReport, loadEmailOutbox } from './mailer';

const DATA_DIR = path.join(process.cwd(), '.data');
const CONFIG_FILE = path.join(DATA_DIR, 'ai-agent-config.json');
const KV_CONFIG_KEY = 'kryptoradar:ai-config:v1';

const DEFAULT_OLLAMA_URL = process.env.OLLAMA_URL || 'http://127.0.0.1:11434';
const DEFAULT_GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const DEFAULT_GROQ_MODEL = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';
const DEFAULT_OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || 'meta-llama/llama-3.3-70b-instruct:free';

export const RECOMMENDED_MODELS_2026 = [
  {
    id: 'llama3.1:8b',
    provider: 'Ollama (lokalny — JUŻ NA DYSKU)',
    size: '4,9 GB (Q4_K_M · 131k kontekstu)',
    why: 'Zainstalowany lokalnie. Szybki, prywatny, obsługuje narzędzia i raporty bez opłat API.',
    installCmd: 'ollama pull llama3.1:8b'
  },
  {
    id: 'qwen3:8b',
    provider: 'Ollama (lokalny — rekomendowany upgrade)',
    size: '~5,2 GB (16 GB RAM idealnie)',
    why: 'Najnowsza generacja Qwen3: znacznie lepsze rozumowanie liczbowe, obsługa języka polskiego i strukturyzowanych danych giełdowych.',
    installCmd: 'ollama pull qwen3:8b'
  },
  {
    id: 'gemma4',
    provider: 'Ollama (lokalny — rodzina Google)',
    size: '~8–10 GB (16 GB RAM)',
    why: 'Otwarty model Google Gemma 4 do lokalnej pracy — świetne podsumowania wiadomości i szybka inferencja.',
    installCmd: 'ollama pull gemma4'
  },
  {
    id: DEFAULT_GEMINI_MODEL,
    provider: 'Google Gemini API (darmowy tier w chmurze)',
    size: 'Chmura · 0 GB RAM',
    why: 'Darmowy klucz z Google AI Studio (aistudio.google.com/apikey) bez karty — idealny dla użytkowników klonujących repo lub na Vercel.',
    installCmd: 'Ustaw GEMINI_API_KEY w .env.local lub Vercel Environment Variables'
  },
  {
    id: DEFAULT_GROQ_MODEL,
    provider: 'Groq Cloud API (darmowy tier · ultraszybki)',
    size: 'Chmura · 0 GB RAM',
    why: 'Darmowy klucz z console.groq.com — błyskawiczna inferencja Llama 3.3 70B w chmurze bez obciążania urządzenia.',
    installCmd: 'Ustaw GROQ_API_KEY w .env.local lub Vercel Environment Variables'
  },
  {
    id: DEFAULT_OPENROUTER_MODEL,
    provider: 'OpenRouter Free (:free modele w chmurze)',
    size: 'Chmura · 0 GB RAM',
    why: 'Darmowy klucz z openrouter.ai obsługujący modele z sufiksem :free (Llama 3.3 / Qwen / DeepSeek) bez karty płatniczej.',
    installCmd: 'Ustaw OPENROUTER_API_KEY w .env.local lub Vercel Environment Variables'
  }
];

let memoryConfig = null;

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

function defaultConfig() {
  return {
    userEmail: process.env.REPORT_RECIPIENT_EMAIL || '',
    userName: 'Inwestor KryptoRadar',
    preferredProvider: process.env.GEMINI_API_KEY && process.env.VERCEL ? 'gemini' : 'ollama',
    selectedModel: process.env.OLLAMA_MODEL || 'llama3.1:8b',
    autoDailyEmail: true,
    dailyReportHour: '08:00',
    lastCycleAt: null,
    lastBriefing: null,
    lastModelUsed: null,
    lastEmailDateIso: null
  };
}

export async function loadAiConfig() {
  if (hasRemoteKv()) {
    try {
      const data = await kvRequest(`/get/${encodeURIComponent(KV_CONFIG_KEY)}`);
      if (data?.result) {
        const parsed = typeof data.result === 'string' ? JSON.parse(data.result) : data.result;
        memoryConfig = { ...defaultConfig(), ...parsed };
        return memoryConfig;
      }
    } catch {
      // fallback
    }
  }
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
      memoryConfig = { ...defaultConfig(), ...parsed };
      return memoryConfig;
    }
  } catch {
    // ignore
  }
  if (!memoryConfig) memoryConfig = defaultConfig();
  return memoryConfig;
}

export async function saveAiConfig(patch) {
  const cur = await loadAiConfig();
  const next = { ...cur, ...patch };
  memoryConfig = next;
  if (hasRemoteKv()) {
    try {
      await kvRequest(`/set/${encodeURIComponent(KV_CONFIG_KEY)}`, next);
      return next;
    } catch {
      return next;
    }
  }
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(next, null, 2), { mode: 0o600 });
  } catch {
    // ignore read-only FS
  }
  return next;
}

/**
 * Sprawdza lokalny serwer Ollama (http://127.0.0.1:11434) i zwraca listę modeli zainstalowanych na dysku.
 */
export async function detectLocalAiRuntime() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch(`${DEFAULT_OLLAMA_URL.replace(/\/$/, '')}/api/tags`, {
      cache: 'no-store',
      signal: controller.signal
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const models = (data.models || []).map((m) => ({
      name: m.name,
      sizeGb: Number(((m.size || 0) / 1e9).toFixed(1)),
      params: m.details?.parameter_size || '',
      quant: m.details?.quantization_level || '',
      context: m.details?.context_length || null,
      family: m.details?.family || ''
    }));

    // Preferujemy llama3.1:8b lub qwen3 / gemma4 jeśli są na dysku
    const preferredOrder = ['qwen3:8b', 'gemma4', 'deepseek-r1:14b', 'llama3.1:8b', 'qwen2.5-coder:7b', 'qwen2.5vl:7b'];
    const bestInstalled =
      preferredOrder.find((p) => models.some((m) => m.name === p)) || models[0]?.name || null;

    return {
      ollamaOnline: true,
      ollamaUrl: DEFAULT_OLLAMA_URL,
      installedModels: models,
      bestInstalledModel: bestInstalled,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      geminiModel: DEFAULT_GEMINI_MODEL,
      groqConfigured: Boolean(process.env.GROQ_API_KEY),
      groqModel: DEFAULT_GROQ_MODEL,
      openrouterConfigured: Boolean(process.env.OPENROUTER_API_KEY),
      openrouterModel: DEFAULT_OPENROUTER_MODEL,
      resendConfigured: Boolean(process.env.RESEND_API_KEY)
    };
  } catch {
    return {
      ollamaOnline: false,
      ollamaUrl: DEFAULT_OLLAMA_URL,
      installedModels: [],
      bestInstalledModel: null,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      geminiModel: DEFAULT_GEMINI_MODEL,
      groqConfigured: Boolean(process.env.GROQ_API_KEY),
      groqModel: DEFAULT_GROQ_MODEL,
      openrouterConfigured: Boolean(process.env.OPENROUTER_API_KEY),
      openrouterModel: DEFAULT_OPENROUTER_MODEL,
      resendConfigured: Boolean(process.env.RESEND_API_KEY)
    };
  } finally {
    clearTimeout(timer);
  }
}

async function queryOllamaPolishBriefing(modelName, prompt) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 22000);
  try {
    const res = await fetch(`${DEFAULT_OLLAMA_URL.replace(/\/$/, '')}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model: modelName,
        prompt,
        stream: false,
        options: {
          temperature: 0.25,
          num_predict: 260
        }
      })
    });
    if (!res.ok) throw new Error(`Ollama HTTP ${res.status}`);
    const data = await res.json();
    return (data.response || '').trim();
  } finally {
    clearTimeout(timer);
  }
}

async function queryOpenAiCompatibleCloud(endpoint, apiKey, model, prompt, extraHeaders = {}) {
  if (!apiKey) throw new Error('Brak klucza API chmury');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 16000);
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        ...extraHeaders
      },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        temperature: 0.25,
        max_tokens: 320,
        messages: [{ role: 'user', content: prompt }]
      })
    });
    if (!res.ok) throw new Error(`Cloud LLM HTTP ${res.status}`);
    const data = await res.json();
    return (data?.choices?.[0]?.message?.content || '').trim();
  } finally {
    clearTimeout(timer);
  }
}

async function queryGeminiFlashBriefing(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('Brak GEMINI_API_KEY');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 16000);
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      DEFAULT_GEMINI_MODEL
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.25, maxOutputTokens: 320 }
      })
    });
    if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
    const data = await res.json();
    return (data?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
  } finally {
    clearTimeout(timer);
  }
}

function buildDeterministicBriefing(overview, learningResult) {
  const acc = overview.accuracyReport;
  const top3 = (overview.topOpportunities || []).slice(0, 3);
  const leadersTxt = top3
    .map(
      (c) =>
        `${c.symbol} (amplituda +${c.prediction.expectedAmplitudeMin}%–+${c.prediction.expectedAmplitudeMax}%, horyzont ${c.prediction.estimatedHorizonLabel}, RSI ${c.technical.rsi14})`
    )
    .join('; ');
  const gateTxt = acc?.top8EmailUnlocked
    ? `Model spełnił próg 80% przez ${acc.consecutiveDaysAtOrAbove80} kolejne dni — rekomendacje Top 8 odblokowane.`
    : `Bieżąca trafność wynosi ${acc?.currentAccuracyPct ?? 0}% (passa ${acc?.consecutiveDaysAtOrAbove80 ?? 0}/3 dni ≥ 80%). Zgodnie z rygorystyczną regułą 80% model kontynuuje douczanie wag (epoka #${learningResult?.state?.epoch || overview.learning?.epoch || 1}) i wstrzymuje wysyłkę Top 8.`;
  return `${gateTxt} Przeskanowano 5 legalnych giełd MiCA oraz katalog Top ${overview.newsCatalogSize || 100} źródeł (${overview.marketPulse?.newsSummary?.total || 0} artykułów, sentyment ${overview.marketPulse?.newsSummary?.sentimentIndex || 50}/100). Obserwowani liderzy: ${leadersTxt}.`;
}

/**
 * Pełny autonomiczny cykl pracy AI:
 * 1) Pobiera na żywo dane z 5 giełd MiCA, Top 100 kryptowalut oraz najświeższe wiadomości z katalogu Top 100 serwisów
 * 2) Uruchamia adaptacyjny cykl samouczenia wag na wynikach rynkowych
 * 3) Zapisuje migawkę do weryfikacji
 * 4) Generuje analityczny komentarz w języku polskim przez lokalny model Ollama (llama3.1:8b) lub Gemini 2.5 Flash
 * 5) Opcjonalnie generuje/wysyła raport e-mail zgodnie z bramką ≥80% i 3 dni z rzędu
 */
export async function runAutonomousAiCycle({ sendEmail = false, saveSnapshot = true } = {}) {
  const [config, runtime, rawCoins, marketsMap, snapshots, newsData] = await Promise.all([
    loadAiConfig(),
    detectLocalAiRuntime(),
    fetchTop100Raw(true),
    getExchangeMarketsMap(),
    loadSnapshots(),
    fetchLiveCryptoNews(true)
  ]);

  const priceById = Object.fromEntries(rawCoins.map((c) => [c.id, c.current_price]));
  const evaluatedSnaps = evaluateSnapshots(snapshots, priceById);
  const mappedNews = mapNewsToCoins(newsData.articles, rawCoins);
  const newsScoreByCoinId = new Map();
  for (const c of rawCoins) {
    const entry = mappedNews.byCoinId.get(c.id);
    if (entry && entry.articles.length > 0) {
      const avgSent = entry.totalWeight > 0 ? entry.weightedSentiment / entry.totalWeight : 0;
      const sc = Math.max(10, Math.min(97, Math.round(54 + avgSent * 16 + Math.min(12, entry.articles.length * 3))));
      newsScoreByCoinId.set(c.id, { score: sc, count: entry.articles.length, positive: entry.positiveCount });
    } else {
      newsScoreByCoinId.set(c.id, { score: mappedNews.marketNewsSummary.sentimentIndex, count: 0, positive: 0 });
    }
  }

  // 1. Samouczenie wag 14d → ostatnie 5 dni pozytywnych + anomalie opóźnionego wybicia
  const learningResult = await runAdaptiveLearningCycle(rawCoins, marketsMap, newsScoreByCoinId, evaluatedSnaps);

  // 2. Świeży przegląd rynku po aktualizacji wag
  const overview = await buildMarketOverview(false);

  if (saveSnapshot) {
    const snap = buildSnapshotFromOverview(overview, 'ai-autonomous-worker');
    await saveSnapshotRecord(snap);
  }

  // 3. Wybór i wywołanie realnego modelu AI (priorytet: wybrany Ollama lokalnie lub Gemini Flash)
  const top5Compact = (overview.topOpportunities || [])
    .slice(0, 5)
    .map(
      (c, i) =>
        `${i + 1}. ${c.name} (${c.symbol}): wynik ${c.scores.composite} pkt, amplituda +${c.prediction.expectedAmplitudeMin}-${c.prediction.expectedAmplitudeMax}%, horyzont ${c.prediction.estimatedHorizonLabel}, RSI ${c.technical.rsi14}, MACD ${c.technical.macdHist >= 0 ? 'dodatni' : 'ujemny'}, wyjście: ${c.exitSignal?.actionLabel}`
    )
    .join('\n');

  const topHeadlines = (overview.latestNews || [])
    .slice(0, 6)
    .map((a) => `- [${a.sentimentLabel}] ${a.title} (${a.source})`)
    .join('\n');

  const attr = overview.accuracyReport?.attribution;
  const macro = overview.macroContext;
  const activeAnomTxt = (attr?.activeDelayedAnomalies || [])
    .slice(0, 3)
    .map((a) => `${a.symbol} (RSI↑ ${a.rsiPosDays}d, MACD↑ ${a.macdPosDays}d, cena 5d ${a.recent5dMovePct}%)`)
    .join(', ');

  const topo = learningResult?.state?.aiFeatureTopology;
  const topoTxt = topo
    ? `Mapa cech z grafu zależności 3D: wyizolowane cechy ortogonalne do nauki AI (${(topo.orthogonalFeatureLabels || []).join(', ')}), niezależne kotwice (${(topo.independentAnchors || []).join(', ')}), odrzucone redundantne (${(topo.redundantPruned || []).join(', ') || 'brak'}).`
    : '';

  const prompt = [
    'Jesteś autonomicznym analitykiem ilościowym aplikacji KryptoRadar PL (łączącym metodologię 321 Crypto „Szybki Start” oraz model 14d→5d). Odpowiadaj zwięźle i konkretnie wyłącznie po polsku (maksymalnie 5 krótkich zdań, bez markdownowych nagłówków).',
    macro
      ? `Kontekst makro (S&P 500 vs BTC): reżim ${macro.regime.label}, S&P 500=${macro.sp500?.price ?? '—'} (${macro.sp500?.aboveEma21 ? 'nad EMA 21' : 'pod EMA 21'}), korelacja 30d S&P 500–BTC=${macro.sp500VsBtc?.corr30d ?? '—'}, DXY=${macro.dxy?.price ?? '—'}, Ropa=${macro.oil?.price ?? '—'}, BTC.D=${macro.cryptoGlobal?.btcDominance ?? '—'}%, Fear & Greed=${macro.fearGreed?.value ?? '—'} (${macro.fearGreed?.label}).`
      : '',
    `Model 14 dni → ostatnie 5 dni pozytywnych + anomalie: trafność dzisiejsza ${overview.accuracyReport.currentAccuracyPct}%, średnia 7 dni ${overview.accuracyReport.weeklyAvgAccuracyPct}%, passa dni >=80%: ${overview.accuracyReport.consecutiveDaysAtOrAbove80}/3 (${overview.accuracyReport.weeklyTrendLabel}).`,
    attr
      ? `Wpływ czynników z 14 dni na ostatnie 5 pozytywnych dni: niskie wartości wyjściowo ${attr.factorImpact.lowBasePct}%, czynniki predykcyjne EMA/MACD/RSI ${attr.factorImpact.predictiveTechPct}%, anomalie opóźnionego wybicia ${attr.factorImpact.anomalyPct}% (skuteczność po 5–7 dniach: ${attr.anomalyStats?.delayedBreakoutSuccessRatePct ?? 'brak'}%), wiadomości ${attr.factorImpact.newsPct}%.`
      : '',
    topoTxt,
    activeAnomTxt ? `Aktywne anomalie opóźnionego wybicia na kolejne 5–7 dni: ${activeAnomTxt}.` : '',
    `Epoka samouczenia: #${learningResult.state.epoch}. ${learningResult.logEntry.note}`,
    `Liderzy Top 5 na 5 giełdach MiCA:\n${top5Compact}`,
    `Najświeższe nagłówki:\n${topHeadlines}`,
    'Napisz krótkie podsumowanie: (1) jak reżim makro S&P 500 / DXY / Fear & Greed wpływa dziś na BTC i krypto, (2) czy model osiągnął próg 80% / 3 dni, (3) na jakie anomalie 3–7d, wsparcia 4H lub poziomy Golden Pocket / Stop Loss zwrócić dziś uwagę.'
  ]
    .filter(Boolean)
    .join('\n\n');

  let aiText = '';
  let activeModelLabel = 'Silnik ilościowy (offline fallback)';

  const useCloudFirst = config.preferredProvider !== 'ollama' || !runtime.ollamaOnline;

  if (useCloudFirst && runtime.geminiConfigured) {
    try {
      aiText = await queryGeminiFlashBriefing(prompt);
      activeModelLabel = `Google Gemini API (${runtime.geminiModel})`;
    } catch {
      aiText = '';
    }
  }

  if (!aiText && useCloudFirst && runtime.groqConfigured) {
    try {
      aiText = await queryOpenAiCompatibleCloud(
        'https://api.groq.com/openai/v1/chat/completions',
        process.env.GROQ_API_KEY,
        runtime.groqModel,
        prompt
      );
      activeModelLabel = `Groq Free Cloud (${runtime.groqModel})`;
    } catch {
      aiText = '';
    }
  }

  if (!aiText && useCloudFirst && runtime.openrouterConfigured) {
    try {
      aiText = await queryOpenAiCompatibleCloud(
        'https://openrouter.ai/api/v1/chat/completions',
        process.env.OPENROUTER_API_KEY,
        runtime.openrouterModel,
        prompt,
        { 'HTTP-Referer': 'https://krypto-radar-trendow.vercel.app', 'X-Title': 'KryptoRadar' }
      );
      activeModelLabel = `OpenRouter Free (${runtime.openrouterModel})`;
    } catch {
      aiText = '';
    }
  }

  if (!aiText && runtime.ollamaOnline) {
    const chosen =
      runtime.installedModels.some((m) => m.name === config.selectedModel)
        ? config.selectedModel
        : runtime.bestInstalledModel;
    if (chosen) {
      try {
        aiText = await queryOllamaPolishBriefing(chosen, prompt);
        activeModelLabel = `Ollama lokalnie: ${chosen}`;
      } catch {
        aiText = '';
      }
    }
  }

  if (!aiText) {
    aiText = buildDeterministicBriefing(overview, learningResult);
    activeModelLabel = runtime.bestInstalledModel
      ? `Ollama gotowy (${runtime.bestInstalledModel}) + silnik ilościowy`
      : 'Autonomiczny silnik ilościowy (brak aktywnego LLM)';
  }

  let emailRecord = null;
  if (sendEmail && config.userEmail) {
    const emailPayload = buildDailyEmailContent({
      recipientEmail: config.userEmail,
      recipientName: config.userName || 'Użytkowniku',
      overview,
      accuracyReport: overview.accuracyReport,
      aiSummary: aiText,
      activeModelLabel
    });
    emailRecord = await dispatchDailyEmailReport(emailPayload);
  }

  const updatedConfig = await saveAiConfig({
    lastCycleAt: new Date().toISOString(),
    lastBriefing: aiText,
    lastModelUsed: activeModelLabel,
    ...(emailRecord ? { lastEmailDateIso: new Date().toISOString().slice(0, 10) } : {})
  });

  const outbox = await loadEmailOutbox();

  return {
    ok: true,
    activeModelLabel,
    briefing: aiText,
    learning: learningResult,
    accuracyReport: overview.accuracyReport,
    config: updatedConfig,
    runtime,
    emailRecord,
    outbox
  };
}

export async function getAiAgentStatus() {
  const [config, runtime, learningState, outbox] = await Promise.all([
    loadAiConfig(),
    detectLocalAiRuntime(),
    loadLearningState(),
    loadEmailOutbox()
  ]);

  const activeModelLabel =
    config.preferredProvider === 'gemini' && runtime.geminiConfigured
      ? `Google Gemini API (${runtime.geminiModel})`
      : config.preferredProvider === 'groq' && runtime.groqConfigured
      ? `Groq Free Cloud (${runtime.groqModel})`
      : config.preferredProvider === 'openrouter' && runtime.openrouterConfigured
      ? `OpenRouter Free (${runtime.openrouterModel})`
      : runtime.ollamaOnline
      ? `Ollama lokalnie: ${
          runtime.installedModels.some((m) => m.name === config.selectedModel)
            ? config.selectedModel
            : runtime.bestInstalledModel || 'llama3.1:8b'
        }`
      : runtime.geminiConfigured
      ? `Google Gemini API (${runtime.geminiModel})`
      : runtime.groqConfigured
      ? `Groq Free Cloud (${runtime.groqModel})`
      : runtime.openrouterConfigured
      ? `OpenRouter Free (${runtime.openrouterModel})`
      : 'Tryb autonomiczny (ustaw GEMINI_API_KEY / GROQ_API_KEY / OPENROUTER_API_KEY lub uruchom Ollama)';

  return {
    ok: true,
    activeModelLabel,
    config,
    runtime,
    learningState,
    recommendedModels: RECOMMENDED_MODELS_2026,
    outbox
  };
}
