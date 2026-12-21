import fs from 'fs';
import path from 'path';

const DEFAULT_OLLAMA_URL = process.env.OLLAMA_URL || 'http://127.0.0.1:11434';
const DEFAULT_GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const DEFAULT_GROQ_MODEL = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';
const DEFAULT_OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || 'meta-llama/llama-3.3-70b-instruct:free';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 godzin

const YT_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  'Accept-Language': 'pl-PL,pl;q=0.9,en;q=0.8',
  Cookie: 'CONSENT=YES+cb; SOCS=CAISHAgBEhJnd3NfMjAyMzA4MTAtMF9SQzIaAmVuIAEaBgiAo_CmBg'
};

export const YOUTUBE_CHANNELS = {
  c321: {
    key: 'c321',
    tabKey: 'crypto321',
    id: 'UClf1NZB9mFLnMDiwVWsBi9w',
    name: '321 Crypto',
    shortName: '321 Crypto',
    handle: '@321Crypto',
    lang: 'pl',
    url: 'https://www.youtube.com/@321Crypto',
    cacheFile: 'channel-321-cache.json',
    synthesisFocus:
      '1) Jaka jest główna teza cyklu BTC i makro (Q1–Q2 2027, S&P 500, DXY, Fed, dług AI) w tych 20 odcinkach? 2) Na jakie najważniejsze ryzyka praktyczne (np. Binance w Polsce, banki/CDS, portfele) i okazje (altcoiny, DCA, psychologia) zwraca uwagę autor?'
  },
  ec: {
    key: 'ec',
    tabKey: 'ec',
    id: 'UCXfUD2z__kPrXnrMlizE18Q',
    name: 'Encyklopedia Kryptowalut',
    shortName: 'EC',
    handle: '@EncyklopediaKryptowalut',
    lang: 'pl',
    url: 'https://www.youtube.com/@EncyklopediaKryptowalut',
    cacheFile: 'channel-ec-cache.json',
    synthesisFocus:
      '1) Jakie główne scenariusze cenowe dla Bitcoina (BTC), Ethereum (ETH) i rynku krypto dominują w tych 20 odcinkach? 2) Na jakie kluczowe ryzyka prawno-podatkowe, regulacyjne i technologiczne (np. DAC8/skarbówka, zamknięcie Binance PL, komputery kwantowe/Q-Day, stopy Fed, bezpieczeństwo) zwraca uwagę autor?'
  },
  itc: {
    key: 'itc',
    tabKey: 'itc',
    id: 'UCRvqjQPSeaWn-uEx-w0XOIg',
    name: 'Into The Cryptoverse (Benjamin Cowen)',
    shortName: 'IntoTheCryptoverse',
    handle: '@intothecryptoverse',
    lang: 'en',
    url: 'https://www.youtube.com/channel/UCRvqjQPSeaWn-uEx-w0XOIg',
    cacheFile: 'channel-itc-cache.json',
    synthesisFocus:
      '1) Jakie ilościowe modele cykli BTC, dominacji BTC.D, relacji ALT/BTC oraz pasm ryzyka dominują w ostatnich 20 filmach Benjamina Cowena? 2) Jakie wnioski dla makro (Fed, stopy, płynność, recesja) i momentu rotacji kapitału z BTC na altcoiny wynikają z tych nagrań?'
  },
  coinbureau: {
    key: 'coinbureau',
    tabKey: 'coinbureau',
    id: 'UCqK_GSMbpiV8spgD3ZGloSw',
    name: 'Coin Bureau',
    shortName: 'Coin Bureau',
    handle: '@CoinBureau',
    lang: 'en',
    url: 'https://www.youtube.com/@CoinBureau',
    cacheFile: 'channel-coinbureau-cache.json',
    synthesisFocus:
      '1) Które projekty z Top 100, zmiany tokenomiki oraz katalizatory fundamentalne omawia Coin Bureau w ostatnich 20 filmach? 2) Jakie główne ryzyka regulacyjne (SEC, MiCA, ETF-y, podatki, bezpieczeństwo) oraz makroekonomiczne sygnalizuje ten kanał inwestorom?'
  },
  altcoindaily: {
    key: 'altcoindaily',
    tabKey: 'altcoindaily',
    id: 'UCbLhGKVY-bJPcawebgtNfbw',
    name: 'Altcoin Daily',
    shortName: 'Altcoin Daily',
    handle: '@AltcoinDaily',
    lang: 'en',
    url: 'https://www.youtube.com/@AltcoinDaily',
    cacheFile: 'channel-altcoindaily-cache.json',
    synthesisFocus:
      '1) Jakie gorące narracje detaliczne (AI, RWA, ETF-y, Layer 1/2, altcoiny) i sygnały nastrojów ulicy dominują w ostatnich 20 materiałach Altcoin Daily? 2) Czy ton kanału wskazuje na narastające FOMO i rotację w altcoiny, czy na ostrzeżenia makro i defensywę wokół BTC?'
  },
  phil: {
    key: 'phil',
    tabKey: 'phil',
    id: 'UCQpBmjL9kJ768fty4tbqa6Q',
    name: 'Phil Konieczny',
    shortName: 'Phil Konieczny',
    handle: '@PhilKonieczny',
    lang: 'pl',
    url: 'https://www.youtube.com/@PhilKonieczny',
    cacheFile: 'channel-phil-cache.json',
    synthesisFocus:
      '1) Jakie kluczowe trendy dla Bitcoina, altcoinów, złota/surowców oraz rynków globalnych dominują w ostatnich 20 odcinkach Phila Koniecznego (w tym Crypto News)? 2) Na jakie zagrożenia dla polskich inwestorów, błędy psychologiczne i zasady ochrony kapitału zwraca uwagę autor?'
  },
  glassnode: {
    key: 'glassnode',
    tabKey: 'glassnode',
    id: 'UCDq7GjSes-8kQn_Vcg35jfA',
    name: 'Glassnode (On-Chain)',
    shortName: 'Glassnode',
    handle: '@glassnode',
    lang: 'en',
    url: 'https://www.youtube.com/@glassnode',
    cacheFile: 'channel-glassnode-cache.json',
    synthesisFocus:
      '1) Co pokazują twarde dane on-chain z ostatnich 20 materiałów Glassnode (wolumeny Spot ETF, zachowanie długoterminowych LTH vs STH, przepływy na giełdach, MVRV i zyski zrealizowane)? 2) Czy struktura kapitału instytucjonalnego i wielorybów wspiera akumulację i wybicie, czy sygnalizuje dystrybucję?'
  }
};

export const CHANNEL_ALIASES = {
  crypto321: 'c321',
  c321: 'c321',
  ec: 'ec',
  itc: 'itc',
  intothecryptoverse: 'itc',
  coinbureau: 'coinbureau',
  altcoindaily: 'altcoindaily',
  phil: 'phil',
  philkonieczny: 'phil',
  glassnode: 'glassnode'
};

export function resolveChannelKey(slug) {
  const norm = String(slug || '').toLowerCase().trim();
  return CHANNEL_ALIASES[norm] || null;
}

// Zweryfikowane notatki z ręcznej inspekcji wybranych odcinków bez wstępnego opisu tekstowego na YouTube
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
    toolsUsed: ['Psychologia', 'Zarządzanie pozycją', 'Cykle rynkowe']
  }
};

const ASSET_PATTERNS = [
  { key: 'BTC', label: 'BTC', coinId: 'bitcoin', re: /\b(btc|bitcoin|bitcoina|bitcoinem)\b/i },
  { key: 'ETH', label: 'ETH', coinId: 'ethereum', re: /\b(eth|ethereum|etheruem)\b/i },
  { key: 'SOL', label: 'SOL', coinId: 'solana', re: /\b(sol|solana|solany)\b/i },
  { key: 'AVAX', label: 'AVAX', coinId: 'avalanche-2', re: /\b(avax|avalanche)\b/i },
  { key: 'ENA', label: 'ENA', coinId: 'ethena', re: /\b(ena|ethena)\b/i },
  { key: 'XRP', label: 'XRP', coinId: 'ripple', re: /\b(xrp|ripple)\b/i },
  { key: 'SUI', label: 'SUI', coinId: 'sui', re: /\b(sui)\b/i },
  { key: 'SEI', label: 'SEI', coinId: 'sei-network', re: /\b(sei)\b/i },
  { key: 'TAO', label: 'TAO', coinId: 'bittensor', re: /\b(tao|bittensor)\b/i },
  { key: 'HYPE', label: 'HYPE', coinId: 'hyperliquid', re: /\b(hype|hyperliquid)\b/i },
  { key: 'ZRO', label: 'ZRO', coinId: 'layerzero', re: /\b(zro|layerzero)\b/i },
  { key: 'ADA', label: 'ADA', coinId: 'cardano', re: /\b(ada|cardano)\b/i },
  { key: 'LINK', label: 'LINK', coinId: 'chainlink', re: /\b(link|chainlink)\b/i },
  { key: 'SP500', label: 'S&P 500', coinId: null, re: /(s&p\s*500|sp500)/i },
  { key: 'DXY', label: 'DXY / Dolar', coinId: null, re: /\b(dxy|indeks\w*\s+dolara|do dolara|dolar[aie]?)\b/i },
  { key: 'GOLD', label: 'Złoto / Metale', coinId: null, re: /\b(gold|złot[aou]|srebr[aou]|metale)\b/i },
  { key: 'USDPLN', label: 'USD/PLN', coinId: null, re: /(usd[\s/~-]*pln|pln\s+usd|złotówk)/i },
  { key: 'FED', label: 'Fed / Stopy / CPI', coinId: null, re: /\b(fed|fomc|cpi|obligacj|stopy|stóp|ecb|recesj|cds|private credit|inflacj)\b/i },
  { key: 'AI', label: 'AI / NVDA / MSTR', coinId: null, re: /\b(nvidia|nvda|oracle|intel|amd|mstr|openai|antropic|anthropic|dług\w*\s+ai|kredyt\w*\s+ai|akcje\s+ai|sztuczn\w*\s+inteligenc|chipów)\b/i },
  { key: 'QUANTUM', label: 'Kwantowe / Q-Day', coinId: null, re: /\b(kwantow|quantum|q-day|szyfrowani|post-quantum)\b/i },
  { key: 'ONCHAIN', label: 'On-Chain / MVRV / Wieloryby', coinId: null, re: /\b(on-chain|onchain|mvrv|sopr|lth|sth|whale|wieloryb|realized|exchange flow|liquidity|płynność|glassnode|supply)\b/i },
  { key: 'ETF', label: 'Spot ETF / Instytucje', coinId: null, re: /\b(etf|blackrock|ibit|fidelity|institutional|instytucj|wall street|treasury)\b/i },
  { key: 'BTCD', label: 'Dominacja BTC.D / ALT/BTC', coinId: null, re: /\b(dominance|dominacj|btc\.d|alt\/btc|altseason|altcoin season|eth\/btc)\b/i },
  { key: 'TAX', label: 'DAC8 / SEC / MiCA / Podatki', coinId: null, re: /\b(dac8|skarbówk|fiskus|podatk|tax harvesting|paycointax|binance|mica|sec|regulation|regulacj|kucoin|okx|ledger|trezor|cbdc|cex|dex|bik|bank[ióa]|tornado cash)\b/i }
];

const SKIP_CHAPTER_RE = /(panel partnera|reklama|tangem|zrzutka|swissborg|sponsor|afiliac|wstęp|intro|komentarze|podsumowanie|zakończenie|książk|disclaimer|outro|merch|giveaway)/i;

const memoryCaches = new Map();

function getCachePath(cacheFile) {
  const localDir = path.join(process.cwd(), '.data');
  try {
    if (!fs.existsSync(localDir)) fs.mkdirSync(localDir, { recursive: true });
    return path.join(localDir, cacheFile);
  } catch {
    return path.join('/tmp', cacheFile);
  }
}

const CACHE_VERSION = 7;

function readDiskCache(cacheFile) {
  try {
    const fp = getCachePath(cacheFile);
    if (!fs.existsSync(fp)) return null;
    const raw = JSON.parse(fs.readFileSync(fp, 'utf8'));
    if (raw?.videos?.length >= 10 && raw?.cacheVersion === CACHE_VERSION) return raw;
  } catch {
    // ignore
  }
  return null;
}

function writeDiskCache(cacheFile, data) {
  try {
    fs.writeFileSync(getCachePath(cacheFile), JSON.stringify(data, null, 2), 'utf8');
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

const PROMO_LINE_RE =
  /(research,\s*direct access|explore my free|into the cryptoverse premium|schedule a one-on-one|speaking engagements|join the coin bureau|coin bureau club|coin bureau community|welcome to ["„]?chart of the week|this series offers bite|akcja charytatywna|strefę vip|zapisz się za darmo|z czego jeszcze warto korzysta|tu kupisz kryptowaluty|zakopanego|apartamentów|grupa niezależnych inwestorów|zapraszam do śledzenia|kontakt biznesowy|nie mam czasu na nagrywanie|dużej ilości maili|wyłącznie o kontakt biznesowy|uokik|autopromocj|wytycznymi uokik|_____|subscribe to|sign up|not financial advice|for entertainment|follow us|follow me|check out our|use code|business inquiries|sponsor|affiliate|merch|newsletter|telegram|discord|twitter|instagram|tiktok|download our|glassnode studio|start your free trial|get \d+% off|referral|ledger|tangem|bybit|okx|binance|kraken)/i;

const enToPlCache = new Map();

function splitForTranslate(text, maxLen = 400) {
  if (text.length <= maxLen) return [text];
  const sentences = text.match(/[^.!?]+[.!?]*\s*/g) || [text];
  const out = [];
  let buf = '';
  for (const s of sentences) {
    const p = s.trim();
    if (!p) continue;
    if (p.length > maxLen) {
      if (buf) {
        out.push(buf);
        buf = '';
      }
      let start = 0;
      while (start < p.length) {
        let end = Math.min(p.length, start + maxLen);
        if (end < p.length) {
          const sp = p.lastIndexOf(' ', end);
          if (sp > start + 50) end = sp;
        }
        const sub = p.slice(start, end).trim();
        if (sub) out.push(sub);
        start = end;
      }
      continue;
    }
    const cand = buf ? `${buf} ${p}` : p;
    if (cand.length <= maxLen) buf = cand;
    else {
      if (buf) out.push(buf);
      buf = p;
    }
  }
  if (buf) out.push(buf);
  return out.length ? out : [text.slice(0, maxLen)];
}

async function translateEnChunkToPl(chunk) {
  if (enToPlCache.has(chunk)) return enToPlCache.get(chunk);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=en|pl`;
    const res = await fetch(url, {
      cache: 'no-store',
      signal: controller.signal,
      headers: { Accept: 'application/json' }
    });
    if (!res.ok) return chunk;
    const json = await res.json();
    const tr = json?.responseData?.translatedText;
    if (
      typeof tr === 'string' &&
      tr.trim() &&
      !tr.includes('MYMEMORY WARNING') &&
      !tr.includes('QUERY LENGTH LIMIT')
    ) {
      const val = tr.trim();
      if (enToPlCache.size > 1500) enToPlCache.clear();
      enToPlCache.set(chunk, val);
      return val;
    }
    return chunk;
  } catch {
    return chunk;
  } finally {
    clearTimeout(timer);
  }
}

async function translateEnToPl(text) {
  const clean = String(text || '').trim();
  if (!clean) return clean;
  if (enToPlCache.has(clean)) return enToPlCache.get(clean);
  const chunks = splitForTranslate(clean.slice(0, 900), 400);
  const translated = [];
  for (const ch of chunks) {
    translated.push(await translateEnChunkToPl(ch));
  }
  const joined = translated.join(' ').trim();
  enToPlCache.set(clean, joined);
  return joined;
}

function decodeXmlEntities(s = '') {
  return String(s)
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

function extractChaptersFromDesc(rawDesc = '') {
  const chapters = [];
  const lines = String(rawDesc).split('\n');
  for (const line of lines) {
    const m = line.trim().match(/^(?:\d{1,2}:)?\d{1,2}:\d{2}\s*[-–—|]?\s*(.+)$/);
    if (m) {
      const label = m[1].replace(/https?:\/\/\S+/g, '').trim();
      if (label.length >= 3 && label.length <= 90 && !SKIP_CHAPTER_RE.test(label) && !PROMO_LINE_RE.test(label)) {
        chapters.push(label);
      }
    }
  }
  return [...new Set(chapters)].slice(0, 10);
}

function cleanDescriptionBlock(rawDesc = '') {
  const stopSection =
    rawDesc.split(
      /Zanim dol|Zanim doł|POWIADOMIENIA|PONIŻEJ ZNAJDZIESZ|👉🏆PREMIUM|⚠️ Informacje o współpracach|Linki z filmu:|➔ Moja książka|Spis treści:|Rozdziały:|Timestamps:|Chapters:|Disclaimer:|DISCLAIMER|Sources:|Watch next|Related videos/i
    )[0] || '';
  const keptLines = stopSection
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => {
      if (!l || l.length < 18) return false;
      if (/^https?:\/\//i.test(l) || /^[*_=—-]{4,}$/.test(l)) return false;
      if (/^(?:\d{1,2}:)?\d{1,2}:\d{2}\s/.test(l)) return false;
      if (/^[➔👉🔥🚨💰📲✅⚡📱🛒🔴🟢💎👇📌🎯🎁⭐️⭐]/.test(l)) return false;
      if (/https?:\/\/\S+/i.test(l) && l.replace(/https?:\/\/\S+/gi, '').trim().length < 35) return false;
      if (PROMO_LINE_RE.test(l)) return false;
      return true;
    });

  const cleaned = keptLines
    .join(' ')
    .replace(/Zapraszam na film\.?/gi, '')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\*{2,}/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return PROMO_LINE_RE.test(cleaned) && cleaned.length < 180 ? '' : cleaned;
}

function extractSentences(text) {
  if (!text) return [];
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 20);
}

function classifyVideo(title, text, chapters, channelKey) {
  const combined = `${title} ${text} ${chapters.join(' ')}`;
  const isLive = /\blive\b|brygada tygrysa|livestream/i.test(title);
  const hasRegTax = /dac8|skarbówk|fiskus|podatk|mica|binance|kucoin|zbanowan|cbdc|ustaw|regulac|\bsec\b|lawsuit|regulation|withdraw|tornado cash|tax|ban/i.test(combined);
  const hasOnChain = /on-chain|onchain|mvrv|sopr|etf volume|spot etf|lth|sth|realized|options|futures|whale|glassnode|supply|outflow|inflow/i.test(combined);
  const hasQuantumSec = /kwantow|quantum|q-day|szyfrowani|bezpiecz|wyciek|ledger|trezor|dragan|atak|hack|security|wallet|scam/i.test(combined);
  const hasFolia = /foli[aąie]|mięso|jackowski|komuniś|circuit breaker|trace act|big short/i.test(combined);
  const hasPsych = /psychologi|dca|marketing|uśrednian|mindset|portfolio|strategy|risk metric|patience|cycle/i.test(combined);
  const hasMakro = /s&p|sp500|dxy|fed|fomc|obligacj|cds|bank|gold|złot|recesj|recession|liquidity|inflation|interest rate|cpi|yield|treasury|flood akcji|nvidia|ecb|stóp|stopy|dolar|trump|chin|macro|makro/i.test(combined);

  let category = 'krypto';
  let categoryLabel = 'Analiza BTC i Altcoinów';
  if (isLive) {
    category = 'live';
    categoryLabel = channelKey === 'c321' ? 'LIVE + Brygada Tygrysa' : 'LIVE / Transmisja';
  } else if (channelKey === 'glassnode' && hasOnChain) {
    category = 'folia';
    categoryLabel = 'On-Chain / ETF / Wieloryby';
  } else if ((channelKey === 'ec' || channelKey === 'coinbureau' || channelKey === 'phil') && hasRegTax) {
    category = 'folia';
    categoryLabel = 'Regulacje / Podatki / MiCA';
  } else if ((channelKey === 'ec' || channelKey === 'coinbureau' || channelKey === 'phil') && hasQuantumSec) {
    category = 'psychologia';
    categoryLabel = 'Bezpieczeństwo / Kwantowe';
  } else if (hasFolia) {
    category = 'folia';
    categoryLabel = 'Folia / Ryzyka systemowe';
  } else if (hasMakro) {
    category = 'makro';
    categoryLabel = 'Makro · Fed · Płynność';
  } else if (hasPsych) {
    category = 'psychologia';
    categoryLabel = channelKey === 'itc' ? 'Cykle i Ryzyko (Quant)' : 'Psychologia i DCA';
  }

  let sentiment = 'neutral';
  let sentimentLabel = 'Analityczny / Edukacyjny';
  if (/koniec fud|bycze|ultra okazja|pump|nie dzisiaj|plan bez zmian|okazje rynkowe|odbicie|lepszą inwestycją|hoss|wzrost|bullish|breakout|rally|altseason|surge|parabolic|accumulation|inflow|adoption|undervalued|all-time high|ath|buy signal|massive upside|next 10x|skyrocket/i.test(combined)) {
    sentiment = 'bullish';
    sentimentLabel = 'Szansa / Byczy impuls';
  } else if (/zamyka konta|kryzys|fud|bat|recesj|50k|38\s*000|wyciek|zagrożen|opóźnieni|big short|circuit breaker|zamrozi|skarbówk|najgorszy|zniszczyć|straty|zbanowan|ostrzega|spadk|crash|warning|bearish|recession|bleed|capitulation|outflow|sell-off|bubble|danger|collapse|lawsuit|hack|dump|fear|correction|withdraw|risk|crisis|bear market/i.test(combined)) {
    sentiment = 'cautious';
    sentimentLabel = 'Ostrzegawczy / Ryzyko';
  }

  const mentionedAssets = [];
  ASSET_PATTERNS.forEach((ap) => {
    if (ap.re.test(combined)) {
      mentionedAssets.push({ key: ap.key, label: ap.label, coinId: ap.coinId });
    }
  });
  if (mentionedAssets.length === 0) {
    mentionedAssets.push({ key: 'BTC', label: 'BTC', coinId: 'bitcoin' });
  }

  const toolsUsed = [];
  if (/fib|golden pocket|zniesien/i.test(combined)) toolsUsed.push('Fibonacci');
  if (/dywergenc|divergence/i.test(combined)) toolsUsed.push('Dywergencje');
  if (/cykl|cycle|q1|q2|2027|2001|2008|kwartał|risk metric/i.test(combined)) toolsUsed.push('Cykle rynkowe');
  if (/on-chain|mvrv|sopr|etf|lth|sth|whale|glassnode/i.test(combined)) toolsUsed.push('On-Chain / ETF');
  if (/dominance|dominacj|btc\.d|alt\/btc/i.test(combined)) toolsUsed.push('Dominacja BTC.D');
  if (/dca|uśrednian/i.test(combined)) toolsUsed.push('Strategia DCA');
  if (/dac8|skarbówk|podatk|mica|binance|kucoin|\bsec\b|regulation/i.test(combined)) toolsUsed.push('Regulacje / MiCA');
  if (/kwantow|quantum|q-day|ledger|trezor|security/i.test(combined)) toolsUsed.push('Bezpieczeństwo');
  if (/cds|obligacj|dxy|fed|cpi|ecb|sp500|s&p|stóp|liquidity|recession|macro/i.test(combined)) toolsUsed.push('Makro / Płynność');
  if (toolsUsed.length === 0) toolsUsed.push('Analiza rynku krypto');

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
    if (clean.length > 16) {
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

async function fetchLatest20VideoIds(channelId) {
  try {
    const res = await fetch(`https://www.youtube.com/channel/${channelId}/videos?hl=pl&gl=PL`, {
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

  const rssRes = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`, {
    headers: { 'User-Agent': YT_HEADERS['User-Agent'] },
    signal: AbortSignal.timeout(10000)
  });
  const xml = await rssRes.text();
  return [...new Set([...xml.matchAll(/<yt:videoId>([^<]+)<\/yt:videoId>/g)].map((m) => m[1]))].slice(0, 20);
}

function decodeJsonText(s) {
  try {
    return JSON.parse(`"${s.replace(/"/g, '\\"')}"`);
  } catch {
    return s.replace(/\\u0026/g, '&').replace(/\\"/g, '"');
  }
}

function looksUntranslatedEnglish(text = '') {
  const s = String(text || '').trim();
  if (!s) return false;
  if (/[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/.test(s)) return false;
  return /\b(the|and|with|from|this|that|into|will|have|what|why|how|market|crypto|bitcoin|investors|chart|episode|video|warning|crash|rally|analysis)\b/i.test(s);
}

function buildPolishStructuredSummary(channelMeta, title, meta, mergedTools, effectiveChapters) {
  const assetsList = meta.mentionedAssets.slice(0, 4).map((a) => a.label).join(', ');
  const toolsList = mergedTools.slice(0, 3).join(', ');
  const toneDesc =
    meta.sentiment === 'bullish'
      ? 'z akcentem na potencjalne okazje i impulsy wzrostowe'
      : meta.sentiment === 'cautious'
      ? 'w tonie ostrzegawczym z naciskiem na zarządzanie ryzykiem'
      : 'w ujęciu analityczno-edukacyjnym';
  const chapNote = effectiveChapters.length
    ? ` Omawiane segmenty: ${effectiveChapters.slice(0, 4).join(' · ')}.`
    : '';
  return `Program kanału ${channelMeta.name} („${title}”) — materiał z kategorii „${meta.categoryLabel}”, prowadzony ${toneDesc}. Główny nacisk położono na: ${assetsList} oraz metody: ${toolsList}.${chapNote}`;
}

async function enrichPolishEpisodeSummariesWithAi(videos, channelMeta) {
  if (!videos.length) return videos;
  const needPolish = videos.filter(
    (v) => channelMeta.lang === 'en' || looksUntranslatedEnglish(v.shortReport) || !v.hasAuthorSummary
  );
  if (!needPolish.length) return videos;

  const linesIn = videos
    .map(
      (v, idx) =>
        `${idx + 1}|Tytuł: ${v.title}${v.rawEditorial ? ` | Opis: ${v.rawEditorial.slice(0, 170)}` : ''}${
          v.chapters?.length ? ` | Rozdziały: ${v.chapters.slice(0, 4).join(', ')}` : ''
        }`
    )
    .join('\n');

  const prompt = `Jesteś polskim redaktorem finansowym aplikacji KryptoRadar PL.
Dla każdego z poniższych ${videos.length} odcinków kanału YouTube "${channelMeta.name}" napisz zwięzłe, merytoryczne streszczenie WYŁĄCZNIE W JĘZYKU POLSKIM (1–2 konkretne zdania o tym, o czym jest program i jaki wniosek płynie dla inwestora — ZERO angielskich zdań, ZERO reklam).
Zwróć dokładnie ${videos.length} linii w formacie:
NUMER|Streszczenie po polsku

Odcinki:
${linesIn}

Streszczenia po polsku (każda linia NUMER|tekst):`;

  // Wywołujemy lokalną Ollamę lub chmurowe API bez spłaszczania nowych linii
  let rawLinesText = '';
  try {
    const res = await fetch(`${DEFAULT_OLLAMA_URL}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'llama3.1:8b',
        prompt,
        stream: false,
        options: { temperature: 0.2, num_predict: 620 }
      }),
      signal: AbortSignal.timeout(16000)
    });
    if (res.ok) {
      const json = await res.json();
      rawLinesText = String(json.response || '');
    }
  } catch {
    // brak lokalnej Ollamy -> spróbuj chmury
  }

  if (!rawLinesText) {
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (apiKey) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(DEFAULT_GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ role: 'user', parts: [{ text: prompt }] }],
              generationConfig: { temperature: 0.2, maxOutputTokens: 1100 }
            }),
            signal: AbortSignal.timeout(22000)
          }
        );
        if (res.ok) {
          const json = await res.json();
          rawLinesText = json.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('\n') || '';
        }
      } catch {
        // ignore
      }
    }
  }

  if (!rawLinesText && process.env.GROQ_API_KEY) {
    try {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`
        },
        body: JSON.stringify({
          model: DEFAULT_GROQ_MODEL,
          temperature: 0.2,
          max_tokens: 1100,
          messages: [{ role: 'user', content: prompt }]
        }),
        signal: AbortSignal.timeout(20000)
      });
      if (res.ok) {
        const json = await res.json();
        rawLinesText = json.choices?.[0]?.message?.content || '';
      }
    } catch {
      // ignore
    }
  }

  if (!rawLinesText) return videos;

  const byNum = new Map();
  rawLinesText.split('\n').forEach((line) => {
    const m = line.trim().match(/^(\d{1,2})\s*[|:\-–]\s*(.+)$/);
    if (m) {
      const n = Number(m[1]);
      const txt = m[2].replace(/\*\*/g, '').trim();
      if (n >= 1 && n <= videos.length && txt.length >= 28 && !looksUntranslatedEnglish(txt)) {
        byNum.set(n, txt);
      }
    }
  });

  if (byNum.size === 0) return videos;

  return videos.map((v, idx) => {
    const aiPl = byNum.get(idx + 1);
    if (!aiPl) return v;
    const sents = extractSentences(aiPl);
    const nextTakeaways = sents.length
      ? [
          ...sents.slice(0, 2),
          `Kluczowe aktywa i kontekst: ${(v.mentionedAssets || [])
            .slice(0, 4)
            .map((a) => a.label)
            .join(', ')} (${(v.toolsUsed || []).slice(0, 3).join(', ')}).`
        ]
      : v.takeaways;
    return {
      ...v,
      shortReport: aiPl,
      takeaways: nextTakeaways.slice(0, 3),
      hasAuthorSummary: true
    };
  });
}

async function buildVideoRecord({
  videoId,
  title,
  publishDate,
  lengthSeconds = 0,
  viewCount = 0,
  rawDesc = '',
  chapters = [],
  index = 0,
  channelMeta
}) {
  const summaryBlock = cleanDescriptionBlock(rawDesc);
  const effectiveChapters = chapters.length ? chapters : extractChaptersFromDesc(rawDesc);
  const verified = VERIFIED_EPISODE_NOTES[videoId];
  const meta = classifyVideo(title, `${summaryBlock} ${rawDesc.slice(0, 450)}`, effectiveChapters, channelMeta.key);
  const mergedTools = [...new Set([...(verified?.toolsUsed || []), ...meta.toolsUsed])].slice(0, 5);

  let effectiveSummary = '';
  let takeaways = [];

  if (channelMeta.lang === 'en') {
    // Gwarantowana polska baza streszczenia (wzbogacana następnie zbiorczo przez lokalną Ollamę / Gemini w 1 zapytaniu)
    effectiveSummary = buildPolishStructuredSummary(channelMeta, title, meta, mergedTools, effectiveChapters);
    takeaways = [
      `Kategoria analizy: ${meta.categoryLabel} · ton materiału: ${meta.sentimentLabel}.`,
      `Omawiane aktywa i wskaźniki: ${meta.mentionedAssets
        .slice(0, 4)
        .map((a) => a.label)
        .join(', ')} (${mergedTools.slice(0, 3).join(', ')}).`
    ];
    if (effectiveChapters.length) {
      takeaways.push(`Segmenty odcinka: ${effectiveChapters.slice(0, 4).join(' · ')}.`);
    }
  } else {
    effectiveSummary =
      summaryBlock.length >= 45
        ? summaryBlock
        : verified?.review || buildPolishStructuredSummary(channelMeta, title, meta, mergedTools, effectiveChapters);

    takeaways =
      verified?.takeaways && summaryBlock.length < 45
        ? verified.takeaways
        : buildTakeawaysFromDescription(title, effectiveSummary, effectiveChapters);
  }

  return {
    order: index + 1,
    id: videoId,
    title,
    url: `https://www.youtube.com/watch?v=${videoId}`,
    thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    publishDate,
    datePl: formatDatePl(publishDate),
    lengthSeconds,
    durationLabel: lengthSeconds ? formatDurationPl(lengthSeconds) : 'YouTube',
    viewCount,
    viewsFormatted: viewCount ? `${viewCount.toLocaleString('pl-PL')} wyśw.` : '—',
    category: meta.category,
    categoryLabel: meta.categoryLabel,
    sentiment: meta.sentiment,
    sentimentLabel: meta.sentimentLabel,
    shortReport: effectiveSummary,
    rawEditorial: summaryBlock.slice(0, 260),
    takeaways,
    mentionedAssets: meta.mentionedAssets,
    toolsUsed: mergedTools,
    chapters: effectiveChapters,
    hasAuthorSummary: summaryBlock.length >= 45 || Boolean(verified)
  };
}

/**
 * Podstawowe, odporne na limity 429 pobieranie 15 najnowszych filmów przez oficjalny Atom RSS YouTube
 * (1 zapytanie HTTP na kanał zawiera ID, tytuł, datę, wyświetlenia oraz pełny opis z rozdziałami).
 */
async function fetchVideosFromOfficialRss(channelMeta) {
  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelMeta.id}`, {
    headers: { 'User-Agent': YT_HEADERS['User-Agent'] },
    signal: AbortSignal.timeout(12000)
  });
  if (!res.ok) throw new Error(`YouTube RSS HTTP ${res.status}`);
  const xml = await res.text();
  const entryBlocks = xml.match(/<entry>[\s\S]*?<\/entry>/g) || [];
  const parsed = entryBlocks.slice(0, 20).map((block) => {
    const idM = block.match(/<yt:videoId>([^<]+)<\/yt:videoId>/);
    const titleM = block.match(/<title>([\s\S]*?)<\/title>/);
    const pubM = block.match(/<published>([^<]+)<\/published>/);
    const descM = block.match(/<media:description>([\s\S]*?)<\/media:description>/);
    const viewsM = block.match(/<media:statistics[^>]*views="(\d+)"/);
    return {
      videoId: idM ? idM[1].trim() : '',
      title: titleM ? decodeXmlEntities(titleM[1]).trim() : '',
      publishDate: pubM ? pubM[1].trim() : '',
      viewCount: viewsM ? Number(viewsM[1]) : 0,
      rawDesc: descM ? decodeXmlEntities(descM[1]) : ''
    };
  }).filter((e) => e.videoId && e.title);

  const built = [];
  for (let i = 0; i < parsed.length; i += 4) {
    const slice = parsed.slice(i, i + 4);
    const batch = await Promise.all(
      slice.map((e, offset) =>
        buildVideoRecord({
          videoId: e.videoId,
          title: e.title,
          publishDate: e.publishDate,
          lengthSeconds: 0,
          viewCount: e.viewCount,
          rawDesc: e.rawDesc,
          chapters: [],
          index: i + offset,
          channelMeta
        })
      )
    );
    built.push(...batch);
  }
  return built;
}

async function fetchSingleVideoDetails(videoId, index, channelMeta) {
  try {
    const r = await fetch(`https://www.youtube.com/watch?v=${videoId}&hl=pl`, {
      headers: YT_HEADERS,
      signal: AbortSignal.timeout(11000)
    });
    if (!r.ok) return null;
    const html = await r.text();
    const prM = html.match(/var ytInitialPlayerResponse = (\{[\s\S]*?\});(?:var |<\/script>)/);
    if (!prM) return null;
    const pr = JSON.parse(prM[1]);
    const vd = pr.videoDetails || {};
    const mf = pr.microformat?.playerMicroformatRenderer || {};

    const chaptersRaw = [
      ...new Set(
        [...html.matchAll(/"chapterRenderer":\{"title":\{"simpleText":"((?:[^"\\]|\\.)+)"\}/g)].map((m) =>
          decodeJsonText(m[1])
        )
      )
    ];
    const chapters = chaptersRaw.filter((c) => !SKIP_CHAPTER_RE.test(c)).slice(0, 10);

    return buildVideoRecord({
      videoId,
      title: (vd.title || '').trim(),
      publishDate: mf.publishDate || mf.uploadDate || '',
      lengthSeconds: Number(vd.lengthSeconds || 0),
      viewCount: Number(vd.viewCount || 0),
      rawDesc: vd.shortDescription || '',
      chapters,
      index,
      channelMeta
    });
  } catch {
    return null;
  }
}

function sanitizeAiParagraph(raw) {
  let text = (raw || '')
    .replace(/\*\*/g, '')
    .replace(/^#+\s*/gm, '')
    .replace(/\s*\n+\s*/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (text && !/[.!?]$/.test(text)) {
    const lastEnd = Math.max(text.lastIndexOf('.'), text.lastIndexOf('!'), text.lastIndexOf('?'));
    if (lastEnd > 80) text = text.slice(0, lastEnd + 1).trim();
  }
  return text;
}

/**
 * Uniwersalny silnik generowania syntezy AI:
 * 1) Lokalnie: Ollama llama3.1:8b (prywatny model na dysku)
 * 2) W chmurze (Vercel build): Google Gemini API (gemini-2.5-flash) gdy ustawiony GEMINI_API_KEY
 */
export async function runSharedAiPrompt(prompt, maxTokens = 520) {
  // 1. Najpierw lokalny Ollama (błyskawiczny lokalnie, pomijany bez błędu na Vercel)
  try {
    const res = await fetch(`${DEFAULT_OLLAMA_URL}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'llama3.1:8b',
        prompt,
        stream: false,
        options: { temperature: 0.22, num_predict: Math.min(280, maxTokens) }
      }),
      signal: AbortSignal.timeout(10000)
    });
    if (res.ok) {
      const json = await res.json();
      const text = sanitizeAiParagraph(json.response);
      if (text.length >= 80) {
        return { text, modelUsed: 'Ollama llama3.1:8b (lokalny AI)', provider: 'ollama' };
      }
    }
  } catch {
    // Brak lokalnego Ollama — przechodzimy do Gemini API w chmurze
  }

  // 2. Fallback chmurowy na build Vercel: Google Gemini API (GEMINI_API_KEY)
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (apiKey) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(DEFAULT_GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.25, maxOutputTokens: maxTokens }
          }),
          signal: AbortSignal.timeout(18000)
        }
      );
      if (res.ok) {
        const json = await res.json();
        const raw = json.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join(' ') || '';
        const text = sanitizeAiParagraph(raw);
        if (text.length >= 80) {
          return { text, modelUsed: `Google ${DEFAULT_GEMINI_MODEL} (Vercel AI)`, provider: 'gemini' };
        }
      }
    } catch {
      // fallback dalej
    }
  }

  // 3. Darmowe Groq Cloud API (GROQ_API_KEY)
  if (process.env.GROQ_API_KEY) {
    try {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`
        },
        body: JSON.stringify({
          model: DEFAULT_GROQ_MODEL,
          temperature: 0.25,
          max_tokens: maxTokens,
          messages: [{ role: 'user', content: prompt }]
        }),
        signal: AbortSignal.timeout(16000)
      });
      if (res.ok) {
        const json = await res.json();
        const text = sanitizeAiParagraph(json.choices?.[0]?.message?.content || '');
        if (text.length >= 80) {
          return { text, modelUsed: `Groq Free (${DEFAULT_GROQ_MODEL})`, provider: 'groq' };
        }
      }
    } catch {
      // fallback dalej
    }
  }

  // 4. Darmowe OpenRouter Free API (OPENROUTER_API_KEY)
  if (process.env.OPENROUTER_API_KEY) {
    try {
      const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
          'HTTP-Referer': 'https://krypto-radar-trendow.vercel.app',
          'X-Title': 'KryptoRadar'
        },
        body: JSON.stringify({
          model: DEFAULT_OPENROUTER_MODEL,
          temperature: 0.25,
          max_tokens: maxTokens,
          messages: [{ role: 'user', content: prompt }]
        }),
        signal: AbortSignal.timeout(18000)
      });
      if (res.ok) {
        const json = await res.json();
        const text = sanitizeAiParagraph(json.choices?.[0]?.message?.content || '');
        if (text.length >= 80) {
          return { text, modelUsed: `OpenRouter Free (${DEFAULT_OPENROUTER_MODEL})`, provider: 'openrouter' };
        }
      }
    } catch {
      // fallback deterministyczny
    }
  }

  return null;
}

async function generateChannelAiSynthesis(videos, channelMeta) {
  const compactList = videos
    .slice(0, 20)
    .map(
      (v) =>
        `#${v.order} (${v.datePl}) [${v.categoryLabel} | ${v.sentimentLabel}] ${v.title} — ${v.shortReport.slice(0, 240)}`
    )
    .join('\n');

  const prompt = `Jesteś polskim analitykiem rynku kryptowalut i makroekonomii. Poniżej masz 20 najnowszych filmów z kanału YouTube "${channelMeta.name}" (${channelMeta.handle}).
Napisz ZWIĘZŁĄ, KONKRETNĄ syntezę redakcyjną po polsku w jednym płynnym akapicie (dokładnie 4 kompletne zdania, ZWYKŁY TEKST bez gwiazdek **, bez nagłówków i bez wypunktowań, bez zmyślania faktów spoza listy), odpowiadając na dwa wątki:
${channelMeta.synthesisFocus}

Lista 20 filmów:
${compactList}

Synteza (zwykły tekst, 4 pełne zdania po polsku):`;

  return runSharedAiPrompt(prompt, 520);
}

function buildDeterministicSynthesis(videos, topicRanking, sentimentCounts, channelMeta) {
  const topTopics = topicRanking
    .slice(0, 5)
    .map((t) => `${t.label} (${t.count}/${videos.length})`)
    .join(', ');
  return `W ostatnich ${videos.length} filmach kanału ${channelMeta.name} dominuje podejście analityczno-ostrzegawcze (${sentimentCounts.cautious} odcinków ostrzegawczych, ${sentimentCounts.neutral} analitycznych i ${sentimentCounts.bullish} wskazujących potencjalne okazje). Najczęściej omawiane wątki to: ${topTopics}. Materiały łączą bieżące scenariusze cenowe Bitcoina i altcoinów z kluczowymi ryzykami regulacyjnymi, podatkowymi i technologicznymi, zwracając uwagę na dyscyplinę zarządzania kapitałem oraz ochronę środków.`;
}

function buildOverviewSummary(videos, aiSynthesis, channelMeta) {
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
      aiSynthesis?.text || buildDeterministicSynthesis(videos, topicRanking, sentimentCounts, channelMeta),
    aiModelLabel: aiSynthesis?.modelUsed || 'Synteza strukturalna KryptoRadar (dane na żywo YouTube)'
  };
}

export async function getYoutubeChannelReviews(channelKey = 'c321', force = false) {
  const channelMeta = YOUTUBE_CHANNELS[channelKey] || YOUTUBE_CHANNELS.c321;
  const now = Date.now();
  const mem = memoryCaches.get(channelMeta.key);

  if (!force && mem?.payload && now - mem.ts < CACHE_TTL_MS) {
    return mem.payload;
  }

  if (!force) {
    const disk = readDiskCache(channelMeta.cacheFile);
    if (disk && now - new Date(disk.updatedAt).getTime() < CACHE_TTL_MS) {
      memoryCaches.set(channelMeta.key, { ts: new Date(disk.updatedAt).getTime(), payload: disk });
      return disk;
    }
  }

  // 1. Oficjalny Atom RSS YouTube jako główne źródło (1 szybkie zapytanie HTTP, zero limitów 429)
  let collected = [];
  try {
    collected = await fetchVideosFromOfficialRss(channelMeta);
  } catch {
    collected = [];
  }

  // 2. Jeśli RSS nie zwrócił filmów, awaryjnie próbujemy pobrać detale stron wideo
  if (collected.length < 5) {
    try {
      const ids = await fetchLatest20VideoIds(channelMeta.id);
      for (let i = 0; i < ids.length; i += 4) {
        const slice = ids.slice(i, i + 4);
        const batch = await Promise.all(
          slice.map((id, offset) => fetchSingleVideoDetails(id, i + offset, channelMeta))
        );
        batch.forEach((item) => {
          if (item) collected.push(item);
        });
      }
    } catch {
      // ignore
    }
  }

  if (collected.length < 5) {
    const fallbackDisk = readDiskCache(channelMeta.cacheFile);
    if (fallbackDisk) return fallbackDisk;
  }

  const videos = collected
    .sort((a, b) => new Date(b.publishDate || 0) - new Date(a.publishDate || 0))
    .slice(0, 20)
    .map((v, idx) => ({ ...v, order: idx + 1 }))
    .map(({ rawEditorial, ...rest }) => rest);

  // Jedna szybka synteza redakcyjna AI na kanał (~3–5 s lokalnie, < 1 s na Vercel) — brak 36-sekundowego zawieszania przycisku Odśwież
  const aiSynthesis = await generateChannelAiSynthesis(videos, channelMeta);
  const overviewSummary = buildOverviewSummary(videos, aiSynthesis, channelMeta);

  const payload = {
    ok: true,
    cacheVersion: CACHE_VERSION,
    channel: {
      key: channelMeta.key,
      id: channelMeta.id,
      name: channelMeta.name,
      shortName: channelMeta.shortName,
      handle: channelMeta.handle,
      url: channelMeta.url
    },
    updatedAt: new Date().toISOString(),
    overviewSummary,
    videos
  };

  if (videos.length >= 5) {
    memoryCaches.set(channelMeta.key, { ts: Date.now(), payload });
    writeDiskCache(channelMeta.cacheFile, payload);
  }
  return payload;
}

export async function getChannel321Reviews(force = false) {
  return getYoutubeChannelReviews('c321', force);
}

export async function getChannelEcReviews(force = false) {
  return getYoutubeChannelReviews('ec', force);
}

/**
 * Szybki odczyt z cache (RAM/dysk) z bezpiecznym limitem czasu dla AI Zbiorczego,
 * aby synteza 7 kanałów nie blokowała ładowania pierwszej strony.
 */
export async function getChannelForCollective(channelKey, timeoutMs = 9500) {
  const resolved = resolveChannelKey(channelKey);
  if (!resolved) return null;
  const meta = YOUTUBE_CHANNELS[resolved];
  const mem = memoryCaches.get(meta.key);
  if (mem?.payload && Date.now() - mem.ts < CACHE_TTL_MS) {
    return mem.payload;
  }
  const disk = readDiskCache(meta.cacheFile);
  if (disk && Date.now() - new Date(disk.updatedAt).getTime() < CACHE_TTL_MS) {
    memoryCaches.set(meta.key, { ts: new Date(disk.updatedAt).getTime(), payload: disk });
    return disk;
  }
  try {
    return await Promise.race([
      getYoutubeChannelReviews(meta.key, false),
      new Promise((resolve) => setTimeout(() => resolve(disk || null), timeoutMs))
    ]);
  } catch {
    return disk || null;
  }
}
