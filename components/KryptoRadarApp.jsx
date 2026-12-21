'use client';

import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import ParallaxStage from './ParallaxStage';
import DependenciesPage from './DependenciesPage';
import { applyGlobalLanguageDom } from '@/lib/i18nEngine';
import { speakTts, stopTts } from '@/lib/ttsReader';
import {
  drawOpportunityScatter3D,
  drawMarketCap3DChart,
  drawQuickForecast3D,
  drawPriceProfile3DChart,
  drawRadar3D,
  drawDonut3D,
  drawExchanges3DPillars,
  drawRsi3D,
  drawMacd3D,
  drawMovingAverages3D,
  drawHistoricalWaves3D,
  drawAccuracyTrend3D,
  drawSp500VsBtc3D,
  drawCycleWave3D,
  QUICK_PAD,
  DETAIL_PAD,
  makeSparklinePoints,
  fmtPrice,
  fmtUsdCompact
} from './charts3d';

const EXCHANGE_LABELS = {
  okx: 'OKX',
  bybit: 'Bybit',
  coinbase: 'Coinbase',
  kraken: 'Kraken',
  bitstamp: 'Bitstamp'
};

const ALERTS_STORAGE_KEY = 'kryptoradar_alerts_v1';
const WEBHOOK_STORAGE_KEY = 'kryptoradar_webhook_v1';
const DRAWINGS_STORAGE_KEY = 'kryptoradar_drawings_321_v1';

const YOUTUBE_TAB_CONFIG = {
  crypto321: {
    tabKey: 'crypto321',
    apiSlug: 'c321',
    icon: '🎬',
    shortLabel: '321 Crypto',
    menuLabel: '🎬 321 Crypto (20)',
    menuTip: 'Recenzje 20 ostatnich filmów kanału 321 Crypto (AT, S&P 500, cykle)',
    title: '321 Crypto — Recenzje i podsumowanie 20 ostatnich filmów',
    name: '321 Crypto',
    handle: '@321Crypto',
    url: 'https://www.youtube.com/@321Crypto',
    placeholder: 'Szukaj wątku (np. Binance, S&P 500, Q1 2027, ENA, DCA)…',
    focusTag: 'PL · AT / Makro'
  },
  ec: {
    tabKey: 'ec',
    apiSlug: 'ec',
    icon: '📚',
    shortLabel: 'EC Encyklopedia',
    menuLabel: '📚 EC Encyklopedia',
    menuTip: 'Encyklopedia Kryptowalut — recenzje 20 filmów (DAC8, MiCA, altcoiny)',
    title: 'Encyklopedia Kryptowalut (EC) — Recenzje i podsumowanie 20 ostatnich filmów',
    name: 'Encyklopedia Kryptowalut',
    handle: '@EncyklopediaKryptowalut',
    url: 'https://www.youtube.com/@EncyklopediaKryptowalut',
    placeholder: 'Szukaj wątku (np. DAC8, skarbówka, kwantowe, ETH, Binance, Fed)…',
    focusTag: 'PL · Newsy / MiCA'
  },
  itc: {
    tabKey: 'itc',
    apiSlug: 'itc',
    icon: '📐',
    shortLabel: 'IntoTheCryptoverse',
    menuLabel: '📐 Into The Cryptoverse',
    menuTip: 'Benjamin Cowen — modele ryzyka, cykle 4-letnie, BTC.D, ALT/BTC i makro',
    title: 'Into The Cryptoverse (Benjamin Cowen) — Analiza ilościowa i cykle (20 filmów)',
    name: 'Into The Cryptoverse',
    handle: '@intothecryptoverse',
    url: 'https://www.youtube.com/channel/UCRvqjQPSeaWn-uEx-w0XOIg',
    placeholder: 'Szukaj wątku (np. BTC.D, risk metric, ETH/BTC, Fed, recession)…',
    focusTag: 'EN · Quant / Cykle'
  },
  coinbureau: {
    tabKey: 'coinbureau',
    apiSlug: 'coinbureau',
    icon: '🏛',
    shortLabel: 'Coin Bureau',
    menuLabel: '🏛 Coin Bureau',
    menuTip: 'Fundamenty projektów Top 100, tokenomika, regulacje SEC/MiCA i makro',
    title: 'Coin Bureau — Fundamenty Top 100, tokenomika i regulacje (20 filmów)',
    name: 'Coin Bureau',
    handle: '@CoinBureau',
    url: 'https://www.youtube.com/@CoinBureau',
    placeholder: 'Szukaj wątku (np. Ethereum, SEC, ETF, regulation, tokenomics, SOL)…',
    focusTag: 'EN · Fundamenty'
  },
  altcoindaily: {
    tabKey: 'altcoindaily',
    apiSlug: 'altcoindaily',
    icon: '🔥',
    shortLabel: 'Altcoin Daily',
    menuLabel: '🔥 Altcoin Daily',
    menuTip: 'Codzienny barometr sentymentu detalicznego, narracje AI/RWA/ETF i altcoiny',
    title: 'Altcoin Daily — Barometr sentymentu detalicznego i narracji (20 filmów)',
    name: 'Altcoin Daily',
    handle: '@AltcoinDaily',
    url: 'https://www.youtube.com/@AltcoinDaily',
    placeholder: 'Szukaj wątku (np. Bitcoin, Ethereum, XRP, AI, liquidity, crash, ETF)…',
    focusTag: 'EN · Sentyment'
  },
  phil: {
    tabKey: 'phil',
    apiSlug: 'phil',
    icon: '🇵🇱',
    shortLabel: 'Phil Konieczny',
    menuLabel: '🇵🇱 Phil Konieczny',
    menuTip: 'Lider polskiego rynku krypto — Crypto News, cykle BTC, złoto i bezpieczeństwo',
    title: 'Phil Konieczny — Crypto News, cykle Bitcoina i makro (20 filmów)',
    name: 'Phil Konieczny',
    handle: '@PhilKonieczny',
    url: 'https://www.youtube.com/@PhilKonieczny',
    placeholder: 'Szukaj wątku (np. Wiadomości, Bitcoin, złoto, makro, bezpieczeństwo)…',
    focusTag: 'PL · Cykle / Makro'
  },
  glassnode: {
    tabKey: 'glassnode',
    apiSlug: 'glassnode',
    icon: '⛓',
    shortLabel: 'Glassnode',
    menuLabel: '⛓ Glassnode On-Chain',
    menuTip: 'Instytucjonalne dane on-chain — wolumeny Spot ETF, MVRV, LTH/STH i wieloryby',
    title: 'Glassnode (On-Chain) — Przepływy Spot ETF, wieloryby i MVRV (20 filmów)',
    name: 'Glassnode',
    handle: '@glassnode',
    url: 'https://www.youtube.com/@glassnode',
    placeholder: 'Szukaj wątku (np. Spot ETF, MVRV, LTH, options, liquidity, BTC)…',
    focusTag: 'EN · On-Chain / ETF'
  }
};

const YOUTUBE_TAB_ORDER = ['crypto321', 'ec', 'itc', 'coinbureau', 'altcoindaily', 'phil', 'glassnode'];

const DRAWING_TOOLS_321 = [
  { id: 'cursor', label: '↖ Kursor', reqPts: 0, hint: 'Tryb podglądu i odczytu celownika.' },
  { id: 'trend_fib', label: '◿ Trend-Fib (3 pkt)', reqPts: 3, hint: 'Kliknij 3 punkty: Dołek A → Szczyt B → Korekta C (wyznacza strefę 1.0–1.272 i 1.618).' },
  { id: 'fib_retrace', label: '≡ Fib Retrace', reqPts: 2, hint: 'Kliknij 2 punkty (początek i koniec impulsu), aby wyznaczyć Golden Pocket 0.618–0.66.' },
  { id: 'trendline', label: '╱ Linia trendu', reqPts: 2, hint: 'Kliknij 2 punkty na wykresie, aby poprowadzić linię trendu lub oporu.' },
  { id: 'zone_demand', label: '▭ Strefa popytu', reqPts: 2, hint: 'Kliknij 2 przeciwległe narożniki, aby zaznaczyć zieloną strefę wsparcia / FVG.' },
  { id: 'zone_supply', label: '▭ Strefa podaży', reqPts: 2, hint: 'Kliknij 2 przeciwległe narożniki, aby zaznaczyć czerwoną strefę oporu / FVG.' },
  { id: 'elliott', label: '〰 Fale 1–5', reqPts: 5, hint: 'Klikaj kolejne zwroty fal (2 do 5 pkt) — np. korekta A-B-C lub impuls 1-2-3-4-5.' },
  { id: 'vline', label: '│ Linia (FED)', reqPts: 1, hint: 'Kliknij 1 punkt na osi czasu, aby postawić pionową linię wydarzenia (np. FED FOMC).' },
  { id: 'measure', label: '⇄ Pomiar %', reqPts: 2, hint: 'Kliknij 2 punkty, aby zmierzyć zasięg ruchu cenowego (%) i liczbę świec.' }
];

function fmtPct(v) {
  if (v == null || !Number.isFinite(v)) return '—';
  return `${v >= 0 ? '+' : ''}${v.toFixed(2).replace('.', ',')}%`;
}

function timeAgoPl(iso) {
  const diffMin = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (diffMin < 60) return `${diffMin} min temu`;
  const h = Math.round(diffMin / 60);
  if (h < 24) return `${h} godz. temu`;
  return `${Math.round(h / 24)} dni temu`;
}

function statusClass(status) {
  if (status === 'up') return 'text-up';
  if (status === 'down') return 'text-down';
  if (status === 'warn') return 'text-amber';
  return 'text-accent';
}

export default function KryptoRadarApp() {
  const [overview, setOverview] = useState(null);
  const [statusText, setStatusText] = useState('Ładowanie danych na żywo…');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [activeTab, setActiveTab] = useState('radar');
  const [selectedCoinId, setSelectedCoinId] = useState(null);

  // Filtry Radaru i Top 100
  const [onlyMica, setOnlyMica] = useState(true);
  const [exchangeFilter, setExchangeFilter] = useState('all');
  const [mcapShowAll, setMcapShowAll] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('radar');
  const [hideStables, setHideStables] = useState(true);

  // Profil cenowy 3D (domyślnie: wykres dzienny 1d / 30d + liniowy 3D z przełącznikiem na słupkowy 3D, 90d/180d/4H/1h/15m oraz narzędziami 321 Crypto)
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [interval, setIntervalMode] = useState('1d');
  const [rangeDays, setRangeDays] = useState(30);
  const [chartStyle, setChartStyle] = useState('line');
  const [scaleMode, setScaleMode] = useState('linear'); // 'linear' | 'log'
  const [showDivergences, setShowDivergences] = useState(true);
  const [showFibOverlay, setShowFibOverlay] = useState(true);
  const [showAutoTrendFib, setShowAutoTrendFib] = useState(true);
  const [showSupplyDemand, setShowSupplyDemand] = useState(false);
  const [showParabolicSar, setShowParabolicSar] = useState(false);
  const [showAutoElliott, setShowAutoElliott] = useState(false);
  const [showCycleWave, setShowCycleWave] = useState(true);
  const [activeTool, setActiveTool] = useState('cursor');
  const [drawingsByCoin, setDrawingsByCoin] = useState({});
  const [pendingPoints, setPendingPoints] = useState([]);
  const [vlineLabel, setVlineLabel] = useState('FED FOMC');

  // 7 podstron kanałów YouTube (321 Crypto, EC, Into The Cryptoverse, Coin Bureau, Altcoin Daily, Phil Konieczny, Glassnode)
  const [channelsData, setChannelsData] = useState({});
  const [channelsLoading, setChannelsLoading] = useState({});
  const [channelsError, setChannelsError] = useState({});
  const [channelsCategory, setChannelsCategory] = useState({});
  const [channelsQuery, setChannelsQuery] = useState({});

  // Globalny AI Zbiorczy dla całej aplikacji (Top 100 MiCA + Makro + 321 Crypto + EC)
  const [collectiveAi, setCollectiveAi] = useState(null);
  const [collectiveAiLoading, setCollectiveAiLoading] = useState(false);

  // Migawki i Backtest
  const [snapshotsData, setSnapshotsData] = useState(null);
  const [savingSnap, setSavingSnap] = useState(false);

  // System alertów wybicia
  const [alerts, setAlerts] = useState([]);
  const [alertLogs, setAlertLogs] = useState([]);
  const [alertCoinId, setAlertCoinId] = useState('__top8__');
  const [alertCondition, setAlertCondition] = useState('breakout_resistance');
  const [alertThreshold, setAlertThreshold] = useState('75');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [browserNotifPerm, setBrowserNotifPerm] = useState('default');
  const [activeToast, setActiveToast] = useState(null);
  const [alertFeedback, setAlertFeedback] = useState('');

  // Historia nawigacji dla przycisku „← Wróć” na wszystkich ekranach
  const [navHistory, setNavHistory] = useState([]);

  // Zsynchronizowany pionowy celownik osi X (Profil cenowy + RSI + MACD + Średnie kroczące)
  const [detailHoverIdx, setDetailHoverIdx] = useState(null);
  const [quickHoverIdx, setQuickHoverIdx] = useState(null);

  // Rozciąganie wykresów RSI, MACD, Średnich kroczących i Oscylatora Cykli (domyślnie rozciągnięte 280px, aby linie nigdy się nie zlewały)
  const [indicatorScale, setIndicatorScale] = useState('tall'); // 'normal' (220px) | 'tall' (280px) | 'max' (360px)
  const [expandedInd, setExpandedInd] = useState({ rsi: false, macd: false, ma: false, cycle: false });

  // Autonomiczny lokalny model AI, samouczenie i dzienne raporty e-mail (próg 80%, 3 dni z rzędu)
  const [aiStatus, setAiStatus] = useState(null);
  const [userEmailInput, setUserEmailInput] = useState('');
  const [selectedAiModel, setSelectedAiModel] = useState('llama3.1:8b');
  const [aiProvider, setAiProvider] = useState('ollama');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiFeedback, setAiFeedback] = useState('');
  const [showModelsList, setShowModelsList] = useState(false);
  const [showEmailPreview, setShowEmailPreview] = useState(false);

  // Logowanie przez e-mail (6-cyfrowy kod OTP + sesja HttpOnly AES-256-GCM) i raporty silnych dywergencji 14d
  const [authSession, setAuthSession] = useState({
    authenticated: false,
    user: null,
    mailTransportConfigured: false,
    mailTransportLabel: 'Sprawdzanie transportu e-mail…'
  });
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loginStep, setLoginStep] = useState('email'); // 'email' | 'code'
  const [loginEmailInput, setLoginEmailInput] = useState('');
  const [loginCodeInput, setLoginCodeInput] = useState('');
  const [loginDevCode, setLoginDevCode] = useState(null);
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginMessage, setLoginMessage] = useState('');
  const [loginMinProb, setLoginMinProb] = useState(60);
  const [loginAlertsEnabled, setLoginAlertsEnabled] = useState(true);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [lang, setLang] = useState('pl'); // 'pl' | 'en'
  const [theme, setTheme] = useState('dark'); // 'dark' | 'light'
  const [speakingId, setSpeakingId] = useState(null);
  const [speechRate, setSpeechRate] = useState(1.05);

  const handleSpeakToggle = useCallback(
    (id, text) => {
      if (!text || !text.trim()) return;
      if (speakingId === id) {
        stopTts();
        setSpeakingId(null);
        return;
      }
      speakTts({
        id,
        text,
        lang,
        rate: speechRate,
        onStart: (jobId) => setSpeakingId(jobId),
        onEnd: () => setSpeakingId((cur) => (cur === id ? null : cur)),
        onError: () => setSpeakingId(null)
      });
    },
    [speakingId, lang, speechRate]
  );

  // Zatrzymaj lektora przy zmianie zakładki lub zamknięciu widoku
  useEffect(() => {
    stopTts();
    setSpeakingId(null);
  }, [activeTab]);

  useEffect(() => () => stopTts(), []);

  // Odczyt i synchronizacja języka (PL / EN) oraz motywu (Ciemny / Jasny)
  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem('kr_theme');
      if (savedTheme === 'light' || savedTheme === 'dark') {
        setTheme(savedTheme);
        document.documentElement.setAttribute('data-theme', savedTheme);
      }
      const savedLang = window.localStorage.getItem('kr_lang');
      if (savedLang === 'en' || savedLang === 'pl') {
        setLang(savedLang);
        applyGlobalLanguageDom(savedLang);
      }
    } catch {
      // ignore
    }
  }, []);

  const toggleLanguage = useCallback(() => {
    setLang((prev) => {
      const next = prev === 'pl' ? 'en' : 'pl';
      try {
        window.localStorage.setItem('kr_lang', next);
      } catch {
        // ignore
      }
      applyGlobalLanguageDom(next);
      return next;
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try {
        window.localStorage.setItem('kr_theme', next);
      } catch {
        // ignore
      }
      document.documentElement.setAttribute('data-theme', next);
      return next;
    });
  }, []);

  const [divScanData, setDivScanData] = useState(null);
  const [divScanLoading, setDivScanLoading] = useState(false);
  const [divDigestBusy, setDivDigestBusy] = useState(false);
  const [divDigestFeedback, setDivDigestFeedback] = useState('');
  const [divEmailPreview, setDivEmailPreview] = useState(null);

  // Chmurka informacyjna po 1 sekundzie najechania na projekt w Top 8 kandydatów
  const [hoverCard, setHoverCard] = useState(null);
  const [hoverCardPos, setHoverCardPos] = useState({ x: 0, y: 0 });
  const [hoverCardLoading, setHoverCardLoading] = useState(false);
  const hoverTimerRef = useRef(null);
  const hoverHideTimerRef = useRef(null);
  const hoverCardCacheRef = useRef(new Map());

  // Pełny ekran Mapy Okazji 3D Top 100 (zoom, strefa, wyszukiwanie bez nakładania)
  const [scatterFullscreen, setScatterFullscreen] = useState(false);
  const [scatterZoom, setScatterZoom] = useState(1);
  const [scatterFocusZone, setScatterFocusZone] = useState('all');
  const [scatterHighlight, setScatterHighlight] = useState('');

  // Modal połączenia Read-Only API
  const [modalExchange, setModalExchange] = useState(null);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [apiSecretInput, setApiSecretInput] = useState('');
  const [passphraseInput, setPassphraseInput] = useState('');
  const [connectError, setConnectError] = useState('');
  const [connectBusy, setConnectBusy] = useState(false);

  // Referencje do płócien 3D Canvas
  const accuracyCanvasRef = useRef(null);
  const macroCanvasRef = useRef(null);
  const scatterRef = useRef(null);
  const scatterTipRef = useRef(null);
  const fullScatterRef = useRef(null);
  const fullScatterTipRef = useRef(null);
  const mcapCanvasRef = useRef(null);
  const quickCanvasRef = useRef(null);
  const quickRsiRef = useRef(null);
  const quickMacdRef = useRef(null);
  const quickMaRef = useRef(null);
  const newsDonutRef = useRef(null);

  const detailStageRef = useRef(null);
  const quickStageRef = useRef(null);
  const detailPriceRef = useRef(null);
  const detailTipRef = useRef(null);
  const detailRsiRef = useRef(null);
  const detailMacdRef = useRef(null);
  const detailMaRef = useRef(null);
  const detailCycleRef = useRef(null);
  const detailWavesRef = useRef(null);
  const detailRadarRef = useRef(null);

  const exchangesCanvasRef = useRef(null);
  const portfolioDonutRef = useRef(null);
  const channelDonutRef = useRef(null);

  // Wczytaj zapisane alerty i uprawnienia powiadomień przeglądarki
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(ALERTS_STORAGE_KEY) || '[]');
      if (Array.isArray(saved) && saved.length > 0) {
        setAlerts(saved);
      } else {
        // Domyślne przykładowe reguły gotowe do obserwacji wybicia
        setAlerts([
          {
            id: 'default-triple-confirm',
            coinId: '__top8__',
            coinLabel: 'Dowolny z Top 8',
            condition: 'triple_confirm',
            threshold: 72,
            active: true,
            triggered: false
          },
          {
            id: 'default-btc-breakout',
            coinId: 'bitcoin',
            coinLabel: 'Bitcoin (BTC)',
            condition: 'breakout_resistance',
            threshold: 0,
            active: true,
            triggered: false
          }
        ]);
      }
      const savedWh = localStorage.getItem(WEBHOOK_STORAGE_KEY) || '';
      setWebhookUrl(savedWh);
      const savedDrawings = JSON.parse(localStorage.getItem(DRAWINGS_STORAGE_KEY) || '{}');
      if (savedDrawings && typeof savedDrawings === 'object') {
        setDrawingsByCoin(savedDrawings);
      }
    } catch {
      // ignore storage issues
    }
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setBrowserNotifPerm(window.Notification.permission);
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(DRAWINGS_STORAGE_KEY, JSON.stringify(drawingsByCoin));
    } catch {
      // ignore
    }
  }, [drawingsByCoin]);

  // Czyszczenie nieukończonych punktów rysowania po zmianie projektu lub interwału
  useEffect(() => {
    setPendingPoints([]);
  }, [selectedCoinId, interval, rangeDays]);

  const activeCoinKey = detail?.coin?.id || selectedCoinId || 'default';
  const currentCoinDrawings = useMemo(
    () => drawingsByCoin[activeCoinKey] || [],
    [drawingsByCoin, activeCoinKey]
  );

  const handleCanvasPointClick = useCallback(
    (pt) => {
      if (activeTool === 'cursor' || !activeCoinKey) return;
      if (activeTool === 'vline') {
        const nextDr = {
          id: `dr-${Date.now()}`,
          type: 'vline',
          label: vlineLabel.trim() || 'FED FOMC',
          points: [pt]
        };
        setDrawingsByCoin((prev) => ({
          ...prev,
          [activeCoinKey]: [...(prev[activeCoinKey] || []), nextDr]
        }));
        setPendingPoints([]);
        return;
      }

      const toolMeta = DRAWING_TOOLS_321.find((t) => t.id === activeTool);
      const req = toolMeta?.reqPts || 2;
      setPendingPoints((prevPts) => {
        const nextPts = [...prevPts, pt];
        if (nextPts.length >= req) {
          const nextDr = {
            id: `dr-${Date.now()}`,
            type: activeTool,
            points: nextPts
          };
          setDrawingsByCoin((prevMap) => ({
            ...prevMap,
            [activeCoinKey]: [...(prevMap[activeCoinKey] || []), nextDr]
          }));
          return [];
        }
        return nextPts;
      });
    },
    [activeTool, activeCoinKey, vlineLabel]
  );

  const handleFinishElliottWave = useCallback(() => {
    if (activeTool !== 'elliott' || pendingPoints.length < 2 || !activeCoinKey) return;
    const nextDr = {
      id: `dr-${Date.now()}`,
      type: 'elliott',
      points: pendingPoints
    };
    setDrawingsByCoin((prev) => ({
      ...prev,
      [activeCoinKey]: [...(prev[activeCoinKey] || []), nextDr]
    }));
    setPendingPoints([]);
  }, [activeTool, pendingPoints, activeCoinKey]);

  const handleUndoDrawing = useCallback(() => {
    if (pendingPoints.length > 0) {
      setPendingPoints((p) => p.slice(0, -1));
      return;
    }
    if (!activeCoinKey) return;
    setDrawingsByCoin((prev) => {
      const list = prev[activeCoinKey] || [];
      if (!list.length) return prev;
      return { ...prev, [activeCoinKey]: list.slice(0, -1) };
    });
  }, [pendingPoints.length, activeCoinKey]);

  const handleClearDrawings = useCallback(() => {
    setPendingPoints([]);
    if (!activeCoinKey) return;
    setDrawingsByCoin((prev) => ({ ...prev, [activeCoinKey]: [] }));
  }, [activeCoinKey]);

  useEffect(() => {
    try {
      if (alerts.length) localStorage.setItem(ALERTS_STORAGE_KEY, JSON.stringify(alerts));
    } catch {
      // ignore
    }
  }, [alerts]);

  const showToast = useCallback((title, msg) => {
    setActiveToast({ title, msg });
    window.setTimeout(() => setActiveToast(null), 6500);
  }, []);

  // Ewaluacja reguł alertów wybicia na świeżych danych rynkowych
  const evaluateBreakoutAlerts = useCallback(
    (data, currentRules) => {
      if (!data?.coins?.length || !currentRules?.length) return;
      const top8Ids = new Set((data.topOpportunities || []).slice(0, 8).map((c) => c.id));
      const newTriggers = [];

      const updated = currentRules.map((rule) => {
        if (!rule.active) return rule;
        let hitCoin = null;
        let detailText = '';

        const pool =
          rule.coinId === '__top8__'
            ? (data.topOpportunities || []).slice(0, 8)
            : data.coins.filter((c) => c.id === rule.coinId);

        for (const c of pool) {
          if (rule.condition === 'breakout_resistance' && c.price >= c.technical.resistancePrice * 0.992) {
            hitCoin = c;
            detailText = `Cena ${fmtPrice(c.price)} atakuje/przebija opór ${fmtPrice(c.technical.resistancePrice)}`;
            break;
          }
          if (rule.condition === 'price_above' && Number(rule.threshold) > 0 && c.price >= Number(rule.threshold)) {
            hitCoin = c;
            detailText = `Cena przekroczyła próg ${fmtPrice(Number(rule.threshold))} (teraz ${fmtPrice(c.price)})`;
            break;
          }
          if (rule.condition === 'surge_24h' && c.change24h >= Number(rule.threshold || 5)) {
            hitCoin = c;
            detailText = `Dynamiczny skok 24h: ${fmtPct(c.change24h)} (próg +${rule.threshold}%)`;
            break;
          }
          if (rule.condition === 'enter_top8' && top8Ids.has(c.id)) {
            hitCoin = c;
            detailText = `Projekt znajduje się w Top 8 kandydatów (${c.scores.composite} pkt, amplituda do +${c.prediction.expectedAmplitudeMax}%)`;
            break;
          }
          if (
            rule.condition === 'triple_confirm' &&
            c.scores.composite >= Number(rule.threshold || 70) &&
            c.technical.macdHist > 0 &&
            c.technical.adx14 >= 20 &&
            c.technical.plusDI > c.technical.minusDI
          ) {
            hitCoin = c;
            detailText = `Potrójne potwierdzenie wzrostu: RSI ${c.technical.rsi14}, MACD+, ADX ${c.technical.adx14} (+DI > -DI), wynik ${c.scores.composite} pkt`;
            break;
          }
        }

        if (hitCoin && !rule.triggered) {
          newTriggers.push({
            id: `log-${Date.now()}-${rule.id}`,
            time: new Date().toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' }),
            symbol: hitCoin.symbol,
            name: hitCoin.name,
            detail: detailText
          });
          return { ...rule, triggered: true, lastMatchText: detailText };
        }
        return { ...rule, triggered: Boolean(hitCoin), lastMatchText: hitCoin ? detailText : '' };
      });

      if (newTriggers.length > 0) {
        setAlertLogs((prev) => [...newTriggers, ...prev].slice(0, 20));
        const first = newTriggers[0];
        showToast(`Alert wybicia: ${first.name} (${first.symbol})`, first.detail);
        if (typeof window !== 'undefined' && 'Notification' in window && window.Notification.permission === 'granted') {
          new window.Notification(`KryptoRadar PL — ${first.symbol}`, { body: first.detail });
        }
      }
      return updated;
    },
    [showToast]
  );

  const loadAiStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/ai-agent', { cache: 'no-store' });
      const json = await res.json();
      if (res.ok && json.ok) {
        setAiStatus(json);
        if (json.config?.userEmail) setUserEmailInput((prev) => prev || json.config.userEmail);
        if (json.config?.selectedModel) setSelectedAiModel(json.config.selectedModel);
        if (json.config?.preferredProvider) setAiProvider(json.config.preferredProvider);
      }
    } catch {
      // ignore
    }
  }, []);

  const loadSnapshots = useCallback(async () => {
    try {
      const res = await fetch('/api/snapshots', { cache: 'no-store' });
      const json = await res.json();
      if (res.ok && json.ok) setSnapshotsData(json);
    } catch {
      // ignore
    }
  }, []);

  const loadYoutubeChannel = useCallback(async (tabKey, force = false) => {
    const cfg = YOUTUBE_TAB_CONFIG[tabKey];
    if (!cfg) return;
    setChannelsLoading((prev) => ({ ...prev, [tabKey]: true }));
    setChannelsError((prev) => ({ ...prev, [tabKey]: '' }));
    try {
      const res = await fetch(`/api/channel/${cfg.apiSlug}${force ? '?force=1' : ''}`, {
        method: force ? 'POST' : 'GET',
        cache: 'no-store'
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || `Nie udało się pobrać filmów kanału ${cfg.name}.`);
      }
      setChannelsData((prev) => ({ ...prev, [tabKey]: json }));
    } catch (err) {
      setChannelsError((prev) => ({
        ...prev,
        [tabKey]: err.message || `Błąd ładowania recenzji kanału ${cfg.name}.`
      }));
    } finally {
      setChannelsLoading((prev) => ({ ...prev, [tabKey]: false }));
    }
  }, []);

  const loadCollectiveAi = useCallback(async (force = false) => {
    setCollectiveAiLoading(true);
    try {
      const res = await fetch(`/api/collective-ai${force ? '?force=1' : ''}`, {
        method: force ? 'POST' : 'GET',
        cache: 'no-store'
      });
      const json = await res.json();
      if (res.ok && json.ok) setCollectiveAi(json);
    } catch {
      // ignore
    } finally {
      setCollectiveAiLoading(false);
    }
  }, []);

  const loadAuthSession = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/session', { cache: 'no-store' });
      const json = await res.json();
      if (res.ok && json.ok) {
        setAuthSession({
          authenticated: Boolean(json.authenticated),
          user: json.user || null,
          mailTransportConfigured: Boolean(json.mailTransportConfigured),
          mailTransportLabel: json.mailTransportLabel || ''
        });
        if (json.user?.email) {
          setUserEmailInput(json.user.email);
          setLoginEmailInput(json.user.email);
          setLoginMinProb(Number(json.user.minProbability14d || 60));
          setLoginAlertsEnabled(json.user.divergenceAlertsEnabled !== false);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const loadDivergenceScan = useCallback(async (force = false, customMinProb = null) => {
    setDivScanLoading(true);
    try {
      const params = new URLSearchParams();
      if (force) params.set('force', '1');
      if (customMinProb != null) params.set('minProb', String(customMinProb));
      const qs = params.toString();
      const res = await fetch(`/api/alerts/divergence-digest${qs ? `?${qs}` : ''}`, { cache: 'no-store' });
      const json = await res.json();
      if (res.ok && json.ok) {
        setDivScanData(json);
        if (json.recentDivergenceEmails?.[0]) {
          setDivEmailPreview((prev) => prev || json.recentDivergenceEmails[0]);
        }
      }
    } catch {
      // ignore
    } finally {
      setDivScanLoading(false);
    }
  }, []);

  const loadOverview = useCallback(
    async (force = false) => {
      setStatusText(force ? 'Odświeżanie danych…' : 'Ładowanie rynku Top 100…');
      try {
        const res = await fetch(`/api/overview${force ? '?force=1' : ''}`, { cache: 'no-store' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Błąd pobierania danych');
        setOverview(data);
        setSelectedCoinId((prev) => prev || data.topOpportunities?.[0]?.id || data.coins?.[0]?.id || null);
        const t = new Date(data.updatedAt).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
        setStatusText(`Dane na żywo · ${t}`);
        setAlerts((prev) => evaluateBreakoutAlerts(data, prev) || prev);
      } catch (err) {
        setStatusText(`Błąd połączenia: ${err.message}`);
      }
    },
    [evaluateBreakoutAlerts]
  );

  const loadCoinDetail = useCallback(async (coinId, nextInterval, nextDays) => {
    if (!coinId) return;
    setDetailLoading(true);
    try {
      const res = await fetch(
        `/api/coin/${encodeURIComponent(coinId)}?interval=${encodeURIComponent(nextInterval)}&days=${encodeURIComponent(nextDays)}`,
        { cache: 'no-store' }
      );
      const json = await res.json();
      if (res.ok) setDetail(json);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview(false);
    loadSnapshots();
    loadAiStatus();
    loadCollectiveAi(false);
    loadAuthSession();
  }, [loadOverview, loadSnapshots, loadAiStatus, loadCollectiveAi, loadAuthSession]);

  useEffect(() => {
    if (!autoRefresh) return undefined;
    const id = window.setInterval(() => {
      // 0% zużycia CPU/sieci i baterii, gdy karta przeglądarki lub ekran telefonu jest w tle
      if (typeof document !== 'undefined' && document.hidden) return;
      loadOverview(true);
      if (activeTab === 'detail' && selectedCoinId) {
        loadCoinDetail(selectedCoinId, interval, rangeDays);
      }
    }, 60000);
    return () => window.clearInterval(id);
  }, [autoRefresh, activeTab, selectedCoinId, interval, rangeDays, loadOverview, loadCoinDetail]);

  const TAB_LABELS = {
    radar: 'Radar okazji 3D',
    detail: 'Profil cenowy 3D',
    dependencies: 'Zależności 3D',
    crypto321: '321 Crypto',
    ec: 'EC (Encyklopedia)',
    itc: 'Into The Cryptoverse',
    coinbureau: 'Coin Bureau',
    altcoindaily: 'Altcoin Daily',
    phil: 'Phil Konieczny',
    glassnode: 'Glassnode On-Chain',
    alerts: 'Backtest i Alerty',
    exchanges: '5 legalnych giełd',
    top100: 'Ranking Top 100'
  };

  const tabHydratedRef = useRef(false);

  // Odczyt parametru ?tab=... przy starcie (bezpośrednie linkowanie i otwieranie podstron w osobnych kartach)
  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      const t = sp.get('tab');
      if (t && Object.prototype.hasOwnProperty.call(TAB_LABELS, t)) {
        setActiveTab(t);
        document.title = `${TAB_LABELS[t]} — KryptoRadar PL`;
      } else {
        document.title = `${TAB_LABELS.radar} — KryptoRadar PL`;
      }
    } catch {
      // ignore
    } finally {
      tabHydratedRef.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!tabHydratedRef.current) return;
    try {
      const lbl = TAB_LABELS[activeTab] || 'Radar okazji 3D';
      document.title = `${lbl} — KryptoRadar PL`;
      const url = new URL(window.location.href);
      if (activeTab === 'radar') url.searchParams.delete('tab');
      else url.searchParams.set('tab', activeTab);
      window.history.replaceState(null, '', url.toString());
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const pushNavHistory = useCallback(() => {
    setNavHistory((prev) => [
      ...prev.slice(-19),
      { tab: activeTab, coinId: selectedCoinId, interval, rangeDays }
    ]);
  }, [activeTab, selectedCoinId, interval, rangeDays]);

  const clearHoverPopover = useCallback(() => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    if (hoverHideTimerRef.current) clearTimeout(hoverHideTimerRef.current);
    setHoverCard(null);
    setHoverCardLoading(false);
  }, []);

  const navigateTab = useCallback(
    (nextTab) => {
      if (nextTab === activeTab && !scatterFullscreen) return;
      pushNavHistory();
      setScatterFullscreen(false);
      clearHoverPopover();
      setActiveTab(nextTab);
    },
    [activeTab, scatterFullscreen, pushNavHistory, clearHoverPopover]
  );

  const handleGoBack = useCallback(() => {
    clearHoverPopover();
    if (scatterFullscreen) {
      setScatterFullscreen(false);
      return;
    }
    if (loginModalOpen) {
      setLoginModalOpen(false);
      return;
    }
    if (modalExchange) {
      setModalExchange(null);
      return;
    }
    if (navHistory.length > 0) {
      const prevEntry = navHistory[navHistory.length - 1];
      setNavHistory((h) => h.slice(0, -1));
      setActiveTab(prevEntry.tab);
      if (prevEntry.coinId) setSelectedCoinId(prevEntry.coinId);
      if (prevEntry.interval) setIntervalMode(prevEntry.interval);
      if (prevEntry.rangeDays) setRangeDays(prevEntry.rangeDays);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (activeTab !== 'radar') {
      setActiveTab('radar');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [scatterFullscreen, loginModalOpen, modalExchange, navHistory, activeTab, clearHoverPopover]);

  const openProjectProfile = useCallback(
    (coinId) => {
      pushNavHistory();
      clearHoverPopover();
      setScatterFullscreen(false);
      setSelectedCoinId(coinId);
      setDetailHoverIdx(null);
      setActiveTab('detail');
      loadCoinDetail(coinId, interval, rangeDays);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [interval, rangeDays, loadCoinDetail, pushNavHistory, clearHoverPopover]
  );

  // Obsługa chmurki informacyjnej po dokładnie 1 sekundzie (1000 ms) trzymania kursora na wierszu Top 8
  const handleTop8MouseEnter = useCallback((coin, event) => {
    if (hoverHideTimerRef.current) clearTimeout(hoverHideTimerRef.current);
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);

    const rect = event.currentTarget.getBoundingClientRect();
    const popW = 390;
    const popH = 420;
    const preferLeft = rect.left - popW - 14;
    const x = preferLeft >= 14 ? preferLeft : Math.min(window.innerWidth - popW - 14, rect.right + 14);
    const y = Math.max(72, Math.min(window.innerHeight - popH - 14, rect.top - 10));

    hoverTimerRef.current = setTimeout(async () => {
      setHoverCardPos({ x, y });
      const cached = hoverCardCacheRef.current.get(coin.id);
      if (cached) {
        setHoverCard(cached);
        setHoverCardLoading(false);
        return;
      }
      setHoverCard({
        id: coin.id,
        name: coin.name,
        symbol: coin.symbol,
        rank: coin.rank,
        image: coin.image,
        summary: 'Pobieranie opisu, założeń i historii projektu…'
      });
      setHoverCardLoading(true);
      try {
        const res = await fetch(`/api/coin-card/${encodeURIComponent(coin.id)}`);
        const json = await res.json();
        if (res.ok && json.ok && json.card) {
          hoverCardCacheRef.current.set(coin.id, json.card);
          setHoverCard(json.card);
        }
      } finally {
        setHoverCardLoading(false);
      }
    }, 1000);
  }, []);

  const handleTop8MouseLeave = useCallback(() => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    hoverHideTimerRef.current = setTimeout(() => {
      setHoverCard(null);
    }, 260);
  }, []);

  const keepHoverCardOpen = useCallback(() => {
    if (hoverHideTimerRef.current) clearTimeout(hoverHideTimerRef.current);
  }, []);

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
      if (hoverHideTimerRef.current) clearTimeout(hoverHideTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (activeTab === 'detail' && selectedCoinId) {
      loadCoinDetail(selectedCoinId, interval, rangeDays);
    }
    if (activeTab === 'alerts') {
      loadSnapshots();
      if (!divScanData && !divScanLoading) {
        loadDivergenceScan(false);
      }
    }
    if (YOUTUBE_TAB_CONFIG[activeTab] && !channelsData[activeTab] && !channelsLoading[activeTab]) {
      loadYoutubeChannel(activeTab, false);
    }
  }, [
    activeTab,
    selectedCoinId,
    interval,
    rangeDays,
    loadCoinDetail,
    loadSnapshots,
    divScanData,
    divScanLoading,
    loadDivergenceScan,
    channelsData,
    channelsLoading,
    loadYoutubeChannel
  ]);

  const filteredRadarCoins = useMemo(() => {
    if (!overview?.coins) return [];
    return overview.coins.filter((c) => {
      if (c.isStableOrWrapped) return false;
      if (onlyMica && c.exchanges.length === 0) return false;
      if (exchangeFilter !== 'all' && !c.exchanges.includes(exchangeFilter)) return false;
      return true;
    });
  }, [overview, onlyMica, exchangeFilter]);

  const top8Candidates = useMemo(() => {
    return filteredRadarCoins
      .slice()
      .sort(
        (a, b) =>
          b.scores.composite * 0.65 +
          b.prediction.expectedAmplitudeMid * 2.2 -
          (a.scores.composite * 0.65 + a.prediction.expectedAmplitudeMid * 2.2)
      )
      .slice(0, 8);
  }, [filteredRadarCoins]);

  const top8PositionMap = useMemo(() => {
    const map = new Map();
    top8Candidates.forEach((c, idx) => map.set(c.id, idx + 1));
    return map;
  }, [top8Candidates]);

  const sortedByMarketCap = useMemo(() => {
    if (!overview?.coins) return [];
    return overview.coins.slice().sort((a, b) => (a.rank || 999) - (b.rank || 999));
  }, [overview]);

  const displayedMarketCapList = useMemo(() => {
    if (mcapShowAll) return sortedByMarketCap;
    const picked = new Map();
    sortedByMarketCap.slice(0, 12).forEach((c) => picked.set(c.id, c));
    top8Candidates.forEach((c) => picked.set(c.id, c));
    return Array.from(picked.values()).sort((a, b) => (a.rank || 999) - (b.rank || 999));
  }, [sortedByMarketCap, top8Candidates, mcapShowAll]);

  const selectedCoin = useMemo(() => {
    if (!overview?.coins?.length) return null;
    return (
      overview.coins.find((c) => c.id === selectedCoinId) ||
      top8Candidates[0] ||
      overview.coins[0]
    );
  }, [overview, selectedCoinId, top8Candidates]);

  const filteredTop100 = useMemo(() => {
    if (!overview?.coins) return [];
    const q = searchQuery.trim().toLowerCase();
    const list = overview.coins.filter((c) => {
      if (hideStables && c.isStableOrWrapped) return false;
      if (q && !c.name.toLowerCase().includes(q) && !c.symbol.toLowerCase().includes(q)) return false;
      return true;
    });
    const sorters = {
      radar: (a, b) =>
        b.scores.composite * 0.65 +
        b.prediction.expectedAmplitudeMid * 2.2 -
        (a.scores.composite * 0.65 + a.prediction.expectedAmplitudeMid * 2.2),
      history: (a, b) =>
        b.scores.history * 0.7 +
        b.technical.maxUpwardSwing7dPct * 1.4 -
        (a.scores.history * 0.7 + a.technical.maxUpwardSwing7dPct * 1.4),
      altbtc: (a, b) => (b.altVsBtc7d || 0) - (a.altVsBtc7d || 0),
      amplitude: (a, b) => b.prediction.expectedAmplitudeMax - a.prediction.expectedAmplitudeMax,
      trend: (a, b) => b.scores.trend - a.scores.trend,
      news: (a, b) => b.scores.news - a.scores.news,
      change24h: (a, b) => b.change24h - a.change24h,
      rank: (a, b) => a.rank - b.rank
    };
    return list.slice().sort(sorters[sortBy] || sorters.radar);
  }, [overview, searchQuery, hideStables, sortBy]);

  // Rysowanie wszystkich wykresów 3D i 3 wskaźników pod każdym wykresem
  const redrawActiveCharts = useCallback(() => {
    if (!overview) return;

    if (activeTab === 'radar') {
      if (overview.accuracyReport) {
        drawAccuracyTrend3D(accuracyCanvasRef.current, overview.accuracyReport);
      }
      if (overview.macroContext) {
        drawSp500VsBtc3D(macroCanvasRef.current, overview.macroContext);
      }
      drawOpportunityScatter3D(
        scatterRef.current,
        scatterTipRef.current,
        filteredRadarCoins,
        selectedCoin?.id,
        (coin) => openProjectProfile(coin.id),
        {
          fullscreen: false,
          onExpand: (clickedCoin) => {
            if (clickedCoin) setSelectedCoinId(clickedCoin.id);
            setScatterFullscreen(true);
          }
        }
      );
      if (scatterFullscreen) {
        drawOpportunityScatter3D(
          fullScatterRef.current,
          fullScatterTipRef.current,
          filteredRadarCoins,
          selectedCoin?.id,
          (coin) => {
            setScatterFullscreen(false);
            openProjectProfile(coin.id);
          },
          {
            fullscreen: true,
            zoom: scatterZoom,
            focusZone: scatterFocusZone,
            highlightQuery: scatterHighlight
          }
        );
      }
      drawMarketCap3DChart(
        mcapCanvasRef.current,
        sortedByMarketCap.filter((c) => !c.isStableOrWrapped),
        top8Candidates,
        (coin) => openProjectProfile(coin.id)
      );
      if (selectedCoin) {
        const histLen = selectedCoin.sparkline?.length || 42;
        const quickTotalSlots = histLen + 10;
        drawQuickForecast3D(quickCanvasRef.current, selectedCoin, quickHoverIdx, setQuickHoverIdx);
        const mi = selectedCoin.technical?.miniIndicators;
        if (mi) {
          const sharedOpts = {
            padLeft: QUICK_PAD.left,
            padRight: QUICK_PAD.right,
            totalSlots: quickTotalSlots,
            hoverIdx: quickHoverIdx,
            onHoverIdx: setQuickHoverIdx
          };
          drawRsi3D(quickRsiRef.current, mi.rsi, sharedOpts);
          drawMacd3D(quickMacdRef.current, mi.macd, mi.signal, mi.histogram, sharedOpts);
          drawMovingAverages3D(quickMaRef.current, mi.prices, mi.ema9, mi.ema21, mi.ema50, sharedOpts);
        }
      }
      const sum = overview.marketPulse.newsSummary;
      drawDonut3D(
        newsDonutRef.current,
        [
          { label: 'Pozytywne', value: sum.positive, color: '#10B981' },
          { label: 'Neutralne', value: sum.neutral, color: '#64748B' },
          { label: 'Ostrzeżenia', value: sum.negative, color: '#EF4444' }
        ],
        `${sum.sentimentIndex}`,
        'indeks newsów'
      );
    }

    if (activeTab === 'detail' && detail) {
      const candlesLen = detail.candles?.length || 0;
      const forecastLen = Math.min(10, detail.forecast?.length || 0);
      const totalSlots = candlesLen + forecastLen;
      drawPriceProfile3DChart(
        detailPriceRef.current,
        null,
        detailTipRef.current,
        detail,
        chartStyle,
        detailHoverIdx,
        setDetailHoverIdx,
        {
          showDivergences,
          showFibOverlay,
          scaleMode,
          showParabolicSar,
          showSupplyDemand,
          showAutoTrendFib,
          showAutoElliott,
          activeTool,
          userDrawings: currentCoinDrawings,
          pendingPoints,
          onCanvasPointClick: handleCanvasPointClick
        }
      );
      const ind = detail.indicators || {};
      const sharedDetailOpts = {
        padLeft: DETAIL_PAD.left,
        padRight: DETAIL_PAD.right,
        totalSlots,
        hoverIdx: detailHoverIdx,
        onHoverIdx: setDetailHoverIdx,
        divergences: showDivergences ? (detail.divergences || []) : [],
        candles: detail.candles || [],
        forecast: (detail.forecast || []).slice(0, forecastLen),
        interval: detail.interval
      };
      drawRsi3D(detailRsiRef.current, ind.rsi, sharedDetailOpts);
      drawMacd3D(detailMacdRef.current, ind.macd, ind.signal, ind.histogram, sharedDetailOpts);
      drawMovingAverages3D(detailMaRef.current, ind.prices, ind.ema9, ind.ema21, ind.ema50, sharedDetailOpts);
      if (showCycleWave && ind.cycleWave) {
        drawCycleWave3D(detailCycleRef.current, ind.cycleWave, sharedDetailOpts);
      }
      drawHistoricalWaves3D(detailWavesRef.current, detail.historicalWaves);
      drawRadar3D(detailRadarRef.current, detail.coin.scores);
    }

    if (YOUTUBE_TAB_CONFIG[activeTab] && channelsData[activeTab]?.overviewSummary) {
      const summary = channelsData[activeTab].overviewSummary;
      const sc = summary.sentimentCounts || {};
      drawDonut3D(
        channelDonutRef.current,
        [
          { label: 'Szansa / Byczy', value: sc.bullish || 0, color: '#10B981' },
          { label: 'Analityczny / Cykle', value: sc.neutral || 0, color: '#3B82F6' },
          { label: 'Ostrzegawczy / Ryzyko', value: sc.cautious || 0, color: '#F59E0B' }
        ],
        `${summary.totalVideos}`,
        'odcinków'
      );
    }

    if (activeTab === 'exchanges') {
      drawExchanges3DPillars(exchangesCanvasRef.current, overview.exchanges || []);
      const pf = overview.portfolio || { mode: 'disconnected', holdings: [] };
      const palette = ['#3B82F6', '#10B981', '#8B5CF6', '#F59E0B', '#14B8A6', '#EF4444'];
      drawDonut3D(
        portfolioDonutRef.current,
        pf.holdings.slice(0, 6).map((h, i) => ({
          label: h.asset,
          value: h.usdValue,
          color: palette[i % palette.length]
        })),
        pf.holdings.length ? `${pf.holdings.length}` : '0',
        pf.mode === 'live' ? 'aktywów (Live)' : pf.mode === 'demo' ? 'aktywów (Demo)' : 'brak konta'
      );
    }
  }, [
    overview,
    activeTab,
    filteredRadarCoins,
    selectedCoin,
    sortedByMarketCap,
    top8Candidates,
    detail,
    chartStyle,
    openProjectProfile,
    scatterFullscreen,
    scatterZoom,
    scatterFocusZone,
    scatterHighlight,
    indicatorScale,
    expandedInd,
    showDivergences,
    showFibOverlay,
    scaleMode,
    showParabolicSar,
    showSupplyDemand,
    showAutoTrendFib,
    showAutoElliott,
    showCycleWave,
    activeTool,
    currentCoinDrawings,
    pendingPoints,
    handleCanvasPointClick,
    channelsData,
    lang
  ]);

  // Izolowane odświeżanie wyłącznie celownika (zero przerysowań ciężkich wykresów 3D podczas ruchu myszą!)
  useEffect(() => {
    if (activeTab !== 'radar' || !selectedCoin) return;
    const histLen = selectedCoin.sparkline?.length || 42;
    const quickTotalSlots = histLen + 10;
    drawQuickForecast3D(quickCanvasRef.current, selectedCoin, quickHoverIdx, setQuickHoverIdx);
    const mi = selectedCoin.technical?.miniIndicators;
    if (mi) {
      const sharedOpts = {
        padLeft: QUICK_PAD.left,
        padRight: QUICK_PAD.right,
        totalSlots: quickTotalSlots,
        hoverIdx: quickHoverIdx,
        onHoverIdx: setQuickHoverIdx
      };
      drawRsi3D(quickRsiRef.current, mi.rsi, sharedOpts);
      drawMacd3D(quickMacdRef.current, mi.macd, mi.signal, mi.histogram, sharedOpts);
      drawMovingAverages3D(quickMaRef.current, mi.prices, mi.ema9, mi.ema21, mi.ema50, sharedOpts);
    }
  }, [quickHoverIdx, activeTab, selectedCoin, lang]);

  useEffect(() => {
    if (activeTab !== 'detail' || !detail) return;
    const candlesLen = detail.candles?.length || 0;
    const forecastLen = Math.min(10, detail.forecast?.length || 0);
    const totalSlots = candlesLen + forecastLen;
    drawPriceProfile3DChart(
      detailPriceRef.current,
      null,
      detailTipRef.current,
      detail,
      chartStyle,
      detailHoverIdx,
      setDetailHoverIdx,
      {
        showDivergences,
        showFibOverlay,
        scaleMode,
        showParabolicSar,
        showSupplyDemand,
        showAutoTrendFib,
        showAutoElliott,
        activeTool,
        userDrawings: currentCoinDrawings,
        pendingPoints,
        onCanvasPointClick: handleCanvasPointClick
      }
    );
    const ind = detail.indicators || {};
    const sharedDetailOpts = {
      padLeft: DETAIL_PAD.left,
      padRight: DETAIL_PAD.right,
      totalSlots,
      hoverIdx: detailHoverIdx,
      onHoverIdx: setDetailHoverIdx,
      divergences: showDivergences ? (detail.divergences || []) : [],
      candles: detail.candles || [],
      forecast: (detail.forecast || []).slice(0, forecastLen),
      interval: detail.interval
    };
    drawRsi3D(detailRsiRef.current, ind.rsi, sharedDetailOpts);
    drawMacd3D(detailMacdRef.current, ind.macd, ind.signal, ind.histogram, sharedDetailOpts);
    drawMovingAverages3D(detailMaRef.current, ind.prices, ind.ema9, ind.ema21, ind.ema50, sharedDetailOpts);
    if (showCycleWave && ind.cycleWave) {
      drawCycleWave3D(detailCycleRef.current, ind.cycleWave, sharedDetailOpts);
    }
  }, [
    detailHoverIdx,
    activeTab,
    detail,
    chartStyle,
    showDivergences,
    showFibOverlay,
    scaleMode,
    showParabolicSar,
    showSupplyDemand,
    showAutoTrendFib,
    showAutoElliott,
    showCycleWave,
    activeTool,
    currentCoinDrawings,
    pendingPoints,
    handleCanvasPointClick,
    lang
  ]);

  useEffect(() => {
    if (!scatterFullscreen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setScatterFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [scatterFullscreen]);

  useEffect(() => {
    const f1 = requestAnimationFrame(() => {
      requestAnimationFrame(() => redrawActiveCharts());
    });
    let timer;
    const onResize = () => {
      clearTimeout(timer);
      timer = setTimeout(() => redrawActiveCharts(), 100);
    };
    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        clearTimeout(timer);
        timer = setTimeout(() => redrawActiveCharts(), 40);
      });
      [
        detailStageRef.current,
        quickStageRef.current,
        detailPriceRef.current,
        detailRsiRef.current,
        detailMacdRef.current,
        detailMaRef.current,
        quickCanvasRef.current,
        quickRsiRef.current,
        quickMacdRef.current,
        quickMaRef.current
      ].forEach((el) => {
        if (el) ro.observe(el);
      });
    }
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(f1);
      clearTimeout(timer);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', onResize);
    };
  }, [redrawActiveCharts]);

  async function handleSaveAiConfig(e) {
    e.preventDefault();
    setAiBusy(true);
    setAiFeedback('Zapisywanie ustawień użytkownika i modelu AI…');
    try {
      const res = await fetch('/api/ai-agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_config',
          userEmail: userEmailInput.trim(),
          preferredProvider: aiProvider,
          selectedModel: selectedAiModel,
          autoDailyEmail: true
        })
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || 'Błąd zapisu');
      setAiStatus(json);
      setAiFeedback(json.message || 'Zapisano konfigurację AI i e-mail.');
    } catch (err) {
      setAiFeedback(`Błąd: ${err.message}`);
    } finally {
      setAiBusy(false);
    }
  }

  async function handleRunAiLearningCycle() {
    setAiBusy(true);
    setAiFeedback('Autonomiczny model AI skanuje 5 giełd, katalog 100 serwisów i doucza wagi…');
    try {
      const res = await fetch('/api/ai-agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'run_cycle',
          sendEmail: Boolean(userEmailInput.trim())
        })
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || 'Błąd cyklu AI');
      setAiStatus(json);
      setAiFeedback(json.message || 'Cykl douczania AI zakończony.');
      if (json.cycleResult?.emailRecord) setShowEmailPreview(true);
      await loadOverview(false);
      await loadSnapshots();
      showToast('Cykl autonomicznego AI ukończony', json.message || 'Zaktualizowano wagi i trafność.');
    } catch (err) {
      setAiFeedback(`Błąd cyklu AI: ${err.message}`);
    } finally {
      setAiBusy(false);
    }
  }

  async function handleSendDailyEmailNow() {
    const mail = userEmailInput.trim();
    if (!mail) {
      setAiFeedback('Wpisz adres e-mail zalogowanego użytkownika, aby wysłać raport.');
      return;
    }
    setAiBusy(true);
    setAiFeedback('Sprawdzam bramkę 80% / 3 dni i przygotowuję raport e-mail…');
    try {
      const res = await fetch('/api/ai-agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'send_report', userEmail: mail })
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || 'Błąd raportu e-mail');
      setAiStatus(json);
      setShowEmailPreview(true);
      setAiFeedback(json.message || 'Wygenerowano raport e-mail.');
      showToast('Raport e-mail AI', json.message || 'Raport gotowy w skrzynce.');
    } catch (err) {
      setAiFeedback(`Błąd: ${err.message}`);
    } finally {
      setAiBusy(false);
    }
  }

  const getIndWrapClass = (key, isCompact = false) => {
    const base = isCompact ? 'ind-full-wrap compact' : 'ind-full-wrap';
    if (expandedInd[key]) return `${base} max`;
    if (indicatorScale === 'tall') return `${base} tall`;
    if (indicatorScale === 'max') return `${base} max`;
    return base;
  };

  async function handleSaveSnapshotNow() {
    setSavingSnap(true);
    try {
      const res = await fetch('/api/snapshots', { method: 'POST' });
      const json = await res.json();
      if (res.ok && json.ok) {
        setSnapshotsData(json);
        showToast('Zapisano migawkę Top 8', 'Ceny referencyjne zostały zapisane do weryfikacji skuteczności w czasie.');
      }
    } finally {
      setSavingSnap(false);
    }
  }

  async function handleEnableBrowserNotifications() {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const perm = await window.Notification.requestPermission();
    setBrowserNotifPerm(perm);
    if (perm === 'granted') {
      new window.Notification('KryptoRadar PL', {
        body: 'Powiadomienia o wybiciach z oporu zostały włączone.'
      });
    }
  }

  function handleAddAlertRule(e) {
    e.preventDefault();
    const coinObj = overview?.coins?.find((c) => c.id === alertCoinId);
    const label = alertCoinId === '__top8__' ? 'Dowolny z Top 8' : `${coinObj?.name || alertCoinId} (${coinObj?.symbol || ''})`;
    const newRule = {
      id: `rule-${Date.now()}`,
      coinId: alertCoinId,
      coinLabel: label,
      condition: alertCondition,
      threshold: Number(alertThreshold) || 0,
      active: true,
      triggered: false
    };
    const nextList = [newRule, ...alerts];
    const evaluated = overview ? evaluateBreakoutAlerts(overview, nextList) : nextList;
    setAlerts(evaluated || nextList);
    setAlertFeedback(`Dodano alert wybicia dla: ${label}`);
  }

  function handleQuickAlertForCoin(coin) {
    const rule = {
      id: `rule-${Date.now()}`,
      coinId: coin.id,
      coinLabel: `${coin.name} (${coin.symbol})`,
      condition: 'breakout_resistance',
      threshold: Number(coin.technical.resistancePrice.toPrecision(5)),
      active: true,
      triggered: false
    };
    setAlerts((prev) => [rule, ...prev]);
    showToast(
      `Dodano alert wybicia: ${coin.symbol}`,
      `Powiadomię Cię, gdy ${coin.symbol} przebije opór ${fmtPrice(coin.technical.resistancePrice)}.`
    );
  }

  async function handleSendTestAlert() {
    setAlertFeedback('Wysyłanie testowego alertu wybicia…');
    try {
      localStorage.setItem(WEBHOOK_STORAGE_KEY, webhookUrl.trim());
    } catch {
      // ignore
    }
    const top = top8Candidates[0];
    const msg = top
      ? `Test wybicia: ${top.name} (${top.symbol}) — wynik ${top.scores.composite} pkt, amplituda +${top.prediction.expectedAmplitudeMin}% do +${top.prediction.expectedAmplitudeMax}%, RSI ${top.technical.rsi14}, ADX ${top.technical.adx14}.`
      : 'Testowy sygnał wybicia z aplikacji KryptoRadar PL.';

    showToast('Test alertu wybicia', msg);
    try {
      const res = await fetch('/api/alerts/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'KryptoRadar PL — Test alertu wybicia',
          message: msg,
          webhookUrl: webhookUrl.trim() || undefined
        })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Błąd wysyłki');
      setAlertFeedback(
        json.sentVia?.length
          ? `Wysłano pomyślnie przez: ${json.sentVia.join(', ')}`
          : json.info || 'Alert testowy wyświetlony w aplikacji.'
      );
    } catch (err) {
      setAlertFeedback(`Błąd wysyłki zewnętrznej: ${err.message}`);
    }
  }

  async function handleToggleDemo() {
    const next = !overview?.portfolio?.demoEnabled;
    await fetch('/api/exchanges/demo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: next })
    });
    await loadOverview(false);
  }

  async function handleDisconnect(exId) {
    await fetch('/api/exchanges/disconnect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ exchangeId: exId })
    });
    await loadOverview(false);
  }

  async function handleConnectSubmit(e) {
    e.preventDefault();
    if (!modalExchange) return;
    setConnectError('');
    setConnectBusy(true);
    try {
      const res = await fetch('/api/exchanges/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          exchangeId: modalExchange.id,
          apiKey: apiKeyInput,
          apiSecret: apiSecretInput,
          passphrase: passphraseInput
        })
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || 'Nie udało się połączyć konta.');
      setModalExchange(null);
      await loadOverview(false);
    } catch (err) {
      setConnectError(err.message);
    } finally {
      setConnectBusy(false);
    }
  }

  function openEmailLoginModal() {
    setLoginError('');
    setLoginMessage('');
    setLoginCodeInput('');
    setLoginDevCode(null);
    setLoginStep('email');
    if (authSession.user?.email) {
      setLoginEmailInput(authSession.user.email);
    } else if (userEmailInput) {
      setLoginEmailInput(userEmailInput);
    }
    setLoginModalOpen(true);
  }

  async function handleRequestLoginCode(e) {
    e.preventDefault();
    setLoginError('');
    setLoginMessage('');
    setLoginBusy(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          step: 'request_code',
          email: loginEmailInput
        })
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || 'Nie udało się wysłać kodu logowania.');
      setLoginStep('code');
      setLoginDevCode(json.devPreviewCode || null);
      setLoginMessage(json.message || 'Kod weryfikacyjny został wysłany.');
    } catch (err) {
      setLoginError(err.message);
    } finally {
      setLoginBusy(false);
    }
  }

  async function handleVerifyLoginCode(e) {
    e.preventDefault();
    setLoginError('');
    setLoginBusy(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          step: 'verify_code',
          email: loginEmailInput,
          code: loginCodeInput,
          minProbability14d: loginMinProb,
          divergenceAlertsEnabled: loginAlertsEnabled
        })
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || 'Nieprawidłowy kod weryfikacyjny.');
      setLoginModalOpen(false);
      setLoginDevCode(null);
      setLoginCodeInput('');
      await loadAuthSession();
      await loadAiStatus();
      showToast('Zalogowano przez e-mail', json.message || `Konto ${json.user?.email} jest aktywne.`);
    } catch (err) {
      setLoginError(err.message);
    } finally {
      setLoginBusy(false);
    }
  }

  async function handleLogout() {
    await fetch('/api/auth/session', { method: 'DELETE' });
    setAuthSession((prev) => ({ ...prev, authenticated: false, user: null }));
    showToast('Wylogowano', 'Sesja e-mail została zamknięta.');
  }

  async function handleUpdateEmailAlertPrefs(patch) {
    if (!authSession.authenticated) return;
    setDivDigestFeedback('Zapisywanie ustawień powiadomień e-mail…');
    try {
      const res = await fetch('/api/auth/session', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch)
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || 'Nie udało się zapisać ustawień.');
      setAuthSession((prev) => ({ ...prev, authenticated: true, user: json.user }));
      setDivDigestFeedback('Zapisano ustawienia automatycznych raportów dywergencji 14d.');
      if (patch.minProbability14d !== undefined) {
        loadDivergenceScan(false, patch.minProbability14d);
      }
    } catch (err) {
      setDivDigestFeedback(`Błąd: ${err.message}`);
    }
  }

  async function handleSendDivergenceEmailNow() {
    if (!authSession.authenticated && !userEmailInput.trim()) {
      openEmailLoginModal();
      return;
    }
    setDivDigestBusy(true);
    setDivDigestFeedback('Skanowanie silnych dywergencji z ostatnich 14 dni i generowanie wiadomości e-mail…');
    try {
      const res = await fetch('/api/alerts/divergence-digest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: authSession.user?.email || userEmailInput.trim(),
          minProbability14d: authSession.user?.minProbability14d || loginMinProb || 60,
          sendWhenEmpty: true,
          forceScan: false
        })
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || 'Błąd wysyłki raportu e-mail.');
      if (json.scanResult) {
        setDivScanData((prev) => ({
          ...(prev || {}),
          ok: true,
          scanResult: json.scanResult,
          recentDivergenceEmails: json.recentDivergenceEmails || prev?.recentDivergenceEmails || []
        }));
      }
      if (json.emailRecord) {
        setDivEmailPreview(json.emailRecord);
        setDivDigestFeedback(
          `Raport 14d gotowy dla ${json.emailRecord.to} (${json.emailRecord.transport}).`
        );
        showToast('Raport dywergencji 14d', `Przygotowano e-mail dla ${json.emailRecord.to}.`);
      } else {
        setDivDigestFeedback(json.reason || 'Zakończono skan 14d.');
      }
    } catch (err) {
      setDivDigestFeedback(`Błąd wysyłki: ${err.message}`);
    } finally {
      setDivDigestBusy(false);
    }
  }

  const leader = overview?.topOpportunities?.[0];
  const onlineExchanges = (overview?.exchanges || []).filter((e) => e.online).length;
  const connectedExchangesCount = (overview?.exchanges || []).filter((e) => e.connected).length;
  const newsSum = overview?.marketPulse?.newsSummary;
  const triggeredCount = alerts.filter((a) => a.triggered).length;

  const periodStats = useMemo(() => {
    if (!detail?.candles?.length) return null;
    const highs = detail.candles.map((c) => c.h);
    const lows = detail.candles.map((c) => c.l);
    const avgSwing =
      detail.candles.reduce((s, c) => s + (c.l > 0 ? ((c.h - c.l) / c.l) * 100 : 0), 0) /
      detail.candles.length;
    return {
      maxPeriod: Math.max(...highs),
      minPeriod: Math.min(...lows),
      avgBarRangePct: avgSwing.toFixed(2),
      barsCount: detail.candles.length
    };
  }, [detail]);

  const conditionLabels = {
    breakout_resistance: 'Przebicie lokalnego oporu (z rosnącą siłą)',
    triple_confirm: 'Potrójne potwierdzenie (RSI + MACD+ + ADX wzrostowy)',
    price_above: 'Cena powyżej wybranego poziomu (USD)',
    surge_24h: 'Wzrost ceny 24h powyżej progu (%)',
    enter_top8: 'Wejście projektu do Top 8 kandydatów'
  };

  return (
    <>
      <ParallaxStage />

      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <button
              type="button"
              className="btn-back"
              onClick={handleGoBack}
              disabled={!scatterFullscreen && !modalExchange && !loginModalOpen && navHistory.length === 0 && activeTab === 'radar'}
              title="Wróć do poprzedniego widoku"
            >
              ← Wróć
              {navHistory.length > 0 && (
                <span className="text-muted" style={{ fontWeight: 500, fontSize: 11 }}>
                  ({TAB_LABELS[navHistory[navHistory.length - 1].tab] || 'Poprzedni'})
                </span>
              )}
            </button>
            <div className="brand-mark" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="9.5" stroke="#60A5FA" strokeWidth="1.6" opacity="0.55" />
                <circle cx="12" cy="12" r="5" stroke="#34D399" strokeWidth="1.6" opacity="0.8" />
                <path d="M12 12L18.5 6.5" stroke="#34D399" strokeWidth="2.4" strokeLinecap="round" />
                <circle cx="18.5" cy="6.5" r="2.8" fill="#34D399" />
              </svg>
            </div>
            <div>
              <span className="brand-name">KryptoRadar PL</span>
              <span className="brand-sub">Next.js 3D · RSI/MACD/EMA · Backtest 180d · 5 giełd MiCA</span>
            </div>
          </div>

          <nav className="nav-tabs" role="tablist" aria-label="Widoki aplikacji">
            {[
              ['radar', 'Radar 3D', 'Radar okazji 3D i AI zbiorczy'],
              ['detail', 'Profil 3D', 'Pełnoszerokościowy profil ceny, Fibonacci i wskaźniki'],
              ['dependencies', 'Zależności 3D', 'Przestrzenna sieć zależności parametrów, pętle 3D i mapa cech AI'],
              ['alerts', triggeredCount ? `Alerty AI (${triggeredCount})` : 'Alerty AI', 'Backtest, alerty wybić i logowanie e-mail']
            ].map(([key, label, tip]) => (
              <button
                key={key}
                className={`nav-tab ${activeTab === key ? 'active' : ''}`}
                role="tab"
                aria-selected={activeTab === key}
                title={tip}
                onClick={() => {
                  setMoreMenuOpen(false);
                  navigateTab(key);
                }}
              >
                {label}
              </button>
            ))}

            {/* Kompaktowe menu „Więcej” (7 kanałów YouTube + Giełdy MiCA + Top 100) — utrzymuje pasek w 1 czytelnym wierszu */}
            <div className="nav-more-wrap">
              {(() => {
                const secondaryTabs = [
                  ...YOUTUBE_TAB_ORDER.map((k) => {
                    const c = YOUTUBE_TAB_CONFIG[k];
                    return [k, c.menuLabel, c.menuTip];
                  }),
                  ['exchanges', '🏦 5 giełd MiCA', '5 legalnych giełd UE i portfel'],
                  ['top100', '🏆 Ranking Top 100', 'Pełny ranking 100 największych kryptowalut']
                ];
                const activeSec = secondaryTabs.find(([k]) => k === activeTab);
                return (
                  <>
                    <button
                      type="button"
                      className={`nav-tab ${activeSec || moreMenuOpen ? 'active' : ''}`}
                      aria-expanded={moreMenuOpen}
                      aria-haspopup="menu"
                      onClick={() => setMoreMenuOpen((v) => !v)}
                      title="Kanały YouTube (7), 5 giełd MiCA i Ranking Top 100"
                    >
                      {activeSec ? `${TAB_LABELS[activeTab]} ▾` : 'Więcej (9) ▾'}
                    </button>
                    {moreMenuOpen && (
                      <div className="nav-more-menu" role="menu">
                        {secondaryTabs.map(([key, label, tip]) => (
                          <button
                            key={key}
                            type="button"
                            role="menuitem"
                            className={`nav-more-item ${activeTab === key ? 'active' : ''}`}
                            title={tip}
                            onClick={() => {
                              setMoreMenuOpen(false);
                              navigateTab(key);
                            }}
                          >
                            <span>{label}</span>
                            <small>{tip}</small>
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          </nav>

          <div className="mobile-header-quick">
            <button
              type="button"
              className="btn btn-secondary btn-sm kr-switch-pill"
              onClick={toggleLanguage}
              title={lang === 'pl' ? 'Switch entire app to English (EN)' : 'Przełącz całą aplikację na język polski (PL)'}
            >
              {lang === 'pl' ? 'EN' : 'PL'}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm kr-switch-pill"
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Przełącz na motyw jasny' : 'Przełącz na motyw ciemny'}
              aria-label={theme === 'dark' ? 'Motyw jasny' : 'Motyw ciemny'}
            >
              {theme === 'dark' ? '☀' : '🌙'}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm mobile-menu-trigger"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Otwórz pełne menu aplikacji"
            >
              ☰ Menu
            </button>
          </div>

          <div className="topbar-actions">
            <span className="status-pill">{statusText}</span>
            <button
              type="button"
              className={`btn btn-sm kr-switch-pill ${lang === 'en' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={toggleLanguage}
              title={lang === 'pl' ? 'Switch entire application to English (1 click)' : 'Przełącz całą aplikację na język polski (1 kliknięcie)'}
              aria-label="Przełącznik języka PL / EN"
            >
              {lang === 'pl' ? '🇬🇧 EN' : '🇵🇱 PL'}
            </button>
            <button
              type="button"
              className={`btn btn-sm kr-switch-pill ${theme === 'light' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Włącz jasną kompozycję barw (Light Mode)' : 'Włącz ciemną kompozycję barw (Dark Mode)'}
              aria-label="Przełącznik motywu Jasny / Ciemny"
            >
              {theme === 'dark' ? '☀ Jasny' : '🌙 Ciemny'}
            </button>
            {authSession.authenticated && authSession.user ? (
              <div className="auth-user-pill">
                <button
                  type="button"
                  className="auth-email-btn"
                  onClick={() => navigateTab('alerts')}
                  title="Otwórz ustawienia maili o silnych dywergencjach i analizie 14 dni"
                >
                  👤 {authSession.user.email}
                </button>
                <button
                  type="button"
                  className="auth-logout-btn"
                  onClick={handleLogout}
                  title="Wyloguj z sesji e-mail"
                >
                  Wyloguj
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={openEmailLoginModal}
                title="Zaloguj się przez e-mail (6-cyfrowy kod), aby otrzymywać alerty o silnych dywergencjach 14d"
              >
                ✉️ Zaloguj
              </button>
            )}
            <button
              type="button"
              className={`btn btn-sm ${autoRefresh ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setAutoRefresh((v) => !v)}
              title="Włącz lub wyłącz automatyczne odświeżanie notowań co 60 sekund (pauzuje w tle)"
            >
              {autoRefresh ? '● Live 60s' : '○ Pauza'}
            </button>
            <button className="btn btn-secondary btn-sm" onClick={() => loadOverview(true)} title="Odśwież dane rynkowe">
              ↻
            </button>
          </div>
        </div>
      </header>

      <main className="container">
        {/* Pasek pulsu rynku */}
        <section className="pulse-strip" aria-label="Kondycja rynku Top 100">
          <div className="pulse-item glass-slab">
            <span className="pulse-label">Projekty z silnym potencjałem w górę</span>
            <strong className="pulse-value text-up">
              {overview ? `${overview.marketPulse.strongSignalsCount} projektów` : '—'}
            </strong>
            <span className="pulse-hint">
              {overview
                ? `Przeanalizowano ${overview.totalProjectsAnalyzed} (${overview.tradableOnMicaCount} na 5 giełdach MiCA)`
                : 'ze 100 największych projektów'}
            </span>
          </div>

          <div className="pulse-item glass-slab">
            <span className="pulse-label">Lider prognozowanej amplitudy</span>
            <strong className="pulse-value text-accent">
              {leader ? `${leader.name} (${leader.symbol})` : '—'}
            </strong>
            <span className="pulse-hint">
              {leader
                ? `+${leader.prediction.expectedAmplitudeMin}% do +${leader.prediction.expectedAmplitudeMax}% · poz. kap. #${leader.rank}`
                : 'Obliczanie sygnału…'}
            </span>
          </div>

          <div className="pulse-item glass-slab">
            <span className="pulse-label">Sentyment wiadomości i momentum</span>
            <strong className="pulse-value">
              {newsSum ? `${newsSum.sentimentIndex}/100 pkt` : '—'}
            </strong>
            <span className="pulse-hint">
              {overview
                ? `Śr. RSI: ${overview.marketPulse.avgRsi} · MACD+: ${overview.marketPulse.macdBullishCount} · ADX↑: ${overview.marketPulse.adxBullishCount}`
                : 'Analiza źródeł PL i globalnych'}
            </span>
          </div>

          <div className="pulse-item glass-slab">
            <span className="pulse-label">Legalne giełdy MiCA / Alerty</span>
            <strong className="pulse-value">{overview ? `${onlineExchanges} / 5 online` : '—'}</strong>
            <span className="pulse-hint">
              {connectedExchangesCount > 0
                ? `Połączono ${connectedExchangesCount} konta · ${alerts.length} alerty`
                : `${alerts.length} aktywne reguły wybicia · Cron 24h`}
            </span>
          </div>
        </section>

        {/* ============================================================
            WIDOK 1: AI ZBIORCZY + TRAFNOŚĆ PROGNOZ 3D + RADAR OKAZJI 3D
            ============================================================ */}
        {activeTab === 'radar' && (
          <section>
            {/* 0. ZBIORCZY AI DLA CAŁEJ APLIKACJI (TOP 100 MiCA + MAKRO 3D + 321 CRYPTO + EC ENCYKLOPEDIA KRYPTOWALUT) */}
            <article className="panel glass-slab collective-ai-panel">
              <div className="panel-head" style={{ marginBottom: 10 }}>
                <div>
                  <h2 style={{ fontSize: 17.5, color: '#FFFFFF' }}>
                    AI Zbiorczy KryptoRadar — synteza całej aplikacji (Top 100 MiCA + Makro + 7 kanałów YouTube)
                  </h2>
                  <p className="panel-sub">
                    {collectiveAi
                      ? `Łączy ${collectiveAi.sourcesCount.top100Coins} kryptowalut (${collectiveAi.sourcesCount.micaExchanges} giełd MiCA), dane makro S&P 500/DXY oraz ${collectiveAi.sourcesCount.totalVideos || (collectiveAi.sourcesCount.videos321 + collectiveAi.sourcesCount.videosEc)} filmów z ${collectiveAi.sourcesCount.channelsCount || 7} czołowych kanałów YouTube.`
                      : 'Ładowanie zbiorczej syntezy AI ze wszystkich modułów aplikacji…'}
                  </p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  {collectiveAi && (
                    <>
                      <span
                        className={`badge ${
                          collectiveAi.verdictBadge === 'up'
                            ? 'badge-up'
                            : collectiveAi.verdictBadge === 'down'
                            ? 'badge-down'
                            : 'badge-amber'
                        }`}
                      >
                        {collectiveAi.verdictLabel}
                      </span>
                      <span className="badge badge-accent">{collectiveAi.modelLabel}</span>
                    </>
                  )}
                  <button
                    type="button"
                    className={`btn btn-sm ${speakingId === 'collective-ai' ? 'btn-primary tts-active-btn' : 'btn-secondary'}`}
                    disabled={!collectiveAi?.consensusSummary}
                    onClick={() =>
                      handleSpeakToggle(
                        'collective-ai',
                        `${collectiveAi?.verdictLabel || ''}. ${collectiveAi?.consensusSummary || ''}`
                      )
                    }
                    title="Odsłuchaj głośno zbiorczą syntezę AI"
                  >
                    {speakingId === 'collective-ai' ? '⏹ Zatrzymaj lektora' : '🔊 Odsłuchaj AI'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={collectiveAiLoading}
                    onClick={() => loadCollectiveAi(true)}
                  >
                    {collectiveAiLoading ? 'Syntezuję AI…' : '↻ Przelicz AI Zbiorczy'}
                  </button>
                </div>
              </div>

              {collectiveAi && (
                <div className="collective-ai-grid">
                  <div>
                    <div className="ai-briefing-card" style={{ marginBottom: 10 }}>
                      {collectiveAi.consensusSummary}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span className="panel-sub" style={{ fontSize: 11.2 }}>
                        Wspólne wątki (7 kanałów YT):
                      </span>
                      {(collectiveAi.sharedTopics || []).slice(0, 5).map((t) =>
                        t.coinId ? (
                          <button
                            key={t.key}
                            type="button"
                            className="tool-btn"
                            style={{ padding: '3px 8px', fontSize: 11 }}
                            onClick={() => openProjectProfile(t.coinId)}
                          >
                            📈 {t.label} ({t.totalMentions}×)
                          </button>
                        ) : (
                          <span key={t.key} className="ex-chip">
                            {t.label} ({t.totalMentions}×)
                          </span>
                        )
                      )}
                    </div>
                    <div className="channel-quick-strip" style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 9 }}>
                      {YOUTUBE_TAB_ORDER.map((tabKey) => {
                        const cfg = YOUTUBE_TAB_CONFIG[tabKey];
                        const bd = (collectiveAi.channelBreakdown || []).find((b) => b.tabKey === tabKey);
                        return (
                          <button
                            key={tabKey}
                            type="button"
                            className="btn btn-secondary btn-sm"
                            style={{ padding: '5px 9px', fontSize: 11.3 }}
                            onClick={() => navigateTab(tabKey)}
                            title={cfg.menuTip}
                          >
                            {cfg.icon} {cfg.shortLabel}{bd?.videosCount ? ` (${bd.videosCount})` : ''} →
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="collective-ai-side">
                    <ul className="reasons-list" style={{ fontSize: 12 }}>
                      {(collectiveAi.keyInsights || []).map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                    <div className="panel-sub" style={{ fontSize: 11, marginTop: 8, color: '#93C5FD' }}>
                      Gotowość Vercel / AI: {collectiveAi.vercelReadyNote}
                    </div>
                  </div>
                </div>
              )}
            </article>

            {/* 1. PIERWSZY WIDOK NA PIERWSZEJ STRONIE: WYKRES 3D TRAFNOŚCI PROGNOZ (TREND TYGODNIOWY 7 DNI) + AUTONOMICZNY MODEL AI */}
            <article className="panel glass-slab accuracy-hero-panel">
              <div className="panel-head">
                <div>
                  <h1 style={{ margin: '0 0 4px', fontSize: 21, color: '#FFFFFF' }}>
                    Trafność prognoz aplikacji (trend tygodniowy 7 dni) i Autonomiczny Model AI
                  </h1>
                  <p className="panel-sub">
                    Bezwzględny próg akceptowalności: <strong>≥ 80%</strong>. Dopiero po <strong>3 kolejnych dniach ≥ 80%</strong> system odblokowuje wysyłkę raportów Top 8; poniżej 80% wysyła e-mail o potrzebie dalszego douczania.
                  </p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  {overview?.accuracyReport && (
                    <span
                      className={`badge ${
                        overview.accuracyReport.top8EmailUnlocked ? 'badge-up' : 'badge-down'
                      }`}
                    >
                      {overview.accuracyReport.top8EmailUnlocked
                        ? `ODBLOKOWANO TOP 8 (${overview.accuracyReport.consecutiveDaysAtOrAbove80}/3 dni ≥ 80%)`
                        : `DOUCZANIE WYMAGANE (${overview.accuracyReport.currentAccuracyPct}% · passa ${overview.accuracyReport.consecutiveDaysAtOrAbove80}/3)`}
                    </span>
                  )}
                  <span className="badge badge-accent">
                    Model: {aiStatus?.activeModelLabel || 'Sprawdzanie lokalnego Ollama…'}
                  </span>
                </div>
              </div>

              <div className="accuracy-grid">
                <div>
                  <div className="chart-wrap chart-accuracy-wrap">
                    <canvas ref={accuracyCanvasRef} />
                  </div>

                  {overview?.accuracyReport && (
                    <>
                      <div className="streak-pills">
                        <span className="panel-sub" style={{ fontWeight: 700, color: '#E2E8F0' }}>
                          Warunek 3 kolejnych dni ≥ 80%:
                        </span>
                        {[1, 2, 3].map((step) => {
                          const hit = overview.accuracyReport.consecutiveDaysAtOrAbove80 >= step;
                          return (
                            <span key={step} className={`streak-day-dot ${hit ? 'hit' : ''}`}>
                              {hit ? '✓' : '○'} Dzień {step}/3
                            </span>
                          );
                        })}
                        <span
                          className={`badge ${
                            overview.accuracyReport.weeklyTrendDirection === 'positive'
                              ? 'badge-up'
                              : overview.accuracyReport.weeklyTrendDirection === 'negative'
                              ? 'badge-down'
                              : 'badge-accent'
                          }`}
                        >
                          {overview.accuracyReport.weeklyTrendLabel}
                        </span>
                        <span className="badge badge-neutral mono">
                          Śr. 7 dni: {overview.accuracyReport.weeklyAvgAccuracyPct}%
                        </span>
                      </div>

                      <div
                        className={`gate-banner ${
                          overview.accuracyReport.top8EmailUnlocked ? 'unlocked' : 'locked'
                        }`}
                      >
                        <strong>{overview.accuracyReport.gateStatusLabel}.</strong>{' '}
                        {overview.accuracyReport.top8EmailUnlocked
                          ? 'Model osiągnął 3 kolejne dni trafności ≥ 80%. Raport e-mail zawiera dziś listę Top 8 wraz z horyzontami wzrostu (1d/7d/10d/14d) i regułami wyjścia EMA/MACD/RSI.'
                          : 'Zgodnie z rygorystyczną zasadą (< 80% lub brak 3 kolejnych dni ≥ 80%) na maila zalogowanego użytkownika wysyłana jest jasna informacja, że model nie jest jeszcze wystarczająco dostrojony i potrzebuje więcej czasu na naukę.'}
                      </div>
                    </>
                  )}

                  {overview?.learning && (
                    <div className="weights-chip-row">
                      <span className="source-chip mono">
                        Epoka 14d→5d: <b>#{overview.learning.epoch}</b>
                      </span>
                      <span className="source-chip mono">
                        Niska baza {((overview.learning.weights.lowBase ?? 0.22) * 100).toFixed(0)}%
                      </span>
                      <span className="source-chip mono">
                        Anomalie 3–7d / 4H {((overview.learning.weights.anomaly ?? 0.22) * 100).toFixed(0)}%
                      </span>
                      <span className="source-chip mono">
                        EMA21/MACD/RSI {((overview.learning.weights.trend ?? 0.22) * 100).toFixed(0)}%
                      </span>
                      <span className="source-chip mono">
                        Newsy {((overview.learning.weights.news ?? 0.18) * 100).toFixed(0)}%
                      </span>
                      <span className="source-chip mono">
                        Widełki korekty: 5–7 dni · Wsparcie: 4H
                      </span>
                    </div>
                  )}
                </div>

                {/* Panel sterowania lokalnym modelem AI, logowaniem e-mail i codziennymi raportami */}
                <div className="ai-agent-box">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <strong style={{ color: '#FFFFFF', fontSize: 14 }}>
                      Autonomiczny Lokalny AI i Raporty E-mail
                    </strong>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setShowModelsList((v) => !v)}
                    >
                      {showModelsList ? 'Ukryj katalog modeli' : 'Modele 2026 (dysk i chmura)'}
                    </button>
                  </div>

                  <div className="panel-sub">
                    Aktywnie wykryty silnik:{' '}
                    <b className="text-up">
                      {aiStatus?.runtime?.ollamaOnline
                        ? `Ollama lokalnie (${aiStatus.runtime.installedModels.length} modeli na dysku · domyślny ${aiStatus.runtime.bestInstalledModel || 'llama3.1:8b'})`
                        : 'Ollama offline (uruchom ollama serve lub podaj GEMINI_API_KEY)'}
                    </b>
                    . Worker samodzielnie odczytuje 5 giełd, skanuje katalog Top 100 serwisów i codziennie doucza wagi.
                  </div>

                  <form onSubmit={handleSaveAiConfig} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div className="ai-form-row">
                      <label className="form-field">
                        <span>E-mail zalogowanego użytkownika</span>
                        <input
                          type="email"
                          value={userEmailInput}
                          onChange={(e) => setUserEmailInput(e.target.value)}
                          placeholder="np. jan@domena.pl"
                        />
                      </label>
                      <label className="form-field">
                        <span>Model AI (lokalny / Gemini Flash)</span>
                        <select
                          className="select-input"
                          value={`${aiProvider}:${selectedAiModel}`}
                          onChange={(e) => {
                            const [prov, ...rest] = e.target.value.split(':');
                            setAiProvider(prov);
                            setSelectedAiModel(rest.join(':'));
                          }}
                        >
                          {(aiStatus?.runtime?.installedModels || [{ name: 'llama3.1:8b', sizeGb: 4.9 }]).map((m) => (
                            <option key={`ollama:${m.name}`} value={`ollama:${m.name}`}>
                              Ollama (dysk): {m.name} {m.sizeGb ? `(${m.sizeGb} GB)` : ''}
                            </option>
                          ))}
                          <option value={`gemini:${aiStatus?.runtime?.geminiModel || 'gemini-2.5-flash'}`}>
                            Google Gemini API: {aiStatus?.runtime?.geminiModel || 'gemini-2.5-flash'}
                            {aiStatus?.runtime?.geminiConfigured ? ' (klucz OK)' : ' (wymaga GEMINI_API_KEY)'}
                          </option>
                        </select>
                      </label>
                    </div>

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button type="submit" className="btn btn-secondary btn-sm" disabled={aiBusy}>
                        Zapisz e-mail i model
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={aiBusy}
                        onClick={handleRunAiLearningCycle}
                      >
                        {aiBusy ? 'Praca modelu AI…' : 'Uruchom cykl AI i douczanie'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={aiBusy}
                        onClick={handleSendDailyEmailNow}
                      >
                        Wyślij raport e-mail teraz
                      </button>
                    </div>
                  </form>

                  {aiFeedback && (
                    <div className="security-banner" style={{ marginBottom: 0, padding: '8px 10px' }}>
                      {aiFeedback}
                    </div>
                  )}

                  {aiStatus?.config?.lastBriefing && (
                    <div className="ai-briefing-card">
                      <div style={{ fontSize: 11, color: 'var(--accent)', fontWeight: 700, marginBottom: 3 }}>
                        Ostatni raport autonomicznego AI ({aiStatus.config.lastModelUsed || aiStatus.activeModelLabel}) ·{' '}
                        {aiStatus.config.lastCycleAt ? timeAgoPl(aiStatus.config.lastCycleAt) : 'przed chwilą'}
                      </div>
                      {aiStatus.config.lastBriefing}
                    </div>
                  )}

                  {aiStatus?.outbox?.length > 0 && (
                    <div>
                      <button
                        type="button"
                        className="ind-stretch-btn"
                        onClick={() => setShowEmailPreview((v) => !v)}
                      >
                        {showEmailPreview
                          ? 'Ukryj podgląd ostatniego maila'
                          : `Pokaż wygenerowany e-mail (${aiStatus.outbox[0].unlocked ? 'Top 8' : 'Model wymaga douczania'})`}
                      </button>
                      {showEmailPreview && (
                        <div className="email-preview-box mono" style={{ marginTop: 6 }}>
                          <strong>Do:</strong> {aiStatus.outbox[0].to}
                          {'\n'}
                          <strong>Temat:</strong> {aiStatus.outbox[0].subject}
                          {'\n'}
                          <strong>Status:</strong> {aiStatus.outbox[0].transport}
                          {'\n\n'}
                          {aiStatus.outbox[0].text}
                        </div>
                      )}
                    </div>
                  )}

                  {showModelsList && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 195, overflowY: 'auto' }}>
                      {(aiStatus?.recommendedModels || []).map((rm) => (
                        <div key={rm.id} className="exit-cond-item">
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                            <strong className="mono" style={{ color: '#FFFFFF' }}>{rm.id}</strong>
                            <span className="text-accent" style={{ fontSize: 11 }}>{rm.provider}</span>
                          </div>
                          <div className="panel-sub" style={{ fontSize: 11.2, marginTop: 2 }}>{rm.why}</div>
                          <div className="mono text-amber" style={{ fontSize: 10.5, marginTop: 2 }}>{rm.installCmd}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* ANALIZA 14 DNI → WPŁYW NA OSTATNIE 5 DNI POZYTYWNYCH + KSZTAŁTY EMA 21 + ANOMALIE 3–7d + WSPARCIE 4H + WIDEŁKI KOREKTY 5–7 DNI */}
              {overview?.accuracyReport?.attribution && (
                <div className="attribution-box">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <div>
                      <strong style={{ color: '#FFFFFF', fontSize: 14 }}>
                        Mechanizm uczenia 14d → 5d: wpływ czynników, kształty przebicia EMA 21, anomalie (3–7d) i wsparcie 4H
                      </strong>
                      <div className="panel-sub" style={{ marginTop: 2 }}>
                        {overview.accuracyReport.attribution.summaryText}
                      </div>
                    </div>
                    {overview.accuracyReport.attribution.patternStats?.length > 0 && (
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {overview.accuracyReport.attribution.patternStats.slice(0, 3).map((ps) => (
                          <span key={ps.key} className="badge badge-accent mono">
                            {ps.label}: {ps.winRatePct}% (+{ps.avgMaxGainPct}%)
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="impact-bars-grid">
                    {[
                      ['Niskie wartości 14d', overview.accuracyReport.attribution.factorImpact.lowBasePct, '#34D399'],
                      ['Anomalie 3–7d / 4H', overview.accuracyReport.attribution.factorImpact.anomalyPct, '#A78BFA'],
                      ['Przebicia EMA 21 i kształty', overview.accuracyReport.attribution.factorImpact.predictiveTechPct, '#38BDF8'],
                      ['Wiadomości Top 100', overview.accuracyReport.attribution.factorImpact.newsPct, '#FBBF24'],
                      ['Wolumen i płynność', overview.accuracyReport.attribution.factorImpact.volumePct, '#94A3B8']
                    ].map(([lbl, pct, col]) => (
                      <div key={lbl} className="impact-bar-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.2, gap: 6 }}>
                          <span style={{ color: '#CBD5E1' }}>{lbl}</span>
                          <strong className="mono" style={{ color: col }}>{pct}%</strong>
                        </div>
                        <div className="impact-bar-track">
                          <div className="impact-bar-fill" style={{ width: `${Math.min(100, pct)}%`, background: col }} />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="anomaly-cols-grid">
                    <div className="anomaly-col-card primary">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                        <strong style={{ color: '#E9D5FF', fontSize: 12.5 }}>
                          ⚡ Anomalie opóźnionego wybicia (cel główny)
                        </strong>
                        <span className="badge badge-neutral mono">RSI &amp; MACD 3–7d ↑</span>
                      </div>
                      <div className="panel-sub" style={{ fontSize: 11.3 }}>
                        Pozytywne RSI i MACD od 3–7 dni bez wybicia ceny (potencjał wybicia z opóźnieniem 5–7 dni):
                      </div>
                      {overview.accuracyReport.attribution.activeDelayedAnomalies?.length > 0 ? (
                        overview.accuracyReport.attribution.activeDelayedAnomalies.slice(0, 3).map((a) => (
                          <button
                            key={a.id}
                            type="button"
                            className="anomaly-item-btn"
                            onClick={() => openProjectProfile(a.id)}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                              <strong>{a.name} ({a.symbol})</strong>
                              <span className="mono text-accent">{a.patternLabel}</span>
                            </div>
                            <div className="panel-sub" style={{ fontSize: 11 }}>{a.reason}</div>
                          </button>
                        ))
                      ) : (
                        <div className="panel-sub" style={{ fontSize: 11.5 }}>
                          Brak dziś stłumionych anomalii z pełnym 3–7d potwierdzeniem RSI/MACD — model skanuje dalej.
                        </div>
                      )}
                    </div>

                    <div className="anomaly-col-card support4h">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                        <strong style={{ color: '#A7F3D0', fontSize: 12.5 }}>
                          ✓ Wybicie EMA 21 + odbicie na wsparciu 4H
                        </strong>
                        <span className="badge badge-up mono">Średnie 4H</span>
                      </div>
                      <div className="panel-sub" style={{ fontSize: 11.3 }}>
                        Wybicie + niewielka korekta z potwierdzonym wsparciem na 4-godzinnych średnich kroczących:
                      </div>
                      {overview.accuracyReport.attribution.confirmed4hPullbackBounces?.length > 0 ? (
                        overview.accuracyReport.attribution.confirmed4hPullbackBounces.slice(0, 3).map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            className="anomaly-item-btn"
                            onClick={() => openProjectProfile(b.id)}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                              <strong>{b.name} ({b.symbol})</strong>
                              <span className="mono text-up">4H EMA21 {b.distEma21_4hPct >= 0 ? '+' : ''}{b.distEma21_4hPct}%</span>
                            </div>
                            <div className="panel-sub" style={{ fontSize: 11 }}>{b.reason}</div>
                          </button>
                        ))
                      ) : (
                        <div className="panel-sub" style={{ fontSize: 11.5 }}>
                          Obecnie brak świeżych retestów nad wsparciem 4H — sprawdzaj po zakończeniu korekty.
                        </div>
                      )}
                    </div>

                    <div className="anomaly-col-card correction">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                        <strong style={{ color: '#FDE68A', fontSize: 12.5 }}>
                          ⏳ Widełki korekty (5–7 dni wzrostu)
                        </strong>
                        <span className="badge badge-amber mono">Ochrona przed górką</span>
                      </div>
                      <div className="panel-sub" style={{ fontSize: 11.3 }}>
                        Wstrzymane po rajdzie 5–7d — oczekiwana korekta; powrót dopiero po potwierdzeniu odbicia na EMA 21 / 4H:
                      </div>
                      {overview.accuracyReport.attribution.overextendedFiltered?.length > 0 ? (
                        overview.accuracyReport.attribution.overextendedFiltered.slice(0, 3).map((ov) => (
                          <button
                            key={ov.id}
                            type="button"
                            className="anomaly-item-btn"
                            onClick={() => openProjectProfile(ov.id)}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                              <strong>{ov.name} ({ov.symbol})</strong>
                              <span className="mono text-amber">7d: +{ov.recent7dMovePct}%</span>
                            </div>
                            <div className="panel-sub" style={{ fontSize: 11 }}>{ov.reason}</div>
                          </button>
                        ))
                      ) : (
                        <div className="panel-sub" style={{ fontSize: 11.5 }}>
                          Brak skrajnie rozciągniętych projektów w kohorcie 14d (szeroki rynek po korekcie).
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </article>

            {/* KONTEKST MAKRO 3D: S&P 500 VS BITCOIN (BTC), DXY, ROPA/CPI, BTC.D I FEAR & GREED (METODOLOGIA 321 CRYPTO) */}
            {overview?.macroContext && (
              <article className="panel glass-slab macro-hero-panel">
                <div className="panel-head">
                  <div>
                    <h2>Kontekst Makro 3D: S&amp;P 500 vs Bitcoin (BTC) i filary „Szybki Start” (321 Crypto)</h2>
                    <p className="panel-sub">
                      Porównanie na żywo indeksu <strong>S&amp;P 500 (^GSPC)</strong> z <strong>BTC</strong> (korelacja 30d), siłą dolara (<strong>DXY</strong>), ropą/inflacją (<strong>WTI/CPI</strong>), dominacją <strong>BTC.D</strong> i sentymentem <strong>Fear &amp; Greed</strong>.
                    </p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span
                      className={`badge ${
                        overview.macroContext.regime.key === 'risk_on'
                          ? 'badge-up'
                          : overview.macroContext.regime.key === 'risk_off'
                          ? 'badge-down'
                          : 'badge-amber'
                      }`}
                    >
                      {overview.macroContext.regime.label} ({overview.macroContext.regime.score}/100)
                    </span>
                    <div className="legend-inline">
                      <span><i className="line-swatch sw-ema21" />S&amp;P 500</span>
                      <span><i className="line-swatch sw-support" />Bitcoin (BTC)</span>
                    </div>
                  </div>
                </div>

                <div className="macro-grid">
                  <div>
                    <div className="chart-wrap chart-macro-wrap">
                      <canvas ref={macroCanvasRef} />
                    </div>
                    <div className="panel-sub" style={{ color: '#E2E8F0' }}>
                      <strong>Wniosek S&amp;P 500 ↔ BTC:</strong> {overview.macroContext.sp500VsBtc.decouplingNote}{' '}
                      <span className="text-muted">{overview.macroContext.regime.note}</span>
                    </div>
                  </div>

                  <div className="macro-kpi-grid">
                    <div className="macro-kpi-box">
                      <span className="panel-sub">S&amp;P 500 (^GSPC)</span>
                      <strong className="mono" style={{ fontSize: 16, color: '#FDE68A' }}>
                        {overview.macroContext.sp500?.price?.toLocaleString('pl-PL') ?? '—'}{' '}
                        <small className={(overview.macroContext.sp500?.change1dPct ?? 0) >= 0 ? 'text-up' : 'text-down'}>
                          {overview.macroContext.sp500 ? fmtPct(overview.macroContext.sp500.change1dPct) : ''}
                        </small>
                      </strong>
                      <span className="panel-sub" style={{ fontSize: 11.2 }}>
                        {overview.macroContext.sp500?.aboveEma21 ? '✓ Nad EMA 21' : '⚠️ Pod EMA 21'} ·{' '}
                        {overview.macroContext.sp500?.aboveEma50 ? 'Nad EMA 50' : 'Pod EMA 50'} (5d: {fmtPct(overview.macroContext.sp500?.change5dPct)})
                      </span>
                    </div>

                    <div className="macro-kpi-box">
                      <span className="panel-sub">DXY (Indeks Dolara) · Ropa WTI (CPI)</span>
                      <strong className="mono" style={{ fontSize: 15, color: '#FFFFFF' }}>
                        DXY {overview.macroContext.dxy?.price ?? '—'}{' '}
                        <span className="text-muted">·</span> WTI ${overview.macroContext.oil?.price ?? '—'}
                      </strong>
                      <span className="panel-sub" style={{ fontSize: 11.2 }}>
                        {overview.macroContext.oil?.cpiHint || 'Monitor wpływu makro na politykę Fed'}
                      </span>
                    </div>

                    <div className="macro-kpi-box">
                      <span className="panel-sub">Dominacja BTC.D · Kapitalizacja TOTAL</span>
                      <strong className="mono text-accent" style={{ fontSize: 15 }}>
                        BTC.D {overview.macroContext.cryptoGlobal?.btcDominance ?? '—'}% ·{' '}
                        {fmtUsdCompact(overview.macroContext.cryptoGlobal?.totalMarketCapUsd)}
                      </strong>
                      <span className="panel-sub" style={{ fontSize: 11.2 }}>
                        {overview.macroContext.cryptoGlobal?.altRotationLabel}
                      </span>
                    </div>

                    <div className="macro-kpi-box">
                      <span className="panel-sub">Crypto Fear &amp; Greed (Psychologia rynku)</span>
                      <strong
                        className={`mono ${
                          (overview.macroContext.fearGreed?.value ?? 50) <= 25
                            ? 'text-amber'
                            : (overview.macroContext.fearGreed?.value ?? 50) >= 70
                            ? 'text-down'
                            : 'text-up'
                        }`}
                        style={{ fontSize: 15 }}
                      >
                        {overview.macroContext.fearGreed?.value ?? '—'}/100 · {overview.macroContext.fearGreed?.label}
                      </strong>
                      <span className="panel-sub" style={{ fontSize: 11.2 }}>
                        {overview.macroContext.fearGreed?.trendingUp
                          ? '↗ Sentyment odbija z dołka (strefa kontrariańska)'
                          : 'Zasada Szybki Start: kupuj w strachu przy potwierdzeniu, nie w euforii'}
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            )}

            <div className="section-header glass-header-strip">
              <div>
                <h2 style={{ margin: '0 0 6px', fontSize: 22, fontWeight: 800, color: '#FFFFFF' }}>
                  Gdzie przewidujemy największy ruch ceny w górę
                </h2>
                <p className="section-desc">
                  Pod każdym wykresem indywidualnym projektu prezentujemy 3 najsilniejsze udowodnione wskaźniki trendów wzrostowych:
                  <strong> RSI (14)</strong>, <strong>MACD (12, 26, 9)</strong> oraz <strong>Średnie kroczące (EMA 9 / 21 / 50)</strong>.
                  Kliknij Mapę okazji 3D, aby powiększyć ją na cały ekran.
                </p>
              </div>
              <div className="filter-controls">
                <label className="toggle-chip">
                  <input
                    type="checkbox"
                    checked={onlyMica}
                    onChange={(e) => setOnlyMica(e.target.checked)}
                  />
                  <span>Tylko dostępne na 5 giełdach MiCA</span>
                </label>
                <select
                  className="select-input"
                  value={exchangeFilter}
                  onChange={(e) => setExchangeFilter(e.target.value)}
                  aria-label="Filtruj według giełdy"
                >
                  <option value="all">Wszystkie 5 giełd</option>
                  <option value="okx">OKX Europe</option>
                  <option value="bybit">Bybit EU</option>
                  <option value="coinbase">Coinbase Europe</option>
                  <option value="kraken">Kraken Europe</option>
                  <option value="bitstamp">Bitstamp</option>
                </select>
              </div>
            </div>

            <div className="grid-two-wide">
              <div className="radar-left-column">
                <article className="panel glass-slab">
                  <div className="panel-head">
                    <div>
                      <h2>Mapa okazji 3D Top 100 — Szansa vs Amplituda w górę</h2>
                      <p className="panel-sub">
                        Kliknij wykres lub przycisk „Pełny ekran”, aby powiększyć mapę na cały ekran bez nakładania etykiet.
                      </p>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <div className="legend-inline">
                        <span><i className="dot dot-up" />Silny potencjał</span>
                        <span><i className="dot dot-accent" />Wybicie</span>
                        <span><i className="dot dot-amber" />Neutralny</span>
                        <span><i className="dot dot-down" />Ryzyko</span>
                      </div>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => setScatterFullscreen(true)}
                      >
                        ⤢ Pełny ekran
                      </button>
                    </div>
                  </div>
                  <div className="chart-wrap chart-scatter-wrap">
                    <canvas ref={scatterRef} />
                    <div ref={scatterTipRef} className="chart-tooltip hidden" />
                  </div>
                  {/* 3 najsilniejsze wskaźniki dla całego rynku Top 100 bezpośrednio pod wykresem */}
                  {overview && (
                    <div className="chart-indicators-footer" aria-label="3 najsilniejsze wskaźniki trendu rynku Top 100">
                      <div className="cif-item">
                        <span>1. RSI (14) — średnia rynku Top 100</span>
                        <strong className="mono text-accent">
                          {overview.marketPulse.avgRsi} pkt{' '}
                          <small className="text-muted">
                            ({overview.marketPulse.avgRsi < 42 ? 'strefa odbicia' : overview.marketPulse.avgRsi <= 65 ? 'zdrowe momentum' : 'wykupienie'})
                          </small>
                        </strong>
                      </div>
                      <div className="cif-item">
                        <span>2. MACD (12, 26, 9) — impuls wzrostowy</span>
                        <strong className="mono text-up">
                          {overview.marketPulse.macdBullishCount} / {overview.marketPulse.tradableCount} projektów &gt; 0
                        </strong>
                      </div>
                      <div className="cif-item">
                        <span>3. ADX (14) +DI &gt; -DI — potwierdzony trend</span>
                        <strong className="mono text-amber">
                          {overview.marketPulse.adxBullishCount} projektów w trendzie ↑
                        </strong>
                      </div>
                    </div>
                  )}
                </article>

                <article className="panel glass-slab">
                  <div className="panel-head">
                    <div>
                      <h2>Wiadomości rynkowe i pierścień 3D sentymentu</h2>
                      <p className="panel-sub">
                        Katalog Top {overview?.newsCatalogSize || 100} największych serwisów krypto i finansowych (PL i globalne) przypisany do Top 100
                      </p>
                    </div>
                  </div>
                  <div className="news-visual-top">
                    <div className="donut-box">
                      <canvas ref={newsDonutRef} />
                    </div>
                    <div className="news-summary-meta">
                      <strong>{newsSum?.moodLabel || 'Analiza wiadomości…'}</strong>
                      {newsSum && (
                        <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>
                          Przeanalizowano <b>{newsSum.total}</b> artykułów:{' '}
                          <span className="text-up"><b>{newsSum.positive}</b> pozytywnych</span>,{' '}
                          <b>{newsSum.neutral}</b> neutralnych,{' '}
                          <span className="text-down"><b>{newsSum.negative}</b> ostrzeżeń</span>.
                        </div>
                      )}
                      <div className="source-chip-row">
                        {(overview?.newsSources || []).map((s) => (
                          <span key={s.id} className="source-chip">
                            {s.name} ({s.count})
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="news-feed-list">
                    {(overview?.latestNews || []).slice(0, 10).map((a) => {
                      const cls =
                        a.sentiment === 'positive'
                          ? 'badge-up'
                          : a.sentiment === 'negative'
                          ? 'badge-down'
                          : 'badge-neutral';
                      return (
                        <a
                          key={a.id}
                          className="news-item"
                          href={a.link}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <div className="news-item-top">
                            <span>{a.source} · {timeAgoPl(a.publishedAt)}</span>
                            <span className={`badge ${cls}`}>{a.sentimentLabel}</span>
                          </div>
                          <div className="news-item-title">{a.title}</div>
                          <div className="news-tags">
                            {(a.matchedCoins || []).slice(0, 4).map((sym) => (
                              <span key={sym} className="badge badge-accent">{sym}</span>
                            ))}
                          </div>
                        </a>
                      );
                    })}
                  </div>
                </article>
              </div>

              <div className="radar-right-column">
                <article className="panel glass-slab">
                  <div className="panel-head">
                    <div>
                      <h2>Top 8 kandydatów — największy potencjał ruchu w górę</h2>
                      <p className="panel-sub">Przytrzymaj kursor 1 s na projekcie, aby zobaczyć chmurkę z opisem, datą powstania i wiadomościami. Kliknij, aby otworzyć Profil 3D.</p>
                    </div>
                  </div>
                  <div className="legend-inline legend-pillars">
                    <span><i className="dot dot-up" />Trend</span>
                    <span><i className="dot dot-accent" />Historia</span>
                    <span><i className="dot dot-purple" />Wolumen</span>
                    <span><i className="dot dot-amber" />Wiadomości</span>
                  </div>
                  <div className="top8-list">
                    {top8Candidates.map((c, idx) => {
                      const s = c.scores;
                      return (
                        <div
                          key={c.id}
                          className={`top8-row ${c.id === selectedCoin?.id ? 'selected' : ''}`}
                          onClick={() => openProjectProfile(c.id)}
                          onMouseEnter={(e) => handleTop8MouseEnter(c, e)}
                          onMouseLeave={handleTop8MouseLeave}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => e.key === 'Enter' && openProjectProfile(c.id)}
                        >
                          <div className="top8-row-head">
                            <div className="coin-ident">
                              <span className="mono text-up" style={{ fontSize: 12, fontWeight: 700, width: 20 }}>
                                {idx + 1}.
                              </span>
                              <img className="coin-logo" src={c.image} alt="" loading="lazy" />
                              <span className="coin-title">{c.name}</span>
                              <span className="coin-sym">{c.symbol}</span>
                              <span className="badge badge-neutral mono">Kap. #{c.rank}</span>
                            </div>
                            <span className="amp-pill">
                              +{c.prediction.expectedAmplitudeMin}% – +{c.prediction.expectedAmplitudeMax}%
                            </span>
                          </div>
                          <div className="stacked-bar-track">
                            <div className="sb-seg-trend" style={{ width: `${(s.trend * 0.28).toFixed(1)}%` }} />
                            <div className="sb-seg-history" style={{ width: `${(s.history * 0.34).toFixed(1)}%` }} />
                            <div className="sb-seg-volume" style={{ width: `${(s.volume * 0.19).toFixed(1)}%` }} />
                            <div className="sb-seg-news" style={{ width: `${(s.news * 0.19).toFixed(1)}%` }} />
                          </div>
                          <div className="top8-row-foot">
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <span
                                className={`badge ${
                                  c.entryPhaseKey === 'anomaly'
                                    ? 'badge-accent'
                                    : c.entryPhaseKey === 'bounce_4h' || c.entryPhaseKey === 'bounce'
                                    ? 'badge-up'
                                    : c.entryPhaseKey === 'correction_risk'
                                    ? 'badge-amber'
                                    : 'badge-neutral'
                                }`}
                              >
                                {c.entryPhaseLabel || 'Baza 14d'}
                              </span>
                              {c.support4h && (
                                <span className={`mono ${c.support4h.confirmed ? 'text-up' : 'text-muted'}`} style={{ fontSize: 11 }}>
                                  4H: {c.support4h.confirmed ? 'OK' : `${c.support4h.distEma21_4hPct}%`}
                                </span>
                              )}
                            </span>
                            <span>
                              Szansa: <b className="text-up">{c.prediction.upwardChance}%</b> · {s.composite} pkt
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </article>

                {/* PROJEKTY Z NAJWIĘKSZĄ KAPITALIZACJĄ + POZYCJE TOP 8 */}
                <article className="panel glass-slab">
                  <div className="panel-head">
                    <div>
                      <h2>Projekty z największą kapitalizacją — pozycje Top 8</h2>
                      <p className="panel-sub">
                        Kolumny 3D największych kapitalizacji i zaznaczone miejsca wszystkich 8 kandydatów Top 8.
                      </p>
                    </div>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => setMcapShowAll((v) => !v)}
                    >
                      {mcapShowAll ? 'Pokaż skrót (Top 12 + Top 8)' : 'Pokaż pełne 100'}
                    </button>
                  </div>

                  <div className="chart-wrap chart-mcap-wrap">
                    <canvas ref={mcapCanvasRef} />
                  </div>

                  {/* 3 najsilniejsze wskaźniki liderów kapitalizacji (BTC, ETH, SOL) pod wykresem */}
                  {overview && (
                    <div className="chart-indicators-footer" style={{ marginBottom: 12 }}>
                      {['btc', 'eth', 'sol'].map((sym) => {
                        const found = overview.coins.find((x) => x.symbol.toLowerCase() === sym);
                        if (!found) return null;
                        return (
                          <div key={sym} className="cif-item">
                            <span>{found.symbol} (#{found.rank}) · RSI/MACD/ADX</span>
                            <strong className="mono">
                              {found.technical.rsi14} · {found.technical.macdHist >= 0 ? 'M+' : 'M−'} · {found.technical.adx14}
                            </strong>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="mcap-positions-strip">
                    {top8Candidates.map((c, idx) => (
                      <button
                        key={c.id}
                        type="button"
                        className="mcap-pin-chip"
                        onClick={() => openProjectProfile(c.id)}
                      >
                        <strong className="mono text-amber">T8 #{idx + 1}</strong>
                        <span>{c.symbol}</span>
                        <span className="mono text-up">→ poz. #{c.rank}</span>
                      </button>
                    ))}
                  </div>

                  <div className="mcap-list">
                    {displayedMarketCapList.map((c) => {
                      const top8Rank = top8PositionMap.get(c.id);
                      return (
                        <div
                          key={c.id}
                          className={`mcap-row ${top8Rank ? 'is-top8' : ''}`}
                          onClick={() => openProjectProfile(c.id)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => e.key === 'Enter' && openProjectProfile(c.id)}
                        >
                          <div className="coin-ident">
                            <span className="mcap-rank-badge">#{c.rank}</span>
                            <img className="coin-logo" src={c.image} alt="" loading="lazy" />
                            <div>
                              <div className="coin-title">
                                {c.name} <span className="coin-sym">{c.symbol}</span>
                              </div>
                              <div className="panel-sub mono">
                                Kap.: {fmtUsdCompact(c.marketCap)} · RSI {c.technical.rsi14} · ADX {c.technical.adx14}
                              </div>
                            </div>
                          </div>
                          <div>
                            {top8Rank ? (
                              <span className="badge badge-up">★ Kandydat #{top8Rank} z Top 8</span>
                            ) : (
                              <span className={`mono ${c.change24h >= 0 ? 'text-up' : 'text-down'}`} style={{ fontSize: 12 }}>
                                {fmtPct(c.change24h)}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </article>
              </div>
            </div>

            {/* PEŁNOSZEROKOŚCIOWY PANEL CENY PROJEKTU + ROZCIĄGNIĘTE WSKAŹNIKI RSI, MACD I TREND KROCZĄCY (100% SZEROKOŚCI) */}
            {selectedCoin && (
              <article ref={quickStageRef} className="panel glass-slab chart-stage-full">
                <div className="panel-head">
                  <div>
                    <h2>
                      {selectedCoin.name} ({selectedCoin.symbol}) — pełnoszerokościowy wykres ceny + RSI · MACD · Trend kroczący
                    </h2>
                    <p className="panel-sub">
                      {selectedCoin.prediction.signalLabel} · Pozycja kapitalizacji #{selectedCoin.rank} · ALT/BTC 7d:{' '}
                      <b className={selectedCoin.altVsBtc7d >= 0 ? 'text-up' : 'text-down'}>
                        {fmtPct(selectedCoin.altVsBtc7d)}
                      </b>
                    </p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <div className="legend-inline">
                      <span><i className="line-swatch sw-ema21" />Średnia EMA 21 (21 cen)</span>
                      <span><i className="area-swatch sw-forecast" />Prognoza 3D</span>
                    </div>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleQuickAlertForCoin(selectedCoin)}
                    >
                      + Alert wybicia
                    </button>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => openProjectProfile(selectedCoin.id)}
                    >
                      Pełny Profil 3D + Backtest
                    </button>
                  </div>
                </div>

                <div className="quick-metrics-row">
                  <div className="qm-box">
                    <span>Aktualna cena</span>
                    <strong className="mono">{fmtPrice(selectedCoin.price)}</strong>
                  </div>
                  <div className="qm-box">
                    <span>Szansa w górę</span>
                    <strong className="mono text-up">{selectedCoin.prediction.upwardChance}%</strong>
                  </div>
                  <div className="qm-box">
                    <span>Amplituda w górę</span>
                    <strong className="mono text-accent">
                      +{selectedCoin.prediction.expectedAmplitudeMin}% – +{selectedCoin.prediction.expectedAmplitudeMax}%
                    </strong>
                  </div>
                  <div className="qm-box">
                    <span>Historia 7d max fala</span>
                    <strong className="mono text-amber">
                      +{selectedCoin.technical.maxUpwardSwing7dPct}%
                    </strong>
                  </div>
                </div>

                <div className="price-and-indicators-stack">
                  <div className="chart-wrap chart-quick-wrap">
                    <canvas ref={quickCanvasRef} />
                  </div>

                  {selectedCoin.technical?.indicatorSummary && (
                    <div className="indicators-stack">
                      <div className="ind-toolbar">
                        <span className="panel-sub" style={{ color: '#E2E8F0', fontWeight: 600 }}>
                          Wskaźniki rozciągnięte na 100% szerokości pod wykresem ceny (wspólna oś X: RSI · MACD · Trend kroczący):
                        </span>
                        <div className="segmented" role="group" aria-label="Wysokość wskaźników">
                          {[
                            ['normal', 'Standard (220px)'],
                            ['tall', 'Rozciągnięte (280px)'],
                            ['max', 'Maksymalne (360px)']
                          ].map(([sc, lbl]) => (
                            <button
                              key={sc}
                              type="button"
                              className={`seg-btn ${indicatorScale === sc ? 'active' : ''}`}
                              onClick={() => setIndicatorScale(sc)}
                            >
                              {lbl}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="ind-strip">
                        <div className="ind-strip-head">
                          <span className="ind-strip-title">
                            1. RSI (14) — Siła popytu
                            <strong className={`mono ${statusClass(selectedCoin.technical.indicatorSummary.rsi.status)}`}>
                              {quickHoverIdx != null && selectedCoin.technical.miniIndicators?.rsi?.[quickHoverIdx] != null
                                ? selectedCoin.technical.miniIndicators.rsi[quickHoverIdx].toFixed(1)
                                : selectedCoin.technical.indicatorSummary.rsi.value}
                            </strong>
                          </span>
                          <span className="ind-strip-meta">
                            {selectedCoin.technical.indicatorSummary.rsi.text}
                            <button
                              type="button"
                              className={`ind-stretch-btn ${expandedInd.rsi ? 'active' : ''}`}
                              onClick={() => setExpandedInd((p) => ({ ...p, rsi: !p.rsi }))}
                            >
                              {expandedInd.rsi ? 'Zwiń' : '⇕ Rozciągnij'}
                            </button>
                          </span>
                        </div>
                        <div className={getIndWrapClass('rsi', false)}>
                          <canvas ref={quickRsiRef} />
                        </div>
                      </div>

                      <div className="ind-strip">
                        <div className="ind-strip-head">
                          <span className="ind-strip-title">
                            2. MACD (12, 26, 9) — Momentum i Histogram 3D
                            <strong className={`mono ${statusClass(selectedCoin.technical.indicatorSummary.macd.status)}`}>
                              {selectedCoin.technical.indicatorSummary.macd.histogramPct >= 0 ? '+' : ''}
                              {selectedCoin.technical.indicatorSummary.macd.histogramPct}%
                            </strong>
                          </span>
                          <span className="ind-strip-meta">
                            {selectedCoin.technical.indicatorSummary.macd.text}
                            <button
                              type="button"
                              className={`ind-stretch-btn ${expandedInd.macd ? 'active' : ''}`}
                              onClick={() => setExpandedInd((p) => ({ ...p, macd: !p.macd }))}
                            >
                              {expandedInd.macd ? 'Zwiń' : '⇕ Rozciągnij'}
                            </button>
                          </span>
                        </div>
                        <div className={getIndWrapClass('macd', false)}>
                          <canvas ref={quickMacdRef} />
                        </div>
                      </div>

                      <div className="ind-strip">
                        <div className="ind-strip-head">
                          <span className="ind-strip-title">
                            3. Trend kroczący (EMA 9 / EMA 21 / EMA 50)
                            <strong className={`mono ${statusClass(selectedCoin.technical.indicatorSummary.ma?.status)}`}>
                              {selectedCoin.technical.indicatorSummary.ma?.spreadPct >= 0 ? '+' : ''}
                              {selectedCoin.technical.indicatorSummary.ma?.spreadPct ?? 0}%
                            </strong>
                          </span>
                          <span className="ind-strip-meta">
                            {selectedCoin.technical.indicatorSummary.ma?.text} · ADX {selectedCoin.technical.adx14}
                            <button
                              type="button"
                              className={`ind-stretch-btn ${expandedInd.ma ? 'active' : ''}`}
                              onClick={() => setExpandedInd((p) => ({ ...p, ma: !p.ma }))}
                            >
                              {expandedInd.ma ? 'Zwiń' : '⇕ Rozciągnij'}
                            </button>
                          </span>
                        </div>
                        <div className={getIndWrapClass('ma', false)}>
                          <canvas ref={quickMaRef} />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <ul className="reasons-list" style={{ marginTop: 14 }}>
                  {selectedCoin.prediction.reasons.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </article>
            )}
          </section>
        )}

        {/* ============================================================
            WIDOK 2: PROFIL CENOWY 3D + 3 WSKAŹNIKI + 90-180 DNI + BACKTEST + FALE 3D
            ============================================================ */}
        {activeTab === 'detail' && (
          <section>
            <div className="screen-back-row">
              <button type="button" className="btn-back" onClick={handleGoBack}>
                ← Wróć do poprzedniego widoku
              </button>
              <span className="panel-sub">
                Najedź na dowolny dzień/godzinę na wykresie, aby odczytać pionowe pokrycie ceny z RSI, MACD i Średnimi kroczącymi
              </span>
            </div>
            <div className="detail-toolbar glass-header-strip">
              <div className="detail-coin-picker">
                <label htmlFor="detailCoinSelect" className="field-label">
                  Wybierz projekt z Top 100
                </label>
                <select
                  id="detailCoinSelect"
                  className="select-input select-wide"
                  value={selectedCoinId || ''}
                  onChange={(e) => setSelectedCoinId(e.target.value)}
                >
                  {(overview?.coins || []).map((c) => (
                    <option key={c.id} value={c.id}>
                      #{c.rank} {c.name} ({c.symbol}) —{' '}
                      {c.isStableOrWrapped
                        ? 'stablecoin'
                        : `potencjał ${c.scores.composite} pkt, +${c.prediction.expectedAmplitudeMax}%`}
                    </option>
                  ))}
                </select>
              </div>

              <div className="detail-chart-controls">
                <div className="segmented" role="group" aria-label="Horyzont i interwał">
                  {[
                    ['1d', 30, 'Dzienny 30d'],
                    ['1d', 90, '90 dni'],
                    ['1d', 180, '180 dni'],
                    ['4h', 30, '4-godz. (4H)'],
                    ['1h', 30, 'Godz. (1h)'],
                    ['15m', 30, '15 min']
                  ].map(([iv, d, label]) => {
                    const isAct = interval === iv && (iv !== '1d' || rangeDays === d);
                    return (
                      <button
                        key={label}
                        className={`seg-btn ${isAct ? 'active' : ''}`}
                        onClick={() => {
                          setIntervalMode(iv);
                          if (iv === '1d') setRangeDays(d);
                        }}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                <div className="segmented" role="group" aria-label="Typ wykresu 3D">
                  <button
                    className={`seg-btn ${chartStyle === 'line' ? 'active' : ''}`}
                    onClick={() => setChartStyle('line')}
                  >
                    Liniowy 3D
                  </button>
                  <button
                    className={`seg-btn ${chartStyle === 'bars' ? 'active' : ''}`}
                    onClick={() => setChartStyle('bars')}
                  >
                    Słupkowy 3D (MAX–MIN)
                  </button>
                </div>

                <div className="segmented" role="group" aria-label="Skala wykresu">
                  <button
                    type="button"
                    className={`seg-btn ${scaleMode === 'linear' ? 'active' : ''}`}
                    onClick={() => setScaleMode('linear')}
                    title="Skala liniowa ceny"
                  >
                    LIN
                  </button>
                  <button
                    type="button"
                    className={`seg-btn ${scaleMode === 'log' ? 'active' : ''}`}
                    onClick={() => setScaleMode('log')}
                    title="Skala logarytmiczna ceny (stosowana przez 321 Crypto do rozszerzeń Fib)"
                  >
                    LOG
                  </button>
                </div>

                {detail?.coin && (
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => handleQuickAlertForCoin(detail.coin)}
                  >
                    + Alert wybicia
                  </button>
                )}
              </div>
            </div>

            {detail?.coin && (
              <>
                <div className="detail-hero-card glass-slab">
                  <div className="detail-hero-left">
                    <img className="detail-hero-logo" src={detail.coin.image} alt="" />
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: 19, color: '#FFFFFF' }}>
                          {detail.coin.name} ({detail.coin.symbol})
                        </strong>
                        <span className="badge badge-neutral mono">Kapitalizacja #{detail.coin.rank}</span>
                        {top8PositionMap.has(detail.coin.id) && (
                          <span className="badge badge-up">
                            ★ Kandydat #{top8PositionMap.get(detail.coin.id)} z Top 8
                          </span>
                        )}
                        {detail.relativeBtc && !detail.relativeBtc.isBtc && detail.relativeBtc.outperformance30dPct != null && (
                          <span
                            className={`badge ${
                              detail.relativeBtc.outperformance30dPct >= 0 ? 'badge-up' : 'badge-amber'
                            }`}
                          >
                            ALT/BTC 30d: {fmtPct(detail.relativeBtc.outperformance30dPct)}
                          </span>
                        )}
                      </div>
                      <div className="detail-hero-price mono">
                        {fmtPrice(detail.coin.price)}{' '}
                        <span
                          className={detail.coin.change24h >= 0 ? 'text-up' : 'text-down'}
                          style={{ fontSize: 14, fontWeight: 700 }}
                        >
                          {fmtPct(detail.coin.change24h)} (24h)
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="detail-hero-stats">
                    {periodStats && (
                      <>
                        <div className="detail-stat-box">
                          <span>
                            MAX ({periodStats.barsCount}{' '}
                            {interval === '1d' ? 'dni' : interval === '15m' ? 'św. 15m' : interval === '4h' ? 'św. 4H' : 'godz.'})
                          </span>
                          <strong className="mono text-up">{fmtPrice(periodStats.maxPeriod)}</strong>
                        </div>
                        <div className="detail-stat-box">
                          <span>MIN okresu</span>
                          <strong className="mono text-down">{fmtPrice(periodStats.minPeriod)}</strong>
                        </div>
                      </>
                    )}
                    <div className="detail-stat-box">
                      <span>Skuteczność backtestu</span>
                      <strong className="mono text-up">
                        {detail.backtest?.winRate7dPct != null ? `${detail.backtest.winRate7dPct}%` : '—'}
                      </strong>
                    </div>
                    <div className="detail-stat-box">
                      <span>Prognoza w górę</span>
                      <strong className="mono text-accent">
                        +{detail.coin.prediction.expectedAmplitudeMin}% – +{detail.coin.prediction.expectedAmplitudeMax}%
                      </strong>
                    </div>
                  </div>
                </div>

                {/* Pasek weryfikacji technicznej: Wsparcie 4H + Kształt przebicia EMA 21 + Okno 3–7d RSI/MACD */}
                <div className="detail-4h-strip">
                  <div className="glass-slab" style={{ padding: '12px 15px' }}>
                    <div className="panel-sub">Wsparcie średnich kroczących 4H (EMA 9 / EMA 21 4H)</div>
                    <strong
                      className={detail.support4h?.confirmed ? 'text-up' : 'text-amber'}
                      style={{ display: 'block', fontSize: 13.5, marginTop: 3 }}
                    >
                      {detail.support4h?.label || 'Ładowanie świec 4H…'}
                    </strong>
                    {detail.support4h && (
                      <div className="panel-sub mono" style={{ marginTop: 4, fontSize: 11.5 }}>
                        EMA 9 (4H): <b>{fmtPrice(detail.support4h.ema9_4h)}</b> · EMA 21 (4H):{' '}
                        <b>{fmtPrice(detail.support4h.ema21_4h)}</b> ({detail.support4h.distEma21_4hPct >= 0 ? '+' : ''}
                        {detail.support4h.distEma21_4hPct}%)
                      </div>
                    )}
                  </div>

                  <div className="glass-slab" style={{ padding: '12px 15px' }}>
                    <div className="panel-sub">Kształt wykresu przy przebiciu dziennej EMA 21</div>
                    <strong className="text-accent" style={{ display: 'block', fontSize: 13.5, marginTop: 3 }}>
                      {detail.chartPattern?.label || 'Analiza formacji…'}
                    </strong>
                    <div className="panel-sub mono" style={{ marginTop: 4, fontSize: 11.5 }}>
                      Przebicie EMA 21 (1D):{' '}
                      <b className={detail.chartPattern?.ema21Breakout ? 'text-up' : 'text-muted'}>
                        {detail.chartPattern?.ema21Breakout
                          ? `TAK (${detail.chartPattern.breakoutAgeDays === 0 ? 'dziś' : `${detail.chartPattern.breakoutAgeDays}d temu`})`
                          : 'oczekuje'}
                      </b>{' '}
                      · Jakość układu: {detail.chartPattern?.quality ?? 0}/100
                    </div>
                  </div>

                  <div className="glass-slab" style={{ padding: '12px 15px' }}>
                    <div className="panel-sub">Spójność RSI i MACD (3–7 dni) i Widełki korekty (5–7d)</div>
                    <strong
                      className={
                        detail.coin.entryPhaseKey === 'correction_risk'
                          ? 'text-amber'
                          : detail.indicatorPersistence3to7d?.both3to7Days
                          ? 'text-up'
                          : 'text-accent'
                      }
                      style={{ display: 'block', fontSize: 13.5, marginTop: 3 }}
                    >
                      {detail.coin.entryPhaseLabel || 'Analiza fazy wejścia'}
                    </strong>
                    <div className="panel-sub mono" style={{ marginTop: 4, fontSize: 11.5 }}>
                      RSI pozytywny: <b>{detail.indicatorPersistence3to7d?.rsiPosDays ?? 0}/7 dni</b> · MACD pozytywny:{' '}
                      <b>{detail.indicatorPersistence3to7d?.macdPosDays ?? 0}/7 dni</b>
                    </div>
                  </div>
                </div>

                {/* PEŁNOSZEROKOŚCIOWY PANEL (100% KONTENERA): GŁÓWNY WYKRES CENY + ROZCIĄGNIĘTE POD NIM RSI, MACD I TREND KROCZĄCY */}
                <article ref={detailStageRef} className="panel glass-slab chart-stage-full">
                  <div className="panel-head">
                        <div>
                          <h2>
                            Profil cenowy 3D — {detail.coin.name} (
                            {interval === '1d'
                              ? `${rangeDays} dni · 1 kolumna = 1 dzień`
                              : interval === '4h'
                              ? 'interwał 4-godzinny (4H) · wsparcie średnich 4H'
                              : interval === '15m'
                              ? 'interwał 15-minutowy (15m · 321 Crypto)'
                              : 'interwał godzinowy 1h'}
                            {' · '}skala {scaleMode === 'log' ? 'LOG' : 'LIN'})
                          </h2>
                          <p className="panel-sub">
                            {detailLoading
                              ? 'Aktualizowanie świec historycznych…'
                              : `Źródło: ${detail.candleSource} · Zaznaczono MAX/MIN okresu, nakładki 321 Crypto (Fib 3-pkt, FVG, Parabolic SAR, Fale A–E) oraz interaktywne narzędzia rysowania.`}
                          </p>
                        </div>
                        <div className="legend-inline">
                          <span><i className="dot dot-up" />MAX</span>
                          <span><i className="dot dot-down" />MIN</span>
                          <span><i className="line-swatch sw-ema21" />EMA 21</span>
                          <span><i className="dot dot-amber" />Parabolic SAR</span>
                          <span><i className="area-swatch sw-forecast" />Prognoza 3D</span>
                        </div>
                      </div>

                      {/* PASEK NARZĘDZI WYKRESOWYCH 321 CRYPTO (film RQdQKgRTb5Q 2:00–7:00): PRESETY CZYTELNOŚCI + AUTO-NAKŁADKI + RYSOWANIE */}
                      <div className="tools321-bar" aria-label="Narzędzia analizy wykresu 321 Crypto">
                        <div className="tools321-row">
                          <span className="tools321-heading">Widok wykresu:</span>
                          <button
                            type="button"
                            className={`tool-btn ${
                              showDivergences &&
                              showFibOverlay &&
                              showAutoTrendFib &&
                              !showSupplyDemand &&
                              !showParabolicSar &&
                              !showAutoElliott
                                ? 'active'
                                : ''
                            }`}
                            onClick={() => {
                              setShowDivergences(true);
                              setShowFibOverlay(true);
                              setShowAutoTrendFib(true);
                              setShowSupplyDemand(false);
                              setShowParabolicSar(false);
                              setShowAutoElliott(false);
                              setShowCycleWave(true);
                            }}
                            title="Czytelny wykres: Cena + EMA 21 + Dywergencje na żywo + Fibonacci (Golden Pocket i Trend-Fib 3-pkt)"
                          >
                            ✨ Czysty + Fibonacci
                          </button>
                          <button
                            type="button"
                            className={`tool-btn ${
                              showDivergences &&
                              !showFibOverlay &&
                              !showAutoTrendFib &&
                              !showSupplyDemand &&
                              !showParabolicSar &&
                              !showAutoElliott &&
                              !showCycleWave
                                ? 'active'
                                : ''
                            }`}
                            onClick={() => {
                              setShowDivergences(true);
                              setShowFibOverlay(false);
                              setShowAutoTrendFib(false);
                              setShowSupplyDemand(false);
                              setShowParabolicSar(false);
                              setShowAutoElliott(false);
                              setShowCycleWave(false);
                            }}
                            title="Tylko czysta Cena 3D, średnia EMA 21 oraz zaznaczone dywergencje RSI i MACD (wyłącza wszystkie pozostałe warstwy i oscylator cykli)"
                          >
                            🎯 Tylko Cena + Dywergencje
                          </button>
                          <button
                            type="button"
                            className={`tool-btn ${
                              showDivergences &&
                              showFibOverlay &&
                              showAutoTrendFib &&
                              showSupplyDemand &&
                              showParabolicSar &&
                              showAutoElliott &&
                              showCycleWave
                                ? 'active'
                                : ''
                            }`}
                            onClick={() => {
                              setShowDivergences(true);
                              setShowFibOverlay(true);
                              setShowAutoTrendFib(true);
                              setShowSupplyDemand(true);
                              setShowParabolicSar(true);
                              setShowAutoElliott(true);
                              setShowCycleWave(true);
                            }}
                            title="Wszystkie 7 warstw analitycznych z filmu 321 Crypto naraz"
                          >
                            🔥 Pełny 321 Crypto (7 warstw)
                          </button>
                        </div>

                        <div className="tools321-row">
                          <span className="tools321-heading">Warstwy (wł./wył.):</span>
                          <label className="tool-check">
                            <input
                              type="checkbox"
                              checked={showDivergences}
                              onChange={(e) => setShowDivergences(e.target.checked)}
                            />
                            <span>Dywergencje RSI/MACD ({detail.divergences?.length || 0})</span>
                          </label>
                          <label className="tool-check">
                            <input
                              type="checkbox"
                              checked={showFibOverlay}
                              onChange={(e) => setShowFibOverlay(e.target.checked)}
                            />
                            <span>Fibonacci Golden Pocket (0.618–0.65)</span>
                          </label>
                          <label className="tool-check">
                            <input
                              type="checkbox"
                              checked={showAutoTrendFib}
                              onChange={(e) => setShowAutoTrendFib(e.target.checked)}
                            />
                            <span>Fibonacci Trend-Fib 3-pkt (1.0–1.272)</span>
                          </label>
                          <label className="tool-check">
                            <input
                              type="checkbox"
                              checked={showSupplyDemand}
                              onChange={(e) => setShowSupplyDemand(e.target.checked)}
                            />
                            <span>Strefy S/R &amp; FVG</span>
                          </label>
                          <label className="tool-check">
                            <input
                              type="checkbox"
                              checked={showParabolicSar}
                              onChange={(e) => setShowParabolicSar(e.target.checked)}
                            />
                            <span>Parabolic SAR</span>
                          </label>
                          <label className="tool-check">
                            <input
                              type="checkbox"
                              checked={showAutoElliott}
                              onChange={(e) => setShowAutoElliott(e.target.checked)}
                            />
                            <span>Fale Elliotta (A–E)</span>
                          </label>
                          <label className="tool-check">
                            <input
                              type="checkbox"
                              checked={showCycleWave}
                              onChange={(e) => setShowCycleWave(e.target.checked)}
                            />
                            <span>Oscylator Cykli (2:28)</span>
                          </label>
                        </div>

                        <div className="tools321-row">
                          <span className="tools321-heading">Rysuj na wykresie:</span>
                          {DRAWING_TOOLS_321.map((t) => (
                            <button
                              key={t.id}
                              type="button"
                              className={`tool-btn ${activeTool === t.id ? 'active' : ''}`}
                              onClick={() => {
                                setActiveTool(t.id);
                                setPendingPoints([]);
                              }}
                              title={t.hint}
                            >
                              {t.label}
                            </button>
                          ))}
                          {activeTool === 'vline' && (
                            <input
                              type="text"
                              className="tool-label-input"
                              value={vlineLabel}
                              onChange={(e) => setVlineLabel(e.target.value)}
                              placeholder="Etykieta (np. FED FOMC)"
                              aria-label="Etykieta pionowej linii wydarzenia"
                            />
                          )}
                          {activeTool === 'elliott' && pendingPoints.length >= 2 && (
                            <button
                              type="button"
                              className="tool-btn active"
                              onClick={handleFinishElliottWave}
                            >
                              ✓ Zakończ falę ({pendingPoints.length} pkt)
                            </button>
                          )}
                          <button
                            type="button"
                            className="tool-btn"
                            onClick={handleUndoDrawing}
                            disabled={pendingPoints.length === 0 && currentCoinDrawings.length === 0}
                            title="Cofnij ostatni punkt lub rysunek"
                          >
                            ↩ Cofnij
                          </button>
                          <button
                            type="button"
                            className="tool-btn tool-btn-danger"
                            onClick={handleClearDrawings}
                            disabled={pendingPoints.length === 0 && currentCoinDrawings.length === 0}
                            title="Usuń wszystkie własne rysunki dla tego projektu"
                          >
                            🗑 Wyczyść ({currentCoinDrawings.length})
                          </button>
                        </div>

                        {activeTool !== 'cursor' && (
                          <div className="tool-hint-pill">
                            <strong>
                              {DRAWING_TOOLS_321.find((t) => t.id === activeTool)?.label}:
                            </strong>{' '}
                            {DRAWING_TOOLS_321.find((t) => t.id === activeTool)?.hint}
                            {pendingPoints.length > 0 && (
                              <span className="mono" style={{ marginLeft: 8, color: '#FDE68A' }}>
                                [Zaznaczono {pendingPoints.length}/
                                {DRAWING_TOOLS_321.find((t) => t.id === activeTool)?.reqPts || 2} pkt]
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="price-and-indicators-stack">
                        <div className="chart-wrap chart-detail-wrap">
                          <canvas ref={detailPriceRef} />
                          <div ref={detailTipRef} className="chart-tooltip hidden" />
                        </div>

                        {/* 3 WSKAŹNIKI BEZPOŚREDNIO POD WYKRESEM CENY — 100% SZEROKOŚCI I WSPÓLNA OŚ CZASU X */}
                        {detail.indicators?.summary && (
                          <div className="indicators-stack">
                            <div className="ind-toolbar">
                              <span className="panel-sub" style={{ color: '#E2E8F0', fontWeight: 600 }}>
                                Wskaźniki rozciągnięte na 100% szerokości pod wykresem ceny (zsynchronizowana oś X):
                              </span>
                              <div className="segmented" role="group" aria-label="Wysokość wskaźników">
                                {[
                                  ['normal', 'Standard (220px)'],
                                  ['tall', 'Rozciągnięte (280px)'],
                                  ['max', 'Maksymalne (360px)']
                                ].map(([sc, lbl]) => (
                                  <button
                                    key={sc}
                                    type="button"
                                    className={`seg-btn ${indicatorScale === sc ? 'active' : ''}`}
                                    onClick={() => setIndicatorScale(sc)}
                                  >
                                    {lbl}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div className="ind-strip">
                              <div className="ind-strip-head">
                                <span className="ind-strip-title">
                                  1. RSI (14) — Wskaźnik Siły Względnej
                                  <strong className={`mono ${statusClass(detail.indicators.summary.rsi.status)}`}>
                                    {detailHoverIdx != null && detail.indicators.rsi?.[detailHoverIdx] != null
                                      ? detail.indicators.rsi[detailHoverIdx].toFixed(1)
                                      : detail.indicators.summary.rsi.value}
                                  </strong>
                                </span>
                                <span className="ind-strip-meta">
                                  {detail.indicators.summary.rsi.text} · próg wyjścia &lt;44, wykupienie &gt;70
                                  <button
                                    type="button"
                                    className={`ind-stretch-btn ${expandedInd.rsi ? 'active' : ''}`}
                                    onClick={() => setExpandedInd((p) => ({ ...p, rsi: !p.rsi }))}
                                  >
                                    {expandedInd.rsi ? 'Zwiń' : '⇕ Rozciągnij'}
                                  </button>
                                </span>
                              </div>
                              <div className={getIndWrapClass('rsi', false)}>
                                <canvas ref={detailRsiRef} />
                              </div>
                            </div>

                            <div className="ind-strip">
                              <div className="ind-strip-head">
                                <span className="ind-strip-title">
                                  2. MACD (12, 26, 9) — Momentum i Histogram 3D
                                  <strong className={`mono ${statusClass(detail.indicators.summary.macd.status)}`}>
                                    {detail.indicators.summary.macd.histogramPct >= 0 ? '+' : ''}
                                    {detail.indicators.summary.macd.histogramPct}%
                                  </strong>
                                </span>
                                <span className="ind-strip-meta">
                                  {detail.indicators.summary.macd.text} · ciągła błękit: MACD, przerywana złota: Sygnał
                                  <button
                                    type="button"
                                    className={`ind-stretch-btn ${expandedInd.macd ? 'active' : ''}`}
                                    onClick={() => setExpandedInd((p) => ({ ...p, macd: !p.macd }))}
                                  >
                                    {expandedInd.macd ? 'Zwiń' : '⇕ Rozciągnij'}
                                  </button>
                                </span>
                              </div>
                              <div className={getIndWrapClass('macd', false)}>
                                <canvas ref={detailMacdRef} />
                              </div>
                            </div>

                            <div className="ind-strip">
                              <div className="ind-strip-head">
                                <span className="ind-strip-title">
                                  3. Trend kroczący (EMA 9 / EMA 21 / EMA 50)
                                  <strong className={`mono ${statusClass(detail.indicators.summary.ma?.status)}`}>
                                    {detail.indicators.summary.ma?.spreadPct >= 0 ? '+' : ''}
                                    {detail.indicators.summary.ma?.spreadPct ?? 0}%
                                  </strong>
                                </span>
                                <span className="ind-strip-meta">
                                  {detail.indicators.summary.ma?.text} · zieleń: EMA 9, błękit: EMA 21, przerywana złota: EMA 50
                                  <button
                                    type="button"
                                    className={`ind-stretch-btn ${expandedInd.ma ? 'active' : ''}`}
                                    onClick={() => setExpandedInd((p) => ({ ...p, ma: !p.ma }))}
                                  >
                                    {expandedInd.ma ? 'Zwiń' : '⇕ Rozciągnij'}
                                  </button>
                                </span>
                              </div>
                              <div className={getIndWrapClass('ma', false)}>
                                <canvas ref={detailMaRef} />
                              </div>
                            </div>

                            {showCycleWave && detail.indicators?.cycleWave && (
                              <div className="ind-strip">
                                <div className="ind-strip-head">
                                  <span className="ind-strip-title">
                                    4. Oscylator Cykli (Cycle Wave — strefy 20 / 50 / 80, jak w 321 Crypto 2:28)
                                    <strong className="mono text-accent">
                                      {(() => {
                                        const arr = detail.indicators.cycleWave;
                                        const v =
                                          detailHoverIdx != null && arr[detailHoverIdx] != null
                                            ? arr[detailHoverIdx]
                                            : arr[arr.length - 1];
                                        return v != null ? `${v.toFixed(1)} pkt` : '—';
                                      })()}
                                    </strong>
                                  </span>
                                  <span className="ind-strip-meta">
                                    &lt; 20 wyprzedanie cyklu (strefa dołka) · &gt; 80 przegrzanie lokalne
                                    <button
                                      type="button"
                                      className={`ind-stretch-btn ${expandedInd.cycle ? 'active' : ''}`}
                                      onClick={() => setExpandedInd((p) => ({ ...p, cycle: !p.cycle }))}
                                    >
                                      {expandedInd.cycle ? 'Zwiń' : '⇕ Rozciągnij'}
                                    </button>
                                  </span>
                                </div>
                                <div className={getIndWrapClass('cycle', false)}>
                                  <canvas ref={detailCycleRef} />
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Pasek wszystkich wykrytych dywergencji w czasie rzeczywistym + odczyt celownika */}
                      <div className="sync-readout-bar" style={{ gap: 8, justifyContent: 'flex-start' }}>
                        <span className="badge badge-accent">● Skaner dywergencji na żywo {autoRefresh ? '(co 60s)' : ''}</span>
                        {detail.divergences?.length > 0 ? (
                          <>
                            <strong style={{ color: '#FFFFFF', fontSize: 11.5 }}>
                              Wykryte na wykresach ({detail.divergences.length}):
                            </strong>
                            {detail.divergences.map((d) => (
                              <span
                                key={d.id}
                                className={`badge ${d.direction === 'bullish' ? 'badge-up' : 'badge-down'}`}
                                title={d.detail}
                              >
                                {d.shortLabel}
                              </span>
                            ))}
                          </>
                        ) : (
                          <span className="panel-sub" style={{ fontSize: 11.8 }}>
                            Brak aktywnych dywergencji RSI/MACD w bieżącym oknie — skaner monitoruje nowe świece na bieżąco.
                          </span>
                        )}
                      </div>

                      {detailHoverIdx != null && detail.candles?.[detailHoverIdx] && (
                        <div className="sync-readout-bar mono">
                          <span>
                            <b>
                              {new Date(detail.candles[detailHoverIdx].t).toLocaleString('pl-PL', {
                                day: '2-digit',
                                month: '2-digit',
                                ...(interval === '1d' ? {} : { hour: '2-digit', minute: '2-digit' })
                              })}
                            </b>
                          </span>
                          <span>
                            MAX <b className="text-up">{fmtPrice(detail.candles[detailHoverIdx].h)}</b> · MIN{' '}
                            <b className="text-down">{fmtPrice(detail.candles[detailHoverIdx].l)}</b> · Zamkn.{' '}
                            <b>{fmtPrice(detail.candles[detailHoverIdx].c)}</b>
                          </span>
                          <span>
                            RSI:{' '}
                            <b className="text-accent">
                              {detail.indicators?.rsi?.[detailHoverIdx] != null
                                ? detail.indicators.rsi[detailHoverIdx].toFixed(1)
                                : '—'}
                            </b>
                          </span>
                          <span>
                            MACD hist:{' '}
                            <b className={(detail.indicators?.histogram?.[detailHoverIdx] ?? 0) >= 0 ? 'text-up' : 'text-down'}>
                              {detail.indicators?.histogram?.[detailHoverIdx] != null
                                ? detail.indicators.histogram[detailHoverIdx].toFixed(4)
                                : '—'}
                            </b>
                          </span>
                          <span>
                            EMA 9 / 21:{' '}
                            <b className="text-up">{fmtPrice(detail.indicators?.ema9?.[detailHoverIdx])}</b> /{' '}
                            <b className="text-accent">{fmtPrice(detail.indicators?.ema21?.[detailHoverIdx])}</b>
                          </span>
                        </div>
                      )}
                </article>

                <div className="grid-detail-main">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 24, minWidth: 0 }}>
                    {/* NARZĘDZIA „SZYBKI START” (321 CRYPTO): FIBONACCI GOLDEN POCKET, SFP, DYWERGENCJA RSI I PLAN RISK/REWARD (R:R) */}
                    {detail.szybkiStart && (
                      <article className="panel glass-slab">
                        <div className="panel-head">
                          <div>
                            <h2>Narzędzia „Szybki Start” (321 Crypto) — Fibonacci, SFP, Dywergencja RSI i Risk/Reward</h2>
                            <p className="panel-sub">{detail.szybkiStart.fibZoneLabel}</p>
                          </div>
                          <span
                            className={`badge ${
                              detail.szybkiStart.riskPlan.attractiveRR ? 'badge-up' : 'badge-amber'
                            } mono`}
                          >
                            Risk / Reward: 1 : {detail.szybkiStart.riskPlan.rrRatio2}
                          </span>
                        </div>

                        <div className="fib-levels-row">
                          <div className="fib-pill">
                            <div className="panel-sub" style={{ fontSize: 10.5 }}>Fib 0.382</div>
                            <strong className="mono" style={{ fontSize: 12 }}>{fmtPrice(detail.szybkiStart.fib.retracement382)}</strong>
                          </div>
                          <div className="fib-pill">
                            <div className="panel-sub" style={{ fontSize: 10.5 }}>Fib 0.500</div>
                            <strong className="mono" style={{ fontSize: 12 }}>{fmtPrice(detail.szybkiStart.fib.retracement500)}</strong>
                          </div>
                          <div className="fib-pill golden">
                            <div style={{ fontSize: 10.5, color: '#FDE68A', fontWeight: 700 }}>Golden Pocket</div>
                            <strong className="mono" style={{ fontSize: 11.5, color: '#FFFFFF' }}>
                              {fmtPrice(detail.szybkiStart.fib.goldenPocketLow)}–{fmtPrice(detail.szybkiStart.fib.goldenPocketHigh)}
                            </strong>
                          </div>
                          <div className="fib-pill">
                            <div className="panel-sub" style={{ fontSize: 10.5 }}>Fib 0.786</div>
                            <strong className="mono" style={{ fontSize: 12 }}>{fmtPrice(detail.szybkiStart.fib.retracement786)}</strong>
                          </div>
                          <div className="fib-pill">
                            <div className="panel-sub" style={{ fontSize: 10.5 }}>Cel 1.272 Fib</div>
                            <strong className="mono text-accent" style={{ fontSize: 12 }}>{fmtPrice(detail.szybkiStart.fib.ext1272)}</strong>
                          </div>
                          <div className="fib-pill">
                            <div className="panel-sub" style={{ fontSize: 10.5 }}>Cel 1.618 Fib</div>
                            <strong className="mono text-up" style={{ fontSize: 12 }}>{fmtPrice(detail.szybkiStart.fib.ext1618)}</strong>
                          </div>
                        </div>

                        <div className="szybki-start-grid">
                          <div className="exit-cond-item">
                            <strong
                              className={
                                detail.szybkiStart.sfp.type === 'bullish'
                                  ? 'text-up'
                                  : detail.szybkiStart.sfp.type === 'bearish'
                                  ? 'text-down'
                                  : 'text-accent'
                              }
                              style={{ display: 'block', marginBottom: 3 }}
                            >
                              {detail.szybkiStart.sfp.label}
                            </strong>
                            <div className="panel-sub" style={{ fontSize: 11.4 }}>{detail.szybkiStart.sfp.detail}</div>
                          </div>

                          <div className="exit-cond-item">
                            <strong
                              className={
                                detail.szybkiStart.divergence.type === 'bullish'
                                  ? 'text-up'
                                  : detail.szybkiStart.divergence.type === 'bearish'
                                  ? 'text-down'
                                  : 'text-accent'
                              }
                              style={{ display: 'block', marginBottom: 3 }}
                            >
                              {detail.szybkiStart.divergence.label}
                            </strong>
                            <div className="panel-sub" style={{ fontSize: 11.4 }}>{detail.szybkiStart.divergence.detail}</div>
                          </div>
                        </div>

                        <div className="backtest-kpi-grid" style={{ marginBottom: 8 }}>
                          <div className="qm-box">
                            <span>Stop Loss (obrona)</span>
                            <strong className="mono text-down">
                              {fmtPrice(detail.szybkiStart.riskPlan.stopLoss)} (-{detail.szybkiStart.riskPlan.riskPct}%)
                            </strong>
                          </div>
                          <div className="qm-box">
                            <span>Take Profit 1</span>
                            <strong className="mono text-accent">
                              {fmtPrice(detail.szybkiStart.riskPlan.tp1)} (+{detail.szybkiStart.riskPlan.reward1Pct}%)
                            </strong>
                          </div>
                          <div className="qm-box">
                            <span>Take Profit 2</span>
                            <strong className="mono text-up">
                              {fmtPrice(detail.szybkiStart.riskPlan.tp2)} (+{detail.szybkiStart.riskPlan.reward2Pct}%)
                            </strong>
                          </div>
                          <div className="qm-box">
                            <span>Stosunek R:R (TP1 / TP2)</span>
                            <strong className="mono text-up">
                              1:{detail.szybkiStart.riskPlan.rrRatio1} / 1:{detail.szybkiStart.riskPlan.rrRatio2}
                            </strong>
                          </div>
                        </div>
                        <div className="panel-sub" style={{ color: '#E2E8F0' }}>
                          {detail.szybkiStart.riskPlan.verdict}
                        </div>
                      </article>
                    )}

                    {/* OPTYMALNY HORYZONT WZROSTU (1d / 7d / 10d / 14d) ORAZ REGUŁY WYJŚCIA Z PROJEKTU (EMA / MACD / RSI) */}
                    {(detail.optimalHorizons || detail.exitSignal) && (
                      <article className="panel glass-slab">
                        <div className="panel-head">
                          <div>
                            <h2>Horyzont oczekiwanego wzrostu (1d / 7d / 10d / 14d) i Reguły wyjścia z projektu</h2>
                            <p className="panel-sub">
                              {detail.optimalHorizons?.recommendationText}
                            </p>
                          </div>
                          {detail.exitSignal && (
                            <span
                              className={`badge ${
                                detail.exitSignal.badgeType === 'down'
                                  ? 'badge-down'
                                  : detail.exitSignal.badgeType === 'amber'
                                  ? 'badge-amber'
                                  : 'badge-up'
                              }`}
                            >
                              {detail.exitSignal.actionLabel}
                            </span>
                          )}
                        </div>

                        {detail.optimalHorizons?.horizons && (
                          <div className="horizon-cards-grid">
                            {detail.optimalHorizons.horizons.map((h) => {
                              const isBest = detail.optimalHorizons.bestHorizon?.key === h.key;
                              return (
                                <div key={h.key} className={`horizon-card ${isBest ? 'best' : ''}`}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <strong style={{ color: '#FFFFFF', fontSize: 13 }}>{h.shortLabel}</strong>
                                    {isBest && <span className="badge badge-up">Najlepszy</span>}
                                  </div>
                                  <div className="mono text-up" style={{ fontSize: 15, fontWeight: 800 }}>
                                    {h.avgMaxGainPct != null ? `+${h.avgMaxGainPct}%` : '—'}
                                  </div>
                                  <div className="panel-sub mono" style={{ fontSize: 11.2 }}>
                                    Trafność: <b>{h.hitRatePct != null ? `${h.hitRatePct}%` : '—'}</b> ({h.signalsTested} sygn.)
                                  </div>
                                  <div className="panel-sub mono" style={{ fontSize: 11 }}>
                                    Szczyt ok. {h.avgPeakDay}. dnia
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {detail.exitSignal && (
                          <div
                            className={`exit-rules-card ${
                              detail.exitSignal.action === 'EXIT'
                                ? 'exit'
                                : detail.exitSignal.action === 'WATCH'
                                ? 'watch'
                                : 'hold'
                            }`}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                              <strong style={{ color: '#FFFFFF', fontSize: 13.5 }}>
                                Kiedy wyjść z projektu (ocena pogorszenia EMA, MACD i RSI)
                              </strong>
                              <span className="mono" style={{ fontSize: 12, color: '#CBD5E1' }}>
                                Ryzyko wyjścia: <b>{detail.exitSignal.riskScore}/100</b>
                              </span>
                            </div>
                            <p style={{ margin: '6px 0 8px', fontSize: 12.8, color: '#E2E8F0' }}>
                              {detail.exitSignal.summary}
                            </p>

                            <div className="exit-cond-list">
                              {(detail.exitSignal.conditions || []).slice(0, 3).map((cond, idx) => (
                                <div key={idx} className="exit-cond-item">
                                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                                    <strong style={{ color: '#FFFFFF', fontSize: 11.5 }}>{cond.indicator}</strong>
                                    <span
                                      className={
                                        cond.status === 'exit'
                                          ? 'text-down'
                                          : cond.status === 'warn'
                                          ? 'text-amber'
                                          : 'text-up'
                                      }
                                      style={{ fontWeight: 700, fontSize: 11 }}
                                    >
                                      {cond.status === 'exit' ? 'WYJDŹ' : cond.status === 'warn' ? 'UWAGA' : 'OK'}
                                    </span>
                                  </div>
                                  <div className="panel-sub" style={{ fontSize: 11.4 }}>{cond.detail}</div>
                                </div>
                              ))}
                            </div>

                            <ul className="reasons-list" style={{ fontSize: 12.2 }}>
                              {(detail.exitSignal.exitChecklist || []).map((rule, i) => (
                                <li key={i}>{rule}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </article>
                    )}

                    {/* WYKRES 3D POWTARZALNOŚCI FAL WZROSTOWYCH + BACKTEST 90-180 DNI + ALT/BTC */}
                    <article className="panel glass-slab">
                      <div className="panel-head">
                        <div>
                          <h2>Powtarzalność fal wzrostowych 3D i Backtest (do 180 dni)</h2>
                          <p className="panel-sub">
                            Historyczne rajdy w górę (&gt; +7%), skuteczność sygnałów RSI/EMA/kompresji w oknie 7 dni oraz relatywna siła względem BTC.
                          </p>
                        </div>
                        {detail.relativeBtc && !detail.relativeBtc.isBtc && (
                          <span className="badge badge-accent">
                            {detail.relativeBtc.relativeLabel} · Korelacja z BTC: {detail.relativeBtc.correlationWithBtc ?? '—'}
                          </span>
                        )}
                      </div>

                      <div className="backtest-kpi-grid">
                        <div className="qm-box">
                          <span>Trafność sygnałów (7d ≥ +4%)</span>
                          <strong className="mono text-up">
                            {detail.backtest?.winRate7dPct != null
                              ? `${detail.backtest.winRate7dPct}% (${detail.backtest.signalsCount} sygn.)`
                              : 'Brak sygnałów'}
                          </strong>
                        </div>
                        <div className="qm-box">
                          <span>Śr. maks. ruch po sygnale</span>
                          <strong className="mono text-accent">
                            {detail.backtest?.avgMaxGain7dPct != null ? `+${detail.backtest.avgMaxGain7dPct}%` : '—'}
                          </strong>
                        </div>
                        <div className="qm-box">
                          <span>Średnia fala wzrostowa</span>
                          <strong className="mono text-up">
                            +{detail.historicalWaves?.avgRallyPct || 0}% ({detail.historicalWaves?.avgDurationDays || 0} dni)
                          </strong>
                        </div>
                        <div className="qm-box">
                          <span>Największa fala (180d)</span>
                          <strong className="mono text-amber">
                            +{detail.historicalWaves?.maxRallyPct || 0}% · ALT/BTC 90d:{' '}
                            {detail.relativeBtc?.outperformance90dPct != null
                              ? `${detail.relativeBtc.outperformance90dPct >= 0 ? '+' : ''}${detail.relativeBtc.outperformance90dPct}%`
                              : '—'}
                          </strong>
                        </div>
                      </div>

                      <div className="chart-wrap chart-waves-wrap">
                        <canvas ref={detailWavesRef} />
                      </div>
                    </article>
                  </div>

                  <div className="detail-side-stack">
                    <article className="panel glass-slab">
                      <div className="panel-head">
                        <div>
                          <h2>Bryła 3D — 4 filary oceny</h2>
                          <p className="panel-sub">Równowaga historii, trendu, wolumenu i wiadomości</p>
                        </div>
                      </div>
                      <div className="chart-wrap chart-radar-wrap">
                        <canvas ref={detailRadarRef} />
                      </div>
                      <div className="detail-levels-grid">
                        <div className="level-box">
                          <span>Najbliższe wsparcie</span>
                          <strong className="mono text-up">{fmtPrice(detail.levels.support)}</strong>
                        </div>
                        <div className="level-box">
                          <span>Najbliższy opór</span>
                          <strong className="mono text-down">{fmtPrice(detail.levels.resistance)}</strong>
                        </div>
                        <div className="level-box">
                          <span>Cel bazowy (+{detail.coin.prediction.expectedAmplitudeMin}%)</span>
                          <strong className="mono text-accent">{fmtPrice(detail.levels.targetBase)}</strong>
                        </div>
                        <div className="level-box">
                          <span>Wysoka amplituda (+{detail.coin.prediction.expectedAmplitudeMax}%)</span>
                          <strong className="mono text-up">{fmtPrice(detail.levels.targetHigh)}</strong>
                        </div>
                      </div>
                    </article>

                    <article className="panel glass-slab">
                      <div className="panel-head">
                        <div>
                          <h2>Ostatnie sygnały z Backtestu i wiadomości</h2>
                          <p className="panel-sub">Jak rynek reagował w ciągu 7 dni od historycznego sygnału</p>
                        </div>
                      </div>
                      {detail.backtest?.signals?.length > 0 && (
                        <div style={{ marginBottom: 14, overflowX: 'auto' }}>
                          <table className="snap-table">
                            <thead>
                              <tr>
                                <th>Data</th>
                                <th>Sygnał</th>
                                <th>Maks. 7d</th>
                                <th>Wynik</th>
                              </tr>
                            </thead>
                            <tbody>
                              {detail.backtest.signals.slice(0, 5).map((s, idx) => (
                                <tr key={idx}>
                                  <td className="mono">{s.dateLabel}</td>
                                  <td>{s.setupType}</td>
                                  <td className="mono text-up">+{s.maxGain7dPct}%</td>
                                  <td>
                                    <span className={`badge ${s.hit ? 'badge-up' : 'badge-neutral'}`}>
                                      {s.hit ? 'Trafiony' : 'Słaby'}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                      <ul className="reasons-list">
                        {detail.coin.prediction.reasons.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                      <h3 className="mini-heading">Wiadomości dotyczące {detail.coin.symbol}</h3>
                      <div className="news-feed-list compact">
                        {detail.coin.news.articles?.length > 0 ? (
                          detail.coin.news.articles.map((a, idx) => (
                            <a
                              key={idx}
                              className="news-item"
                              href={a.link}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <div className="news-item-top">
                                <span>{a.source} · {timeAgoPl(a.publishedAt)}</span>
                                <span
                                  className={`badge ${
                                    a.sentiment === 'positive'
                                      ? 'badge-up'
                                      : a.sentiment === 'negative'
                                      ? 'badge-down'
                                      : 'badge-neutral'
                                  }`}
                                >
                                  {a.sentimentLabel}
                                </span>
                              </div>
                              <div className="news-item-title">{a.title}</div>
                            </a>
                          ))
                        ) : (
                          <div className="panel-sub">
                            Brak osobnych nagłówków wyłącznie dla {detail.coin.symbol} — model uwzględnia ogólny sentyment rynku ({newsSum?.sentimentIndex}/100 pkt).
                          </div>
                        )}
                      </div>
                    </article>
                  </div>
                </div>
              </>
            )}
          </section>
        )}

        {/* ============================================================
            WIDOK 3: BACKTEST MIGAWEK (VERCEL CRON) I SYSTEM ALERTÓW WYBICIA
            ============================================================ */}
        {activeTab === 'alerts' && (
          <section>
            <div className="screen-back-row">
              <button type="button" className="btn-back" onClick={handleGoBack}>
                ← Wróć do poprzedniego widoku
              </button>
            </div>
            <div className="section-header glass-header-strip">
              <div>
                <h1>Backtest migawek Top 8, Alerty Dywergencji 14d (E-mail) i Wybicia</h1>
                <p className="section-desc">
                  Automatyczny harmonogram <strong>Vercel Cron (codziennie 07:00 UTC)</strong> skanuje silne dywergencje RSI/MACD z analizą 14 ostatnich dni,
                  wysyła powiadomienia na Twój adres e-mail oraz weryfikuje trafność migawek Top 8.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                  className="btn btn-primary"
                  onClick={handleSaveSnapshotNow}
                  disabled={savingSnap}
                >
                  {savingSnap ? 'Zapisywanie migawki…' : 'Zapisz migawkę Top 8 teraz'}
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={handleEnableBrowserNotifications}
                >
                  {browserNotifPerm === 'granted'
                    ? 'Powiadomienia przeglądarki: WŁĄCZONE'
                    : 'Włącz powiadomienia przeglądarki'}
                </button>
              </div>
            </div>

            {/* PANEL LOGOWANIA E-MAIL I AUTOMATYCZNYCH POWIADOMIEŃ O SILNYCH DYWERGENCJACH + ANALIZIE 14 DNI */}
            <article className="panel glass-slab div-digest-panel" style={{ marginBottom: 18 }}>
              <div className="panel-head">
                <div>
                  <h2>✉️ Alerty E-mail: Silne dywergencje RSI/MACD i wysokie prawdopodobieństwo wzrostu (14 dni)</h2>
                  <p className="panel-sub">
                    Skaner sprawdza na żywo 24 czołowe projekty MiCA z ostatnich <strong>14 dni</strong> pod kątem wyraźnych byczych dywergencji RSI, MACD (i podwójnych RSI+MACD), niskiej bazy 14d, przebicia EMA 21 oraz wsparcia 4H.
                  </p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span className={`badge ${authSession.authenticated ? 'badge-up' : 'badge-amber'}`}>
                    {authSession.authenticated ? `Zalogowano: ${authSession.user.email}` : 'Niezalogowany'}
                  </span>
                  <span className={`badge ${authSession.mailTransportConfigured ? 'badge-up' : 'badge-neutral'}`}>
                    {authSession.mailTransportLabel}
                  </span>
                </div>
              </div>

              <div className="div-scan-bar">
                {authSession.authenticated && authSession.user ? (
                  <>
                    <label className="toggle-chip">
                      <input
                        type="checkbox"
                        checked={authSession.user.divergenceAlertsEnabled !== false}
                        onChange={(e) => handleUpdateEmailAlertPrefs({ divergenceAlertsEnabled: e.target.checked })}
                      />
                      <span>Automatyczne maile (Vercel Cron 07:00 UTC)</span>
                    </label>
                    <label className="toggle-chip">
                      <input
                        type="checkbox"
                        checked={Boolean(authSession.user.sendWhenEmpty)}
                        onChange={(e) => handleUpdateEmailAlertPrefs({ sendWhenEmpty: e.target.checked })}
                      />
                      <span>Wysyłaj także raport „brak silnych dywergencji”</span>
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: '#CBD5E1' }}>
                      <span>Min. szansa 14d:</span>
                      <select
                        className="select-input"
                        style={{ padding: '6px 10px' }}
                        value={authSession.user.minProbability14d || 60}
                        onChange={(e) => handleUpdateEmailAlertPrefs({ minProbability14d: Number(e.target.value) })}
                      >
                        <option value={55}>≥ 55%</option>
                        <option value={60}>≥ 60% (zalecane)</option>
                        <option value={65}>≥ 65% (tylko mocne)</option>
                        <option value={70}>≥ 70% (bardzo rygorystyczne)</option>
                      </select>
                    </label>
                  </>
                ) : (
                  <button type="button" className="btn btn-primary btn-sm" onClick={openEmailLoginModal}>
                    ✉️ Zaloguj się przez e-mail (6-cyfrowy kod), aby włączyć alerty
                  </button>
                )}

                <div style={{ display: 'flex', gap: 8, marginLeft: 'auto', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={divScanLoading}
                    onClick={() => loadDivergenceScan(true, authSession.user?.minProbability14d || 60)}
                  >
                    {divScanLoading ? 'Skanowanie 14d…' : '🔍 Skanuj 14d + Silne dywergencje'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={divDigestBusy}
                    onClick={handleSendDivergenceEmailNow}
                  >
                    {divDigestBusy ? 'Wysyłanie raportu…' : '📧 Wyślij raport na e-mail teraz'}
                  </button>
                </div>
              </div>

              {divDigestFeedback && (
                <div className="security-banner" style={{ marginBottom: 12 }}>
                  {divDigestFeedback}
                </div>
              )}

              {divScanData?.scanResult && (
                <>
                  <div className="panel-sub" style={{ color: '#E2E8F0', marginBottom: 10 }}>
                    <strong>Wynik skanu 14d ({divScanData.scanResult.scannedCount} projektów MiCA):</strong>{' '}
                    {divScanData.scanResult.summaryLine}
                  </div>

                  {(() => {
                    const rows =
                      divScanData.scanResult.strongMatches?.length > 0
                        ? divScanData.scanResult.strongMatches
                        : divScanData.scanResult.allCandidates?.slice(0, 8) || [];
                    const showingStrong = (divScanData.scanResult.strongMatches?.length || 0) > 0;
                    return (
                      <div style={{ overflowX: 'auto', marginBottom: 12 }}>
                        <div className="panel-sub" style={{ fontSize: 11.5, marginBottom: 6 }}>
                          {showingStrong
                            ? `Projekty z wyraźną silną dywergencją i szansą 14d ≥ ${divScanData.scanResult.minProbability14d}%:`
                            : 'Brak pełnych trafień powyżej progu — pokazujemy najwyżej ocenione kandydaty z analizy 14 dni:'}
                        </div>
                        <table className="snap-table">
                          <thead>
                            <tr>
                              <th>Projekt (MiCA)</th>
                              <th>Dywergencja (14d)</th>
                              <th>Szansa 14d / Amp.</th>
                              <th>RSI / Formacja EMA 21 / 4H</th>
                              <th>Cena / 14d</th>
                              <th />
                            </tr>
                          </thead>
                          <tbody>
                            {rows.map((item) => (
                              <tr key={item.id}>
                                <td>
                                  <strong>{item.name} ({item.symbol})</strong>{' '}
                                  <span className="text-muted">#{item.rank}</span>
                                  <div style={{ fontSize: 11, color: '#94A3B8' }}>
                                    {(item.exchanges || []).map((e) => EXCHANGE_LABELS[e] || e).join(', ')}
                                  </div>
                                </td>
                                <td>
                                  <span
                                    className={`badge ${
                                      item.isDoubleDiv
                                        ? 'badge-up'
                                        : item.isStrongDivergence
                                        ? 'badge-accent'
                                        : 'badge-neutral'
                                    }`}
                                  >
                                    {item.divergenceLabel}
                                  </span>
                                  <div className="mono text-muted" style={{ fontSize: 11, marginTop: 2 }}>
                                    Siła dywergencji: {item.divStrength}/100
                                  </div>
                                </td>
                                <td>
                                  <strong className={`mono ${item.probability14dPct >= 65 ? 'text-up' : 'text-accent'}`}>
                                    {item.probability14dPct}%
                                  </strong>
                                  <div className="mono" style={{ fontSize: 11, color: '#93C5FD' }}>
                                    +{item.expectedAmplitudeMin}% – +{item.expectedAmplitudeMax}%
                                  </div>
                                </td>
                                <td style={{ fontSize: 11.5 }}>
                                  <div>
                                    RSI <b className="mono">{item.rsi14}</b> · {item.emaPatternLabel}
                                  </div>
                                  {item.support4hLabel && (
                                    <div className={item.support4hConfirmed ? 'text-up' : 'text-muted'} style={{ fontSize: 11 }}>
                                      {item.support4hLabel}
                                    </div>
                                  )}
                                </td>
                                <td className="mono">
                                  <strong>{fmtPrice(item.price)}</strong>
                                  <div className={item.ch14dPct >= 0 ? 'text-up' : 'text-down'} style={{ fontSize: 11 }}>
                                    14d: {item.ch14dPct >= 0 ? '+' : ''}{item.ch14dPct}%
                                  </div>
                                </td>
                                <td>
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => openProjectProfile(item.id)}
                                  >
                                    Profil 3D
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    );
                  })()}
                </>
              )}

              {divEmailPreview && (
                <div className="email-preview-box mono" style={{ marginTop: 8 }}>
                  <strong>Ostatni wygenerowany e-mail dywergencji 14d</strong>
                  {'\n'}
                  <strong>Do:</strong> {divEmailPreview.to} · <strong>Status:</strong> {divEmailPreview.transport}
                  {'\n'}
                  <strong>Temat:</strong> {divEmailPreview.subject}
                  {'\n\n'}
                  {divEmailPreview.text}
                </div>
              )}
            </article>

            <div className="grid-two-balanced">
              {/* System Alertów Wybicia */}
              <article className="panel glass-slab">
                <div className="panel-head">
                  <div>
                    <h2>Konfigurator Alertów Wybicia</h2>
                    <p className="panel-sub">
                      Alerty działają w aplikacji na żywo (co 2 min), przez powiadomienia przeglądarki oraz opcjonalnie serwerowo (Telegram / Webhook / Vercel Cron).
                    </p>
                  </div>
                </div>

                <form className="alert-form-grid" onSubmit={handleAddAlertRule}>
                  <label className="form-field">
                    <span>Projekt</span>
                    <select
                      className="select-input"
                      value={alertCoinId}
                      onChange={(e) => setAlertCoinId(e.target.value)}
                    >
                      <option value="__top8__">Dowolny projekt z Top 8</option>
                      {(overview?.coins || []).filter((c) => !c.isStableOrWrapped).map((c) => (
                        <option key={c.id} value={c.id}>
                          #{c.rank} {c.name} ({c.symbol})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="form-field">
                    <span>Warunek wybicia</span>
                    <select
                      className="select-input"
                      value={alertCondition}
                      onChange={(e) => setAlertCondition(e.target.value)}
                    >
                      {Object.entries(conditionLabels).map(([k, lbl]) => (
                        <option key={k} value={k}>{lbl}</option>
                      ))}
                    </select>
                  </label>

                  <label className="form-field">
                    <span>Próg (pkt / USD / %)</span>
                    <input
                      type="number"
                      step="any"
                      value={alertThreshold}
                      onChange={(e) => setAlertThreshold(e.target.value)}
                      placeholder="np. 75"
                    />
                  </label>

                  <button type="submit" className="btn btn-primary">
                    Dodaj alert
                  </button>
                </form>

                <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
                  <input
                    type="url"
                    className="text-input"
                    style={{ flex: '1 1 200px', minWidth: 0, width: '100%' }}
                    placeholder="Opcjonalny HTTPS Webhook (Discord / n8n / Zapier) — na Vercel też Telegram ENV"
                    value={webhookUrl}
                    onChange={(e) => setWebhookUrl(e.target.value)}
                  />
                  <button type="button" className="btn btn-secondary" onClick={handleSendTestAlert}>
                    Testuj alert wybicia
                  </button>
                </div>

                {alertFeedback && (
                  <div className="security-banner" style={{ marginBottom: 12 }}>
                    {alertFeedback}
                  </div>
                )}

                <h3 className="mini-heading">Aktywne reguły obserwacji ({alerts.length})</h3>
                <div className="alert-list">
                  {alerts.map((r) => (
                    <div key={r.id} className={`alert-row ${r.triggered ? 'triggered' : ''}`}>
                      <div>
                        <div style={{ fontWeight: 700, color: '#FFFFFF' }}>
                          {r.coinLabel}{' '}
                          {r.triggered ? (
                            <span className="badge badge-up">SYGNAŁ AKTYWNY</span>
                          ) : (
                            <span className="badge badge-neutral">Czuwa</span>
                          )}
                        </div>
                        <div className="panel-sub">
                          {conditionLabels[r.condition] || r.condition}
                          {r.threshold > 0 ? ` (próg: ${r.threshold})` : ''}
                        </div>
                        {r.lastMatchText && (
                          <div className="text-up" style={{ fontSize: 12, marginTop: 3 }}>
                            {r.lastMatchText}
                          </div>
                        )}
                      </div>
                      <button
                        className="btn btn-danger-outline btn-sm"
                        onClick={() => setAlerts((prev) => prev.filter((x) => x.id !== r.id))}
                      >
                        Usuń
                      </button>
                    </div>
                  ))}
                </div>

                {alertLogs.length > 0 && (
                  <>
                    <h3 className="mini-heading">Ostatnie wyzwolone alerty</h3>
                    <div className="alert-list">
                      {alertLogs.slice(0, 6).map((l) => (
                        <div key={l.id} className="alert-row triggered">
                          <div>
                            <strong>{l.name} ({l.symbol})</strong> · <span className="mono">{l.time}</span>
                            <div className="panel-sub">{l.detail}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </article>

              {/* Baza Migawek i Weryfikacja Trafności w Czasie */}
              <article className="panel glass-slab">
                <div className="panel-head">
                  <div>
                    <h2>Baza migawek Top 8 — Weryfikacja skuteczności</h2>
                    <p className="panel-sub">
                      Magazyn: <b>{snapshotsData?.storageMode || 'Ładowanie…'}</b> · {snapshotsData?.cronSchedule || 'Vercel Cron co 6h'}
                    </p>
                  </div>
                </div>

                {snapshotsData?.snapshots?.length ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {snapshotsData.snapshots.slice(0, 5).map((snap) => (
                      <div
                        key={snap.id}
                        style={{
                          border: '1px solid rgba(148,163,184,0.2)',
                          borderRadius: 12,
                          padding: 12,
                          background: 'rgba(10,16,28,0.75)'
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 10,
                            marginBottom: 8,
                            flexWrap: 'wrap'
                          }}
                        >
                          <div>
                            <strong className="mono">
                              {new Date(snap.createdAt).toLocaleString('pl-PL')}
                            </strong>{' '}
                            <span className="badge badge-neutral">{snap.source}</span>
                          </div>
                          <div className="mono" style={{ fontSize: 12 }}>
                            Zwycięzcy:{' '}
                            <b className="text-up">
                              {snap.evaluation.winnersCount}/{snap.evaluation.totalEvaluated}
                            </b>{' '}
                            · Śr. zmiana:{' '}
                            <b
                              className={
                                (snap.evaluation.avgReturnPct ?? 0) >= 0 ? 'text-up' : 'text-down'
                              }
                            >
                              {snap.evaluation.avgReturnPct != null
                                ? fmtPct(snap.evaluation.avgReturnPct)
                                : '—'}
                            </b>
                          </div>
                        </div>

                        <div style={{ overflowX: 'auto' }}>
                          <table className="snap-table">
                            <thead>
                              <tr>
                                <th>#</th>
                                <th>Projekt</th>
                                <th>Cena w migawce</th>
                                <th>Cena teraz</th>
                                <th>Zrealizowany ruch</th>
                              </tr>
                            </thead>
                            <tbody>
                              {snap.top8.map((item) => (
                                <tr
                                  key={item.id}
                                  style={{ cursor: 'pointer' }}
                                  onClick={() => openProjectProfile(item.id)}
                                >
                                  <td className="mono">{item.pos}</td>
                                  <td>
                                    <b>{item.symbol}</b>{' '}
                                    <span className="text-muted">(#{item.rank})</span>
                                  </td>
                                  <td className="mono">{fmtPrice(item.priceAtSnapshot)}</td>
                                  <td className="mono">{fmtPrice(item.currentPrice)}</td>
                                  <td
                                    className={`mono ${
                                      (item.realizedChangePct ?? 0) >= 0 ? 'text-up' : 'text-down'
                                    }`}
                                  >
                                    <b>
                                      {item.realizedChangePct != null
                                        ? fmtPct(item.realizedChangePct)
                                        : '0,00%'}
                                    </b>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="panel-sub">Ładowanie bazy migawek…</div>
                )}
              </article>
            </div>
          </section>
        )}

        {/* ============================================================
            WIDOK 4: 5 LEGALNYCH GIEŁD MiCA
            ============================================================ */}
        {activeTab === 'exchanges' && overview && (
          <section>
            <div className="screen-back-row">
              <button type="button" className="btn-back" onClick={handleGoBack}>
                ← Wróć do poprzedniego widoku
              </button>
            </div>
            <div className="section-header glass-header-strip">
              <div>
                <h1>5 największych legalnych giełd kryptowalut w UE (MiCA)</h1>
                <p className="section-desc">{overview.regulatoryNote}</p>
              </div>
              <button
                className={overview.portfolio?.demoEnabled ? 'btn btn-secondary' : 'btn btn-primary'}
                onClick={handleToggleDemo}
              >
                {overview.portfolio?.demoEnabled ? 'Wyłącz tryb demo portfela' : 'Włącz tryb demo portfela'}
              </button>
            </div>

            <div className="grid-two-balanced">
              <article className="panel glass-slab">
                <div className="panel-head">
                  <div>
                    <h2>Kolumny 3D — dostępne aktywa i cena BTC na żywo</h2>
                    <p className="panel-sub">Porównanie 5 regulowanych giełd w czasie rzeczywistym</p>
                  </div>
                </div>
                <div className="chart-wrap chart-exchanges-wrap">
                  <canvas ref={exchangesCanvasRef} />
                </div>
              </article>

              <article className="panel glass-slab">
                <div className="panel-head">
                  <div>
                    <h2>Twój połączony portfel giełdowy (Pierścień 3D)</h2>
                    <p className="panel-sub">
                      {overview.portfolio?.mode === 'live'
                        ? 'Synchronizacja na żywo przez szyfrowane połączenie Read-Only API.'
                        : overview.portfolio?.mode === 'demo'
                        ? 'Przykładowy portfel rozłożony na 5 legalnych giełd MiCA (ceny na żywo).'
                        : 'Połącz konto Read-Only API poniżej lub włącz tryb demo.'}
                    </p>
                  </div>
                  <strong className="portfolio-total">
                    {(overview.portfolio?.totalUsd || 0).toLocaleString('pl-PL', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2
                    })}{' '}
                    USD
                  </strong>
                </div>
                <div className="portfolio-visual-wrap">
                  <div className="donut-box donut-large">
                    <canvas ref={portfolioDonutRef} />
                  </div>
                  <div className="portfolio-holdings-list">
                    {overview.portfolio?.holdings?.length ? (
                      overview.portfolio.holdings.slice(0, 6).map((h, i) => {
                        const colors = ['#3B82F6', '#10B981', '#8B5CF6', '#F59E0B', '#14B8A6', '#EF4444'];
                        const share =
                          overview.portfolio.totalUsd > 0
                            ? ((h.usdValue / overview.portfolio.totalUsd) * 100).toFixed(1)
                            : '0';
                        return (
                          <div key={`${h.exchangeId}-${h.asset}`} className="holding-row">
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <i className="dot" style={{ background: colors[i % colors.length], color: colors[i % colors.length] }} />
                              <strong>{h.asset}</strong>
                              <span className="badge badge-neutral">{h.exchangeName}</span>
                            </div>
                            <div className="mono">
                              <b>{h.usdValue.toLocaleString('pl-PL', { maximumFractionDigits: 2 })} USD</b>{' '}
                              <span className="text-muted" style={{ fontSize: 11.5 }}>({share}%)</span>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="panel-sub">
                        Brak podłączonych sald. Podłącz klucz Read-Only API na jednej z 5 giełd poniżej, aby wyświetlić 3D pierścień portfela.
                      </div>
                    )}
                  </div>
                </div>
              </article>
            </div>

            <div className="exchanges-grid">
              {(overview.exchanges || []).map((ex) => (
                <article key={ex.id} className="exchange-card glass-slab">
                  <div className="exchange-card-head">
                    <div>
                      <h3 className="exchange-name">{ex.name}</h3>
                      <span className="panel-sub">{ex.entity}</span>
                    </div>
                    {ex.connected ? (
                      <span className="badge badge-up">Konto połączone</span>
                    ) : ex.online ? (
                      <span className="badge badge-accent">Online</span>
                    ) : (
                      <span className="badge badge-down">Offline</span>
                    )}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    <span className="badge badge-up">{ex.micaStatus}</span>
                    <span className="badge badge-neutral">Nadzór: {ex.regulator}</span>
                  </div>
                  <div className="exchange-meta">
                    <div>
                      <span>Notowanie BTC</span>
                      <strong className="mono">{ex.btcPrice ? fmtPrice(ex.btcPrice) : '—'}</strong>
                    </div>
                    <div>
                      <span>Dostępne aktywa</span>
                      <strong className="mono">{ex.listedAssetsCount} par spot</strong>
                    </div>
                    <div>
                      <span>Spread / Latencja</span>
                      <strong className="mono">
                        {ex.spreadBps != null ? `${ex.spreadBps} bps` : '—'} · {ex.latencyMs || '—'} ms
                      </strong>
                    </div>
                    <div>
                      <span>Wpłaty FIAT</span>
                      <strong>{ex.fiatSupport.join(', ')}</strong>
                    </div>
                  </div>
                  {ex.maskedKey && <div className="panel-sub mono">Aktywny klucz: {ex.maskedKey}</div>}
                  <div className="exchange-actions">
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        setModalExchange(ex);
                        setApiKeyInput('');
                        setApiSecretInput('');
                        setPassphraseInput('');
                        setConnectError('');
                      }}
                    >
                      {ex.connected ? 'Aktualizuj klucz API' : 'Połącz konto API'}
                    </button>
                    {ex.connected ? (
                      <button
                        className="btn btn-danger-outline btn-sm"
                        onClick={() => handleDisconnect(ex.id)}
                      >
                        Rozłącz
                      </button>
                    ) : (
                      <a
                        className="btn btn-secondary btn-sm"
                        href={ex.apiDocsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Panel API
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* ============================================================
            WIDOK 5: PEŁNY RANKING TOP 100
            ============================================================ */}
        {activeTab === 'top100' && (
          <section>
            <div className="screen-back-row">
              <button type="button" className="btn-back" onClick={handleGoBack}>
                ← Wróć do poprzedniego widoku
              </button>
            </div>
            <div className="section-header glass-header-strip">
              <div>
                <h1>Pełna analiza Top 100 projektów kryptowalutowych</h1>
                <p className="section-desc">
                  Sortuj po potencjale historycznym, sile względem BTC (ALT/BTC), amplitudzie lub kapitalizacji.
                </p>
              </div>
              <div className="filter-controls">
                <input
                  type="search"
                  className="text-input"
                  placeholder="Szukaj projektu (np. BTC, Solana, LINK)…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <select
                  className="select-input"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="radar">Sortuj: Największy potencjał w górę</option>
                  <option value="history">Sortuj: Najwyższy potencjał historyczny</option>
                  <option value="altbtc">Sortuj: Siła względem BTC (ALT/BTC 7d)</option>
                  <option value="amplitude">Sortuj: Największa amplituda (%)</option>
                  <option value="trend">Sortuj: Najsilniejszy trend</option>
                  <option value="news">Sortuj: Najlepsze wiadomości</option>
                  <option value="rank">Sortuj: Kapitalizacja (1–100)</option>
                </select>
                <label className="toggle-chip">
                  <input
                    type="checkbox"
                    checked={hideStables}
                    onChange={(e) => setHideStables(e.target.checked)}
                  />
                  <span>Ukryj stablecoiny</span>
                </label>
              </div>
            </div>

            <article className="panel glass-slab table-panel">
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Projekt</th>
                      <th>Cena (USD)</th>
                      <th>ALT/BTC 7d</th>
                      <th>Wykres 7 dni</th>
                      <th>RSI / MACD / ADX</th>
                      <th>Szansa w górę</th>
                      <th>Amplituda w górę</th>
                      <th>5 giełd MiCA</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTop100.map((c) => {
                      const top8Rank = top8PositionMap.get(c.id);
                      const pts = makeSparklinePoints(c.sparkline, 74, 24);
                      const stroke = c.change7d >= 0 ? '#34D399' : '#F87171';
                      return (
                        <tr key={c.id} onClick={() => openProjectProfile(c.id)}>
                          <td className="mono text-muted">{c.rank}</td>
                          <td>
                            <div className="coin-ident">
                              <img className="coin-logo" src={c.image} alt="" loading="lazy" />
                              <div>
                                <div className="coin-title">
                                  {c.name}{' '}
                                  {top8Rank && <span className="badge badge-up">T8 #{top8Rank}</span>}
                                </div>
                                <div className="coin-sym">
                                  {c.symbol} · {fmtUsdCompact(c.marketCap)}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="mono"><strong>{fmtPrice(c.price)}</strong></td>
                          <td className={`mono ${c.altVsBtc7d >= 0 ? 'text-up' : 'text-down'}`}>
                            {fmtPct(c.altVsBtc7d)}
                          </td>
                          <td>
                            {pts && (
                              <svg width="74" height="24" viewBox="0 0 74 24" aria-hidden="true">
                                <polyline fill="none" stroke={stroke} strokeWidth="2" points={pts} />
                              </svg>
                            )}
                          </td>
                          <td className="mono" style={{ fontSize: 12 }}>
                            <span className="text-accent">{c.technical.rsi14}</span> /{' '}
                            <span className={c.technical.macdHist >= 0 ? 'text-up' : 'text-down'}>
                              {c.technical.macdHist >= 0 ? '+' : '−'}
                            </span>{' '}
                            / <span className="text-amber">{c.technical.adx14}</span>
                          </td>
                          <td>
                            <strong className={`mono ${c.prediction.upwardChance >= 60 ? 'text-up' : ''}`}>
                              {c.prediction.upwardChance}%
                            </strong>
                            <div style={{ fontSize: 11, color: 'var(--muted)' }}>{c.scores.composite} pkt</div>
                          </td>
                          <td>
                            <span className="amp-pill">
                              +{c.prediction.expectedAmplitudeMin}% – +{c.prediction.expectedAmplitudeMax}%
                            </span>
                          </td>
                          <td>
                            <div className="ex-badges">
                              {c.exchanges.length ? (
                                c.exchanges.map((e) => (
                                  <span key={e} className="ex-chip">{EXCHANGE_LABELS[e] || e}</span>
                                ))
                              ) : (
                                <span className="text-muted">—</span>
                              )}
                            </div>
                          </td>
                          <td>
                            <button className="btn btn-secondary btn-sm">Profil 3D</button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </article>
          </section>
        )}
        {/* ============================================================
            WIDOKI 6 & 7: PODSTRONY „321 CRYPTO” ORAZ „EC” (ENCYKLOPEDIA KRYPTOWALUT)
            — PODSUMOWANIE ZBIORCZE I KRÓTKIE RECENZJE 20 OSTATNICH FILMÓW
            ============================================================ */}
        {Boolean(YOUTUBE_TAB_CONFIG[activeTab]) && (() => {
          const chCfg = YOUTUBE_TAB_CONFIG[activeTab];
          const chData = channelsData[activeTab] || null;
          const chLoading = Boolean(channelsLoading[activeTab]);
          const chError = channelsError[activeTab] || '';
          const chCat = channelsCategory[activeTab] || 'all';
          const setChCat = (val) => setChannelsCategory((prev) => ({ ...prev, [activeTab]: val }));
          const chQuery = channelsQuery[activeTab] || '';
          const setChQuery = (val) => setChannelsQuery((prev) => ({ ...prev, [activeTab]: val }));
          const chDonutRef = channelDonutRef;
          const onRefresh = () => loadYoutubeChannel(activeTab, true);
          const chTitle = chCfg.title;
          const chHandle = chCfg.handle;
          const chUrl = chCfg.url;
          const chPlaceholder = chCfg.placeholder;
          const catButtons = chData
            ? activeTab === 'ec' || activeTab === 'coinbureau' || activeTab === 'phil'
              ? [
                  ['all', `Wszystkie (${chData.videos.length})`],
                  ['folia', `Regulacje / Podatki (${chData.overviewSummary.categoryCounts.folia || 0})`],
                  ['psychologia', `Bezpieczeństwo / Cykle (${chData.overviewSummary.categoryCounts.psychologia || 0})`],
                  ['makro', `Makro / Fed (${chData.overviewSummary.categoryCounts.makro || 0})`],
                  ['krypto', `BTC / ETH / Alty (${chData.overviewSummary.categoryCounts.krypto || 0})`]
                ]
              : activeTab === 'glassnode'
              ? [
                  ['all', `Wszystkie (${chData.videos.length})`],
                  ['folia', `On-Chain / ETF (${chData.overviewSummary.categoryCounts.folia || 0})`],
                  ['makro', `Makro / Płynność (${chData.overviewSummary.categoryCounts.makro || 0})`],
                  ['krypto', `BTC / ETH / Rynek (${chData.overviewSummary.categoryCounts.krypto || 0})`],
                  ['psychologia', `Cykle / Ryzyko (${chData.overviewSummary.categoryCounts.psychologia || 0})`]
                ]
              : [
                  ['all', `Wszystkie (${chData.videos.length})`],
                  ['live', `LIVE (${chData.overviewSummary.categoryCounts.live || 0})`],
                  ['makro', `Makro / Fed (${chData.overviewSummary.categoryCounts.makro || 0})`],
                  ['folia', `Ryzyka / System (${chData.overviewSummary.categoryCounts.folia || 0})`],
                  ['krypto', `Krypto (${chData.overviewSummary.categoryCounts.krypto || 0})`],
                  ['psychologia', `Cykle / Psychologia (${chData.overviewSummary.categoryCounts.psychologia || 0})`]
                ]
            : [];

          return (
            <section>
              <div className="screen-back-row">
                <button type="button" className="btn-back" onClick={handleGoBack}>
                  ← Wróć do poprzedniego widoku
                </button>
                <span className="panel-sub">
                  Automatyczny przegląd i krótkie raporty z 20 najnowszych odcinków kanału YouTube {chCfg.name} ({chHandle})
                </span>
              </div>

              {/* Szybki przełącznik 7 monitorowanych podstron kanałów YouTube */}
              <div className="channel-switcher-strip glass-header-strip" role="tablist" aria-label="Kanały YouTube">
                {YOUTUBE_TAB_ORDER.map((tabKey) => {
                  const item = YOUTUBE_TAB_CONFIG[tabKey];
                  const active = tabKey === activeTab;
                  return (
                    <button
                      key={tabKey}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => navigateTab(tabKey)}
                      title={item.menuTip}
                    >
                      {item.icon} {item.shortLabel}
                    </button>
                  );
                })}
              </div>

              <div className="section-header glass-header-strip">
                <div>
                  <h1 style={{ margin: '0 0 6px', fontSize: 23, color: '#FFFFFF' }}>{chTitle}</h1>
                  <p className="section-desc">
                    Krótkie raporty opisujące, o czym opowiadał każdy z 20 najnowszych odcinków, jakie rynki i kryptowaluty analizował twórca oraz jakie kluczowe wnioski i ostrzeżenia padły na kanale.
                  </p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <a
                    href={chUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-secondary btn-sm"
                  >
                    Kanał {chHandle} ↗
                  </a>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={chLoading}
                    onClick={onRefresh}
                  >
                    {chLoading
                      ? 'Odświeżam z YouTube RSS…'
                      : `↻ Odśwież (${chData?.videos?.length || 15} filmów i syntezę AI)`}
                  </button>
                </div>
              </div>

              {chError && (
                <div className="gate-banner locked" style={{ marginBottom: 16 }}>
                  ⚠️ {chError}
                </div>
              )}

              {chLoading && !chData && (
                <article className="panel glass-slab" style={{ padding: 28, textAlign: 'center' }}>
                  <strong style={{ color: '#FFFFFF', fontSize: 15 }}>
                    Pobieram 20 najnowszych filmów z kanału {chCfg.name} i przygotowuję raporty…
                  </strong>
                  <p className="panel-sub" style={{ marginTop: 6 }}>
                    Odczytywanie opisów, rozdziałów oraz syntezy AI (lokalnie Ollama llama3.1:8b / chmura Gemini 2.5 Flash).
                  </p>
                </article>
              )}

              {chData?.overviewSummary && (
                <>
                  <article className="panel glass-slab c321-summary-hero">
                    <div className="panel-head">
                      <div>
                        <h2>Podsumowanie zbiorcze ostatnich {chData.overviewSummary.totalVideos} odcinków</h2>
                        <p className="panel-sub">
                          Zakres dat: <strong>{chData.overviewSummary.dateRange}</strong>
                          {chData.overviewSummary.totalHours > 0 && (
                            <>
                              {' '}· Łączny czas nagrań: <strong>{chData.overviewSummary.totalHours} godz.</strong>
                            </>
                          )}{' '}
                          · Wyświetlenia: <strong>{chData.overviewSummary.totalViews.toLocaleString('pl-PL')}</strong>
                          {chData.updatedAt && (
                            <>
                              {' '}· Zaktualizowano:{' '}
                              <strong className="mono">
                                {new Date(chData.updatedAt).toLocaleTimeString('pl-PL', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                  second: '2-digit'
                                })}
                              </strong>
                            </>
                          )}
                        </p>
                      </div>
                      <span className="badge badge-accent">{chData.overviewSummary.aiModelLabel}</span>
                    </div>

                    <div className="c321-hero-grid">
                      <div className="c321-hero-left">
                        <div className="ai-briefing-card" style={{ marginBottom: 14 }}>
                          <div className="tts-card-header">
                            <strong style={{ color: '#FFFFFF' }}>
                              Główna narracja i synteza ostatnich 20 filmów:
                            </strong>
                            <div className="tts-controls-row">
                              <button
                                type="button"
                                className={`btn btn-sm ${speakingId === `ch-sum-${activeTab}` ? 'btn-primary tts-active-btn' : 'btn-secondary'}`}
                                onClick={() =>
                                  handleSpeakToggle(
                                    `ch-sum-${activeTab}`,
                                    `Podsumowanie kanału ${chCfg.name}. ${chData.overviewSummary.aiExecutiveSummary}`
                                  )
                                }
                                title="Kliknij, aby AI przeczytał głośno przygotowany skrót kanału"
                              >
                                {speakingId === `ch-sum-${activeTab}` ? '⏹ Zatrzymaj' : '🔊 Odsłuchaj skrót AI'}
                              </button>
                              <button
                                type="button"
                                className="tool-btn mono"
                                style={{ padding: '4px 8px', fontSize: 11 }}
                                onClick={() =>
                                  setSpeechRate((r) => (r < 1.1 ? 1.2 : r < 1.3 ? 1.35 : 1.0))
                                }
                                title="Zmień tempo czytania lektora AI"
                              >
                                {speechRate.toFixed(2).replace(/\.00$/, '')}×
                              </button>
                            </div>
                          </div>
                          {chData.overviewSummary.aiExecutiveSummary}
                        </div>

                        <div className="news-visual-top" style={{ marginBottom: 0 }}>
                          <div className="donut-box">
                            <canvas ref={chDonutRef} />
                          </div>
                          <div className="news-summary-meta">
                            <strong>Rozkład tonu 20 odcinków</strong>
                            <div style={{ fontSize: 12.5, color: 'var(--muted)', display: 'flex', flexDirection: 'column', gap: 5 }}>
                              <span>
                                <b className="text-amber">{chData.overviewSummary.sentimentCounts.cautious}</b> odcinków ostrzegawczych / ryzyko i podatki
                              </span>
                              <span>
                                <b className="text-accent">{chData.overviewSummary.sentimentCounts.neutral}</b> odcinków analitycznych / edukacyjnych
                              </span>
                              <span>
                                <b className="text-up">{chData.overviewSummary.sentimentCounts.bullish}</b> odcinków wskazujących okazje / impulsy
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="c321-topics-box">
                        <strong style={{ color: '#FFFFFF', fontSize: 13.5, display: 'block', marginBottom: 8 }}>
                          Najczęściej omawiane tematy i kryptowaluty (kliknij, aby filtrować lub otworzyć wykres 3D)
                        </strong>
                        <div className="c321-topic-bars">
                          {chData.overviewSummary.topicRanking.slice(0, 10).map((t) => {
                            const pct = Math.round((t.count / Math.max(1, chData.overviewSummary.totalVideos)) * 100);
                            return (
                              <div key={t.key} className="c321-topic-row">
                                <div className="c321-topic-head">
                                  <button
                                    type="button"
                                    className="c321-topic-link"
                                    onClick={() => setChQuery(t.label.split(' / ')[0])}
                                    title="Filtruj filmy dotyczące tego tematu"
                                  >
                                    {t.label}
                                  </button>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <span className="mono panel-sub" style={{ fontSize: 11.5 }}>
                                      {t.count}/{chData.overviewSummary.totalVideos} filmów
                                    </span>
                                    {t.coinId && (
                                      <button
                                        type="button"
                                        className="tool-btn"
                                        style={{ padding: '2px 7px', fontSize: 10.5 }}
                                        onClick={() => openProjectProfile(t.coinId)}
                                      >
                                        Wykres 3D
                                      </button>
                                    )}
                                  </div>
                                </div>
                                <div className="impact-bar-track">
                                  <div className="impact-bar-fill" style={{ width: `${Math.max(8, pct)}%` }} />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </article>

                  {/* Pasek filtrów kategorii i wyszukiwania po 20 recenzjach */}
                  <div className="c321-filter-bar glass-header-strip">
                    <div className="segmented" role="group" aria-label="Filtr kategorii filmów">
                      {catButtons.map(([cat, lbl]) => (
                        <button
                          key={cat}
                          type="button"
                          className={`seg-btn ${chCat === cat ? 'active' : ''}`}
                          onClick={() => setChCat(cat)}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                    <div className="c321-search-wrap" style={{ display: 'flex', alignItems: 'center', gap: 8, flex: '1 1 220px', minWidth: 0, maxWidth: '100%' }}>
                      <input
                        type="search"
                        className="text-input"
                        style={{ minWidth: 0, width: '100%' }}
                        placeholder={chPlaceholder}
                        value={chQuery}
                        onChange={(e) => setChQuery(e.target.value)}
                      />
                      {chQuery && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setChQuery('')}
                        >
                          Wyczyść
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Siatka 20 kart z krótkimi raportami i recenzjami filmów */}
                  {(() => {
                    const q = chQuery.trim().toLowerCase();
                    const filteredVideos = (chData.videos || []).filter((v) => {
                      if (chCat !== 'all' && v.category !== chCat) return false;
                      if (!q) return true;
                      const hay = `${v.title} ${v.shortReport} ${v.takeaways.join(' ')} ${v.mentionedAssets
                        .map((a) => a.label)
                        .join(' ')} ${v.chapters.join(' ')}`.toLowerCase();
                      return hay.includes(q);
                    });

                    if (filteredVideos.length === 0) {
                      return (
                        <article className="panel glass-slab" style={{ padding: 24, textAlign: 'center' }}>
                          <p className="panel-sub">
                            Brak odcinków pasujących do filtra „{chQuery}”. Wyczyść wyszukiwarkę, aby zobaczyć wszystkie 20 filmów.
                          </p>
                        </article>
                      );
                    }

                    return (
                      <div className="c321-cards-grid">
                        {filteredVideos.map((v) => (
                          <article key={v.id} className="panel glass-slab c321-video-card">
                            <div className="c321-card-top">
                              <a
                                href={v.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="c321-thumb-link"
                                title={`Otwórz na YouTube: ${v.title}`}
                              >
                                <img src={v.thumbnail} alt={v.title} className="c321-thumb" loading="lazy" />
                                <span className="c321-order-pill mono">#{v.order}</span>
                                <span className="c321-dur-pill mono">{v.durationLabel}</span>
                              </a>
                              <div className="c321-head-meta">
                                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                                  <span className="badge badge-neutral">{v.categoryLabel}</span>
                                  <span
                                    className={`badge ${
                                      v.sentiment === 'bullish'
                                        ? 'badge-up'
                                        : v.sentiment === 'cautious'
                                        ? 'badge-amber'
                                        : 'badge-accent'
                                    }`}
                                  >
                                    {v.sentimentLabel}
                                  </span>
                                </div>
                                <h3 className="c321-video-title">
                                  <a href={v.url} target="_blank" rel="noopener noreferrer">
                                    {v.title}
                                  </a>
                                </h3>
                                <div className="panel-sub mono" style={{ fontSize: 11.5, marginTop: 4 }}>
                                  {v.datePl} · {v.viewsFormatted}
                                </div>
                              </div>
                            </div>

                            <div className="c321-report-body">
                              <span className="c321-report-label">Recenzja / o czym był odcinek:</span>
                              <p>{v.shortReport}</p>
                            </div>

                            {v.takeaways?.length > 0 && (
                              <ul className="reasons-list c321-takeaways">
                                {v.takeaways.slice(0, 3).map((t, idx) => (
                                  <li key={idx}>{t}</li>
                                ))}
                              </ul>
                            )}

                            {v.chapters?.length > 0 && (
                              <div className="c321-chapters">
                                <span className="panel-sub" style={{ fontSize: 11, fontWeight: 700 }}>
                                  Bloki odcinka:
                                </span>{' '}
                                <span className="panel-sub" style={{ fontSize: 11.2 }}>
                                  {v.chapters.slice(0, 6).join(' · ')}
                                </span>
                              </div>
                            )}

                            <div className="c321-card-footer">
                              <div className="c321-assets-row">
                                {v.mentionedAssets.slice(0, 7).map((a) =>
                                  a.coinId ? (
                                    <button
                                      key={a.key}
                                      type="button"
                                      className="tool-btn"
                                      style={{ padding: '3px 8px', fontSize: 11 }}
                                      onClick={() => openProjectProfile(a.coinId)}
                                      title={`Otwórz ${a.label} na Profilu cenowym 3D`}
                                    >
                                      📈 {a.label}
                                    </button>
                                  ) : (
                                    <span key={a.key} className="ex-chip">
                                      {a.label}
                                    </span>
                                  )
                                )}
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                <button
                                  type="button"
                                  className={`btn btn-sm ${speakingId === `vid-${v.id}` ? 'btn-primary tts-active-btn' : 'btn-secondary'}`}
                                  onClick={() =>
                                    handleSpeakToggle(
                                      `vid-${v.id}`,
                                      `${v.shortReport}. ${(v.takeaways || []).slice(0, 2).join(' ')}`
                                    )
                                  }
                                  title="Kliknij, aby lektor AI przeczytał skrót tego odcinka po polsku"
                                >
                                  {speakingId === `vid-${v.id}` ? '⏹ Stop' : '🔊 Odsłuchaj'}
                                </button>
                                <a
                                  href={v.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="btn btn-secondary btn-sm"
                                >
                                  ▶ YouTube ↗
                                </a>
                              </div>
                            </div>
                          </article>
                        ))}
                      </div>
                    );
                  })()}
                </>
              )}
            </section>
          );
        })()}

        {/* Nowa podstrona: Przestrzenna Sieć Zależności 3D (wsobne + międzyklastrowe + nauka AI) */}
        {activeTab === 'dependencies' && (
          <DependenciesPage
            onBack={handleGoBack}
            onAiWeightsApplied={() => {
              loadOverview(true);
              loadAiAgent();
            }}
          />
        )}
      </main>

      {/* Chmurka informacyjna po 1 sekundzie najechania na projekt w Top 8 kandydatów */}
      {activeTab === 'radar' && !scatterFullscreen && hoverCard && (
        <div
          className="top8-hover-popover"
          style={{ left: hoverCardPos.x, top: hoverCardPos.y }}
          onMouseEnter={keepHoverCardOpen}
          onMouseLeave={handleTop8MouseLeave}
          role="tooltip"
        >
          <div className="hover-pop-head">
            <div className="coin-ident">
              {hoverCard.image && <img className="coin-logo" src={hoverCard.image} alt="" />}
              <div>
                <div className="coin-title" style={{ fontSize: 15 }}>
                  {hoverCard.name} ({hoverCard.symbol})
                </div>
                <div className="panel-sub mono">Pozycja kapitalizacji #{hoverCard.rank}</div>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => openProjectProfile(hoverCard.id)}
            >
              Profil 3D
            </button>
          </div>

          <div className="hover-pop-section">
            <strong>Czego dotyczy projekt</strong>
            {hoverCard.summary}
          </div>

          {!hoverCardLoading && hoverCard.principles && (
            <div className="hover-pop-section">
              <strong>Założenia projektu</strong>
              {hoverCard.principles}
            </div>
          )}

          {!hoverCardLoading && (
            <div className="hover-pop-facts">
              <div className="hover-fact-box">
                <span>Kiedy powstał</span>
                <strong>{hoverCard.foundedLabel || '—'}</strong>
              </div>
              <div className="hover-fact-box">
                <span>Staż na giełdach</span>
                <strong>{hoverCard.marketTenure || '—'}</strong>
              </div>
            </div>
          )}

          {!hoverCardLoading && (
            <div className="hover-pop-section" style={{ marginBottom: 0 }}>
              <strong>Daty istotnych wiadomości i kamieni milowych</strong>
              <div className="hover-news-list">
                {hoverCard.newsTimeline?.length > 0 ? (
                  hoverCard.newsTimeline.map((n, i) => (
                    <a
                      key={i}
                      href={n.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover-news-item"
                    >
                      <div className="hover-news-date">
                        <span>{n.date}</span>
                        <span
                          className={
                            n.sentiment === 'positive'
                              ? 'text-up'
                              : n.sentiment === 'negative'
                              ? 'text-down'
                              : 'text-muted'
                          }
                        >
                          {n.sentimentLabel}
                        </span>
                      </div>
                      <div>{n.title}</div>
                    </a>
                  ))
                ) : (
                  <div className="panel-sub" style={{ marginBottom: 4 }}>
                    Brak dedykowanych nagłówków z ostatnich godzin — poniżej kluczowe daty historyczne projektu:
                  </div>
                )}
                {(hoverCard.milestones || []).map((m, i) => (
                  <div key={`ms-${i}`} className="hover-news-item">
                    <div className="hover-news-date">
                      <span>{m.date}</span>
                      <span className="text-accent">Historia rynku</span>
                    </div>
                    <div>{m.label}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Pełnoekranowy tryb Mapy Okazji 3D Top 100 */}
      {scatterFullscreen && (
        <div
          className="fullscreen-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Mapa okazji 3D Top 100 — Pełny ekran"
        >
          <div className="fullscreen-card glass-slab">
            <div className="fullscreen-toolbar">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn-back"
                  onClick={() => setScatterFullscreen(false)}
                >
                  ← Wróć
                </button>
                <div>
                  <h2 style={{ margin: '0 0 3px', color: '#FFFFFF', fontSize: 19 }}>
                    Mapa okazji 3D Top 100 — Szansa vs Amplituda w górę (Pełny ekran)
                  </h2>
                  <p className="panel-sub">
                    Odkolizyjne rozmieszczenie kul i etykiet. Kliknij dowolną kulę 3D, aby otworzyć jej Profil Cenowy 3D.
                  </p>
                </div>
              </div>
              <div className="fullscreen-controls">
                <input
                  type="search"
                  className="text-input"
                  placeholder="Podświetl ticker (np. TAO, SOL, ETH)…"
                  value={scatterHighlight}
                  onChange={(e) => setScatterHighlight(e.target.value)}
                  style={{ width: 'min(220px, 100%)', minWidth: 0 }}
                />
                <div className="segmented" role="group" aria-label="Zakres mapy">
                  {[
                    ['all', 'Wszystkie Top 100'],
                    ['priority', 'Strefa priorytetowa'],
                    ['top20', 'Top 20']
                  ].map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      className={`seg-btn ${scatterFocusZone === key ? 'active' : ''}`}
                      onClick={() => setScatterFocusZone(key)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="segmented" role="group" aria-label="Powiększenie mapy">
                  {[1, 1.5, 2, 3].map((z) => (
                    <button
                      key={z}
                      type="button"
                      className={`seg-btn ${scatterZoom === z ? 'active' : ''}`}
                      onClick={() => setScatterZoom(z)}
                    >
                      {z}×
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setScatterFullscreen(false)}
                >
                  Zamknij pełny ekran ×
                </button>
              </div>
            </div>

            <div className="chart-wrap chart-fullscreen-wrap">
              <canvas ref={fullScatterRef} />
              <div ref={fullScatterTipRef} className="chart-tooltip hidden" />
            </div>
          </div>
        </div>
      )}

      {/* Powiadomienie toast na żywo */}
      {activeToast && (
        <div className="alert-toast" role="status">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <strong className="text-up">{activeToast.title}</strong>
            <button
              onClick={() => setActiveToast(null)}
              style={{ background: 'transparent', border: 0, color: '#94A3B8', cursor: 'pointer', fontSize: 16 }}
              aria-label="Zamknij"
            >
              ×
            </button>
          </div>
          <div style={{ fontSize: 12.5, color: '#E2E8F0' }}>{activeToast.msg}</div>
        </div>
      )}

      {/* Modal logowania przez e-mail (6-cyfrowy kod OTP + sesja HttpOnly AES-256-GCM) */}
      {loginModalOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && setLoginModalOpen(false)}
        >
          <div className="modal-card glass-slab">
            <div className="modal-head">
              <div>
                <h2>✉️ Logowanie przez e-mail i Alerty Dywergencji 14d</h2>
                <p className="panel-sub">
                  Bez hasła — 6-cyfrowy kod weryfikacyjny OTP i szyfrowana sesja <code>HttpOnly</code> (30 dni).
                </p>
              </div>
              <button className="icon-close" onClick={() => setLoginModalOpen(false)} aria-label="Zamknij">
                ×
              </button>
            </div>

            <div className="security-banner">
              <strong>Transport e-mail:</strong> {authSession.mailTransportLabel}
            </div>

            {loginStep === 'email' ? (
              <form className="connect-form" onSubmit={handleRequestLoginCode}>
                <label className="form-field">
                  <span>Twój adres e-mail</span>
                  <input
                    type="email"
                    required
                    value={loginEmailInput}
                    onChange={(e) => setLoginEmailInput(e.target.value)}
                    placeholder="np. inwestor@domena.pl"
                  />
                </label>

                <label className="form-field">
                  <span>Minimalne prawdopodobieństwo wzrostu (analiza 14 dni)</span>
                  <select
                    className="select-input"
                    value={loginMinProb}
                    onChange={(e) => setLoginMinProb(Number(e.target.value))}
                  >
                    <option value={55}>≥ 55% (szerszy radar dywergencji)</option>
                    <option value={60}>≥ 60% (zalecane — silne dywergencje 14d)</option>
                    <option value={65}>≥ 65% (tylko bardzo wyraźne układy)</option>
                    <option value={70}>≥ 70% (ekstremalnie selektywne)</option>
                  </select>
                </label>

                <label className="toggle-chip" style={{ alignSelf: 'flex-start' }}>
                  <input
                    type="checkbox"
                    checked={loginAlertsEnabled}
                    onChange={(e) => setLoginAlertsEnabled(e.target.checked)}
                  />
                  <span>Otrzymuj automatyczne maile o silnych dywergencjach i okazjach 14d</span>
                </label>

                {loginError && <div className="form-error">{loginError}</div>}

                <div className="modal-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setLoginModalOpen(false)}>
                    Anuluj
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={loginBusy}>
                    {loginBusy ? 'Wysyłanie kodu…' : 'Wyślij 6-cyfrowy kod logowania'}
                  </button>
                </div>
              </form>
            ) : (
              <form className="connect-form" onSubmit={handleVerifyLoginCode}>
                {loginMessage && (
                  <div className="security-banner" style={{ marginBottom: 4 }}>
                    {loginMessage}
                  </div>
                )}

                {loginDevCode && (
                  <div className="div-otp-preview-pill">
                    <span>
                      Kod podglądowy (tryb bez <code>RESEND_API_KEY</code>):{' '}
                      <strong className="mono" style={{ fontSize: 16, letterSpacing: 3, color: '#34D399' }}>
                        {loginDevCode}
                      </strong>
                    </span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setLoginCodeInput(loginDevCode)}
                    >
                      Wpisz kod ({loginDevCode})
                    </button>
                  </div>
                )}

                <label className="form-field">
                  <span>6-cyfrowy kod logowania dla {loginEmailInput}</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={loginCodeInput}
                    onChange={(e) => setLoginCodeInput(e.target.value.replace(/[^\d]/g, '').slice(0, 6))}
                    placeholder="000000"
                    className="mono"
                    style={{ fontSize: 20, letterSpacing: 6, textAlign: 'center' }}
                  />
                </label>

                {loginError && <div className="form-error">{loginError}</div>}

                <div className="modal-actions">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setLoginStep('email');
                      setLoginError('');
                    }}
                  >
                    ← Zmień e-mail
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={loginBusy || loginCodeInput.length < 6}>
                    {loginBusy ? 'Logowanie…' : 'Potwierdź kod i zaloguj'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Modal bezpiecznego podłączenia konta Read-Only API */}
      {modalExchange && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && setModalExchange(null)}
        >
          <div className="modal-card glass-slab">
            <div className="modal-head">
              <div>
                <h2>Połącz konto — {modalExchange.name}</h2>
                <p className="panel-sub">
                  {modalExchange.micaStatus} · Nadzór: {modalExchange.regulator}
                </p>
              </div>
              <button className="icon-close" onClick={() => setModalExchange(null)} aria-label="Zamknij">
                ×
              </button>
            </div>

            <div className="security-banner">
              <strong>Bezpieczeństwo konta (Next.js / Vercel):</strong> Używaj wyłącznie klucza{' '}
              <strong>Read-Only</strong>. Dane połączenia są szyfrowane (AES-256-GCM) w bezpiecznym ciasteczku{' '}
              <code>HttpOnly</code> po stronie serwera.
            </div>

            <p className="modal-hint">{modalExchange.readOnlyHint}</p>

            <form className="connect-form" onSubmit={handleConnectSubmit}>
              <label className="form-field">
                <span>{modalExchange.keyLabels.apiKey}</span>
                <input
                  type="text"
                  required
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  placeholder="Wklej klucz API (Read-Only)"
                />
              </label>

              <label className="form-field">
                <span>{modalExchange.keyLabels.apiSecret}</span>
                <textarea
                  rows={3}
                  required
                  value={apiSecretInput}
                  onChange={(e) => setApiSecretInput(e.target.value)}
                  placeholder="Wklej Secret Key (lub klucz prywatny PEM dla Coinbase)"
                />
              </label>

              {modalExchange.requiresPassphrase && (
                <label className="form-field">
                  <span>{modalExchange.keyLabels.passphrase}</span>
                  <input
                    type="password"
                    required
                    value={passphraseInput}
                    onChange={(e) => setPassphraseInput(e.target.value)}
                    placeholder="Passphrase klucza OKX"
                  />
                </label>
              )}

              {connectError && <div className="form-error">{connectError}</div>}

              <div className="modal-actions">
                <a
                  href={modalExchange.apiDocsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary"
                >
                  Instrukcja API giełdy
                </a>
                <button type="submit" className="btn btn-primary" disabled={connectBusy}>
                  {connectBusy ? 'Weryfikacja…' : 'Zweryfikuj i połącz konto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <footer className="disclaimer-footer">
        <div className="container">
          <p>
            <strong>Informacja o ryzyku:</strong> KryptoRadar PL (Next.js / Vercel) łączy dane rynkowe na żywo,
            historię 180 dni, wskaźniki RSI/MACD/ADX, backtest statystyczny oraz analizę wiadomości. Przedstawiane wskaźniki
            i prognozowane amplitudy mają charakter wyłącznie analityczno-informacyjny — nie stanowią porady inwestycyjnej.
          </p>
        </div>
      </footer>

      {/* Intuicyjny dolny pasek nawigacji mobilnej (<= 900px) */}
      <nav className="mobile-bottom-nav" aria-label="Nawigacja mobilna">
        {[
          ['radar', '📡', 'Radar'],
          ['detail', '📈', 'Profil'],
          ['dependencies', '🕸️', 'Sieć 3D'],
          ['alerts', '🔔', triggeredCount ? `Alerty (${triggeredCount})` : 'Alerty']
        ].map(([key, icon, label]) => (
          <button
            key={key}
            type="button"
            className={`mobile-nav-btn ${activeTab === key ? 'active' : ''}`}
            onClick={() => {
              setMobileDrawerOpen(false);
              navigateTab(key);
            }}
          >
            <span className="mnav-ico" aria-hidden="true">{icon}</span>
            <span className="mnav-lbl">{label}</span>
          </button>
        ))}
        <button
          type="button"
          className={`mobile-nav-btn ${mobileDrawerOpen || ['crypto321', 'ec', 'exchanges', 'top100'].includes(activeTab) ? 'active' : ''}`}
          onClick={() => setMobileDrawerOpen((v) => !v)}
        >
          <span className="mnav-ico" aria-hidden="true">☰</span>
          <span className="mnav-lbl">Więcej</span>
        </button>
      </nav>

      {/* Szuflada mobilna (Bottom-Sheet Drawer) dla pozostałych podstron i szybkich akcji */}
      {mobileDrawerOpen && (
        <div
          className="mobile-drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Menu KryptoRadar PL"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileDrawerOpen(false);
          }}
        >
          <div className="mobile-drawer-sheet">
            <div className="mobile-drawer-handle" />
            <div className="mobile-drawer-head">
              <strong>Menu KryptoRadar PL</strong>
              <button
                type="button"
                className="icon-close"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Zamknij menu"
              >
                ×
              </button>
            </div>
            <div className="mobile-drawer-grid">
              {[
                ...YOUTUBE_TAB_ORDER.map((k) => {
                  const c = YOUTUBE_TAB_CONFIG[k];
                  return [k, `${c.icon} ${c.shortLabel}`, c.focusTag];
                }),
                ['exchanges', '🏦 5 giełd MiCA', 'Legalne giełdy UE i portfel'],
                ['top100', '🏆 Ranking Top 100', 'Pełna tabela kryptowalut']
              ].map(([key, title, sub]) => (
                <button
                  key={key}
                  type="button"
                  className={`mobile-drawer-tile ${activeTab === key ? 'active' : ''}`}
                  onClick={() => {
                    setMobileDrawerOpen(false);
                    navigateTab(key);
                  }}
                >
                  <strong>{title}</strong>
                  <span>{sub}</span>
                </button>
              ))}
            </div>
            <div className="mobile-drawer-actions">
              <button
                type="button"
                className={`btn btn-sm ${lang === 'en' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={toggleLanguage}
              >
                {lang === 'pl' ? '🇬🇧 English (EN)' : '🇵🇱 Polski (PL)'}
              </button>
              <button
                type="button"
                className={`btn btn-sm ${theme === 'light' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={toggleTheme}
              >
                {theme === 'dark' ? '☀ Motyw Jasny' : '🌙 Motyw Ciemny'}
              </button>
              <button
                type="button"
                className={`btn btn-sm ${autoRefresh ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setAutoRefresh((v) => !v)}
              >
                {autoRefresh ? '● Live 60s (WŁ.)' : '○ Live 60s (WYŁ.)'}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  loadOverview(true);
                  setMobileDrawerOpen(false);
                }}
              >
                ↻ Odśwież
              </button>
              {authSession.authenticated && authSession.user ? (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setMobileDrawerOpen(false);
                    navigateTab('alerts');
                  }}
                >
                  👤 {authSession.user.email}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setMobileDrawerOpen(false);
                    openEmailLoginModal();
                  }}
                >
                  ✉️ Zaloguj (E-mail)
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
