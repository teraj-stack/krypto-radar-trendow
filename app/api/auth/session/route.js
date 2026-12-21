import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  readUserSession,
  writeUserSession,
  clearUserSession,
  upsertSubscriber
} from '@/lib/authSession';
import { saveAiConfig } from '@/lib/aiWorker';

export const dynamic = 'force-dynamic';

export async function GET() {
  const cookieStore = await cookies();
  const user = readUserSession(cookieStore);
  const mailTransportConfigured = Boolean(process.env.RESEND_API_KEY || process.env.EMAIL_WEBHOOK_URL);
  return NextResponse.json(
    {
      ok: true,
      authenticated: Boolean(user),
      user,
      mailTransportConfigured,
      mailTransportLabel: process.env.RESEND_API_KEY
        ? `Resend API (${process.env.MAIL_FROM || 'onboarding@resend.dev'})`
        : process.env.EMAIL_WEBHOOK_URL
        ? 'Webhook e-mail'
        : 'Tryb lokalny (dodaj RESEND_API_KEY i MAIL_FROM w Vercel, aby wysyłać prawdziwe e-maile)'
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function PATCH(request) {
  const cookieStore = await cookies();
  const current = readUserSession(cookieStore);
  if (!current) {
    return NextResponse.json({ ok: false, error: 'Musisz być zalogowany przez e-mail.' }, { status: 401 });
  }
  const body = await request.json().catch(() => ({}));
  const updated = {
    ...current,
    divergenceAlertsEnabled:
      body.divergenceAlertsEnabled !== undefined ? Boolean(body.divergenceAlertsEnabled) : current.divergenceAlertsEnabled,
    minProbability14d:
      body.minProbability14d !== undefined
        ? Math.min(85, Math.max(45, Number(body.minProbability14d) || 60))
        : current.minProbability14d,
    onlyStrongDivergences:
      body.onlyStrongDivergences !== undefined ? Boolean(body.onlyStrongDivergences) : current.onlyStrongDivergences,
    sendWhenEmpty:
      body.sendWhenEmpty !== undefined ? Boolean(body.sendWhenEmpty) : current.sendWhenEmpty
  };

  await upsertSubscriber(updated);
  await saveAiConfig({ userEmail: updated.email, autoDailyEmail: updated.divergenceAlertsEnabled }).catch(() => {});

  const res = NextResponse.json({ ok: true, authenticated: true, user: updated });
  writeUserSession(res, updated);
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true, authenticated: false, user: null });
  clearUserSession(res);
  return res;
}
