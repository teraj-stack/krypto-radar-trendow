import crypto from 'crypto';

/**
 * 5 największych legalnych giełd kryptowalut dostępnych w Polsce i UE
 * z formalną licencją CASP w ramach unijnego rozporządzenia MiCA (2026).
 */
export const EXCHANGES = [
  {
    id: 'okx',
    name: 'OKX Europe',
    shortName: 'OKX',
    regulator: 'MFSA (Malta)',
    entity: 'Okcoin Europe Ltd.',
    micaStatus: 'Licencja MiCA CASP (od I 2025)',
    fiatSupport: ['EUR', 'SEPA Instant', 'Karta'],
    accentColor: '#38BDF8',
    requiresPassphrase: true,
    apiDocsUrl: 'https://www.okx.com/account/my-api',
    readOnlyHint:
      'W panelu OKX wybierz „Create V5 API key”, ustaw wyłącznie uprawnienie „Read” (bez Trade i Withdraw) i podaj własne hasło Passphrase.',
    keyLabels: {
      apiKey: 'API Key',
      apiSecret: 'Secret Key',
      passphrase: 'Passphrase (hasło klucza)'
    }
  },
  {
    id: 'bybit',
    name: 'Bybit EU',
    shortName: 'Bybit',
    regulator: 'FMA (Austria)',
    entity: 'Bybit EU GmbH',
    micaStatus: 'Licencja MiCA CASP (od V 2025)',
    fiatSupport: ['EUR', 'PLN (przez partnerów)', 'SEPA'],
    accentColor: '#F59E0B',
    requiresPassphrase: false,
    apiDocsUrl: 'https://www.bybit.eu/app/user/api-management',
    readOnlyHint:
      'W Bybit EU utwórz „System-generated API Key” z trybem „Read-Only” (tylko odczyt salda i historii, bez uprawnień handlowych).',
    keyLabels: {
      apiKey: 'API Key',
      apiSecret: 'API Secret'
    }
  },
  {
    id: 'coinbase',
    name: 'Coinbase Europe',
    shortName: 'Coinbase',
    regulator: 'CSSF (Luksemburg)',
    entity: 'Coinbase Luxembourg S.A.',
    micaStatus: 'Licencja MiCA CASP (od VI 2025)',
    fiatSupport: ['EUR', 'SEPA', 'Apple Pay / Karta'],
    accentColor: '#3B82F6',
    requiresPassphrase: false,
    apiDocsUrl: 'https://portal.cdp.coinbase.com/access/api',
    readOnlyHint:
      'W Coinbase Developer Platform wygeneruj klucz CDP (ECDSA) z uprawnieniem wyłącznie „View” (odczyt portfela) — bez „Trade” i „Transfer”.',
    keyLabels: {
      apiKey: 'API Key Name (organizations/.../apiKeys/...)',
      apiSecret: 'Private Key (PEM ECDSA)'
    }
  },
  {
    id: 'kraken',
    name: 'Kraken Europe',
    shortName: 'Kraken',
    regulator: 'Central Bank of Ireland',
    entity: 'Payward Europe Solutions Ltd.',
    micaStatus: 'Licencja MiCA CASP (od VI 2025)',
    fiatSupport: ['EUR', 'PLN', 'SEPA Instant'],
    accentColor: '#A78BFA',
    requiresPassphrase: false,
    apiDocsUrl: 'https://pro.kraken.com/app/settings/api',
    readOnlyHint:
      'W Kraken Pro → Settings → API zaznacz wyłącznie „Query funds” (odczyt salda) — pozostaw wszystkie opcje „Orders/Withdraw” odznaczone.',
    keyLabels: {
      apiKey: 'API Key',
      apiSecret: 'Private Key (Base64)'
    }
  },
  {
    id: 'bitstamp',
    name: 'Bitstamp',
    shortName: 'Bitstamp',
    regulator: 'CSSF (Luksemburg)',
    entity: 'Bitstamp Europe S.A.',
    micaStatus: 'Licencja MiCA CASP (UE)',
    fiatSupport: ['EUR', 'USD', 'SEPA Instant'],
    accentColor: '#34D399',
    requiresPassphrase: false,
    apiDocsUrl: 'https://www.bitstamp.net/account/security/api-access/',
    readOnlyHint:
      'W Bitstamp → Security → API Access utwórz klucz z uprawnieniem wyłącznie „Account balances” (odczyt salda, bez zleceń i wypłat).',
    keyLabels: {
      apiKey: 'API Key',
      apiSecret: 'API Secret'
    }
  }
];

export const REGULATORY_NOTE =
  'Lista obejmuje 5 największych globalnych giełd posiadających formalną licencję CASP w ramach unijnego rozporządzenia MiCA (obowiązującego w pełni od lipca 2026 r. z paszportowaniem usług do Polski). Giełdy bez ważnej licencji MiCA w UE (w tym Binance przed uzyskaniem autoryzacji CASP) zostały świadomie wyłączone z tej listy ze względów prawnych.';

export async function fetchJson(url, options = {}, timeoutMs = 8500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const start = Date.now();
  try {
    const res = await fetch(url, {
      ...options,
      cache: 'no-store',
      signal: controller.signal,
      headers: {
        'User-Agent': 'KryptoRadarPL/2.0',
        ...(options.headers || {})
      }
    });
    const latencyMs = Date.now() - start;
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
    return { ok: res.ok, status: res.status, latencyMs, json, text };
  } catch (err) {
    return { ok: false, status: 0, latencyMs: Date.now() - start, error: err.message };
  } finally {
    clearTimeout(timer);
  }
}

let marketsCache = { ts: 0, byExchange: {}, bySymbol: {}, counts: {} };

export async function getExchangeMarketsMap() {
  const now = Date.now();
  if (now - marketsCache.ts < 15 * 60 * 1000 && Object.keys(marketsCache.byExchange).length > 0) {
    return marketsCache;
  }

  const byExchange = {
    okx: new Set(),
    bybit: new Set(),
    coinbase: new Set(),
    kraken: new Set(),
    bitstamp: new Set()
  };

  const [okxRes, bybitRes, cbRes, krakenRes, bsRes] = await Promise.all([
    fetchJson('https://www.okx.com/api/v5/public/instruments?instType=SPOT'),
    fetchJson('https://api.bybit.com/v5/market/instruments-info?category=spot'),
    fetchJson('https://api.exchange.coinbase.com/products'),
    fetchJson('https://api.kraken.com/0/public/AssetPairs'),
    fetchJson('https://www.bitstamp.net/api/v2/trading-pairs-info/')
  ]);

  if (okxRes.ok && Array.isArray(okxRes.json?.data)) {
    for (const item of okxRes.json.data) {
      if (item.baseCcy && ['USDT', 'USDC', 'EUR', 'USD'].includes(item.quoteCcy)) {
        byExchange.okx.add(item.baseCcy.toUpperCase());
      }
    }
  }
  if (bybitRes.ok && Array.isArray(bybitRes.json?.result?.list)) {
    for (const item of bybitRes.json.result.list) {
      if (item.baseCoin && ['USDT', 'USDC', 'EUR', 'USD'].includes(item.quoteCoin)) {
        byExchange.bybit.add(item.baseCoin.toUpperCase());
      }
    }
  }
  if (cbRes.ok && Array.isArray(cbRes.json)) {
    for (const item of cbRes.json) {
      if (
        item.base_currency &&
        ['USD', 'USDC', 'EUR', 'USDT'].includes(item.quote_currency) &&
        item.status === 'online'
      ) {
        byExchange.coinbase.add(item.base_currency.toUpperCase());
      }
    }
  }
  if (krakenRes.ok && krakenRes.json?.result) {
    const krakenAliases = {
      XBT: 'BTC',
      XXBT: 'BTC',
      XETH: 'ETH',
      XXRP: 'XRP',
      XLTC: 'LTC',
      XXLM: 'XLM',
      XDG: 'DOGE',
      XXDG: 'DOGE'
    };
    for (const pair of Object.values(krakenRes.json.result)) {
      if (pair.wsname && pair.wsname.includes('/')) {
        const wsBase = pair.wsname.split('/')[0].toUpperCase();
        byExchange.kraken.add(wsBase === 'XBT' ? 'BTC' : wsBase);
      } else if (pair.base) {
        const base = pair.base.toUpperCase();
        byExchange.kraken.add(krakenAliases[base] || base);
      }
    }
  }
  if (bsRes.ok && Array.isArray(bsRes.json)) {
    for (const item of bsRes.json) {
      if (item.name && item.name.includes('/') && item.trading === 'Enabled') {
        const [base, quote] = item.name.split('/');
        if (['USD', 'EUR', 'USDC', 'USDT'].includes(quote)) {
          byExchange.bitstamp.add(base.toUpperCase());
        }
      }
    }
  }

  const bySymbol = {};
  for (const ex of EXCHANGES) {
    for (const sym of byExchange[ex.id]) {
      if (!bySymbol[sym]) bySymbol[sym] = [];
      bySymbol[sym].push(ex.id);
    }
  }

  marketsCache = {
    ts: now,
    counts: Object.fromEntries(EXCHANGES.map((e) => [e.id, byExchange[e.id].size])),
    byExchange,
    bySymbol
  };
  return marketsCache;
}

export async function fetchLiveExchangeHealth(vault = { accounts: {}, demoEnabled: false }) {
  const [okx, bybit, coinbase, kraken, bitstamp, markets] = await Promise.all([
    fetchJson('https://www.okx.com/api/v5/market/ticker?instId=BTC-USDT'),
    fetchJson('https://api.bybit.com/v5/market/tickers?category=spot&symbol=BTCUSDT'),
    fetchJson('https://api.exchange.coinbase.com/products/BTC-USD/ticker'),
    fetchJson('https://api.kraken.com/0/public/Ticker?pair=XBTUSD'),
    fetchJson('https://www.bitstamp.net/api/v2/ticker/btcusd/'),
    getExchangeMarketsMap()
  ]);

  const rawMap = {
    okx: {
      online: okx.ok && okx.json?.code === '0',
      latencyMs: okx.latencyMs,
      btcPrice: okx.json?.data?.[0]?.last ? Number(okx.json.data[0].last) : null,
      btcBid: okx.json?.data?.[0]?.bidPx ? Number(okx.json.data[0].bidPx) : null,
      btcAsk: okx.json?.data?.[0]?.askPx ? Number(okx.json.data[0].askPx) : null
    },
    bybit: {
      online: bybit.ok && bybit.json?.retCode === 0,
      latencyMs: bybit.latencyMs,
      btcPrice: bybit.json?.result?.list?.[0]?.lastPrice
        ? Number(bybit.json.result.list[0].lastPrice)
        : null,
      btcBid: bybit.json?.result?.list?.[0]?.bid1Price
        ? Number(bybit.json.result.list[0].bid1Price)
        : null,
      btcAsk: bybit.json?.result?.list?.[0]?.ask1Price
        ? Number(bybit.json.result.list[0].ask1Price)
        : null
    },
    coinbase: {
      online: coinbase.ok && Boolean(coinbase.json?.price),
      latencyMs: coinbase.latencyMs,
      btcPrice: coinbase.json?.price ? Number(coinbase.json.price) : null,
      btcBid: coinbase.json?.bid ? Number(coinbase.json.bid) : null,
      btcAsk: coinbase.json?.ask ? Number(coinbase.json.ask) : null
    },
    kraken: {
      online: kraken.ok && Array.isArray(kraken.json?.error) && kraken.json.error.length === 0,
      latencyMs: kraken.latencyMs,
      btcPrice: kraken.json?.result?.XXBTZUSD?.c?.[0]
        ? Number(kraken.json.result.XXBTZUSD.c[0])
        : null,
      btcBid: kraken.json?.result?.XXBTZUSD?.b?.[0]
        ? Number(kraken.json.result.XXBTZUSD.b[0])
        : null,
      btcAsk: kraken.json?.result?.XXBTZUSD?.a?.[0]
        ? Number(kraken.json.result.XXBTZUSD.a[0])
        : null
    },
    bitstamp: {
      online: bitstamp.ok && Boolean(bitstamp.json?.last),
      latencyMs: bitstamp.latencyMs,
      btcPrice: bitstamp.json?.last ? Number(bitstamp.json.last) : null,
      btcBid: bitstamp.json?.bid ? Number(bitstamp.json.bid) : null,
      btcAsk: bitstamp.json?.ask ? Number(bitstamp.json.ask) : null
    }
  };

  return EXCHANGES.map((ex) => {
    const h = rawMap[ex.id] || {};
    const saved = vault.accounts?.[ex.id];
    const spreadBps =
      h.btcBid && h.btcAsk && h.btcPrice
        ? Number((((h.btcAsk - h.btcBid) / h.btcPrice) * 10000).toFixed(2))
        : null;
    return {
      ...ex,
      online: Boolean(h.online),
      latencyMs: h.latencyMs || null,
      btcPrice: h.btcPrice || null,
      spreadBps,
      listedAssetsCount: markets.counts?.[ex.id] || 0,
      connected: Boolean(saved),
      accountMode: saved ? 'live' : vault.demoEnabled ? 'demo' : 'disconnected',
      maskedKey: saved ? `${saved.apiKey.slice(0, 4)}••••${saved.apiKey.slice(-4)}` : null,
      connectedAt: saved?.connectedAt || null
    };
  });
}

export async function fetchHistoricalCandles(symbol, interval = '1h', limit = 120) {
  const sym = symbol.toUpperCase();
  const barMap = {
    '15m': { okx: '15m', bybit: '15', kraken: 15, coinbase: 900 },
    '1h': { okx: '1H', bybit: '60', kraken: 60, coinbase: 3600 },
    '4h': { okx: '4H', bybit: '240', kraken: 240, coinbase: 21600 },
    '1d': { okx: '1D', bybit: 'D', kraken: 1440, coinbase: 86400 }
  };
  const bars = barMap[interval] || barMap['1h'];

  for (const quote of ['USDT', 'USD', 'EUR']) {
    const res = await fetchJson(
      `https://www.okx.com/api/v5/market/candles?instId=${encodeURIComponent(sym + '-' + quote)}&bar=${bars.okx}&limit=${limit}`
    );
    if (res.ok && res.json?.code === '0' && Array.isArray(res.json.data) && res.json.data.length >= 20) {
      const candles = res.json.data
        .map((r) => ({
          t: Number(r[0]),
          o: Number(r[1]),
          h: Number(r[2]),
          l: Number(r[3]),
          c: Number(r[4]),
          v: Number(r[7] || r[5] || 0)
        }))
        .reverse();
      return { source: 'OKX', pair: `${sym}/${quote}`, candles };
    }
  }

  for (const quote of ['USDT', 'USDC']) {
    const res = await fetchJson(
      `https://api.bybit.com/v5/market/kline?category=spot&symbol=${encodeURIComponent(sym + quote)}&interval=${bars.bybit}&limit=${limit}`
    );
    if (
      res.ok &&
      res.json?.retCode === 0 &&
      Array.isArray(res.json.result?.list) &&
      res.json.result.list.length >= 20
    ) {
      const candles = res.json.result.list
        .map((r) => ({
          t: Number(r[0]),
          o: Number(r[1]),
          h: Number(r[2]),
          l: Number(r[3]),
          c: Number(r[4]),
          v: Number(r[6] || r[5] || 0)
        }))
        .reverse();
      return { source: 'Bybit EU', pair: `${sym}/${quote}`, candles };
    }
  }

  for (const quote of ['USD', 'USDC', 'EUR']) {
    const res = await fetchJson(
      `https://api.exchange.coinbase.com/products/${encodeURIComponent(sym + '-' + quote)}/candles?granularity=${bars.coinbase}`
    );
    if (res.ok && Array.isArray(res.json) && res.json.length >= 20) {
      const candles = res.json
        .slice(0, limit)
        .map((r) => ({
          t: Number(r[0]) * 1000,
          l: Number(r[1]),
          h: Number(r[2]),
          o: Number(r[3]),
          c: Number(r[4]),
          v: Number(r[5]) * Number(r[4])
        }))
        .reverse();
      return { source: 'Coinbase', pair: `${sym}/${quote}`, candles };
    }
  }

  const krakenSym = sym === 'BTC' ? 'XBT' : sym;
  const kRes = await fetchJson(
    `https://api.kraken.com/0/public/OHLC?pair=${encodeURIComponent(krakenSym + 'USD')}&interval=${bars.kraken}`
  );
  if (
    kRes.ok &&
    Array.isArray(kRes.json?.error) &&
    kRes.json.error.length === 0 &&
    kRes.json.result
  ) {
    const pairKey = Object.keys(kRes.json.result).find((k) => k !== 'last');
    if (pairKey && Array.isArray(kRes.json.result[pairKey]) && kRes.json.result[pairKey].length >= 20) {
      const candles = kRes.json.result[pairKey].slice(-limit).map((r) => ({
        t: Number(r[0]) * 1000,
        o: Number(r[1]),
        h: Number(r[2]),
        l: Number(r[3]),
        c: Number(r[4]),
        v: Number(r[6]) * Number(r[4])
      }));
      return { source: 'Kraken', pair: `${sym}/USD`, candles };
    }
  }

  return null;
}

export async function verifyAndFetchAccountBalances(exchangeId, { apiKey, apiSecret, passphrase }) {
  if (!apiKey || !apiSecret) {
    throw new Error('Podaj poprawny API Key oraz API Secret (zalecany klucz tylko do odczytu).');
  }

  if (exchangeId === 'okx') {
    if (!passphrase) throw new Error('OKX wymaga podania hasła Passphrase utworzonego dla klucza API.');
    const timestamp = new Date().toISOString();
    const method = 'GET';
    const requestPath = '/api/v5/account/balance';
    const sign = crypto
      .createHmac('sha256', apiSecret)
      .update(`${timestamp}${method}${requestPath}`)
      .digest('base64');

    const res = await fetchJson(`https://www.okx.com${requestPath}`, {
      method,
      headers: {
        'OK-ACCESS-KEY': apiKey,
        'OK-ACCESS-SIGN': sign,
        'OK-ACCESS-TIMESTAMP': timestamp,
        'OK-ACCESS-PASSPHRASE': passphrase
      }
    });
    if (!res.ok || res.json?.code !== '0') {
      throw new Error(res.json?.msg || `OKX odrzucił połączenie (HTTP ${res.status}).`);
    }
    return (res.json.data?.[0]?.details || [])
      .filter((d) => Number(d.eq || d.cashBal || 0) > 0)
      .map((d) => ({
        asset: d.ccy,
        amount: Number(d.eq || d.cashBal || 0),
        usdValue: Number(d.eqUsd || 0)
      }));
  }

  if (exchangeId === 'bybit') {
    const timestamp = Date.now().toString();
    const recvWindow = '5000';
    const query = 'accountType=UNIFIED';
    const sign = crypto
      .createHmac('sha256', apiSecret)
      .update(`${timestamp}${apiKey}${recvWindow}${query}`)
      .digest('hex');

    const res = await fetchJson(`https://api.bybit.com/v5/account/wallet-balance?${query}`, {
      method: 'GET',
      headers: {
        'X-BAPI-API-KEY': apiKey,
        'X-BAPI-SIGN': sign,
        'X-BAPI-TIMESTAMP': timestamp,
        'X-BAPI-RECV-WINDOW': recvWindow
      }
    });
    if (!res.ok || res.json?.retCode !== 0) {
      throw new Error(res.json?.retMsg || `Bybit odrzucił połączenie (HTTP ${res.status}).`);
    }
    return (res.json.result?.list?.[0]?.coin || [])
      .filter((c) => Number(c.walletBalance || 0) > 0)
      .map((c) => ({
        asset: c.coin,
        amount: Number(c.walletBalance || 0),
        usdValue: Number(c.usdValue || 0)
      }));
  }

  if (exchangeId === 'kraken') {
    const nonce = (Date.now() * 1000).toString();
    const requestPath = '/0/private/Balance';
    const body = `nonce=${nonce}`;
    const sha256 = crypto.createHash('sha256').update(nonce + body).digest();
    const secretBuf = Buffer.from(apiSecret, 'base64');
    const sign = crypto
      .createHmac('sha512', secretBuf)
      .update(Buffer.concat([Buffer.from(requestPath), sha256]))
      .digest('base64');

    const res = await fetchJson(`https://api.kraken.com${requestPath}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'API-Key': apiKey,
        'API-Sign': sign
      },
      body
    });
    if (!res.ok || (Array.isArray(res.json?.error) && res.json.error.length > 0)) {
      throw new Error((res.json?.error || []).join(', ') || `Kraken odrzucił połączenie (HTTP ${res.status}).`);
    }
    const aliases = {
      XXBT: 'BTC',
      XBT: 'BTC',
      XETH: 'ETH',
      ZUSD: 'USD',
      ZEUR: 'EUR',
      XXRP: 'XRP',
      XLTC: 'LTC',
      XXDG: 'DOGE'
    };
    return Object.entries(res.json.result || {})
      .filter(([, v]) => Number(v) > 0)
      .map(([k, v]) => ({
        asset: aliases[k] || k.replace(/\.S$/, ''),
        amount: Number(v),
        usdValue: null
      }));
  }

  if (exchangeId === 'bitstamp') {
    const nonce = crypto.randomUUID();
    const timestamp = Date.now().toString();
    const version = 'v2';
    const host = 'www.bitstamp.net';
    const urlPath = '/api/v2/account_balances/';
    const message = `BITSTAMP ${apiKey}POST${host}${urlPath}${nonce}${timestamp}${version}`;
    const signature = crypto
      .createHmac('sha256', apiSecret)
      .update(message)
      .digest('hex')
      .toUpperCase();

    const res = await fetchJson(`https://${host}${urlPath}`, {
      method: 'POST',
      headers: {
        'X-Auth': `BITSTAMP ${apiKey}`,
        'X-Auth-Signature': signature,
        'X-Auth-Nonce': nonce,
        'X-Auth-Timestamp': timestamp,
        'X-Auth-Version': version
      }
    });
    if (!res.ok || !Array.isArray(res.json)) {
      throw new Error(res.json?.reason || `Bitstamp odrzucił połączenie (HTTP ${res.status}).`);
    }
    return res.json
      .filter((b) => Number(b.total || 0) > 0)
      .map((b) => ({
        asset: (b.currency || '').toUpperCase(),
        amount: Number(b.total || 0),
        usdValue: null
      }));
  }

  if (exchangeId === 'coinbase') {
    const nowSec = Math.floor(Date.now() / 1000);
    const header = Buffer.from(
      JSON.stringify({ alg: 'ES256', kid: apiKey, nonce: crypto.randomBytes(16).toString('hex') })
    ).toString('base64url');
    const payload = Buffer.from(
      JSON.stringify({
        sub: apiKey,
        iss: 'cdp',
        nbf: nowSec,
        exp: nowSec + 120,
        uri: 'GET api.coinbase.com/api/v3/brokerage/accounts'
      })
    ).toString('base64url');
    const signingInput = `${header}.${payload}`;
    let signature;
    try {
      const normalizedPem = apiSecret.replace(/\\n/g, '\n');
      signature = crypto
        .sign('sha256', Buffer.from(signingInput), {
          key: normalizedPem,
          dsaEncoding: 'ieee-p1363'
        })
        .toString('base64url');
    } catch {
      throw new Error('Nieprawidłowy format klucza prywatnego Coinbase PEM (ECDSA ES256).');
    }
    const jwt = `${signingInput}.${signature}`;
    const res = await fetchJson('https://api.coinbase.com/api/v3/brokerage/accounts?limit=100', {
      method: 'GET',
      headers: { Authorization: `Bearer ${jwt}` }
    });
    if (!res.ok || !Array.isArray(res.json?.accounts)) {
      throw new Error(res.json?.message || `Coinbase odrzucił połączenie (HTTP ${res.status}).`);
    }
    return res.json.accounts
      .filter((a) => Number(a.available_balance?.value || 0) > 0)
      .map((a) => ({
        asset: (a.currency || '').toUpperCase(),
        amount: Number(a.available_balance?.value || 0),
        usdValue: null
      }));
  }

  throw new Error(`Nieznana giełda: ${exchangeId}`);
}

export function getPortfolioState(vault = { accounts: {}, demoEnabled: false }, priceMap = {}) {
  const realAccounts = Object.entries(vault.accounts || {});
  if (realAccounts.length > 0) {
    const holdings = [];
    for (const [exId, acc] of realAccounts) {
      const exMeta = EXCHANGES.find((e) => e.id === exId);
      for (const b of acc.lastBalances || []) {
        const sym = b.asset.toUpperCase();
        const price = ['USD', 'USDT', 'USDC'].includes(sym)
          ? 1
          : sym === 'EUR'
          ? 1.08
          : sym === 'PLN'
          ? 0.25
          : priceMap[sym] || 0;
        const usdValue = b.usdValue != null && b.usdValue > 0 ? b.usdValue : b.amount * price;
        holdings.push({
          exchangeId: exId,
          exchangeName: exMeta?.shortName || exId,
          asset: sym,
          amount: b.amount,
          usdValue: Number(usdValue.toFixed(2))
        });
      }
    }
    const totalUsd = holdings.reduce((s, h) => s + h.usdValue, 0);
    return {
      mode: 'live',
      demoEnabled: Boolean(vault.demoEnabled),
      connectedExchanges: realAccounts.map(([id]) => id),
      totalUsd: Number(totalUsd.toFixed(2)),
      holdings: holdings.sort((a, b) => b.usdValue - a.usdValue)
    };
  }

  if (vault.demoEnabled) {
    const demoBase = [
      { exchangeId: 'kraken', exchangeName: 'Kraken', asset: 'BTC', amount: 0.145 },
      { exchangeId: 'coinbase', exchangeName: 'Coinbase', asset: 'ETH', amount: 1.65 },
      { exchangeId: 'okx', exchangeName: 'OKX', asset: 'SOL', amount: 24 },
      { exchangeId: 'bybit', exchangeName: 'Bybit', asset: 'LINK', amount: 140 },
      { exchangeId: 'bitstamp', exchangeName: 'Bitstamp', asset: 'EUR', amount: 3200 }
    ];
    const holdings = demoBase.map((item) => {
      const p = item.asset === 'EUR' ? 1.08 : priceMap[item.asset] || 100;
      return {
        ...item,
        usdValue: Number((item.amount * p).toFixed(2))
      };
    });
    const totalUsd = holdings.reduce((s, h) => s + h.usdValue, 0);
    return {
      mode: 'demo',
      demoEnabled: true,
      connectedExchanges: ['okx', 'bybit', 'coinbase', 'kraken', 'bitstamp'],
      totalUsd: Number(totalUsd.toFixed(2)),
      holdings: holdings.sort((a, b) => b.usdValue - a.usdValue)
    };
  }

  return {
    mode: 'disconnected',
    demoEnabled: false,
    connectedExchanges: [],
    totalUsd: 0,
    holdings: []
  };
}
