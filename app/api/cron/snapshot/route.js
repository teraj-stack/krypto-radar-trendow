import { NextResponse } from 'next/server';
import { buildMarketOverview } from '@/lib/analyzer';
import {
  saveSnapshotRecord,
  buildSnapshotFromOverview
} from '@/lib/snapshotStore';
import { runAutonomousAiCycle, loadAiConfig } from '@/lib/aiWorker';
import { loadSubscribers } from '@/lib/authSession';
import { sendDivergenceDigestForUser } from '@/lib/divergenceAlerts';

export const dynamic = 'force-dynamic';

/**
 * Endpoint dla Vercel Cron (0 7 * * * — codziennie o 07:00 UTC, kompatybilny z planem Vercel Hobby):
 * 1. Uruchamia autonomiczny cykl AI (douczanie wag, skan giełd i Top 100 serwisów, migawka Top 8).
 * 2. Weryfikuje próg 80% i 3 kolejnych dni — wysyła dzienny raport e-mail do zalogowanego użytkownika.
 * 3. Skanuje silne dywergencje RSI/MACD z analizą 14 dni i rozsyła raporty do zalogowanych subskrybentów e-mail.
 * 4. Jeśli ustawiono TELEGRAM_BOT_TOKEN / ALERT_WEBHOOK_URL, wysyła automatyczny alert o liderach wybicia.
 */
export async function GET(request) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const auth = request.headers.get('authorization');
    if (auth !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ ok: false, error: 'Brak autoryzacji CRON_SECRET.' }, { status: 401 });
    }
  }

  try {
    const cfg = await loadAiConfig();
    const todayIso = new Date().toISOString().slice(0, 10);
    const shouldSendDailyEmail = Boolean(
      cfg?.autoDailyEmail && cfg?.userEmail && cfg?.lastEmailDateIso !== todayIso
    );

    const aiCycle = await runAutonomousAiCycle({
      sendEmail: shouldSendDailyEmail,
      saveSnapshot: false
    });

    const overview = await buildMarketOverview(false);
    const snap = buildSnapshotFromOverview(overview, 'vercel-cron');
    const saved = await saveSnapshotRecord(snap);

    const breakoutLeaders = (overview.topOpportunities || [])
      .filter((c) => c.scores.composite >= 72 && c.technical.adx14 >= 20)
      .slice(0, 3);

    const delivery = [];
    if (aiCycle?.emailRecord) delivery.push(`email:${aiCycle.emailRecord.reportType}`);

    // Automatyczne powiadomienia e-mail dla zalogowanych użytkowników o silnych dywergencjach i okazjach 14d
    const subscribers = await loadSubscribers();
    const activeSubs = subscribers.filter((s) => s.divergenceAlertsEnabled !== false);
    const subRecipients =
      activeSubs.length > 0
        ? activeSubs
        : cfg?.userEmail
        ? [{ email: cfg.userEmail, minProbability14d: 60, sendWhenEmpty: false }]
        : [];
    let divergenceEmailsSent = 0;
    for (const sub of subRecipients.slice(0, 20)) {
      try {
        const res = await sendDivergenceDigestForUser({
          email: sub.email,
          name: sub.name,
          minProbability14d: sub.minProbability14d || 60,
          sendWhenEmpty: Boolean(sub.sendWhenEmpty),
          forceScan: divergenceEmailsSent === 0
        });
        if (!res.skipped && res.emailRecord) {
          divergenceEmailsSent += 1;
          delivery.push(`div14d:${sub.email}:${res.emailRecord.deliveryStatus}`);
        }
      } catch {
        // kontynuuj dla pozostałych subskrybentów
      }
    }
    if (breakoutLeaders.length > 0 && process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID) {
      const lines = breakoutLeaders.map(
        (c, i) =>
          `${i + 1}. ${c.name} (${c.symbol}) · ${c.scores.composite} pkt · amplituda +${c.prediction.expectedAmplitudeMin}%–+${c.prediction.expectedAmplitudeMax}% · RSI ${c.technical.rsi14}, ADX ${c.technical.adx14}`
      );
      const text = `🚀 KryptoRadar PL — Alert wybicia Top 100:\n${lines.join('\n')}`;
      await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, text })
      }).catch(() => {});
      delivery.push('telegram');
    }

    if (breakoutLeaders.length > 0 && process.env.ALERT_WEBHOOK_URL) {
      await fetch(process.env.ALERT_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'KryptoRadar PL',
          createdAt: snap.createdAt,
          accuracyPct: overview.accuracyReport?.currentAccuracyPct,
          leaders: breakoutLeaders.map((c) => ({
            symbol: c.symbol,
            name: c.name,
            price: c.price,
            score: c.scores.composite,
            amplitudeMax: c.prediction.expectedAmplitudeMax
          }))
        })
      }).catch(() => {});
      delivery.push('webhook');
    }

    return NextResponse.json({
      ok: true,
      snapshotId: snap.id,
      saved,
      activeModel: aiCycle?.activeModelLabel,
      accuracyPct: overview.accuracyReport?.currentAccuracyPct,
      streakDays: overview.accuracyReport?.consecutiveDaysAtOrAbove80,
      breakoutLeadersCount: breakoutLeaders.length,
      divergenceEmailsSent,
      delivery
    });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
