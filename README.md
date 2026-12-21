# KryptoRadar PL (Next.js 15 / Vercel / Mobile-Friendly)

Aplikacja analityczna 3D dla rynku **Top 100 kryptowalut** z integracją **5 największych legalnych giełd z unijną licencją MiCA CASP** (**OKX Europe**, **Bybit EU**, **Coinbase Europe**, **Kraken Europe**, **Bitstamp**), autonomicznym AI (**Ollama `llama3.1:8b`** lokalnie lub **Google `gemini-2.5-flash`** w chmurze), skanerem dywergencji 14d, logowaniem e-mail OTP oraz dotykowym interfejsem 3D (przyciski CNC + wybór dźwięków kliknięć).

## Wersja na żywo (bez instalowania — działa na telefonie i komputerze)
- **Vercel:** https://krypto-radar-trendow.vercel.app

## Szybkie uruchomienie lokalne (z publicznego repozytorium GitHub)
```bash
git clone https://github.com/teraj-stack/krypto-radar-trendow.git
cd krypto-radar-trendow
npm install
npm run build
npm start
```
Aplikacja uruchomi się pod adresem: **`http://127.0.0.1:3456`**.
*(Na macOS można też kliknąć dwukrotnie plik **`uruchom-kryptoradar.command`**).*

## Autonomiczny lokalny worker AI (Ollama / raporty e-mail)
Aby uruchomić autonomicznego agenta w tle (skanowanie 5 giełd, katalogu Top 100 serwisów informacyjnych, cykl samouczenia wag i kontrola bramki ≥ 80% / 3 dni z rzędu dla dziennego raportu e-mail):
```bash
# Pojedynczy cykl:
npm run ai-worker:once

# Praca ciągła co 60 minut:
npm run ai-worker
```

## Najważniejsze funkcje
- **Trafność prognoz 3D (pierwszy panel na pierwszej stronie):** 7-dniowy wykres 3D ze złotą linią progu **80%**, kierunkiem trendu tygodniowego, passą **3 kolejnych dni ≥ 80%**, samouczeniem wag oraz bramką e-mail (poniżej 80% lub < 3 dni wysyła powiadomienie o potrzebie dalszego douczania i wstrzymuje listę Top 8).
- **Radar okazji 3D i Mapa Top 100 (z trybem Pełnego ekranu):** zoom 1×–3×, wyszukiwanie tickera, filtr strefy, odkolizyjne etykiety.
- **Top 8 kandydatów + Lista największych kapitalizacji:** 3D słupki 4 filarów, chmurka po 1 s najechania z opisem, datą powstania i wiadomościami oraz zaznaczone pozycje Top 8 na osi kapitalizacji `#1–#100`.
- **Profil cenowy 3D (`30d / 90d / 180d` dzienny oraz `1h` godzinowy):** tryb Liniowy 3D i Słupkowy 3D (`MAX–MIN` doby), wyraźna średnia krocząca **`EMA 21`** na wykresie ceny, rozciągane wskaźniki **`RSI (14)`**, **`MACD (12, 26, 9)`** i **`Średnie kroczące (EMA 9 / 21 / 50)`** na pełną szerokość z synchronizacją osi X.
- **Optymalny horyzont wzrostu (`1 dzień / 7 dni / 10 dni / 14 dni`) i Reguły wyjścia (`EMA / MACD / RSI`)** oraz backtest walk-forward 180 dni i relatywna siła `ALT/BTC`.
- **5 legalnych giełd MiCA:** bezpieczne szyfrowane połączenie Read-Only API (`AES-256-GCM`, `HttpOnly` cookie) oraz tryb portfela demo.
- **Gotowość pod Vercel:** skonfigurowane `vercel.json` (region UE `fra1`, Vercel Cron `0 */6 * * *` → `/api/cron/snapshot`) oraz `.env.example`.

## Konfiguracja darmowego AI w chmurze (dla innych urządzeń i Vercel)
Skopiuj `.env.example` do `.env.local` (lub dodaj zmienne w Vercel → *Environment Variables*). Aplikacja automatycznie wykrywa dowolny z poniższych bezpłatnych kluczy API (bez karty płatniczej):
- **Google Gemini Free Tier:** ustaw `GEMINI_API_KEY` (klucz z `https://aistudio.google.com/apikey`, model `gemini-2.5-flash`).
- **Groq Cloud Free Tier:** ustaw `GROQ_API_KEY` (klucz z `https://console.groq.com/keys`, model `llama-3.3-70b-versatile`).
- **OpenRouter Free:** ustaw `OPENROUTER_API_KEY` (klucz z `https://openrouter.ai/keys`, model `meta-llama/llama-3.3-70b-instruct:free`).
- **Lokalne AI (Ollama):** bez kluczy chmurowych — zainstaluj `ollama` i uruchom `ollama pull llama3.1:8b`.
- **Tryb bez konfiguracji:** bez żadnego klucza i bez Ollamy nadal działa pełny wbudowany silnik ilościowy.

Dodatkowe opcjonalne zmienne: `RESEND_API_KEY` (wysyłka e-maili), `KV_REST_API_URL`/`KV_REST_API_TOKEN` (trwała baza migawek w chmurze).

*Informacja o ryzyku: dane, wskaźniki i prognozy mają charakter wyłącznie analityczno-informacyjny i nie stanowią porady inwestycyjnej.*
