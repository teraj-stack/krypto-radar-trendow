import { fetchJson, fetchHistoricalCandles } from './exchanges';
import { buildMarketOverview } from './analyzer';

// Zwięzłe polskie opisy i założenia najpopularniejszych projektów z Top 100
const POLISH_PROJECT_PROFILES = {
  bitcoin: {
    summary: 'Zdecentralizowana sieć płatnicza i cyfrowy magazyn wartości o sztywnej podaży 21 mln monet.',
    principles: 'Dowód pracy (Proof-of-Work), brak centralnego emitenta, najwyższa płynność i bezpieczeństwo sieci na rynku.',
    foundedYear: 2009
  },
  ethereum: {
    summary: 'Główna platforma inteligentnych kontraktów (smart contracts), DeFi, stablecoinów i tokenizacji aktywów.',
    principles: 'Proof-of-Stake, ekosystem warstw Layer-2 (rollupy) i deflacyjny mechanizm spalania opłat (EIP-1559).',
    foundedYear: 2015
  },
  solana: {
    summary: 'Wysokowydajny blockchain warstwy pierwszej zaprojektowany pod szybkie i tanie aplikacje DeFi, AI oraz płatności.',
    principles: 'Proof-of-History + Proof-of-Stake, tysiące transakcji na sekundę przy ułamkowych kosztach opłat.',
    foundedYear: 2020
  },
  bittensor: {
    summary: 'Zdecentralizowany rynek uczenia maszynowego i modeli AI, gdzie sieci neuronowe konkurują o nagrody w tokenie TAO.',
    principles: 'Architektura podsieci (subnets) nagradzająca najlepszą inteligencję obliczeniową oraz tokenomika wzorowana na podaży 21 mln.',
    foundedYear: 2021
  },
  ethena: {
    summary: 'Protokół syntetycznego dolara USDe oparty na zabezpieczeniu delta-neutralnym w kryptowalutach i kontraktach pochodnych.',
    principles: 'Generowanie zysku bez tradycyjnego systemu bankowego („Internet Bond”) oraz zarządzanie protokołem przez token ENA.',
    foundedYear: 2024
  },
  'worldcoin-wld': {
    summary: 'Projekt globalnej cyfrowej tożsamości (World ID) odróżniającej ludzi od botów AI i wspierającej sieć finansową.',
    principles: 'Biometryczna weryfikacja prywatności zero-knowledge (Orb) oraz warstwa World Chain dla aplikacji konsumenckich.',
    foundedYear: 2023
  },
  'venice-token': {
    summary: 'Prywatna, niecenzurowana platforma generatywnej sztucznej inteligencji wykorzystująca modele open-source i staking tokenów.',
    principles: 'Dostęp do mocy obliczeniowej AI bez gromadzenia danych użytkowników — staking VVV przydziela przepustowość API.',
    foundedYear: 2025
  },
  pepe: {
    summary: 'Jeden z najbardziej płynnych memecoinów w ekosystemie Ethereum, napędzany społecznością i wysoką zmiennością spekulacyjną.',
    principles: 'Brak podatku transakcyjnego, spalona płynność LP i szeroka obecność na największych regulowanych giełdach.',
    foundedYear: 2023
  },
  morpho: {
    summary: 'Nowoczesny protokół pożyczkowy DeFi optymalizujący stopy procentowe poprzez bezpośrednie dopasowywanie pożyczkodawców i pożyczkobiorców.',
    principles: 'Modułowe, niezmienne rynki Morpho Blue i kuratorowane skarbce (Vaults) z wysoką efektywnością kapitałową.',
    foundedYear: 2022
  },
  sky: {
    summary: 'Ewolucja ekosystemu MakerDAO stojąca za stablecoinem USDS oraz zdecentralizowanymi skarbcami oszczędnościowymi.',
    principles: 'Zarządzanie rezerwami RWA i krypto, nagrody Sky Savings Rate oraz otwarta infrastruktura DeFi.',
    foundedYear: 2024
  },
  chainlink: {
    summary: 'Wiodąca sieć zdecentralizowanych wyroczni (oracles) łącząca smart kontrakty z danymi rynkowymi i bankowością (CCIP).',
    principles: 'Bezpieczny transfer danych i aktywów między łańcuchami (Cross-Chain Interoperability Protocol) dla DeFi i instytucji.',
    foundedYear: 2017
  },
  ripple: {
    summary: 'Sieć rozliczeń międzybankowych i płatności transgranicznych XRPL zaprojektowana pod błyskawiczne transfery wartości.',
    principles: 'Niskie opłaty, konsensus federacyjny bez kopania oraz narzędzia dla instytucji finansowych i stablecoinów.',
    foundedYear: 2012
  },
  sui: {
    summary: 'Nowoczesny blockchain Layer-1 oparty na języku Move, nastawiony na równoległe wykonywanie transakcji i gry/DeFi.',
    principles: 'Model obiektowy zapewniający natychmiastową finalność i płynne doświadczenie użytkownika Web3.',
    foundedYear: 2023
  },
  near: {
    summary: 'Skalowalny blockchain z shardingiem (Nightshade) rozwijany mocno w kierunku zdecentralizowanego AI i abstrakcji łańcuchów.',
    principles: 'Czytelne konta użytkowników, Chain Signatures oraz niski próg wejścia dla aplikacji webowych i agentów AI.',
    foundedYear: 2020
  },
  lighter: {
    summary: 'Zdecentralizowana giełda z weryfikowalnym arkuszem zleceń (zk-rollup) nastawiona na szybkość porównywalną z CEX.',
    principles: 'Kryptograficzne dowody dopasowywania zleceń, niskie opóźnienia oraz przejrzystość rozliczeń on-chain.',
    foundedYear: 2025
  },
  algorand: {
    summary: 'Blockchain Pure Proof-of-Stake nastawiony na natychmiastową finalność bez rozwidleń (forków) i tokenizację aktywów.',
    principles: 'Niski ślad energetyczny, stabilna przepustowość i wsparcie dla instytucjonalnych płatności oraz RWA.',
    foundedYear: 2019
  },
  uniswap: {
    summary: 'Największa zdecentralizowana giełda (DEX) typu AMM umożliwiająca wymianę tokenów bez pośredników.',
    principles: 'Skoncentrowana płynność (v3/v4), otwarte pule płynności i własna warstwa Unichain.',
    foundedYear: 2020
  },
  aave: {
    summary: 'Największy zdecentralizowany rynek pieniężny DeFi do pożyczek zabezpieczonych kryptowalutami oraz pożyczek błyskawicznych.',
    principles: 'Wielokrotne audyty bezpieczeństwa, stablecoin GHO i wielołańcuchowa płynność instytucjonalna.',
    foundedYear: 2020
  }
};

function formatTenurePl(startDate) {
  if (!startDate || Number.isNaN(startDate.getTime())) return 'Brak dokładnej daty startu';
  const now = new Date();
  let months = (now.getFullYear() - startDate.getFullYear()) * 12 + (now.getMonth() - startDate.getMonth());
  if (months < 1) {
    const days = Math.max(1, Math.round((now.getTime() - startDate.getTime()) / 86400000));
    return `${days} dni na rynku`;
  }
  const years = Math.floor(months / 12);
  const remMonths = months % 12;
  if (years === 0) return `${remMonths} mies. na giełdach`;
  const yWord = years === 1 ? 'rok' : years >= 2 && years <= 4 ? 'lata' : 'lat';
  if (remMonths === 0) return `${years} ${yWord} na giełdach`;
  return `${years} ${yWord} i ${remMonths} mies. na giełdach`;
}

function stripHtmlAndTrim(text = '', maxLen = 240) {
  const clean = text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen);
  const lastDot = cut.lastIndexOf('.');
  return lastDot > 90 ? cut.slice(0, lastDot + 1) : `${cut.trim()}…`;
}

const profileCache = new Map();

export async function getCoinHoverCard(coinId) {
  const cached = profileCache.get(coinId);
  if (cached && Date.now() - cached.ts < 6 * 60 * 60 * 1000) {
    return cached.data;
  }

  const overview = await buildMarketOverview(false);
  const coin = overview.coins.find(
    (c) => c.id === coinId || c.symbol.toLowerCase() === coinId.toLowerCase()
  );
  if (!coin) throw new Error('Nie znaleziono projektu.');

  // Równolegle pobieramy metadane z CoinGecko (genesis_date, description, categories, ath/atl dates)
  // oraz najstarszą dostępną świecę z giełdy (dla oszacowania stażu na giełdach)
  const [cgRes, dailyRes] = await Promise.all([
    fetchJson(
      `https://api.coingecko.com/api/v3/coins/${encodeURIComponent(coin.id)}?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false&sparkline=false`,
      {},
      6500
    ),
    fetchHistoricalCandles(coin.symbol, '1d', 300).catch(() => null)
  ]);

  const cg = cgRes.ok ? cgRes.json : null;
  const known = POLISH_PROJECT_PROFILES[coin.id];

  const categories = Array.isArray(cg?.categories)
    ? cg.categories.filter(Boolean).slice(0, 3)
    : [];

  let summary = known?.summary || '';
  let principles = known?.principles || '';

  if (!summary && cg?.description?.en) {
    summary = stripHtmlAndTrim(cg.description.en, 210);
  }
  if (!summary) {
    summary = `${coin.name} (${coin.symbol}) to projekt z Top 100 kryptowalut (pozycja kapitalizacji #${coin.rank}), aktywnie notowany na ${coin.exchanges.length} z 5 legalnych giełd MiCA w UE.`;
  }
  if (!principles) {
    principles = categories.length
      ? `Obszar działania i założenia: ${categories.join(', ')}. Płynność wspierana obrotem 24h na poziomie ${coin.volMcapRatio}% kapitalizacji.`
      : `Projekt rynkowy z kapitalizacją #${coin.rank} i historyczną zmiennością 7-dniową do +${coin.technical.maxUpwardSwing7dPct}%.`;
  }

  // Ustalenie daty powstania i stażu na giełdach
  const genesisStr = cg?.genesis_date || null;
  const athDateStr = cg?.market_data?.ath_date?.usd || null;
  const atlDateStr = cg?.market_data?.atl_date?.usd || null;
  const earliestCandleTs = dailyRes?.candles?.[0]?.t || null;

  const candidateDates = [];
  if (genesisStr) candidateDates.push(new Date(genesisStr));
  if (known?.foundedYear) candidateDates.push(new Date(`${known.foundedYear}-01-01`));
  if (atlDateStr) candidateDates.push(new Date(atlDateStr));
  if (athDateStr) candidateDates.push(new Date(athDateStr));
  if (earliestCandleTs) candidateDates.push(new Date(earliestCandleTs));

  const validDates = candidateDates.filter((d) => !Number.isNaN(d.getTime()));
  const earliestKnown = validDates.length
    ? new Date(Math.min(...validDates.map((d) => d.getTime())))
    : null;

  const foundedLabel = genesisStr
    ? new Date(genesisStr).toLocaleDateString('pl-PL', { year: 'numeric', month: 'long', day: 'numeric' })
    : known?.foundedYear
    ? `${known.foundedYear} r.`
    : earliestKnown
    ? `od ${earliestKnown.toLocaleDateString('pl-PL', { month: 'short', year: 'numeric' })}`
    : 'Brak danych źródłowych';

  const marketTenure = formatTenurePl(earliestKnown);

  // Istotne wiadomości projektu z dokładnymi datami + kamienie milowe
  const newsTimeline = (coin.news?.articles || []).slice(0, 4).map((a) => ({
    date: new Date(a.publishedAt).toLocaleString('pl-PL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }),
    title: a.title,
    source: a.source,
    sentiment: a.sentiment,
    sentimentLabel: a.sentimentLabel,
    link: a.link
  }));

  const milestones = [];
  if (athDateStr) {
    milestones.push({
      date: new Date(athDateStr).toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric' }),
      label: `Historyczny szczyt (ATH): $${Number(coin.ath || 0).toLocaleString('pl-PL', { maximumFractionDigits: 4 })}`
    });
  }
  if (atlDateStr) {
    milestones.push({
      date: new Date(atlDateStr).toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric' }),
      label: 'Historyczne minimum rynkowe (ATL)'
    });
  }

  const data = {
    id: coin.id,
    symbol: coin.symbol,
    name: coin.name,
    rank: coin.rank,
    image: coin.image,
    summary,
    principles,
    categories,
    foundedLabel,
    marketTenure,
    exchangesCount: coin.exchanges.length,
    exchanges: coin.exchanges,
    newsTimeline,
    milestones,
    homepage: cg?.links?.homepage?.[0] || null
  };

  profileCache.set(coinId, { ts: Date.now(), data });
  return data;
}
