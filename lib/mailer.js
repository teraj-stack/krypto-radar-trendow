import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), '.data');
const OUTBOX_FILE = path.join(DATA_DIR, 'email-outbox.json');
const KV_OUTBOX_KEY = 'kryptoradar:email-outbox:v1';

let memoryOutbox = [];

function hasRemoteKv() {
  return Boolean(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
}

async function kvRequest(commandPath, body = null) {
  const url = `${process.env.KV_REST_API_URL.replace(/\/$/, '')}${commandPath}`;
  const res = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: {
      Authorization: `Bearer ${process.env.KV_REST_API_TOKEN}`,
      ...(body ? { 'Content-Type': 'application/json' } : {})
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store'
  });
  if (!res.ok) throw new Error(`KV HTTP ${res.status}`);
  return res.json();
}

export async function loadEmailOutbox() {
  if (hasRemoteKv()) {
    try {
      const data = await kvRequest(`/get/${encodeURIComponent(KV_OUTBOX_KEY)}`);
      if (data?.result) {
        const parsed = typeof data.result === 'string' ? JSON.parse(data.result) : data.result;
        if (Array.isArray(parsed)) {
          memoryOutbox = parsed;
          return parsed;
        }
      }
    } catch {
      // fallback
    }
  }
  try {
    if (fs.existsSync(OUTBOX_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(OUTBOX_FILE, 'utf8'));
      if (Array.isArray(parsed)) {
        memoryOutbox = parsed;
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return memoryOutbox;
}

async function saveEmailRecord(record) {
  const existing = await loadEmailOutbox();
  const next = [record, ...existing].slice(0, 15);
  memoryOutbox = next;
  if (hasRemoteKv()) {
    try {
      await kvRequest(`/set/${encodeURIComponent(KV_OUTBOX_KEY)}`, next);
      return;
    } catch {
      // fallback
    }
  }
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
    fs.writeFileSync(OUTBOX_FILE, JSON.stringify(next, null, 2), { mode: 0o600 });
  } catch {
    // ignore on read-only FS
  }
}

function fmtUsd(v) {
  if (!Number.isFinite(v)) return '—';
  if (v >= 1000) return `$${v.toLocaleString('pl-PL', { maximumFractionDigits: 0 })}`;
  if (v >= 10) return `$${v.toFixed(2)}`;
  if (v >= 0.1) return `$${v.toFixed(4)}`;
  return `$${v.toFixed(6)}`;
}

/**
 * Buduje codzienny raport e-mail z rygorystyczną bramką jakości 80% i 3 dni z rzędu:
 * - Jeśli trafność < 80% LUB passa < 3 kolejnych dni >= 80%: wysyła jasny komunikat,
 *   że model nie jest jeszcze dostrojony i potrzebuje więcej czasu na naukę (wstrzymuje Top 8).
 * - Po 3 kolejnych dniach >= 80%: wysyła pełny raport Top 8 wraz z optymalnym horyzontem (1d/7d/10d/14d)
 *   oraz regułami wyjścia z projektu wg EMA, MACD i RSI.
 */
export function buildDailyEmailContent({
  recipientEmail,
  recipientName = 'Użytkowniku',
  overview,
  accuracyReport,
  aiSummary,
  activeModelLabel
}) {
  const nowStr = new Date().toLocaleString('pl-PL');
  const curAcc = accuracyReport?.currentAccuracyPct ?? 0;
  const avgAcc = accuracyReport?.weeklyAvgAccuracyPct ?? 0;
  const streak = accuracyReport?.consecutiveDaysAtOrAbove80 ?? 0;
  const unlocked = Boolean(accuracyReport?.top8EmailUnlocked);
  const trendLabel = accuracyReport?.weeklyTrendLabel || 'Trend tygodniowy w analizie';

  if (!unlocked) {
    const subject = `[KryptoRadar PL] Model AI wymaga dalszego douczania (trafność ${curAcc}% · passa ${streak}/3 dni)`;
    const text = [
      `Cześć ${recipientName},`,
      '',
      `STATUS MODELU AI (${nowStr}): WYMAGA DALSZEGO DOSTROJENIA`,
      `Aktywny silnik AI: ${activeModelLabel}`,
      `Dzisiejsza trafność prognoz: ${curAcc}% (wymagane minimum: 80%)`,
      `Średnia tygodniowa (7 dni): ${avgAcc}% · ${trendLabel}`,
      `Kolejne dni z trafnością ≥ 80%: ${streak} / 3 wymaganych`,
      '',
      'DECYZJA SYSTEMU:',
      'Model nie jest jeszcze wystarczająco dostrojony i potrzebuje więcej czasu na naukę oraz kalibrację wag na bieżących danych giełdowych.',
      'Zgodnie z Twoją regułą bezpieczeństwa (próg 80% oraz 3 kolejne dni trafnych prognoz) lista Top 8 rekomendacji została dzisiaj WSTRZYMANA.',
      '',
      `Epoka uczenia: #${overview?.learning?.epoch || 1}`,
      `Przeskanowane serwisy informacyjne: katalog Top ${overview?.newsCatalogSize || 100} (${overview?.marketPulse?.newsSummary?.total || 0} świeżych artykułów).`,
      aiSummary ? `\nKomentarz lokalnego modelu AI:\n${aiSummary}` : '',
      '',
      '— KryptoRadar PL (Raport analityczno-informacyjny, nie stanowi porady inwestycyjnej)'
    ]
      .filter(Boolean)
      .join('\n');

    return {
      reportType: 'training_required',
      unlocked: false,
      to: recipientEmail,
      subject,
      text
    };
  }

  const top8 = (overview?.topOpportunities || []).slice(0, 8);
  const subject = `[KryptoRadar PL] Raport Top 8 — 3 dni z rzędu ≥ 80% trafności (${curAcc}%)`;
  const lines = top8.map((c, idx) => {
    const exitLbl = c.exitSignal?.actionLabel || 'Obserwuj EMA/MACD/RSI';
    return `${idx + 1}. ${c.name} (${c.symbol}) [Kap. #${c.rank}] | Cena: ${fmtUsd(c.price)} | Amplituda: +${c.prediction.expectedAmplitudeMin}% do +${c.prediction.expectedAmplitudeMax}% | Horyzont: ${c.prediction.estimatedHorizonLabel} | Status wyjścia: ${exitLbl} (RSI ${c.technical.rsi14}, MACD ${c.technical.macdHist >= 0 ? '+' : '-'})`;
  });

  const text = [
    `Cześć ${recipientName},`,
    '',
    `STANDARD TRAFNOŚCI OSIĄGNIĘTY (${nowStr})`,
    `Aktywny silnik AI: ${activeModelLabel}`,
    `Dzisiejsza trafność: ${curAcc}% · Średnia 7 dni: ${avgAcc}% · Passa: ${streak}/3 kolejnych dni ≥ 80%`,
    trendLabel,
    '',
    'TOP 8 PROJEKTÓW Z NAJWIĘKSZYM PRAWDOPODOBIEŃSTWEM WZROSTU (5 legalnych giełd MiCA):',
    ...lines,
    '',
    'REGUŁY WYJŚCIA Z PROJEKTU (ochrona kapitału):',
    '- Wyjdź, gdy cena zamknie się poniżej EMA 21 lub EMA 9 przetnie EMA 21 w dół.',
    '- Wyjdź, gdy histogram MACD zejdzie poniżej 0 przez 2 kolejne okresy.',
    '- Zrealizuj zysk lub wyjdź, gdy RSI (14) po wybiciu > 75 cofnie się poniżej 68 lub spadnie poniżej 44.',
    aiSummary ? `\nKomentarz autonomicznego modelu AI:\n${aiSummary}` : '',
    '',
    '— KryptoRadar PL (Dane analityczno-informacyjne, nie stanowią porady inwestycyjnej)'
  ]
    .filter(Boolean)
    .join('\n');

  return {
    reportType: 'top8_unlocked',
    unlocked: true,
    to: recipientEmail,
    subject,
    text
  };
}

/**
 * Wysyła raport e-mail (przez Resend API lub Webhook e-mail, jeśli skonfigurowane)
 * i zapisuje pełną kopię do lokalnej skrzynki nadawczej aplikacji (podgląd w UI).
 */
export async function dispatchDailyEmailReport(emailPayload) {
  const to = (emailPayload?.to || '').trim();
  if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    throw new Error('Podaj prawidłowy adres e-mail zalogowanego użytkownika.');
  }

  let deliveryStatus = 'queued_local_preview';
  let transport = 'Lokalna skrzynka raportów (dodaj RESEND_API_KEY w .env, aby wysyłać na prawdziwy serwer SMTP/Resend)';
  let externalId = null;

  if (process.env.RESEND_API_KEY) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: process.env.MAIL_FROM || 'KryptoRadar PL <onboarding@resend.dev>',
        to: [to],
        subject: emailPayload.subject,
        text: emailPayload.text,
        ...(emailPayload.html ? { html: emailPayload.html } : {})
      })
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok) {
      deliveryStatus = 'sent_resend';
      transport = 'Resend API (wysłano na skrzynkę e-mail)';
      externalId = json.id || null;
    } else {
      deliveryStatus = 'resend_error_saved_local';
      transport = `Błąd Resend (${json.message || res.status}) — raport zachowano lokalnie`;
    }
  } else if (process.env.EMAIL_WEBHOOK_URL) {
    const res = await fetch(process.env.EMAIL_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(emailPayload)
    }).catch(() => null);
    if (res?.ok) {
      deliveryStatus = 'sent_webhook';
      transport = 'Webhook e-mail (wysłano)';
    }
  }

  const record = {
    id: `mail-${Date.now()}`,
    createdAt: new Date().toISOString(),
    to,
    reportType: emailPayload.reportType,
    unlocked: emailPayload.unlocked,
    subject: emailPayload.subject,
    text: emailPayload.text,
    deliveryStatus,
    transport,
    externalId
  };

  await saveEmailRecord(record);
  return record;
}
