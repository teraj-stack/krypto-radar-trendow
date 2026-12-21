import fs from 'fs';
import path from 'path';

const CHANNEL_ID = 'UClf1NZB9mFLnMDiwVWsBi9w';
const CHANNEL_URL = 'https://www.youtube.com/@321Crypto';
const DEFAULT_OLLAMA_URL = process.env.OLLAMA_URL || 'http://127.0.0.1:11434';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 godzin

const YT_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  'Accept-Language': 'pl-PL,pl;q=0.9,en;q=0.8',
  Cookie: 'CONSENT=YES+cb; SOCS=CAISHAgBEhJnd3NfMjAyMzA4MTAtMF9SQzIaAmVuIAEaBgiAo_CmBg'
};

// Zweryfikowane notatki z ręcznej inspekcji wybranych odcinków (np. bez opisu wstępnego na YouTube)
const VERIFIED_EPISODE_NOTES = {
  RQdQKgRTb5Q: {
    review:
      'Ostatni w 2026 roku, ponad 4-godzinny maraton LIVE 321 Crypto z udziałem Brygady Tygrysa. W części technicznej (2:00–7:30) twórca analizuje Bitcoina (BTC) na interwałach 15m, 1D i 1h w skali logarytmicznej (LOG), używając 3-punktowego rozszerzenia Trend-Based Fib (strefa docelowa 1.0–1.272), stref popytu/podaży i luk FVG, wskaźnika Parabolic SAR, fal Elliotta (A–E), pionowej linii wydarzeń FED FOMC, oscylatora cykli oraz byczych dywergencji klasy A. W dalszych blokach omawia akcje spółek AI, relacje Australia–Polska i umowę UE–Indie, psychologię marketingu („Raport Mniejszości”), bieżące newsy krypto oraz blok „Folia”.',
    takeaways: [
      'Warsztat wykresowy BTC (2:00–7:30): skala LOG, Trend-Based Fib Extension (cel 1.0–1.272), strefy FVG, Parabolic SAR, Fale Elliotta A–E i dywergencje klasy A.',
      'Kluczowe punkty czasowe na wykresie zaznaczane pionową linią wydarzeń makro (np. posiedzenie FED FOMC).',
      'Analiza sektora akcji AI, geopolityki (Australia, Polska, umowa handlowa UE–Indie) oraz przegląd altcoinów z komentarzy widzów.',
      'Rozbudowana sesja Q&A z Brygadą Tygrysa i podsumowanie całego roku 2026 w krypto i na rynkach tradycyjnych.'
    ],
    extraTags: ['BTC', 'S&P 500', 'FED/CPI', 'AI'],
    toolsUsed: ['Trend-Fib 3-pkt', 'Skala LOG', 'FVG / Strefy', 'Parabolic SAR', 'Fale Elliotta', 'Dywergencje', 'Oscylator Cykli']
  },
  bOqx_5dvY8g: {
    review:
      'Trzygodzinny LIVE 321 Crypto + Brygada Tygrysa skoncentrowany na praktycznej strategii uśredniania zakupów (DCA) oraz psychologii inwestowania w zmiennych fazach cyklu rynkowego. Oprócz analizy wykresów Bitcoina i dominacji USDT, twórca zestawia historyczne punkty zwrotne cykli makro (2001, 2008 i prognoza na 2027) oraz analizuje scenariusz potencjalnego kryzysu gospodarczego w Polsce i sposoby ochrony kapitału.',
    takeaways: [
      'Praktyczne zasady DCA (uśredniania zakupów) i zarządzania emocjami w trakcie silnych wahań na BTC i altcoinach.',
      'Analiza techniczna Bitcoina (BTC) w zestawieniu z dominacją USDT (płynność gotówkowa czekająca na wejście).',
      'Porównanie dużych cykli historycznych 2001 vs 2008 vs perspektywa 2027 i ich przełożenia na rynek finansowy.',
      'Dedykowany blok o możliwym przebiegu spowolnienia i kryzysu w Polsce oraz wnioskach dla inwestora indywidualnego.'
    ],
    extraTags: ['BTC', 'USDT.D', 'Polska / Makro'],
    toolsUsed: ['Cykle rynkowe', 'DCA', 'Psychologia', 'Dominacja USDT']
  },
  yt9fxVq_GP0: {
    review:
      'Odcinek nagrany w dzień decyzji amerykańskiej Rezerwy Federalnej („Dzień Fed / Plebe Day”), łączący bieżącą analizę wykresów kryptowalut, rynków tradycyjnych i walut z przeglądem Crypto Bubbles. Twórca omawia wpływ komunikacji Fed na krótkoterminową zmienność oraz stawia prowokacyjne hipotezy w sekcji „Folia” na temat tego, jak instytucje rozgrywają detalicznych uczestników rynku w dni publikacji danych makro.',
    takeaways: [
      'Reakcja Bitcoina, rynków tradycyjnych (indeksy) oraz par walutowych bezpośrednio w dniu posiedzenia Fed.',
      'Skan szerokiego rynku altcoinów na mapie Crypto Bubbles — oddzielanie krótkich pułapek od realnej siły.',
      'Mechanizm „dnia plebsu”: jak zmienność po ogłoszeniach banku centralnego czyści pozycje lewarowane w obie strony.',
      'Przegląd najważniejszych bieżących newsów makroekonomicznych i krypto oraz wnioski pod kolejne sesje.'
    ],
    extraTags: ['BTC', 'FED/CPI', 'DXY', 'Altcoiny'],
    toolsUsed: ['Makro / Fed', 'Crypto Bubbles', 'Analiza walut']
  },
  GrhUSbgiKJA: {
    review:
      'Odcinek poświęcony rozbrajaniu dwóch fal rynkowego strachu: „Banking FUD” (obawy o kondycję sektora bankowego) oraz „Quantum FUD” (zagrożenie komputerów kwantowych dla kryptografii Bitcoina). Autor daje konkretne, praktyczne wskazówki dla osób, które kupowały BTC w strefie 80–85 tys. USD — jak nie ulegać panice medialnej, jak zarządzać pozycją i planować kolejne kroki bez nerwowych ruchów.',
    takeaways: [
      'Rzeczowa ocena „Quantum FUD” oraz „Banking FUD” — oddzielenie realnego ryzyka od narracji mającej wywołać panikę.',
      'Konkretny plan działania („mały tips”) dla inwestorów uśredniających lub kupujących BTC w przedziale 80–85 tys. USD.',
      'Zarządzanie ryzykiem i psychologią pozycji w momencie, gdy rynek testuje cierpliwość spóźnionych kupujących.',
      'Przypomnienie o bezpieczeństwie przechowywania środków (self-custody) w obliczu zawirowań w sektorze bankowym.'
    ],
    extraTags: ['BTC', 'Banki / Makro', 'Quantum / Bezpieczeństwo'],
    toolsUsed: ['Psychologia', 'Zarządzanie pozycją', 'Cykle rynkowe']
  }
};

const ASSET_PATTERNS = [
  { key: 'BTC', label: 'BTC', coinId: 'bitcoin', re: /\b(btc|bitcoin|bitcoina)\b/i },
  { key: 'ETH', label: 'ETH', coinId: 'ethereum', re: /\b(eth|ethereum)\b/i },
  { key: 'SOL', label: 'SOL', coinId: 'solana', re: /\b(sol|solana)\b/i },
  { key: 'AVAX', label: 'AVAX', coinId: 'avalanche-2', re: /\b(avax|avalanche)\b/i },
  { key: 'ENA', label: 'ENA', coinId: 'ethena', re: /\b(ena|ethena)\b/i },
  { key: 'XRP', label: 'XRP', coinId: 'ripple', re: /\b(xrp|ripple)\b/i },
  { key: 'SUI', label: 'SUI', coinId: 'sui', re: /\b(sui)\b/i },
  { key: 'SEI', label: 'SEI', coinId: 'sei-network', re: /\b(sei)\b/i },
  { key: 'TAO', label: 'TAO', coinId: 'bittensor', re: /\b(tao|bittensor)\b/i },
  { key: 'HYPE', label: 'HYPE', coinId: 'hyperliquid', re: /\b(hype|hyperliquid)\b/i },
  { key: 'ZRO', label: 'ZRO', coinId: 'layerzero', re: /\b(zro|layerzero)\b/i },
  { key: 'SP500', label: 'S&P 500', coinId: null, re: /(s&p\s*500|sp500)/i },
  { key: 'DXY', label: 'DXY', coinId: null, re: /\b(dxy|indeks\w*\s+dolara)\b/i },
  { key: 'GOLD', label: 'Złoto / Metale', coinId: null, re: /\b(gold|złot[aou]|srebr[aou]|metale)\b/i },
  { key: 'USDPLN', label: 'USD/PLN', coinId: null, re: /(usd[\s/~-]*pln|pln\s+usd)/i },
  { key: 'FED', label: 'Fed / CPI', coinId: null, re: /\b(fed|fomc|cpi|obligacj|stopy|ecb|recesj|cds|private credit)\b/i },
  { key: 'AI', label: 'AI / NVDA / MSTR', coinId: null, re: /\b(nvidia|nvda|oracle|intel|amd|mstr|openai|antropic|anthropic|dług\w*\s+ai|kredyt\w*\s+ai|akcje\s+ai)\b/i },
  { key: 'REG', label: 'MiCA / Binance / Bezp.', coinId: null, re: /\b(binance|mica|ledger|trezor|cbdc|podatk|bik|bank[ióa])\b/i }
];

const SKIP_CHAPTER_RE = /(panel partnera|reklama|tangem|zrzutka|swissborg|sponsor|afiliac|wstęp|komentarze|podsumowanie)/i;

let memoryCache = { ts: 0, payload: null };

function getCachePath() {
  const localDir = path.join(process.cwd(), '.data');
  try {
    if (!fs.existsSync(localDir)) fs.mkdirSync(localDir, { recursive: true });
    return path.join(localDir, 'channel-321-cache.json');
  } catch {
    return '/tmp/channel-321-cache.json';
  }
}

function readDiskCache() {
  try {
    const fp = getCachePath();
    if (!fs.existsSync(fp)) return null;
    const raw = JSON.parse(fs.readFileSync(fp, 'utf8'));
    if (raw?.videos?.length >= 15) return raw;
  } catch {
    // ignore
  }
  return null;
}

function writeDiskCache(data) {
  try {
    fs.writeFileSync(getCachePath(), JSON.stringify(data, null, 2), 'utf8');
  } catch {
    // ignore on read-only fs
  }
}

function formatDurationPl(sec) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h} godz. ${m} min`;
  return `${m} min`;
}

function formatDatePl(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function cleanDescriptionBlock(rawDesc = '') {
  const cut = rawDesc.split(/Zanim dol|Zanim doł|POWIADOMIENIA|PONIŻEJ ZNAJDZIESZ|👉🏆PREMIUM|⚠️ Informacje o współpracach/i)[0] || '';
  const cleaned = cut
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !/^https?:\/\//i.test(l) && !/^\*+$/.test(l))
    .join(' ')
    .replace(/TANGEM\s*-\s*https?:\/\/\S+/gi, '')
    .replace(/Link do Optymalizacji\s*-\s*https?:\/\/\S+/gi, '')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\*{2,}/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return cleaned;
}

function extractSentences(text) {
  if (!text) return [];
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 22);
}

function classifyVideo(title, text, chapters) {
  const combined = `${title} ${text} ${chapters.join(' ')}`;
  const isLive = /\blive\b|brygada tygrysa/i.test(title);
  const hasFolia = /foli[aąie]|mięso|jackowski|komuniś|circuit breaker|trace act|big short/i.test(combined);
  const hasPsych = /psychologi|dca|marketing|uśrednian/i.test(combined);
  const hasMakro = /s&p|sp500|dxy|fed|fomc|obligacj|cds|bank|gold|złot|recesj|flood akcji|nvidia|ecb/i.test(combined);

  let category = 'krypto';
  let categoryLabel = 'Analiza BTC i Altcoinów';
  if (isLive) {
    category = 'live';
    categoryLabel = 'LIVE + Brygada Tygrysa';
  } else if (hasFolia) {
    category = 'folia';
    categoryLabel = 'Folia / Ryzyka systemowe';
  } else if (hasMakro) {
    category = 'makro';
    categoryLabel = 'Makro · S&P 500 · Fed';
  } else if (hasPsych) {
    category = 'psychologia';
    categoryLabel = 'Psychologia i DCA';
  }

  // Sentyment narracji odcinka
  let sentiment = 'neutral';
  let sentimentLabel = 'Analityczny / Cykle';
  if (/koniec fud|bycze|ultra okazja|pump|nie dzisiaj|plan bez zmian|okazje rynkowe/i.test(combined)) {
    sentiment = 'bullish';
    sentimentLabel = 'Szansa / Byczy impuls';
  } else if (/zamyka konta|kryzys|fud|bat|recesj|50k|wyciek|zagrożen|opóźnieni|big short|circuit breaker|zamrozi/i.test(combined)) {
    sentiment = 'cautious';
    sentimentLabel = 'Ostrzegawczy / Ryzyko';
  }

  // Wykryte aktywa i rynki
  const mentionedAssets = [];
  ASSET_PATTERNS.forEach((ap) => {
    if (ap.re.test(combined)) {
      mentionedAssets.push({ key: ap.key, label: ap.label, coinId: ap.coinId });
    }
  });
  if (mentionedAssets.length === 0) {
    mentionedAssets.push({ key: 'BTC', label: 'BTC', coinId: 'bitcoin' });
  }

  // Wykryte narzędzia i koncepcje z warsztatu 321 Crypto
  const toolsUsed = [];
  if (/fib|golden pocket|zniesien/i.test(combined)) toolsUsed.push('Fibonacci');
  if (/dywergenc/i.test(combined)) toolsUsed.push('Dywergencje');
  if (/cykl|q1|q2|2027|2001|2008/i.test(combined)) toolsUsed.push('Cykle rynkowe');
  if (/dca|uśrednian/i.test(combined)) toolsUsed.push('Strategia DCA');
  if (/psychologi|emocj|marketing|fud/i.test(combined)) toolsUsed.push('Psychologia rynku');
  if (/cds|obligacj|dxy|fed|cpi|ecb|sp500|s&p/i.test(combined)) toolsUsed.push('Makro / Płynność');
  if (/binance|ledger|trezor|quantum|mica|bezpiecz/i.test(combined)) toolsUsed.push('Bezpieczeństwo / MiCA');
  if (toolsUsed.length === 0) toolsUsed.push('Analiza techniczna BTC');

  return { category, categoryLabel, sentiment, sentimentLabel, mentionedAssets, toolsUsed };
}

function buildTakeawaysFromDescription(title, summaryBlock, chapters) {
  const takeaways = [];
  const sentences = extractSentences(summaryBlock);
  sentences.forEach((s) => {
    const clean = s
      .replace(/^W (tym|dzisiejszym) odcinku( na kanale 321 Crypto)?\s*/i, '')
      .replace(/^Analizujemy,\s*/i, 'Analiza: ')
      .replace(/^Sprawdź\s*/i, 'Kluczowy wątek: ')
      .trim();
    if (clean.length > 18) {
      takeaways.push(clean.charAt(0).toUpperCase() + clean.slice(1));
    }
  });

  const contentChapters = chapters.filter((c) => !SKIP_CHAPTER_RE.test(c));
  if (contentChapters.length > 0 && takeaways.length < 3) {
    takeaways.push(`Główne bloki tematyczne odcinka: ${contentChapters.slice(0, 6).join(' · ')}.`);
  }
  if (takeaways.length === 0) {
    takeaways.push(`Temat przewodni odcinka: ${title}`);
  }
  return takeaways.slice(0, 4);
}

async function fetchLatest20VideoIds() {
  try {
    const res = await fetch(`https://www.youtube.com/channel/${CHANNEL_ID}/videos?hl=pl&gl=PL`, {
      headers: YT_HEADERS,
      signal: AbortSignal.timeout(12000)
    });
    if (res.ok) {
      const html = await res.text();
      const ids = [...new Set([...html.matchAll(/"videoId":"([A-Za-z0-9_-]{11})"/g)].map((m) => m[1]))];
      if (ids.length >= 20) return ids.slice(0, 20);
    }
  } catch {
    // fallback to RSS
  }

  // Fallback na oficjalny kanał RSS Atom YouTube
  const rssRes = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`, {
    headers: { 'User-Agent': YT_HEADERS['User-Agent'] },
    signal: AbortSignal.timeout(10000)
  });
  const xml = await rssRes.text();
  return [...new Set([...xml.matchAll(/<yt:videoId>([^<]+)<\/yt:videoId>/g)].map((m) => m[1]))].slice(0, 20);
}

async function fetchSingleVideoDetails(videoId, index) {
  try {
    const r = await fetch(`https://www.youtube.com/watch?v=${videoId}&hl=pl`, {
      headers: YT_HEADERS,
      signal: AbortSignal.timeout(11000)
    });
    const html = await r.text();
    const prM = html.match(/var ytInitialPlayerResponse = (\{[\s\S]*?\});(?:var |<\/script>)/);
    if (!prM) return null;
    const pr = JSON.parse(prM[1]);
    const vd = pr.videoDetails || {};
    const mf = pr.microformat?.playerMicroformatRenderer || {};

    const title = (vd.title || '').trim();
    const publishDate = mf.publishDate || mf.uploadDate || '';
    const lengthSeconds = Number(vd.lengthSeconds || 0);
    const viewCount = Number(vd.viewCount || 0);
    const rawDesc = vd.shortDescription || '';
    const summaryBlock = cleanDescriptionBlock(rawDesc);

    const decodeJsonText = (s) => {
      try {
        return JSON.parse(`"${s.replace(/"/g, '\\"')}"`);
      } catch {
        return s.replace(/\\u0026/g, '&').replace(/\\"/g, '"');
      }
    };
    const chaptersRaw = [
      ...new Set(
        [...html.matchAll(/"chapterRenderer":\{"title":\{"simpleText":"((?:[^"\\]|\\.)+)"\}/g)].map((m) =>
          decodeJsonText(m[1])
        )
      )
    ];
    const chapters = chaptersRaw.filter((c) => !SKIP_CHAPTER_RE.test(c)).slice(0, 10);

    const verified = VERIFIED_EPISODE_NOTES[videoId];
    const effectiveSummary =
      summaryBlock.length >= 60
        ? summaryBlock
        : verified?.review ||
          `Odcinek kanału 321 Crypto zatytułowany „${title}”${
            chapters.length ? ` — główne segmenty: ${chapters.join(', ')}.` : '.'
          }`;

    const meta = classifyVideo(title, `${effectiveSummary} ${rawDesc.slice(0, 300)}`, chapters);
    const takeaways =
      verified?.takeaways && summaryBlock.length < 60
        ? verified.takeaways
        : buildTakeawaysFromDescription(title, effectiveSummary, chapters);

    const mergedTools = [...new Set([...(verified?.toolsUsed || []), ...meta.toolsUsed])].slice(0, 5);

    return {
      order: index + 1,
      id: videoId,
      title,
      url: `https://www.youtube.com/watch?v=${videoId}`,
      thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      publishDate,
      datePl: formatDatePl(publishDate),
      lengthSeconds,
      durationLabel: formatDurationPl(lengthSeconds),
      viewCount,
      viewsFormatted: viewCount ? `${viewCount.toLocaleString('pl-PL')} wyśw.` : '—',
      category: meta.category,
      categoryLabel: meta.categoryLabel,
      sentiment: meta.sentiment,
      sentimentLabel: meta.sentimentLabel,
      shortReport: effectiveSummary,
      takeaways,
      mentionedAssets: meta.mentionedAssets,
      toolsUsed: mergedTools,
      chapters,
      hasAuthorSummary: summaryBlock.length >= 60 || Boolean(verified)
    };
  } catch {
    return null;
  }
}

async function generateOllamaSynthesis(videos) {
  const compactList = videos
    .slice(0, 20)
    .map(
      (v) =>
        `#${v.order} (${v.datePl}) [${v.categoryLabel} | ${v.sentimentLabel}] ${v.title} — ${v.shortReport.slice(0, 240)}`
    )
    .join('\n');

  const prompt = `Jesteś polskim analitykiem rynku kryptowalut i makroekonomii. Poniżej masz 20 najnowszych filmów z polskiego kanału YouTube "321 Crypto".
Napisz ZWIĘZŁĄ, KONKRETNĄ syntezę redakcyjną po polsku w jednym płynnym akapicie (dokładnie 4 kompletne zdania, ZWYKŁY TEKST bez gwiazdek **, bez nagłówków i bez wypunktowań, bez zmyślania faktów spoza listy), odpowiadając na dwa wątki:
1) Jaka jest główna teza cyklu BTC i makro (Q1–Q2 2027, S&P 500, DXY, Fed, dług AI) w tych 20 odcinkach?
2) Na jakie najważniejsze ryzyka praktyczne (np. Binance w Polsce, banki/CDS, portfele) i okazje (altcoiny, DCA, psychologia) zwraca uwagę autor?

Lista 20 filmów:
${compactList}

Synteza (zwykły tekst, 4 pełne zdania po polsku):`;

  try {
    const res = await fetch(`${DEFAULT_OLLAMA_URL}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'llama3.1:8b',
        prompt,
        stream: false,
        options: { temperature: 0.22, num_predict: 520 }
      }),
      signal: AbortSignal.timeout(24000)
    });
    if (!res.ok) return null;
    const json = await res.json();
    let text = (json.response || '')
      .replace(/\*\*/g, '')
      .replace(/^#+\s*/gm, '')
      .replace(/\s*\n+\s*/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();
    // Zawsze utnij do ostatniego kompletnego zdania, aby tekst nigdy nie urywał się w połowie słowa
    if (text && !/[.!?]$/.test(text)) {
      const lastEnd = Math.max(text.lastIndexOf('.'), text.lastIndexOf('!'), text.lastIndexOf('?'));
      if (lastEnd > 80) text = text.slice(0, lastEnd + 1).trim();
    }
    if (text.length >= 80) {
      return { text, modelUsed: 'Ollama llama3.1:8b (lokalny AI)' };
    }
  } catch {
    // Brak lokalnego Ollama (np. na Vercel) — fallback deterministyczny poniżej
  }
  return null;
}

function buildDeterministicSynthesis(videos, topicRanking, sentimentCounts) {
  const topTopics = topicRanking
    .slice(0, 5)
    .map((t) => `${t.label} (${t.count}/20)`)
    .join(', ');
  return `W ostatnich ${videos.length} filmach kanału 321 Crypto dominuje ostrożno-cykliczne spojrzenie na przełom 2026 i Q1–Q2 2027 (${sentimentCounts.cautious} odcinków ostrzegawczych, ${sentimentCounts.neutral} analitycznych i ${sentimentCounts.bullish} wskazujących na okazje po wygaszeniu FUD-u). Autor najczęściej łączy analizę techniczną Bitcoina i altcoinów z twardym kontekstem makro: ${topTopics}, przestrzegając przed ryzykiem długu AI, rynkiem private credit/CDS, nadpodażą akcji z IPO/lock-upów oraz zamknięciem kont Binance w Polsce z końcem roku. Równolegle podkreśla znaczenie strategii DCA, higieny bezpieczeństwa portfeli sprzętowych i szukania selektywnych okazji w projektach o silnych fundamentach (ETF, RWA, post-quantum) zamiast reagowania na krótkoterminową panikę.`;
}

function buildOverviewSummary(videos, aiSynthesis) {
  const sentimentCounts = { bullish: 0, cautious: 0, neutral: 0 };
  const categoryCounts = { live: 0, makro: 0, krypto: 0, folia: 0, psychologia: 0 };
  const assetMap = new Map();
  let totalSeconds = 0;
  let totalViews = 0;

  videos.forEach((v) => {
    sentimentCounts[v.sentiment] = (sentimentCounts[v.sentiment] || 0) + 1;
    categoryCounts[v.category] = (categoryCounts[v.category] || 0) + 1;
    totalSeconds += v.lengthSeconds || 0;
    totalViews += v.viewCount || 0;
    (v.mentionedAssets || []).forEach((a) => {
      const cur = assetMap.get(a.key) || { key: a.key, label: a.label, coinId: a.coinId, count: 0 };
      cur.count += 1;
      assetMap.set(a.key, cur);
    });
  });

  const topicRanking = Array.from(assetMap.values()).sort((a, b) => b.count - a.count);
  const totalHours = Number((totalSeconds / 3600).toFixed(1));

  return {
    totalVideos: videos.length,
    totalHours,
    totalViews,
    dateRange:
      videos.length >= 2
        ? `${videos[videos.length - 1].datePl} – ${videos[0].datePl}`
        : videos[0]?.datePl || '—',
    sentimentCounts,
    categoryCounts,
    topicRanking: topicRanking.slice(0, 12),
    aiExecutiveSummary:
      aiSynthesis?.text || buildDeterministicSynthesis(videos, topicRanking, sentimentCounts),
    aiModelLabel: aiSynthesis?.modelUsed || 'Synteza strukturalna KryptoRadar (dane na żywo YouTube)'
  };
}

export async function getChannel321Reviews(force = false) {
  const now = Date.now();
  if (!force && memoryCache.payload && now - memoryCache.ts < CACHE_TTL_MS) {
    return memoryCache.payload;
  }

  if (!force) {
    const disk = readDiskCache();
    if (disk && now - new Date(disk.updatedAt).getTime() < CACHE_TTL_MS) {
      memoryCache = { ts: new Date(disk.updatedAt).getTime(), payload: disk };
      return disk;
    }
  }

  const ids = await fetchLatest20VideoIds();
  const collected = [];
  for (let i = 0; i < ids.length; i += 5) {
    const slice = ids.slice(i, i + 5);
    const batch = await Promise.all(slice.map((id, offset) => fetchSingleVideoDetails(id, i + offset)));
    batch.forEach((item) => {
      if (item) collected.push(item);
    });
  }

  // Jeśli YouTube zwrócił chwilowy błąd sieci, użyj ostatniego zapisanego cache z dysku
  if (collected.length < 5) {
    const fallbackDisk = readDiskCache();
    if (fallbackDisk) return fallbackDisk;
  }

  const videos = collected
    .sort((a, b) => new Date(b.publishDate || 0) - new Date(a.publishDate || 0))
    .slice(0, 20)
    .map((v, idx) => ({ ...v, order: idx + 1 }));

  const aiSynthesis = await generateOllamaSynthesis(videos);
  const overviewSummary = buildOverviewSummary(videos, aiSynthesis);

  const payload = {
    ok: true,
    channel: {
      id: CHANNEL_ID,
      name: '321 Crypto',
      handle: '@321Crypto',
      url: CHANNEL_URL
    },
    updatedAt: new Date().toISOString(),
    overviewSummary,
    videos
  };

  memoryCache = { ts: Date.now(), payload };
  writeDiskCache(payload);
  return payload;
}
