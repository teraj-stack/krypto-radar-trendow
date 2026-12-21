/**
 * Globalny silnik tłumaczenia PL <-> EN dla całej aplikacji KryptoRadar PL (wszystkie 8 podstron,
 * widżet dźwięków kliknięć, panele makro, wykres Zależności 3D, modale i etykiety dynamiczne).
 *
 * Działanie:
 * - Oryginalny polski tekst każdego węzła tekstowego i atrybutu (placeholder/title/aria-label)
 *   jest zapamiętywany w WeakMap (0 wycieków pamięci).
 * - W trybie 'pl' silnik przywraca dokładnie oryginalne polskie napisy i pozostaje w stanie 0% narzutu.
 * - W trybie 'en' tłumaczy natychmiast cały widoczny interfejs + nowe węzły DOM przez debounced MutationObserver.
 */

const EXACT_PL_TO_EN = {
  // Menu główne i nawigacja
  '← Wróć': '← Back',
  'Wróć': 'Back',
  'Radar 3D': 'Radar 3D',
  'Radar okazji 3D': '3D Opportunity Radar',
  'Profil 3D': 'Chart 3D',
  'Profil cenowy 3D': '3D Price Profile',
  'Zależności 3D': '3D Dependencies',
  'Alerty AI': 'AI Alerts',
  'Backtest i Alerty': 'Backtest & Alerts',
  'Więcej ▾': 'More ▾',
  'Więcej': 'More',
  '☰ Menu': '☰ Menu',
  'Menu KryptoRadar PL': 'KryptoRadar Menu',
  '🎬 321 Crypto (20)': '🎬 321 Crypto (20)',
  '🎬 321 Crypto': '🎬 321 Crypto',
  '📚 EC Encyklopedia': '📚 EC Encyclopedia',
  'EC (Encyklopedia)': 'EC (Encyclopedia)',
  '🏦 5 giełd MiCA': '🏦 5 MiCA Exchanges',
  '5 legalnych giełd': '5 Legal Exchanges',
  '🏆 Ranking Top 100': '🏆 Top 100 Ranking',
  'Ranking Top 100': 'Top 100 Ranking',
  '20 ostatnich filmów': '20 latest videos',
  '20 filmów edukacyjnych': '20 educational videos',
  'Legalne giełdy UE i portfel': 'EU licensed exchanges & portfolio',
  'Pełna tabela kryptowalut': 'Full cryptocurrency table',
  '✉️ Zaloguj': '✉️ Sign In',
  '✉️ Zaloguj (E-mail)': '✉️ Sign In (Email)',
  'Wyloguj': 'Sign Out',
  '● Live 60s': '● Live 60s',
  '○ Pauza': '○ Paused',
  '● Live 60s (WŁ.)': '● Live 60s (ON)',
  '○ Live 60s (WYŁ.)': '○ Live 60s (OFF)',
  '↻ Odśwież': '↻ Refresh',
  'Odśwież dane': 'Refresh data',
  'Radar': 'Radar',
  'Profil': 'Chart',
  'Sieć 3D': '3D Net',
  'Alerty': 'Alerts',
  'Ładowanie danych na żywo…': 'Loading live market data…',

  // Motyw & Język
  '☀ Jasny': '☀ Light',
  '🌙 Ciemny': '🌙 Dark',

  // Pasek pulsu rynku
  'Projekty z silnym potencjałem w górę': 'Projects with strong upward potential',
  'ze 100 największych projektów': 'out of top 100 projects',
  'Lider prognozowanej amplitudy': 'Top projected upside leader',
  'Sentyment prasy i kanałów RSS': 'Press & RSS news sentiment',
  'Dostępne na 5 giełdach MiCA': 'Tradable on 5 MiCA exchanges',
  'Trafność modelu AI (7d)': 'AI Model Accuracy (7d)',
  'Aktywne połączenie giełdowe': 'Active exchange connection',
  'Tryb podglądu (brak kluczy)': 'Preview mode (no API keys)',

  // Globalny AI Zbiorczy & Radar 3D
  'Globalny AI Zbiorczy — Synteza całej aplikacji': 'Global Collective AI — Full App Synthesis',
  '↻ Przelicz AI Zbiorczy': '↻ Recompute Collective AI',
  'Mapa okazji 3D Top 100 — Szansa vs Amplituda w górę': 'Top 100 3D Opportunity Map — Probability vs Upside',
  '⛶ Pełny ekran': '⛶ Fullscreen',
  '⛶ Pełny ekran 3D': '⛶ 3D Fullscreen',
  '✕ Zamknij': '✕ Close',
  '✕ Zamknij (Esc)': '✕ Close (Esc)',
  'Top 8 kandydatów z największym potencjałem ruchu w górę': 'Top 8 Candidates with Highest Upward Amplitude Potential',
  'Projekty z największą kapitalizacją (z oznaczeniem Top 8)': 'Largest Market Cap Projects (Top 8 Highlighted)',
  'Szybki podgląd wybranego projektu + wskaźniki': 'Quick Selected Project Preview + Indicators',
  'Otwórz pełny Profil cenowy 3D →': 'Open Full 3D Price Profile →',
  'Tylko 5 giełd MiCA': 'Only 5 MiCA exchanges',
  'Ukryj stablecoiny': 'Hide stablecoins',
  'Wszystkie giełdy': 'All exchanges',
  'Wiadomości rynkowe i pierścień sentymentu 3D': 'Market News & 3D Sentiment Ring',
  'Kontekst makro 321 Crypto: S&P 500 vs BTC, DXY, Ropa i Fear & Greed': '321 Crypto Macro Context: S&P 500 vs BTC, DXY, Oil & Fear & Greed',
  'Uruchom cykl AI i douczanie': 'Run AI & Learning Cycle',
  'Zapisz ustawienia AI': 'Save AI Settings',
  'Wyślij raport e-mail teraz': 'Send Email Report Now',
  'Skuteczność prognoz AI 14d → 5d i Anomalie': '14d → 5d AI Forecast Accuracy & Anomalies',
  'Pozytywne': 'Positive',
  'Neutralne': 'Neutral',
  'Ostrzeżenia': 'Warnings',

  // Profil cenowy 3D i wskaźniki
  'Dzienny 30d': 'Daily 30d',
  'Dzienny 90d': 'Daily 90d',
  'Dzienny 180d': 'Daily 180d',
  '4-godzinny (4H)': '4-Hour (4H)',
  'Godzinowy (1h)': 'Hourly (1h)',
  '15-minutowy (15m)': '15-Minute (15m)',
  'Liniowy 3D': '3D Line',
  'Słupkowy 3D': '3D Candles',
  'Czysty + Fibonacci': 'Clean + Fibonacci',
  'Tylko Cena i Dywergencje': 'Price & Divergences Only',
  'Pełny 321 Crypto': 'Full 321 Crypto',
  'Kompaktowe (220px)': 'Compact (220px)',
  'Rozciągnięte (280px)': 'Stretched (280px)',
  'Maksymalne (360px)': 'Maximum (360px)',
  '⇕ Rozciągnij': '⇕ Expand',
  'Zwiń': 'Collapse',
  '↖ Kursor': '↖ Cursor',
  '╱ Linia trendu': '╱ Trendline',
  '▭ Strefa popytu': '▭ Demand Zone',
  '▭ Strefa podaży': '▭ Supply Zone',
  '〰 Fale 1–5': '〰 Waves 1–5',
  '│ Linia (FED)': '│ Event Line (FED)',
  '⇄ Pomiar %': '⇄ Measure %',
  'Cofnij': 'Undo',
  'Wyczyść': 'Clear',
  'Wyczyść rysunki': 'Clear drawings',
  '+ Alert wybicia': '+ Breakout Alert',
  '1. RSI (14)': '1. RSI (14)',
  '2. MACD (12 / 26 / 9)': '2. MACD (12 / 26 / 9)',
  '3. Trend kroczący (EMA 9 / EMA 21 / EMA 50)': '3. Moving Trend (EMA 9 / EMA 21 / EMA 50)',
  '4. Oscylator Cykli (Cycle Wave — strefy 20 / 50 / 80, jak w 321 Crypto 2:28)': '4. Cycle Oscillator (Cycle Wave — 20 / 50 / 80 zones)',

  // Podstrona Zależności 3D
  'Przestrzenna Sieć Zależności 3D — Wsobne Parametry, Pętle i Mapa Cech AI': '3D Spatial Dependency Network — Intra-Cluster Parameters, Loops & AI Feature Map',
  '⚡ Zastosuj separację cech w AI': '⚡ Apply Feature Separation to AI',
  'Zapisywanie do AI…': 'Saving to AI…',
  '↻ Przelicz sieć 3D': '↻ Recalculate 3D Network',
  'Przeliczanie…': 'Calculating…',
  'Precyzja po separacji cech AI': 'AI Feature-Separated Precision',
  'Najlepszy podzbiór wsobny (1 klaster)': 'Best Intra-Cluster Subset (1 Cluster)',
  'Węzły główne AI i kotwice niezależne': 'AI Core Hubs & Independent Anchors',
  'Wykryte pętle 3D i linki międzyklastrowe': 'Detected 3D Loops & Inter-Cluster Links',
  'Zakres (Wsobny vs Pełny zbiór):': 'Scope (Intra-Cluster vs Full Dataset):',
  'Horyzont wpływu:': 'Horizon Impact:',
  'Wszystkie horyzonty': 'All Horizons',
  'Krótki (1–3d)': 'Short (1–3d)',
  'Średni (5–14d)': 'Medium (5–14d)',
  'Długi (14–180d)': 'Long (14–180d)',
  '✓ Pętle 3D': '✓ 3D Loops',
  'Pętle 3D': '3D Loops',
  '✓ Mosty między pętlami': '✓ Inter-Loop Bridges',
  'Mosty między pętlami': 'Inter-Loop Bridges',
  '✓ Kotwice niezależne ◆': '✓ Independent Anchors ◆',
  'Kotwice niezależne': 'Independent Anchors',
  '✓ Etykiety 3D': '✓ 3D Labels',
  'Etykiety 3D': '3D Labels',
  '✓ Izoluj węzeł': '✓ Isolate Node',
  'Izoluj węzeł': 'Isolate Node',
  '● Auto-obrót 3D': '● 3D Auto-Orbit',
  '○ Auto-obrót 3D': '○ 3D Auto-Orbit',
  '🌿 Eko GPU: WŁ.': '🌿 Eco GPU: ON',
  '🌿 Eko GPU: WYŁ.': '🌿 Eco GPU: OFF',
  '✕ Pokaż całą sieć': '✕ Show Full Network',
  'Przestrzenny wykres zależności 3D — 5 klastrów (z S&P 500, Złotem, BTC i Dolarem)': '3D Spatial Dependency Chart — 5 Clusters (incl. S&P 500, Gold, BTC & USD)',
  'Cena Złota': 'Gold Price',
  'Cena Bitcoina': 'Bitcoin Price',
  'Kurs Dolara': 'US Dollar Index',
  'Indeks DXY': 'DXY Index',
  'Precyzja wzrostu': 'Upside Precision',
  'Trafność ruchu': 'Directional Hit Rate',
  'Niezależność AI': 'AI Independence',
  'Dystans w zbiorze': 'Dataset Distance',
  'Wskazówka rozdzielania cech dla modelu AI:': 'AI Model Feature Separation Guidance:',
  'Najsilniejsze i najbliższe linki w zbiorze danych:': 'Strongest & Closest Dataset Links:',
  'Pętle wzmacniające (Triady 3D)': 'Reinforcing Loops (3D Triads)',
  'Długodystansowe mosty między pętlami': 'Long-Distance Inter-Loop Bridges',
  'Zależności wsobne (podzbiór 2–3 sub-parametrów w 1 klastrze) vs Pełny zbiór danych': 'Intra-Cluster Subsets (2–3 Sub-Params in 1 Cluster) vs Full Dataset',
  'Otwórz w 3D (widok wsobny klastra) →': 'Open in 3D (Intra-Cluster View) →',
  'Adaptacja na większy zbiór danych — Separacja cech dla modelu AI': 'Full Dataset Adaptation — AI Feature Separation',
  'Mapa horyzontów czasowych i niezależności danych (Dla użytkownika i nauki AI)': 'Time-Horizon Impact & Data Independence Map (User & AI Training)',
  'Krótki okres (1–3 dni)': 'Short Horizon (1–3 days)',
  'Średni okres (5–14 dni)': 'Medium Horizon (5–14 days)',
  'Długi okres (14–180 dni)': 'Long Horizon (14–180 days)',
  '◆ Niezależne (Rozdzielić w AI)': '◆ Independent (Separate for AI)',
  'Najsilniejsze i najczęstsze linki zależności wpływające na wynik wzrostowy': 'Strongest & Most Frequent Dependency Links Driving Upward Predictions',
  'Parametr A ↔ Parametr B': 'Parameter A ↔ Parameter B',
  'Typ linku': 'Link Type',
  'Korelacja (r)': 'Correlation (r)',
  'Częstość w liderach': 'Leader Frequency',
  'Precyzja pary': 'Pair Precision',
  'Siła wpływu': 'Influence Score',
  'Wsobny (1 klaster)': 'Intra-Cluster',
  'Międzyklastrowy': 'Inter-Cluster',
  'Węzeł główny (Hub AI)': 'Core Hub (AI Hub)',
  'Kotwica niezależna (Rozdzielić w AI)': 'Independent Anchor (Separate in AI)',
  'Rdzeń pętli wzmacniającej': 'Reinforcing Loop Core',
  'Wysoka redundancja (Skonsolidować)': 'High Redundancy (Consolidate)',
  'Parametr pomocniczy': 'Supporting Parameter',
  'Hub AI': 'AI Hub',
  '◆ Kotwica niezależna': '◆ Independent Anchor',
  'Białe wiązki = silny wpływ': 'White filaments = strong link',
  'Pętla 3D': '3D Loop',
  'Most między pętlami': 'Inter-Loop Bridge',
  'Przeciągnij, aby obracać 3D · 0% GPU poza ekranem': 'Drag to rotate 3D · 0% GPU off-screen',

  // Alerty, Giełdy, Ranking Top 100, Modale & Widżet dźwięków
  'Dodaj alert': 'Add Alert',
  'Testuj alert wybicia': 'Test Breakout Alert',
  'Połącz konto (API)': 'Connect Account (API)',
  'Połącz demo': 'Try Demo Mode',
  'Rozłącz': 'Disconnect',
  'Instrukcja API giełdy': 'Exchange API Guide',
  'Zweryfikuj i połącz konto': 'Verify & Connect Account',
  'Projekt': 'Project',
  'Cena': 'Price',
  'Kapitalizacja': 'Market Cap',
  'Wolumen 24h': '24h Volume',
  'Prognoza ruchu w górę': 'Projected Upside',
  'Szansa': 'Chance',
  'Giełdy MiCA': 'MiCA Exchanges',
  'Akcja': 'Action',
  'Analiza 3D →': '3D Chart →',
  'Kopiuj link': 'Copy Link',
  'DŹWIĘK KLIKNIĘĆ + FIZYKA 3D CNC': 'CLICK SOUNDS + 3D CNC PHYSICS',
  'Profil dźwięku kliknięć (9):': 'Click sound profile (9):',
  'Tłumienie przycisków CNC (3):': 'CNC button damping (3):',
  '✓ Krawędź 3D: Wł.': '✓ 3D Rim: On',
  'Krawędź 3D: Wył.': '3D Rim: Off',
  'Satynowy Mikro-Tik (4 ms)': 'Satin Micro-Tick (4 ms)',
  'Podwójny Impuls Szklany': 'Dual Glass Pulse',
  'Plastik ABS (Myszka)': 'ABS Click (Mouse)',
  'Mysz Aluminium & Szkło': 'Aluminum & Glass Mouse',
  'Szafir Zegarmistrzowski': 'Watchmaker Sapphire',
  'Kwarcowy Detent / Szkło': 'Quartz Detent / Glass',
  'Karbon / Metal CNC': 'Carbon / CNC Metal',
  'Zamsz (Ciepły & Cichy)': 'Suede (Warm & Soft)',
  'Wyciszony': 'Muted',
  'Suche Odbicie (0%)': 'Crisp Rebound (0%)',
  'Zrównoważone Szkło': 'Balanced Glass',
  'Gęsty Opór CNC': 'Dense CNC Resistance',
  'Informacja o ryzyku:': 'Risk Disclaimer:',

  // Fragmenty wielowęzłowe JSX i nazwy klastrów/parametrów z API
  'KryptoRadar PL': 'KryptoRadar',
  'Next.js 3D · RSI/MACD/EMA · Backtest 180d · 5 giełd MiCA': 'Next.js 3D · RSI/MACD/EMA · 180d Backtest · 5 MiCA Exchanges',
  'Pełny zbiór (': 'Full Dataset (',
  'klastrów ·': 'clusters ·',
  'cech)': 'features)',
  'Wsobny:': 'Intra:',
  'Makro (S&P·Złoto·BTC·USD)': 'Macro (S&P·Gold·BTC·USD)',
  'Momentum 1–3d': 'Momentum 1–3d',
  'Trend & EMA 21': 'Trend & EMA 21',
  'News & Wolumen': 'News & Volume',
  'Cykl & Długi horyzont': 'Cycle & Long Horizon',
  'Krótki okres (1–3d)': 'Short term (1–3d)',
  'Średni okres (5–14d)': 'Medium term (5–14d)',
  'Długi okres (14–180d)': 'Long term (14–180d)',
  'Trend tygodniowy (7d)': 'Weekly Trend (7d)',
  'Siedmiodniowy bilans ruchu ceny oddzielający szum dobowy od fali kierunkowej.': '7-day directional return separating daily noise from sustained wave trend.',
  'Relatywna siła ALT / BTC': 'ALT / BTC Relative Strength',
  'Historyczna amplituda fal': 'Historical Wave Amplitude',
  'Amplituda dobowa H/L': 'Daily Range H/L',
  'Przebicie EMA 21': 'EMA 21 Breakout',
  'Struktura EMA 50': 'EMA 50 Structure',
  'Sentyment RSS / News': 'RSS / News Sentiment',
  'Gęstość wzmianek medialnych': 'Media Mention Density',
  'Obrót / Kapitalizacja (24h)': 'Volume / Market Cap (24h)',
  'Akumulacja wolumenu': 'Volume Accumulation',
  'Pokrycie 5 giełd MiCA': '5 MiCA Exchanges Coverage',
  'Bliskość wsparcia': 'Support Proximity',
  'Przestrzeń od ATH': 'Distance from ATH',
  'Asymetria wzrostowa (Skew)': 'Upward Skew Ratio',
  'Anomalia opóźniona (3–7d)': 'Delayed Anomaly (3–7d)',
  'Niska baza wejściowa (14d)': '14d Low Base Entry',
  'Kompresja Bollingera': 'Bollinger Squeeze',
  'Siła trendu ADX (14)': 'ADX Trend Strength (14)',
  'Przewaga +DI / −DI': 'Bull Pressure (+DI − −DI)',
  'Dystans do EMA 9': 'Distance to EMA 9',
  'Impuls 1h': '1h Impulse',
  'Zmiana 24h': '24h Change',
  'Cena Złota (XAU / GC=F)': 'Gold Price (XAU / GC=F)',
  'Cena Bitcoina (BTC)': 'Bitcoin Price (BTC)',
  'Kurs Dolara (Indeks DXY)': 'US Dollar Index (DXY)',
  'Huby ·': 'Hubs ·',
  'Niezal.': 'Indep.',
  'pętli ·': 'loops ·',
  'wiązek': 'links',
  'pkt': 'pts'
};

const REGEX_PL_TO_EN = [
  [/^Dane na żywo\s*·\s*(.+)$/i, 'Live data · $1'],
  [/^Pełny zbiór \((\d+) klastrów · (\d+) cech\)$/i, 'Full Dataset ($1 clusters · $2 features)'],
  [/^Wsobny:\s*(.+)$/i, 'Intra: $1'],
  [/^Zależności wsobne 3D — (.+)$/i, '3D Intra-Cluster Dependencies — $1'],
  [/^Przeanalizowano (\d+) \((\d+) na 5 giełdach MiCA\)$/i, 'Analyzed $1 ($2 on 5 MiCA exchanges)'],
  [/^(\d+) projektów$/i, '$1 projects'],
  [/^(\d+) Huby · (\d+) Niezal\.$/i, '$1 Hubs · $2 Indep.'],
  [/^(\d+) pętli · (\d+) wiązek$/i, '$1 loops · $2 links'],
  [/^Próba na żywo: (\d+) projektów · Epoka AI #(\d+)$/i, 'Live sample: $1 projects · AI Epoch #$2'],
  [/^Wsobne: (\d+) linków · Redundantne do cięcia: (\d+)$/i, 'Intra-cluster: $1 links · Redundant to prune: $2'],
  [/^Alerty AI \((\d+)\)$/i, 'AI Alerts ($1)'],
  [/^Alerty \((\d+)\)$/i, 'Alerts ($1)'],
  [/^Par wejściowych:\s*/i, 'Input pairs: '],
  [/^Wyciszono szum:\s*/i, 'Noise silenced: '],
  [/^Animowany szkielet najsilniejszych wiązek:\s*/i, 'Animated core backbone links: '],
  [/^Mosty między pętlami:\s*/i, 'Inter-loop bridges: '],
  [/^Most:\s*(.+)$/i, 'Bridge: $1'],
  [/^dystans 3D:\s*(.+)$/i, '3D dist: $1'],
  [/^propagacja:\s*Długa → Szybka/i, 'propagation: Long → Fast'],
  [/^propagacja:\s*Szybka → Długa/i, 'propagation: Fast → Long'],
  [/^propagacja:\s*Równoległa/i, 'propagation: Parallel'],
  [/^stabilność:\s*(.+)$/i, 'stability: $1'],
  [/^wpływ\s+(\S+)$/i, 'impact $1'],
  [/^częstość\s+(\S+)$/i, 'freq $1'],
  [/^dystans\s+(\S+)$/i, 'dist $1'],
  [/^prec\. pary\s+(\S+)$/i, 'pair prec. $1'],
  [/^(\S+)% prec\.$/i, '$1% prec.'],
  [/^śr\. \|r\|\s+(\S+)$/i, 'avg |r| $1'],
  [/^synergia\s+(.+)$/i, 'synergy $1'],
  [/^ampl\.\s+(.+)$/i, 'amp. $1'],
  [/^Min\. siła wiązki:\s*/i, 'Min link strength: '],
  [/^Precyzja podzbioru \((\d+) cech\)$/i, 'Subset precision ($1 features)'],
  [/^Cały klaster \((\d+) cech\)$/i, 'Full cluster ($1 features)'],
  [/^Trafność \/ Śr\. amplituda$/i, 'Hit rate / Avg amplitude'],
  [/^Zysk z selekcji wsobnej$/i, 'Intra-selection gain'],
  [/^Naiwne wszystkie (\d+) cechy$/i, 'Naive all $1 features'],
  [/^AI-Separowany zbiór \((\d+) cech\)$/i, 'AI-Separated set ($1 features)'],
  [/^Optymalny podzbiór wsobny \((\d+) z (\d+)\):/i, 'Optimal intra-subset ($1 of $2):'],
  [/^Najdalsze \(najbardziej niezależne\) parametry od (.+):$/i, 'Farthest (most independent) parameters from $1:'],
  [/^Wpływ na horyzont analizy \(dominujący:/i, 'Horizon impact (dominant:'],
  [/^Pętla wsobna \(1 klaster\)$/i, 'Intra-cluster loop (1 cluster)'],
  [/^Pętla międzyklastrowa$/i, 'Inter-cluster loop'],
  [/^Kluczowy nośnik sygnału wzrostowego — utrzymywać jako główną cechę bazową w modelu predykcyjnym AI\.$/i, 'Core upward-trend signal carrier — keep as primary base feature in the AI predictive model.'],
  [/^Bardzo niska korelacja z pozostałymi klastrami — model AI powinien traktować ten parametr jako odrębny, niezależny wymiar decyzyjny\.$/i, 'Very low cross-cluster correlation — the AI model should isolate this feature as an independent decision channel.'],
  [/^Wzmacnia precyzję w zamkniętej triadzie z sąsiednimi parametrami — najlepiej odczytywać go łącznie jako wzorzec pętli\.$/i, 'Boosts precision inside a closed triad with neighboring features — best read jointly as a loop pattern.'],
  [/^Umiarkowany wpływ kontekstowy — przydatny jako filtr potwierdzający w szerszym horyzoncie\.$/i, 'Moderate contextual impact — useful as a confirmation filter across wider horizons.'],
  [/^Silnie powiązany \(\|r\|=([^)]+)\) z silniejszym parametrem ([^—]+)—.+$/i, 'Highly correlated (|r|=$1) with stronger feature $2— AI can consolidate or down-weight it to cut noise.'],
  [/^Realna geometria korelacji.+$/i, 'Live correlation geometry, dataset distance (1 − |r|), and upward-trend predictive power. Separates short (1–3d) vs long (14–180d) horizons and isolates independent anchors for AI training.'],
  [/^Im gęstsze i jaśniejsze białe włókna.+$/i, 'Denser, brighter white filaments indicate stronger and more frequent influence on upward trends. 3D spacing encodes dataset distance (1 − |r|).'],
  [/^Kliknij pętlę, aby podświetlić.+$/i, 'Click a loop to illuminate its closed 3D circuit directly on the sculpture.'],
  [/^Pokazuje, jak odległe pętle 3D komunikują się.+$/i, 'Shows how distant 3D loops communicate across clusters. Click a bridge to highlight both loops and their golden filament.'],
  [/^Sprawdza mierzalnie, jaką precyzję.+$/i, 'Quantifies the precision and hit-rate gained from focusing on fewer sub-parameters inside one cluster vs combining orthogonal features across the entire dataset.'],
  [/^Które dane sterują krótkim okresem.+$/i, 'Which measurable signals drive short (1–3d), medium (5–14d), and long (14–180d) horizons — and which parameters stay most independent for AI separation.'],
  [/^Kliknij wiersz, aby natychmiast podświetlić.+$/i, 'Click any row to highlight that node and its connections directly on the 3D sculpture.'],
  [/^KryptoRadar PL \(Next\.js \/ Vercel\) łączy dane rynkowe na żywo.+$/i, 'KryptoRadar (Next.js / Vercel) combines live market data, 180-day history, RSI/MACD/ADX indicators, statistical backtesting, and news sentiment. All metrics and projected amplitudes are for informational and analytical purposes only — not investment advice.'],
  [/^cech ortogonalnych vs (\S+)% dla wszystkich (\d+) \(/i, 'orthogonal features vs $1% for all $2 ('],
  [/^Próba na żywo:\s*$/i, 'Live sample: '],
  [/^projektów · Epoka AI #$/i, 'projects · AI Epoch #'],
  [/^Wsobne:\s*$/i, 'Intra: '],
  [/^linków · Redundantne do cięcia:\s*$/i, 'links · Redundant to prune: '],
  [/^Cykl & Długi horyzont:/i, 'Cycle & Long Horizon:'],
  [/^Trend & EMA 21:/i, 'Trend & EMA 21:'],
  [/^News & Wolumen:/i, 'News & Volume:'],
  [/^Makro \(S&P·Złoto·BTC·USD\):/i, 'Macro (S&P·Gold·BTC·USD):']
];

const originalTextMap = new WeakMap();
const originalAttrMap = new WeakMap();

export function translatePlToEn(raw) {
  if (!raw || typeof raw !== 'string') return raw;
  const trimmed = raw.trim();
  if (!trimmed) return raw;
  if (EXACT_PL_TO_EN[trimmed]) {
    return raw.replace(trimmed, EXACT_PL_TO_EN[trimmed]);
  }
  for (const [rx, rep] of REGEX_PL_TO_EN) {
    if (rx.test(trimmed)) {
      return raw.replace(trimmed, trimmed.replace(rx, rep));
    }
  }
  return raw;
}

function processSubtree(root, lang) {
  if (!root || typeof document === 'undefined') return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent) return NodeFilter.FILTER_REJECT;
      const tag = parent.tagName;
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEXTAREA') {
        return NodeFilter.FILTER_REJECT;
      }
      if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });

  let n = walker.nextNode();
  while (n) {
    if (lang === 'en') {
      if (!originalTextMap.has(n)) {
        originalTextMap.set(n, n.nodeValue);
      }
      const orig = originalTextMap.get(n);
      const translated = translatePlToEn(orig);
      if (translated !== n.nodeValue) {
        n.nodeValue = translated;
      }
    } else if (originalTextMap.has(n)) {
      const orig = originalTextMap.get(n);
      if (orig !== n.nodeValue) {
        n.nodeValue = orig;
      }
    }
    n = walker.nextNode();
  }

  // Placeholdery i tytuły
  if (root.querySelectorAll) {
    const els = root.querySelectorAll('[placeholder], [title]');
    els.forEach((el) => {
      if (lang === 'en') {
        let saved = originalAttrMap.get(el);
        if (!saved) {
          saved = {
            placeholder: el.getAttribute('placeholder'),
            title: el.getAttribute('title')
          };
          originalAttrMap.set(el, saved);
        }
        if (saved.placeholder) {
          const t = translatePlToEn(saved.placeholder);
          if (t !== el.getAttribute('placeholder')) el.setAttribute('placeholder', t);
        }
        if (saved.title) {
          const t = translatePlToEn(saved.title);
          if (t !== el.getAttribute('title')) el.setAttribute('title', t);
        }
      } else {
        const saved = originalAttrMap.get(el);
        if (saved) {
          if (saved.placeholder != null && el.getAttribute('placeholder') !== saved.placeholder) {
            el.setAttribute('placeholder', saved.placeholder);
          }
          if (saved.title != null && el.getAttribute('title') !== saved.title) {
            el.setAttribute('title', saved.title);
          }
        }
      }
    });
  }
}

let activeObserver = null;
let pendingRaf = 0;

export function applyGlobalLanguageDom(lang) {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang === 'en' ? 'en' : 'pl';
  document.documentElement.setAttribute('data-kr-lang', lang === 'en' ? 'en' : 'pl');

  if (activeObserver) {
    activeObserver.disconnect();
    activeObserver = null;
  }

  processSubtree(document.body, lang);

  if (lang === 'en' && typeof MutationObserver !== 'undefined') {
    activeObserver = new MutationObserver(() => {
      if (pendingRaf) return;
      pendingRaf = requestAnimationFrame(() => {
        pendingRaf = 0;
        if (activeObserver) activeObserver.disconnect();
        processSubtree(document.body, 'en');
        if (activeObserver && document.documentElement.getAttribute('data-kr-lang') === 'en') {
          activeObserver.observe(document.body, { childList: true, subtree: true });
        }
      });
    });
    activeObserver.observe(document.body, { childList: true, subtree: true });
  }
}
