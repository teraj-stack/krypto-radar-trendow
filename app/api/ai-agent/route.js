import { NextResponse } from 'next/server';
import {
  getAiAgentStatus,
  saveAiConfig,
  runAutonomousAiCycle
} from '@/lib/aiWorker';
import { buildMarketOverview } from '@/lib/analyzer';
import { buildDailyEmailContent, dispatchDailyEmailReport, loadEmailOutbox } from '@/lib/mailer';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const status = await getAiAgentStatus();
    return NextResponse.json(status, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err.message || 'Nie udało się pobrać statusu agenta AI.' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const action = body?.action || 'save_config';

    if (action === 'save_config') {
      const email = String(body.userEmail || '').trim();
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return NextResponse.json(
          { ok: false, error: 'Podaj poprawny adres e-mail.' },
          { status: 400 }
        );
      }
      await saveAiConfig({
        userEmail: email,
        userName: String(body.userName || 'Inwestor KryptoRadar').trim().slice(0, 60),
        preferredProvider: body.preferredProvider === 'gemini' ? 'gemini' : 'ollama',
        selectedModel: String(body.selectedModel || 'llama3.1:8b').trim(),
        autoDailyEmail: Boolean(body.autoDailyEmail ?? true),
        dailyReportHour: String(body.dailyReportHour || '08:00').trim()
      });
      const status = await getAiAgentStatus();
      return NextResponse.json({ ...status, message: 'Zapisano ustawienia zalogowanego użytkownika i modelu AI.' });
    }

    if (action === 'run_cycle') {
      const sendEmail = Boolean(body.sendEmail);
      const result = await runAutonomousAiCycle({ sendEmail, saveSnapshot: true });
      const status = await getAiAgentStatus();
      return NextResponse.json({
        ...status,
        cycleResult: result,
        message: result.emailRecord
          ? `Cykl AI i douczania ukończony (${result.activeModelLabel}). Raport e-mail wygenerowany: ${result.emailRecord.subject}`
          : `Cykl AI i douczania ukończony (${result.activeModelLabel}) — epoka #${result.learning.state.epoch}.`
      });
    }

    if (action === 'send_report') {
      const status = await getAiAgentStatus();
      const targetEmail = String(body.userEmail || status.config.userEmail || '').trim();
      if (!targetEmail) {
        return NextResponse.json(
          { ok: false, error: 'Najpierw wpisz i zapisz adres e-mail zalogowanego użytkownika.' },
          { status: 400 }
        );
      }
      if (body.userEmail) {
        await saveAiConfig({ userEmail: targetEmail });
      }
      const overview = await buildMarketOverview(false);
      const payload = buildDailyEmailContent({
        recipientEmail: targetEmail,
        recipientName: status.config.userName || 'Użytkowniku',
        overview,
        accuracyReport: overview.accuracyReport,
        aiSummary: status.config.lastBriefing || '',
        activeModelLabel: status.activeModelLabel
      });
      const emailRecord = await dispatchDailyEmailReport(payload);
      const outbox = await loadEmailOutbox();
      return NextResponse.json({
        ...(await getAiAgentStatus()),
        emailRecord,
        outbox,
        message: emailRecord.unlocked
          ? `Wysłano raport Top 8 (3 dni ≥ 80%) na adres ${targetEmail}.`
          : `Wysłano powiadomienie o potrzebie dalszego douczania modelu (<80% lub <3 dni) na adres ${targetEmail}.`
      });
    }

    return NextResponse.json({ ok: false, error: 'Nieznana akcja API agenta AI.' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err.message || 'Błąd operacji agenta AI.' },
      { status: 500 }
    );
  }
}
