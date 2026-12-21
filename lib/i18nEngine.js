/**
 * Kompletny dwuwarstwowy globalny silnik tłumaczenia PL <-> EN dla całej aplikacji KryptoRadar:
 *
 * Warstwa 1 (0 ms synchronicznie): obszerny słownik wszystkich nagłówków, opisów, podtytułów,
 * przycisków, zakładek, tabel, wskaźników, etykiet i szablonów regex na wszystkich 8 podstronach.
 *
 * Warstwa 2 (automatyczny batch /api/translate + cache w pamięci i sessionStorage): tłumaczy
 * wszystkie pozostałe dynamiczne akapity, briefingi AI, opisy projektów, recenzje 20 filmów 321 Crypto / EC,
 * komunikaty backtestu i wskazówki techniczne, tak aby w trybie EN NIE POZOSTAŁ żaden polski opis!
 *
 * Kliknięcie "PL" przywraca w < 2 ms 100% oryginalnego tekstu z WeakMap (zero narzutu w trybie PL).
 */

const EXACT_PL_TO_EN = {
  // Menu główne, nawigacja i akcje
  '← Wróć': '← Back',
  'Wróć': 'Back',
  '← Wróć do poprzedniego widoku': '← Back to previous view',
  'KryptoRadar PL': 'KryptoRadar',
  'Next.js 3D · RSI/MACD/EMA · Backtest 180d · 5 giełd MiCA': 'Next.js 3D · RSI/MACD/EMA · 180d Backtest · 5 MiCA Exchanges',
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
  '☀ Jasny': '☀ Light',
  '🌙 Ciemny': '🌙 Dark',
  '☀ Motyw Jasny': '☀ Light Theme',
  '🌙 Motyw Ciemny': '🌙 Dark Theme',

  // Pasek pulsu rynku i Radar 3D
  'Projekty z silnym potencjałem w górę': 'Projects with strong upward potential',
  'ze 100 największych projektów': 'out of top 100 projects',
  'Lider prognozowanej amplitudy': 'Top projected upside leader',
  'Sentyment wiadomości i momentum': 'News sentiment & momentum',
  'Sentyment prasy i kanałów RSS': 'Press & RSS news sentiment',
  'Legalne giełdy MiCA / Alerty': 'Licensed MiCA Exchanges / Alerts',
  'Dostępne na 5 giełdach MiCA': 'Tradable on 5 MiCA exchanges',
  'Trafność modelu AI (7d)': 'AI Model Accuracy (7d)',
  'Aktywne połączenie giełdowe': 'Active exchange connection',
  'Tryb podglądu (brak kluczy)': 'Preview mode (no API keys)',
  'AI Zbiorczy KryptoRadar — synteza całej aplikacji (Top 100 MiCA + Makro + 321 Crypto + EC)': 'KryptoRadar Collective AI — Full App Synthesis (Top 100 MiCA + Macro + 321 Crypto + EC)',
  'Globalny AI Zbiorczy — Synteza całej aplikacji': 'Global Collective AI — Full App Synthesis',
  '↻ Przelicz AI Zbiorczy': '↻ Recompute Collective AI',
  'Wspólne wątki 321 Crypto + EC:': 'Common 321 Crypto + EC themes:',
  'Trafność prognoz aplikacji (trend tygodniowy 7 dni) i Autonomiczny Model AI': 'App Forecast Accuracy (7-Day Trend) & Autonomous AI Model',
  'Widełki korekty: 5–7 dni · Wsparcie: 4H': 'Correction band: 5–7 days · Support: 4H',
  'E-mail zalogowanego użytkownika': 'Signed-in user email',
  'Wyślij raport e-mail teraz': 'Send Email Report Now',
  'Uruchom cykl AI i douczanie': 'Run AI & Learning Cycle',
  'Zapisz ustawienia AI': 'Save AI Settings',
  'Mechanizm uczenia 14d → 5d: wpływ czynników, kształty przebicia EMA 21, anomalie (3–7d) i wsparcie 4H': '14d → 5d Learning Engine: Factor Attribution, EMA 21 Breakout Shapes, Anomalies (3–7d) & 4H Support',
  '⚡ Anomalie opóźnionego wybicia (cel główny)': '⚡ Delayed Breakout Anomalies (Primary Target)',
  'Pozytywne RSI i MACD od 3–7 dni bez wybicia ceny (potencjał wybicia z opóźnieniem 5–7 dni):': 'Positive RSI & MACD for 3–7 days without price breakout yet (5–7d delayed breakout potential):',
  'Brak dziś stłumionych anomalii z pełnym 3–7d potwierdzeniem RSI/MACD — model skanuje dalej.': 'No suppressed anomalies with full 3–7d RSI/MACD confirmation today — scanner continues monitoring.',
  'Średnie 4H': '4H Moving Averages',
  'Wybicie + niewielka korekta z potwierdzonym wsparciem na 4-godzinnych średnich kroczących:': 'Breakout + shallow pullback holding support on 4-hour moving averages:',
  'Obecnie brak świeżych retestów nad wsparciem 4H — sprawdzaj po zakończeniu korekty.': 'No fresh retests above 4H support right now — monitor as pullbacks complete.',
  '⏳ Widełki korekty (5–7 dni wzrostu)': '⏳ Correction Band (5–7 Up Days)',
  'Ochrona przed górką': 'Top-Chasing Protection',
  'Wstrzymane po rajdzie 5–7d — oczekiwana korekta; powrót dopiero po potwierdzeniu odbicia na EMA 21 / 4H:': 'Paused after 5–7d rally — pullback expected; re-entry only after EMA 21 / 4H bounce confirmation:',
  'Brak skrajnie rozciągniętych projektów w kohorcie 14d (szeroki rynek po korekcie).': 'No severely overextended projects in the 14d cohort (broad market already cooled off).',
  'Kontekst Makro 3D: S&P 500 vs Bitcoin (BTC) i filary „Szybki Start” (321 Crypto)': '3D Macro Context: S&P 500 vs Bitcoin (BTC) & “Quick Start” Pillars (321 Crypto)',
  'DXY (Indeks Dolara) · Ropa WTI (CPI)': 'DXY (US Dollar Index) · WTI Oil (CPI)',
  'Dominacja BTC.D · Kapitalizacja TOTAL': 'BTC.D Dominance · TOTAL Market Cap',
  'Crypto Fear & Greed (Psychologia rynku)': 'Crypto Fear & Greed (Market Psychology)',
  'Gdzie przewidujemy największy ruch ceny w górę': 'Where we project the highest upward price amplitude',
  'Średnie kroczące (EMA 9 / 21 / 50)': 'Moving Averages (EMA 9 / 21 / 50)',
  'Tylko dostępne na 5 giełdach MiCA': 'Only tradable on 5 MiCA exchanges',
  'Tylko 5 giełd MiCA': 'Only 5 MiCA exchanges',
  'Ukryj stablecoiny': 'Hide stablecoins',
  'Wszystkie giełdy': 'All exchanges',
  'Mapa okazji 3D Top 100 — Szansa vs Amplituda w górę': 'Top 100 3D Opportunity Map — Probability vs Upside',
  'Mapa okazji 3D Top 100 — Szansa vs Amplituda w górę (Pełny ekran)': 'Top 100 3D Opportunity Map — Probability vs Upside (Fullscreen)',
  'Kliknij wykres lub przycisk „Pełny ekran”, aby powiększyć mapę na cały ekran bez nakładania etykiet.': 'Click the chart or “Fullscreen” to expand the 3D map with zero overlapping labels.',
  'Odkolizyjne rozmieszczenie kul i etykiet. Kliknij dowolną kulę 3D, aby otworzyć jej Profil Cenowy 3D.': 'Collision-free 3D sphere & label placement. Click any 3D sphere to open its 3D Price Profile.',
  '⤢ Pełny ekran': '⤢ Fullscreen',
  'Zamknij pełny ekran ×': 'Close Fullscreen ×',
  '1. RSI (14) — średnia rynku Top 100': '1. RSI (14) — Top 100 Market Average',
  'Wiadomości rynkowe i pierścień 3D sentymentu': 'Market News & 3D Sentiment Ring',
  'Top 8 kandydatów — największy potencjał ruchu w górę': 'Top 8 Candidates — Highest Upward Potential',
  'Przytrzymaj kursor 1 s na projekcie, aby zobaczyć chmurkę z opisem, datą powstania i wiadomościami. Kliknij, aby otworzyć Profil 3D.': 'Hover for 1s on any project to view its overview card, launch date & key news. Click to open 3D Chart.',
  'Projekty z największą kapitalizacją — pozycje Top 8': 'Largest Market Cap Projects — Top 8 Positions',
  'Kolumny 3D największych kapitalizacji i zaznaczone miejsca wszystkich 8 kandydatów Top 8.': '3D market-cap columns highlighting where all 8 Top candidates sit in the global cap ranking.',
  'Pełny Profil 3D + Backtest': 'Full 3D Chart + Backtest',
  'Szansa w górę': 'Upside Chance',
  'Amplituda w górę': 'Projected Upside',
  'Wskaźniki rozciągnięte na 100% szerokości pod wykresem ceny (wspólna oś X: RSI · MACD · Trend kroczący):': '100% full-width indicators aligned beneath price (shared X-axis: RSI · MACD · Moving Trend):',
  'Wskaźniki rozciągnięte na 100% szerokości pod wykresem ceny (zsynchronizowana oś X):': '100% full-width indicators aligned beneath price (synchronized X-axis):',
  'Najedź na dowolny dzień/godzinę na wykresie, aby odczytać pionowe pokrycie ceny z RSI, MACD i Średnimi kroczącymi': 'Hover any day/hour on the chart to inspect vertical alignment across Price, RSI, MACD & Moving Averages',

  // Profil 3D i narzędzia
  'Dzienny 30d': 'Daily 30d',
  'Dzienny 90d': 'Daily 90d',
  'Dzienny 180d': 'Daily 180d',
  '4-godzinny (4H)': '4-Hour (4H)',
  'Godzinowy (1h)': 'Hourly (1h)',
  '15-minutowy (15m)': '15-Minute (15m)',
  'Liniowy 3D': '3D Line',
  'Słupkowy 3D': '3D Candles',
  'Słupkowy 3D (MAX–MIN)': '3D Candles (MAX–MIN)',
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
  'Skuteczność backtestu': 'Backtest Hit Rate',
  'Prognoza w górę': 'Upside Forecast',
  'Wsparcie średnich kroczących 4H (EMA 9 / EMA 21 4H)': '4H Moving Average Support (EMA 9 / EMA 21 4H)',
  'Kształt wykresu przy przebiciu dziennej EMA 21': 'Chart Pattern on Daily EMA 21 Breakout',
  'Spójność RSI i MACD (3–7 dni) i Widełki korekty (5–7d)': 'RSI & MACD Alignment (3–7d) & Correction Band (5–7d)',
  'Warstwy (wł./wył.):': 'Layers (on/off):',
  'Brak aktywnych dywergencji RSI/MACD w bieżącym oknie — skaner monitoruje nowe świece na bieżąco.': 'No active RSI/MACD divergences in the current window — live scanner monitors new candles continuously.',
  'Narzędzia „Szybki Start” (321 Crypto) — Fibonacci, SFP, Dywergencja RSI i Risk/Reward': '“Quick Start” Tools (321 Crypto) — Fibonacci, SFP, RSI Divergence & Risk/Reward',
  'Horyzont oczekiwanego wzrostu (1d / 7d / 10d / 14d) i Reguły wyjścia z projektu': 'Expected Upside Horizon (1d / 7d / 10d / 14d) & Exit Rules',
  'Kiedy wyjść z projektu (ocena pogorszenia EMA, MACD i RSI)': 'When to Exit (EMA, MACD & RSI Deterioration Assessment)',
  'Powtarzalność fal wzrostowych 3D i Backtest (do 180 dni)': '3D Upward Wave Repeatability & Backtest (up to 180 days)',
  'Historyczne rajdy w górę (> +7%), skuteczność sygnałów RSI/EMA/kompresji w oknie 7 dni oraz relatywna siła względem BTC.': 'Historical rallies (> +7%), 7-day RSI/EMA/squeeze signal hit-rate, and relative strength vs BTC.',
  'Trafność sygnałów (7d ≥ +4%)': 'Signal Hit Rate (7d ≥ +4%)',
  'Śr. maks. ruch po sygnale': 'Avg Max Move After Signal',
  'Średnia fala wzrostowa': 'Average Upward Wave',
  'Największa fala (180d)': 'Largest Wave (180d)',
  'Bryła 3D — 4 filary oceny': '3D Solid — 4 Scoring Pillars',
  'Równowaga historii, trendu, wolumenu i wiadomości': 'Balance of history, trend, volume & news',
  'Najbliższe wsparcie': 'Nearest Support',
  'Najbliższy opór': 'Nearest Resistance',
  'Ostatnie sygnały z Backtestu i wiadomości': 'Latest Backtest Signals & News',
  'Jak rynek reagował w ciągu 7 dni od historycznego sygnału': 'How price reacted within 7 days after each historical signal',
  '1. RSI (14)': '1. RSI (14)',
  '2. MACD (12 / 26 / 9)': '2. MACD (12 / 26 / 9)',
  '3. Trend kroczący (EMA 9 / EMA 21 / EMA 50)': '3. Moving Trend (EMA 9 / EMA 21 / EMA 50)',
  '4. Oscylator Cykli (Cycle Wave — strefy 20 / 50 / 80, jak w 321 Crypto 2:28)': '4. Cycle Oscillator (Cycle Wave — 20 / 50 / 80 zones)',

  // Alerty, Giełdy, Ranking Top 100, Kanały 321/EC & Modale
  'Backtest migawek Top 8, Alerty Dywergencji 14d (E-mail) i Wybicia': 'Top 8 Snapshot Backtest, 14d Divergence Email Alerts & Breakouts',
  '✉️ Alerty E-mail: Silne dywergencje RSI/MACD i wysokie prawdopodobieństwo wzrostu (14 dni)': '✉️ Email Alerts: Strong RSI/MACD Divergences & High Upside Probability (14 Days)',
  'Wysyłaj także raport „brak silnych dywergencji”': 'Also send “no strong divergences” digest',
  '✉️ Zaloguj się przez e-mail (6-cyfrowy kod), aby włączyć alerty': '✉️ Sign in via email (6-digit code) to enable alerts',
  'Konfigurator Alertów Wybicia': 'Breakout Alert Configurator',
  'Alerty działają w aplikacji na żywo (co 2 min), przez powiadomienia przeglądarki oraz opcjonalnie serwerowo (Telegram / Webhook / Vercel Cron).': 'Alerts run live in-app (every 2 min), via browser notifications, and optionally server-side (Telegram / Webhook / Vercel Cron).',
  'Próg (pkt / USD / %)': 'Threshold (pts / USD / %)',
  'SYGNAŁ AKTYWNY': 'SIGNAL ACTIVE',
  'Usuń': 'Remove',
  'Dodaj alert': 'Add Alert',
  'Testuj alert wybicia': 'Test Breakout Alert',
  'Baza migawek Top 8 — Weryfikacja skuteczności': 'Top 8 Snapshot Database — Accuracy Verification',
  'Ładowanie bazy migawek…': 'Loading snapshot database…',
  '5 największych legalnych giełd kryptowalut w UE (MiCA)': '5 Largest Licensed EU Crypto Exchanges (MiCA)',
  'Kolumny 3D — dostępne aktywa i cena BTC na żywo': '3D Pillars — Tradable Assets & Live BTC Price',
  'Porównanie 5 regulowanych giełd w czasie rzeczywistym': 'Real-time comparison of 5 regulated exchanges',
  'Twój połączony portfel giełdowy (Pierścień 3D)': 'Your Connected Exchange Portfolio (3D Ring)',
  'Brak podłączonych sald. Podłącz klucz Read-Only API na jednej z 5 giełd poniżej, aby wyświetlić 3D pierścień portfela.': 'No connected balances yet. Connect a Read-Only API key on any of the 5 exchanges below to display the 3D portfolio ring.',
  'Konto połączone': 'Account Connected',
  'Dostępne aktywa': 'Available Assets',
  'Wpłaty FIAT': 'FIAT Deposits',
  'Połącz konto (API)': 'Connect Account (API)',
  'Połącz demo': 'Try Demo Mode',
  'Rozłącz': 'Disconnect',
  'Instrukcja API giełdy': 'Exchange API Guide',
  'Zweryfikuj i połącz konto': 'Verify & Connect Account',
  'Pełna analiza Top 100 projektów kryptowalutowych': 'Full Analysis of Top 100 Cryptocurrency Projects',
  'Sortuj po potencjale historycznym, sile względem BTC (ALT/BTC), amplitudzie lub kapitalizacji.': 'Sort by historical potential, relative strength vs BTC (ALT/BTC), projected amplitude, or market cap.',
  'Krótkie raporty opisujące, o czym opowiadał każdy z 20 najnowszych odcinków, jakie rynki i kryptowaluty analizował twórca oraz jakie kluczowe wnioski i ostrzeżenia padły na kanale.': 'Concise reports summarizing each of the 20 latest episodes, which markets and crypto assets were analyzed, and key takeaways & warnings.',
  'Odczytywanie opisów, rozdziałów oraz syntezy AI (lokalnie Ollama llama3.1:8b / chmura Gemini 2.5 Flash).': 'Reading descriptions, chapters, and AI synthesis (local Ollama llama3.1:8b / cloud Gemini 2.5 Flash).',
  'Główna narracja i synteza ostatnich 20 filmów:': 'Core Narrative & Synthesis of Latest 20 Videos:',
  'Rozkład tonu 20 odcinków': 'Sentiment Breakdown (20 Episodes)',
  'Najczęściej omawiane tematy i kryptowaluty (kliknij, aby filtrować lub otworzyć wykres 3D)': 'Most Discussed Topics & Cryptocurrencies (click to filter or open 3D chart)',
  'Recenzja / o czym był odcinek:': 'Episode Review / Key Takeaways:',
  'Założenia projektu': 'Project Fundamentals',
  'Kiedy powstał': 'Founded',
  'Staż na giełdach': 'Exchange Track Record',
  'Daty istotnych wiadomości i kamieni milowych': 'Key News Dates & Milestones',
  'Brak dedykowanych nagłówków z ostatnich godzin — poniżej kluczowe daty historyczne projektu:': 'No dedicated headlines in the last few hours — key historical milestones below:',
  'Twój adres e-mail': 'Your email address',
  'Minimalne prawdopodobieństwo wzrostu (analiza 14 dni)': 'Minimum upward probability (14-day analysis)',
  'Bezpieczeństwo konta (Next.js / Vercel):': 'Account Security (Next.js / Vercel):',
  'Projekt': 'Project',
  'Cena': 'Price',
  'Kapitalizacja': 'Market Cap',
  'Wolumen 24h': '24h Volume',
  'Prognoza ruchu w górę': 'Projected Upside',
  'Szansa': 'Chance',
  'Giełdy MiCA': 'MiCA Exchanges',
  'Akcja': 'Action',
  'Analiza 3D →': '3D Chart →',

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

  // Fragmenty wielowęzłowe JSX i nazwy klastrów/parametrów z API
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
  'pkt': 'pts',
  'Pozytywne': 'Positive',
  'Neutralne': 'Neutral',
  'Ostrzeżenia': 'Warnings',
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
  'Autonomiczny Lokalny AI i Raporty E-mail': 'Autonomous Local AI & Email Reports',
  'Modele 2026 (dysk i chmura)': '2026 Models (disk & cloud)',
  'Ukryj katalog modeli': 'Hide model catalog',
  'Aktywnie wykryty silnik:': 'Active engine detected:',
  'EC Encyklopedia (20) →': 'EC Encyclopedia (20) →',
  '⛶ Pełny ekran': '⛶ Fullscreen',
  '✕ Zamknij pełny ekran': '✕ Exit Fullscreen',
  'Momentum i Oscylatory (1–3d)': 'Momentum & Oscillators (1–3d)',
  'Trend i Struktura EMA 21 (5–14d)': 'Trend & EMA 21 Structure (5–14d)',
  'Cykl, Relacja ALT/BTC i Historia Fal (14–180d)': 'Cycle, ALT/BTC Ratio & Wave History (14–180d)',
  'Nastroje, Newsy i Płynność (1–7d)': 'Sentiment, News & Liquidity (1–7d)',
  'Makro Rynek (S&P 500, Złoto, BTC, Dolar USD)': 'Macro Markets (S&P 500, Gold, BTC, US Dollar)',
  'Niska baza': 'Low Base',
  'Sentyment News': 'News Sentiment',
  'Złoto (XAU)': 'Gold (XAU)',
  'Dolar (DXY)': 'US Dollar (DXY)',
  'Budowanie bazy (14d)': 'Base Building (14d)',
  'Wybicie z niskiej bazy nad EMA 21': 'Low-Base Breakout Above EMA 21',
  'Przewaga pozytywnych informacji': 'Positive News Dominance',
  'Historia 7d max fala': '7d Max Wave History',
  '. Dopiero po': '. Only after',
  'Dopiero po': 'Only after',
  '3 kolejnych dniach ≥ 80%': '3 consecutive days ≥ 80%',
  'Więcej (9) ▾': 'More (9) ▾',
  'Wspólne wątki (7 kanałów YT):': 'Shared themes (7 YT channels):',
  'AI Zbiorczy KryptoRadar — synteza całej aplikacji (Top 100 MiCA + Makro + 7 kanałów YouTube)': 'KryptoRadar Collective AI — Full App Synthesis (Top 100 MiCA + Macro + 7 YouTube Channels)',
  '📐 Into The Cryptoverse': '📐 Into The Cryptoverse',
  '🏛 Coin Bureau': '🏛 Coin Bureau',
  '🔥 Altcoin Daily': '🔥 Altcoin Daily',
  '🇵🇱 Phil Konieczny': '🇵🇱 Phil Konieczny',
  '⛓ Glassnode On-Chain': '⛓ Glassnode On-Chain',
  '🔊 Odsłuchaj skrót AI': '🔊 Listen to AI Summary',
  '🔊 Odsłuchaj AI': '🔊 Listen to AI',
  '🔊 Odsłuchaj': '🔊 Listen',
  '⏹ Zatrzymaj lektora': '⏹ Stop Reader',
  '⏹ Zatrzymaj': '⏹ Stop',
  '⏹ Stop': '⏹ Stop',
  'Bezwzględny próg akceptowalności:': 'Strict acceptability threshold:',
  'Dziś': 'Today',
  'Zamknięcie:': 'Close:',
  'Otwarcie:': 'Open:',
  'Maks:': 'High:',
  'Min:': 'Low:'
};

const REGEX_PL_TO_EN = [
  [/^Dane na żywo\s*·\s*(.+)$/i, 'Live data · $1'],
  [/^Pełny zbiór \((\d+) klastrów · (\d+) cech\)$/i, 'Full Dataset ($1 clusters · $2 features)'],
  [/^Wsobny:\s*(.+)$/i, 'Intra: $1'],
  [/^Zależności wsobne 3D — (.+)$/i, '3D Intra-Cluster Dependencies — $1'],
  [/^Przeanalizowano (\d+) \((\d+) na 5 giełdach MiCA\)$/i, 'Analyzed $1 ($2 on 5 MiCA exchanges)'],
  [/^(\d+) projektów$/i, '$1 projects'],
  [/^(\d+) aktywn\w* reguł\w* wybicia\s*·\s*(.+)$/i, '$1 active breakout rules · $2'],
  [/^(\d+)\/100 pkt$/i, '$1/100 pts'],
  [/^([+-]?[\d.]+%)\s+do\s+([+-]?[\d.]+%)\s*·\s*poz\. kap\. #(\d+)$/i, '$1 to $2 · cap rank #$3'],
  [/^DOUCZANIE WYMAGANE \(([^)]+)· passa (\d+\/\d+)\)$/i, 'RETRAINING REQUIRED ($1· streak $2)'],
  [/^ODBLOKOWANO TOP 8 \((\d+\/\d+) dni ≥ 80%\)$/i, 'TOP 8 UNLOCKED ($1 days ≥ 80%)'],
  [/^Model:\s*Ollama lokalnie:\s*(.+)$/i, 'Model: Local Ollama: $1'],
  [/^Ollama lokalnie:\s*(.+)$/i, 'Local Ollama: $1'],
  [/^Ollama \(dysk\):\s*(.+)$/i, 'Ollama (disk): $1'],
  [/^(.+)\s+\(lokalny AI\)$/i, '$1 (local AI)'],
  [/^DXY \/ Dolar \((\d+×)\)$/i, 'DXY / Dollar ($1)'],
  [/^Złoto \/ Metale \((\d+×)\)$/i, 'Gold / Metals ($1)'],
  [/^Fed \/ Stopy \/ CPI \((\d+×)\)$/i, 'Fed / Rates / CPI ($1)'],
  [/^Ostatni raport autonomicznego AI \(([^)]+)\)\s*·\s*(\d+)\s*min temu$/i, 'Latest Autonomous AI Report ($1) · $2 min ago'],
  [/^Ostatni raport autonomicznego AI \(([^)]+)\)(.*)$/i, 'Latest Autonomous AI Report ($1)$2'],
  [/^Trend tygodniowy:\s*NEGATYWNY\s*\(([^)]+)\)$/i, 'Weekly trend: NEGATIVE ($1)'],
  [/^Trend tygodniowy:\s*POZYTYWNY\s*\(([^)]+)\)$/i, 'Weekly trend: POSITIVE ($1)'],
  [/^Trend tygodniowy:\s*NEUTRALNY\s*\(([^)]+)\)$/i, 'Weekly trend: NEUTRAL ($1)'],
  [/^Śr\.\s*7 dni:\s*(.+)$/i, '7-day avg: $1'],
  [/^Dzień (\d+\/\d+)$/i, 'Day $1'],
  [/^Szansa:\s*(.+)$/i, 'Probability: $1'],
  [/^Kandydat #(\d+) z Top 8$/i, 'Top 8 Candidate #$1'],
  [/^poz\. kap\. #(\d+)$/i, 'cap rank #$1'],
  [/^(\d+)% dla wszystkich (\d+)$/i, '$1% for all $2'],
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
  [/^cech ortogonalnych vs (\S+)% dla wszystkich (\d+) \(/i, 'orthogonal features vs $1% for all $2 ('],
  [/^Próba na żywo:\s*$/i, 'Live sample: '],
  [/^projektów · Epoka AI #$/i, 'projects · AI Epoch #'],
  [/^Wsobne:\s*$/i, 'Intra: '],
  [/^linków · Redundantne do cięcia:\s*$/i, 'links · Redundant to prune: '],
  [/^Cykl & Długi horyzont:/i, 'Cycle & Long Horizon:'],
  [/^Trend & EMA 21:/i, 'Trend & EMA 21:'],
  [/^News & Wolumen:/i, 'News & Volume:'],
  [/^Makro \(S&P·Złoto·BTC·USD\):/i, 'Macro (S&P·Gold·BTC·USD):'],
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
  [/^Porównanie na żywo indeksu\s*/i, 'Live comparison of index '],
  [/\bz BTC\b/g, 'with BTC'],
  [/\bdominacją BTC\.D i sentymentem\b/gi, 'BTC.D dominance and sentiment'],
  [/\bwpływ\s+(\d+(?:\.\d+)?\/100)/gi, 'impact $1'],
  [/\bdystans\s+(\d+(?:\.\d+)?)/gi, 'dist $1'],
  [/\bprec\.\s*pary\s*(\d+%?)/gi, 'pair prec. $1'],
  [/\bprec\.\s*pary\b/gi, 'pair prec.'],
  [/\bsynergia\s+([+-]?\d+\s*pp)/gi, 'synergy $1'],
  [/\bMakro 3D:/g, 'Macro 3D:'],
  [/\bwspiera krypto\b/gi, 'supports crypto'],
  [/\bFed \/ Stopy \/ CPI\b/gi, 'Fed / Rates / CPI']
];

// Wykrywanie tekstów wymagających automatycznego tłumaczenia przez /api/translate (polskie znaki lub typowe polskie słowa)
const POLISH_DIACRITICS_RE = /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/;
const POLISH_WORDS_RE =
  /\b(dla|oraz|przez|który|która|które|wzrost|wzrostu|wzrostowy|spadek|spadku|wykres|wykresu|projekt|projektu|projektów|rynek|rynku|rynkowych|cena|ceny|analiza|analizy|średnia|średnich|wsparcie|wsparcia|opór|oporu|dni|dniach|kolejnych|dopiero|godz|godzin|sieć|zależności|pętla|pętli|parametr|parametrów|wartość|wartości|poziom|poziomu|trendu|tygodniowy|negatywny|pozytywny|douczanie|wymagane|passa|szansa|wybicie|niskiej|bazy|budowanie|kandydat|historia|fala|przewaga|informacji|silnik|raport|autonomiczny|lokalny|lokalnie|temu|giełd|giełdach|filmy|filmów|odcinki|odcinków|wskaźnik|wskaźniki|odbicie|korekta|korekty|zmiana|sygnał|sygnałów|wiadomości|wolumen|kapitalizacja|dystans|wpływ|precyzja|trafność|brak|tylko|poniżej|powyżej|wszystkie|wszystkich|kliknij|najedź|otwórz|zobacz|sprawdź|wybierz|pokaż|zapisz|wyślij|ostatnich|bieżących|historycznych|amplituda|horyzont|największy|najwyższy|silny|słaby|niezależne|klaster|klastrów|synergia|sentyment|sentymentem|dolar|złoto)\b/i;

function looksPolish(str) {
  if (!str || str.length < 3) return false;
  if (/^[\d\s.,:%$€+-/()·–—|←→↔⇄⚡✓✕●○◆☀🌙🇬🇧🇵🇱☰↻⤢]+$/.test(str)) return false;
  return POLISH_DIACRITICS_RE.test(str) || POLISH_WORDS_RE.test(str);
}

const originalTextMap = new WeakMap();
const originalAttrMap = new WeakMap();
const remoteCache = new Map();
const inFlightSet = new Set();
const SESSION_CACHE_KEY = 'kr_i18n_en_cache_v3';
let sessionLoaded = false;

function loadSessionCache() {
  if (sessionLoaded || typeof window === 'undefined') return;
  sessionLoaded = true;
  try {
    const raw = window.sessionStorage.getItem(SESSION_CACHE_KEY);
    if (!raw) return;
    const obj = JSON.parse(raw);
    for (const [k, v] of Object.entries(obj || {})) {
      if (typeof v === 'string') remoteCache.set(k, v);
    }
  } catch {
    // ignore
  }
}

function saveSessionCache() {
  if (typeof window === 'undefined') return;
  try {
    const obj = {};
    let count = 0;
    for (const [k, v] of remoteCache.entries()) {
      obj[k] = v;
      if (++count >= 600) break;
    }
    window.sessionStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(obj));
  } catch {
    // ignore
  }
}

export function translatePlToEn(raw) {
  if (!raw || typeof raw !== 'string') return raw;
  const trimmed = raw.trim();
  if (!trimmed) return raw;
  if (EXACT_PL_TO_EN[trimmed]) {
    return raw.replace(trimmed, EXACT_PL_TO_EN[trimmed]);
  }
  if (remoteCache.has(trimmed)) {
    return raw.replace(trimmed, remoteCache.get(trimmed));
  }
  let current = trimmed;
  let changed = false;
  for (const [rx, rep] of REGEX_PL_TO_EN) {
    if (rx.test(current)) {
      current = current.replace(rx, rep);
      changed = true;
      // Reguły pełnozdaniowe (^...$) kończą dopasowanie od razu; globalne /g łańcuchujemy
      if (!rx.flags.includes('g')) {
        return raw.replace(trimmed, current);
      }
    }
  }
  return changed ? raw.replace(trimmed, current) : raw;
}

let activeObserver = null;
let pendingRaf = 0;
let batchTimer = null;
let pendingRemoteNodes = new Map(); // trimmedPl -> Set<TextNode>
let currentLangRef = 'pl';

async function flushRemoteBatch() {
  batchTimer = null;
  if (currentLangRef !== 'en' || pendingRemoteNodes.size === 0) {
    pendingRemoteNodes.clear();
    return;
  }

  const batchEntries = Array.from(pendingRemoteNodes.entries()).slice(0, 40);
  const toFetch = [];
  for (const [plText] of batchEntries) {
    if (!remoteCache.has(plText) && !inFlightSet.has(plText)) {
      toFetch.push(plText);
      inFlightSet.add(plText);
    }
  }

  if (!toFetch.length) return;

  try {
    const res = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texts: toFetch })
    });
    if (res.ok) {
      const json = await res.json();
      const map = json?.translations || {};
      let updatedAny = false;
      for (const [pl, en] of Object.entries(map)) {
        if (typeof en === 'string' && en.trim()) {
          remoteCache.set(pl, en.trim());
          updatedAny = true;
        }
      }
      if (updatedAny) {
        saveSessionCache();
        if (currentLangRef === 'en') {
          if (activeObserver) activeObserver.disconnect();
          for (const [plText, nodeSet] of batchEntries) {
            const en = remoteCache.get(plText);
            if (!en) continue;
            for (const node of nodeSet) {
              if (!node.isConnected) continue;
              const orig = originalTextMap.get(node) || node.nodeValue || '';
              node.nodeValue = orig.replace(plText, en);
            }
            pendingRemoteNodes.delete(plText);
          }
          if (activeObserver && currentLangRef === 'en') {
            activeObserver.observe(document.body, { childList: true, subtree: true });
          }
        }
      }
    }
  } catch {
    // ignore network failure gracefully
  } finally {
    for (const plText of toFetch) inFlightSet.delete(plText);
    if (pendingRemoteNodes.size > 0 && currentLangRef === 'en') {
      batchTimer = setTimeout(flushRemoteBatch, 180);
    }
  }
}

function queueRemoteTranslation(plTrimmed, textNode) {
  if (!pendingRemoteNodes.has(plTrimmed)) {
    pendingRemoteNodes.set(plTrimmed, new Set());
  }
  pendingRemoteNodes.get(plTrimmed).add(textNode);
  if (!batchTimer) {
    batchTimer = setTimeout(flushRemoteBatch, 60);
  }
}

function processSubtree(root, lang) {
  if (!root || typeof document === 'undefined') return;
  loadSessionCache();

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
      // Jeśli po słowniku/regexach nadal pozostał polski tekst, wyślij pełny oryginał do /api/translate
      const trimmedOrig = orig.trim();
      const trimmedNow = (n.nodeValue || '').trim();
      if (looksPolish(trimmedNow) && !remoteCache.has(trimmedOrig)) {
        queueRemoteTranslation(trimmedOrig, n);
      }
    } else if (originalTextMap.has(n)) {
      const orig = originalTextMap.get(n);
      if (orig !== n.nodeValue) {
        n.nodeValue = orig;
      }
    }
    n = walker.nextNode();
  }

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

export function applyGlobalLanguageDom(lang) {
  if (typeof document === 'undefined') return;
  currentLangRef = lang === 'en' ? 'en' : 'pl';
  document.documentElement.lang = currentLangRef;
  document.documentElement.setAttribute('data-kr-lang', currentLangRef);

  if (batchTimer) {
    clearTimeout(batchTimer);
    batchTimer = null;
  }
  pendingRemoteNodes.clear();

  if (activeObserver) {
    activeObserver.disconnect();
    activeObserver = null;
  }

  processSubtree(document.body, currentLangRef);

  if (currentLangRef === 'en' && typeof MutationObserver !== 'undefined') {
    activeObserver = new MutationObserver(() => {
      if (pendingRaf) return;
      pendingRaf = requestAnimationFrame(() => {
        pendingRaf = 0;
        if (activeObserver) activeObserver.disconnect();
        processSubtree(document.body, 'en');
        if (activeObserver && currentLangRef === 'en') {
          activeObserver.observe(document.body, { childList: true, subtree: true });
        }
      });
    });
    activeObserver.observe(document.body, { childList: true, subtree: true });
  }
}
