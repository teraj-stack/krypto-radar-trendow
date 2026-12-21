export const TOP_100_NEWS_DOMAINS = [
  'cointelegraph.com', 'coindesk.com', 'decrypt.co', 'theblock.co', 'blockworks.co',
  'cryptoslate.com', 'beincrypto.com', 'newsbtc.com', 'bitcoinist.com', 'u.today',
  'dlnews.com', 'protos.com', 'ambcrypto.com', 'cryptopotato.com', 'coingape.com',
  'watcher.guru', 'unchainedcrypto.com', 'bankless.com', 'messari.io', 'glassnode.com',
  'crypto.news', 'cryptobriefing.com', 'zycrypto.com', 'coinpedia.org', 'dailyhodl.com',
  'cryptoglobe.com', 'bitcoin.com', 'bitcoinmagazine.com', 'coinjournal.net', 'coincodex.com',
  'coingecko.com', 'coinmarketcap.com', 'defillama.com', 'thedefiant.io', 'rekt.news',
  'milkroad.com', 'cointribune.com', 'finbold.com', 'fxstreet.com', 'tradingview.com',
  'investing.com', 'bloomberg.com', 'reuters.com', 'cnbc.com', 'ft.com',
  'wsj.com', 'forbes.com', 'fortune.com', 'barrons.com', 'marketwatch.com',
  'finance.yahoo.com', 'businessinsider.com', 'techcrunch.com', 'wired.com', 'theverge.com',
  'axios.com', 'economist.com', 'seekingalpha.com', 'benzinga.com', 'fool.com',
  'nasdaq.com', 'etf.com', 'coinglass.com', 'kaiko.com', 'chainalysis.com',
  'elliptic.co', 'nansen.ai', 'arkhamintelligence.com', 'santiment.net', 'intotheblock.com',
  'tokeninsight.com', 'cryptorank.io', 'panewslab.com', 'wublockchain.com', 'foresightnews.pro',
  'jinse.cn', 'coinpost.jp', 'tokenpost.kr', 'blockmedia.co.kr', 'btc-echo.de',
  'journalducoin.com', 'criptonoticias.com', 'diariobitcoin.com', 'portaldobitcoin.com', 'bankier.pl',
  'pb.pl', 'money.pl', 'comparic.pl', 'bitcoin.pl', 'bithub.pl',
  'cryps.pl', 'strefainwestorow.pl', 'parkiet.com', 'businessinsider.com.pl', 'fxmag.pl',
  'rp.pl', 'wnp.pl', 'forsal.pl', 'tokeneo.com', 'beincrypto.pl'
];

export const RSS_SOURCES = [
  { id: 'cointelegraph', name: 'CoinTelegraph', lang: 'EN', url: 'https://cointelegraph.com/rss' },
  { id: 'decrypt', name: 'Decrypt', lang: 'EN', url: 'https://decrypt.co/feed' },
  { id: 'cryptoslate', name: 'CryptoSlate', lang: 'EN', url: 'https://cryptoslate.com/feed/' },
  { id: 'bitcoinist', name: 'Bitcoinist', lang: 'EN', url: 'https://bitcoinist.com/feed/' },
  { id: 'newsbtc', name: 'NewsBTC', lang: 'EN', url: 'https://www.newsbtc.com/feed/' },
  {
    id: 'gnews_pl',
    name: 'Top Serwisy PL (Bankier, PB, Comparic, Bitcoin.pl)',
    lang: 'PL',
    url: 'https://news.google.com/rss/search?q=kryptowaluty+OR+bitcoin+OR+ethereum+OR+solana+OR+altcoiny+OR+MiCA&hl=pl&gl=PL&ceid=PL:pl'
  },
  {
    id: 'gnews_en_major',
    name: 'Top Global Media (Reuters, Bloomberg, CNBC, CoinDesk, The Block)',
    lang: 'EN',
    url: 'https://news.google.com/rss/search?q=(crypto+OR+bitcoin+OR+ethereum+OR+altcoin)+(breakout+OR+rally+OR+ETF+OR+upgrade+OR+regulation)&hl=en-US&gl=US&ceid=US:en'
  },
  {
    id: 'gnews_en_defi',
    name: 'Top 100 Krypto & DeFi (Blockworks, DL News, BeInCrypto, Messari)',
    lang: 'EN',
    url: 'https://news.google.com/rss/search?q=(DeFi+OR+Layer+1+OR+AI+token+OR+Solana+OR+Bittensor+OR+Chainlink)+(surge+OR+partnership+OR+mainnet+OR+inflow)&hl=en-US&gl=US&ceid=US:en'
  }
];

const POSITIVE_KEYWORDS = [
  { term: 'etf', weight: 2.2, tag: 'ETF / instytucje' },
  { term: 'inflow', weight: 2.0, tag: 'Napływ kapitału' },
  { term: 'napływ', weight: 2.0, tag: 'Napływ kapitału' },
  { term: 'breakout', weight: 2.1, tag: 'Wybicie techniczne' },
  { term: 'wybicie', weight: 2.1, tag: 'Wybicie techniczne' },
  { term: 'rally', weight: 1.8, tag: 'Rajd wzrostowy' },
  { term: 'surge', weight: 1.9, tag: 'Silny impuls' },
  { term: 'soar', weight: 1.8, tag: 'Dynamiczny wzrost' },
  { term: 'jump', weight: 1.4, tag: 'Skok ceny' },
  { term: 'bullish', weight: 1.7, tag: 'Nastawienie wzrostowe' },
  { term: 'hossa', weight: 1.8, tag: 'Hossa' },
  { term: 'wzrost', weight: 1.5, tag: 'Wzrost' },
  { term: 'rośnie', weight: 1.5, tag: 'Wzrost' },
  { term: 'rekord', weight: 1.8, tag: 'Nowy rekord' },
  { term: 'all-time high', weight: 1.9, tag: 'Nowy rekord' },
  { term: 'partnership', weight: 1.8, tag: 'Partnerstwo' },
  { term: 'partnerstwo', weight: 1.8, tag: 'Partnerstwo' },
  { term: 'integration', weight: 1.5, tag: 'Integracja' },
  { term: 'upgrade', weight: 1.7, tag: 'Aktualizacja sieci' },
  { term: 'mainnet', weight: 1.8, tag: 'Mainnet' },
  { term: 'adoption', weight: 1.7, tag: 'Adopcja' },
  { term: 'adopcja', weight: 1.7, tag: 'Adopcja' },
  { term: 'institutional', weight: 1.8, tag: 'Kapitał instytucjonalny' },
  { term: 'instytucjonaln', weight: 1.8, tag: 'Kapitał instytucjonalny' },
  { term: 'approval', weight: 2.0, tag: 'Zgoda regulacyjna' },
  { term: 'approved', weight: 2.0, tag: 'Zgoda regulacyjna' },
  { term: 'licencja', weight: 1.6, tag: 'Licencja' },
  { term: 'mica', weight: 1.4, tag: 'Regulacja MiCA' },
  { term: 'buyback', weight: 1.8, tag: 'Skup tokenów' },
  { term: 'burn', weight: 1.5, tag: 'Spalanie podaży' },
  { term: 'accumulation', weight: 1.9, tag: 'Akumulacja' },
  { term: 'akumulacja', weight: 1.9, tag: 'Akumulacja' },
  { term: 'whale', weight: 1.2, tag: 'Aktywność wielorybów' },
  { term: 'launch', weight: 1.3, tag: 'Nowy start produktu' },
  { term: 'listing', weight: 1.7, tag: 'Nowe notowanie' },
  { term: 'rebound', weight: 1.6, tag: 'Odbicie' },
  { term: 'odbicie', weight: 1.6, tag: 'Odbicie' },
  { term: 'recovery', weight: 1.4, tag: 'Powrót popytu' },
  { term: 'outperform', weight: 1.7, tag: 'Przewaga nad rynkiem' }
];

const NEGATIVE_KEYWORDS = [
  { term: 'hack', weight: -2.8, tag: 'Incydent bezpieczeństwa' },
  { term: 'exploit', weight: -2.8, tag: 'Exploit' },
  { term: 'drained', weight: -2.6, tag: 'Wyciek środków' },
  { term: 'atak', weight: -2.4, tag: 'Atak' },
  { term: 'lawsuit', weight: -2.2, tag: 'Pozew' },
  { term: 'pozew', weight: -2.2, tag: 'Pozew' },
  { term: 'bankrupt', weight: -2.8, tag: 'Upadłość' },
  { term: 'upadłość', weight: -2.8, tag: 'Upadłość' },
  { term: 'delist', weight: -2.5, tag: 'Wycofanie z giełdy' },
  { term: 'crash', weight: -2.2, tag: 'Gwałtowny spadek' },
  { term: 'krach', weight: -2.2, tag: 'Krach' },
  { term: 'plunge', weight: -2.0, tag: 'Załamanie' },
  { term: 'tumble', weight: -1.8, tag: 'Silny spadek' },
  { term: 'slump', weight: -1.6, tag: 'Osłabienie' },
  { term: 'spadek', weight: -1.4, tag: 'Spadek' },
  { term: 'spada', weight: -1.4, tag: 'Spadek' },
  { term: 'bearish', weight: -1.6, tag: 'Nastawienie spadkowe' },
  { term: 'bessa', weight: -1.7, tag: 'Bessa' },
  { term: 'outflow', weight: -1.8, tag: 'Odpływ kapitału' },
  { term: 'odpływ', weight: -1.8, tag: 'Odpływ kapitału' },
  { term: 'fraud', weight: -2.6, tag: 'Oszustwo' },
  { term: 'scam', weight: -2.6, tag: 'Ostrzeżenie scam' },
  { term: 'fine', weight: -1.5, tag: 'Kara finansowa' },
  { term: 'kara', weight: -1.5, tag: 'Kara' },
  { term: 'liquidation', weight: -1.4, tag: 'Likwidacje pozycji' },
  { term: 'sell-off', weight: -1.9, tag: 'Wyprzedaż' },
  { term: 'wyprzedaż', weight: -1.9, tag: 'Wyprzedaż' },
  { term: 'warning', weight: -1.2, tag: 'Ostrzeżenie' }
];

const AMBIGUOUS_TICKERS = new Set([
  'ONE', 'TON', 'NEAR', 'SUI', 'LINK', 'RENDER', 'FAST', 'SAFE', 'OPEN', 'GAS',
  'M', 'T', 'B', 'S', 'AI', 'SKY', 'IP', 'RAY', 'RUNE', 'FLOW', 'CORE', 'BEAM',
  'CAT', 'DOG', 'CASH', 'COIN', 'GOLD', 'USD', 'EUR', 'POL', 'LEO', 'CRO', 'OKB'
]);

function decodeXmlEntities(str = '') {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/\s+/g, ' ')
    .trim();
}

function parseRssXml(xml, source) {
  const items = [];
  const itemRegex = /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
  let match;
  while ((match = itemRegex.exec(xml)) !== null) {
    const block = match[1];
    const titleM = block.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
    const linkM = block.match(/<link\b[^>]*>([\s\S]*?)<\/link>/i);
    const descM = block.match(/<description\b[^>]*>([\s\S]*?)<\/description>/i);
    const dateM = block.match(/<pubDate\b[^>]*>([\s\S]*?)<\/pubDate>/i);

    const title = decodeXmlEntities(titleM?.[1] || '');
    if (!title || title.length < 10) continue;

    const link = decodeXmlEntities(linkM?.[1] || '');
    const summary = decodeXmlEntities(descM?.[1] || '').slice(0, 260);
    const publishedAt = dateM?.[1] ? new Date(dateM[1].trim()).getTime() : Date.now();
    const validTs = Number.isFinite(publishedAt) ? publishedAt : Date.now();

    items.push({
      id: `${source.id}-${items.length}-${validTs}`,
      title,
      summary,
      link,
      source: source.name,
      lang: source.lang,
      publishedAt: new Date(validTs).toISOString(),
      publishedTs: validTs
    });
    if (items.length >= 24) break;
  }
  return items;
}

function scoreArticleSentiment(title, summary) {
  const text = `${title} ${summary}`.toLowerCase();
  let score = 0;
  const tags = new Set();

  for (const kw of POSITIVE_KEYWORDS) {
    if (text.includes(kw.term)) {
      score += kw.weight;
      tags.add(kw.tag);
    }
  }
  for (const kw of NEGATIVE_KEYWORDS) {
    if (text.includes(kw.term)) {
      score += kw.weight;
      tags.add(kw.tag);
    }
  }

  const titleLower = title.toLowerCase();
  for (const kw of POSITIVE_KEYWORDS) {
    if (titleLower.includes(kw.term)) score += kw.weight * 0.45;
  }
  for (const kw of NEGATIVE_KEYWORDS) {
    if (titleLower.includes(kw.term)) score += kw.weight * 0.45;
  }

  let sentiment = 'neutral';
  let sentimentLabel = 'Neutralna';
  if (score >= 1.2) {
    sentiment = 'positive';
    sentimentLabel = 'Pozytywna';
  } else if (score <= -1.2) {
    sentiment = 'negative';
    sentimentLabel = 'Ostrzeżenie';
  }

  return {
    sentimentScore: Number(Math.max(-5, Math.min(5, score)).toFixed(2)),
    sentiment,
    sentimentLabel,
    tags: Array.from(tags).slice(0, 3)
  };
}

let newsCache = { ts: 0, articles: [], sourceStats: [] };

export async function fetchLiveCryptoNews(force = false) {
  const now = Date.now();
  if (!force && now - newsCache.ts < 5 * 60 * 1000 && newsCache.articles.length > 0) {
    return newsCache;
  }

  const results = await Promise.all(
    RSS_SOURCES.map(async (src) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7000);
      try {
        const res = await fetch(src.url, {
          cache: 'no-store',
          signal: controller.signal,
          headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' }
        });
        if (!res.ok) return { src, items: [], ok: false };
        const xml = await res.text();
        const items = parseRssXml(xml, src);
        return { src, items, ok: items.length > 0 };
      } catch {
        return { src, items: [], ok: false };
      } finally {
        clearTimeout(timer);
      }
    })
  );

  const seenTitles = new Set();
  const articles = [];
  const sourceStats = [];

  for (const r of results) {
    sourceStats.push({
      id: r.src.id,
      name: r.src.name,
      lang: r.src.lang,
      online: r.ok,
      count: r.items.length
    });
    for (const item of r.items) {
      const normTitle = item.title.toLowerCase().slice(0, 65);
      if (seenTitles.has(normTitle)) continue;
      seenTitles.add(normTitle);
      const sent = scoreArticleSentiment(item.title, item.summary);
      articles.push({ ...item, ...sent, matchedCoins: [] });
    }
  }

  articles.sort((a, b) => b.publishedTs - a.publishedTs);
  newsCache = {
    ts: now,
    articles: articles.slice(0, 140),
    sourceStats,
    catalogSize: TOP_100_NEWS_DOMAINS.length
  };
  return newsCache;
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function mapNewsToCoins(articles, coins) {
  const byCoinId = new Map();
  const now = Date.now();

  const patterns = coins.map((c) => {
    const sym = c.symbol.toUpperCase();
    const nameClean = c.name.trim();
    const terms = [];
    if (nameClean.length >= 4) terms.push(escapeRegex(nameClean));
    if (sym.length >= 3 && !AMBIGUOUS_TICKERS.has(sym)) terms.push(escapeRegex(sym));
    if (sym === 'XRP') terms.push('Ripple');
    if (sym === 'BNB') terms.push('Binance Coin');
    if (sym === 'SOL') terms.push('Solana');
    if (sym === 'ADA') terms.push('Cardano');
    if (sym === 'DOGE') terms.push('Dogecoin');
    if (sym === 'AVAX') terms.push('Avalanche');
    if (sym === 'DOT') terms.push('Polkadot');
    if (sym === 'LINK') terms.push('Chainlink');
    if (sym === 'TON') terms.push('Toncoin');
    if (sym === 'SUI') terms.push('Sui Network', 'Sui blockchain');
    if (sym === 'NEAR') terms.push('NEAR Protocol');
    if (sym === 'HBAR') terms.push('Hedera');
    if (sym === 'UNI') terms.push('Uniswap');
    if (sym === 'AAVE') terms.push('Aave');
    if (sym === 'TAO') terms.push('Bittensor');
    if (sym === 'RENDER') terms.push('Render Network', 'Render Token');
    if (sym === 'POL') terms.push('Polygon');

    const regex = terms.length > 0 ? new RegExp(`\\b(${terms.join('|')})\\b`, 'i') : null;
    return { id: c.id, symbol: sym, name: c.name, regex };
  });

  const enrichedArticles = articles.map((a) => ({ ...a, matchedCoins: [] }));

  for (const art of enrichedArticles) {
    const text = `${art.title} ${art.summary}`;
    const ageHours = Math.max(0.5, (now - art.publishedTs) / 3600000);
    const recencyWeight = Math.exp(-ageHours / 48);

    for (const p of patterns) {
      if (!p.regex) continue;
      if (p.regex.test(text)) {
        art.matchedCoins.push(p.symbol);
        if (!byCoinId.has(p.id)) {
          byCoinId.set(p.id, {
            articles: [],
            weightedSentiment: 0,
            totalWeight: 0,
            positiveCount: 0,
            negativeCount: 0,
            neutralCount: 0,
            catalysts: new Set()
          });
        }
        const entry = byCoinId.get(p.id);
        entry.articles.push(art);
        entry.weightedSentiment += art.sentimentScore * recencyWeight;
        entry.totalWeight += recencyWeight;
        if (art.sentiment === 'positive') entry.positiveCount++;
        else if (art.sentiment === 'negative') entry.negativeCount++;
        else entry.neutralCount++;
        for (const t of art.tags || []) entry.catalysts.add(t);
      }
    }
  }

  let marketPos = 0;
  let marketNeg = 0;
  let marketNeu = 0;
  let marketSum = 0;
  for (const a of enrichedArticles) {
    if (a.sentiment === 'positive') marketPos++;
    else if (a.sentiment === 'negative') marketNeg++;
    else marketNeu++;
    marketSum += a.sentimentScore;
  }
  const marketAvg = enrichedArticles.length ? marketSum / enrichedArticles.length : 0;
  const marketSentimentIndex = Math.round(clamp(50 + marketAvg * 14, 15, 88));

  return {
    articles: enrichedArticles,
    byCoinId,
    marketNewsSummary: {
      total: enrichedArticles.length,
      positive: marketPos,
      neutral: marketNeu,
      negative: marketNeg,
      sentimentIndex: marketSentimentIndex,
      moodLabel:
        marketSentimentIndex >= 60
          ? 'Przewaga pozytywnych informacji'
          : marketSentimentIndex <= 42
          ? 'Ostrożny / przewaga ostrzeżeń'
          : 'Zrównoważony sentyment rynkowy'
    }
  };
}
