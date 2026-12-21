#!/usr/bin/env node
/**
 * Autonomiczny lokalny worker AI dla KryptoRadar PL
 * Uruchomienie jednorazowe: npm run ai-worker:once
 * Praca ciągła (co 60 min): npm run ai-worker
 *
 * Worker samodzielnie zleca lokalnej aplikacji KryptoRadar PL:
 * 1) Odczyt świeżych danych z 5 legalnych giełd MiCA i Top 100 projektów
 * 2) Skan katalogu 100 najważniejszych serwisów informacyjnych
 * 3) Cykl samouczenia wag (RSI, MACD, EMA, historia, wolumen)
 * 4) Syntezę w lokalnym modelu Ollama (np. llama3.1:8b) lub Gemini 2.5 Flash
 * 5) Weryfikację progu 80% i 3 kolejnych dni oraz wysyłkę dziennego raportu e-mail
 */

const BASE_URL = process.env.KRYPTORADAR_URL || 'http://127.0.0.1:3456';
const INTERVAL_MIN = Number(process.env.AI_WORKER_INTERVAL_MIN || 60);
const ONCE = process.argv.includes('--once');

async function runCycle() {
  const ts = new Date().toLocaleString('pl-PL');
  console.log(`[KryptoRadar AI Worker ${ts}] Uruchamiam autonomiczny cykl skanowania giełd, Top 100 newsów i douczania…`);
  try {
    const statusRes = await fetch(`${BASE_URL}/api/ai-agent`);
    const status = await statusRes.json();
    const todayIso = new Date().toISOString().slice(0, 10);
    const shouldSendEmail = Boolean(
      status?.config?.autoDailyEmail &&
        status?.config?.userEmail &&
        status?.config?.lastEmailDateIso !== todayIso
    );

    const res = await fetch(`${BASE_URL}/api/ai-agent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'run_cycle',
        sendEmail: shouldSendEmail
      })
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      console.error(`[KryptoRadar AI Worker] Błąd cyklu:`, data.error || res.status);
      return;
    }
    const acc = data.cycleResult?.accuracyReport;
    console.log(
      `[KryptoRadar AI Worker] OK · Model: ${data.activeModelLabel} · Trafność: ${acc?.currentAccuracyPct}% · Passa >=80%: ${acc?.consecutiveDaysAtOrAbove80}/3 dni`
    );
    if (data.cycleResult?.emailRecord) {
      console.log(`[KryptoRadar AI Worker] Raport e-mail: ${data.cycleResult.emailRecord.subject}`);
    }
  } catch (err) {
    console.error(`[KryptoRadar AI Worker] Nie udało się połączyć z ${BASE_URL}:`, err.message);
  }
}

await runCycle();
if (!ONCE) {
  console.log(`[KryptoRadar AI Worker] Tryb ciągły aktywny — kolejny cykl za ${INTERVAL_MIN} min.`);
  setInterval(runCycle, INTERVAL_MIN * 60 * 1000);
}
