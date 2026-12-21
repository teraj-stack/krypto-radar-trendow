import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  normalizeEmail,
  isValidEmail,
  createOtpChallenge,
  writeOtpCookie,
  verifyOtpFromCookie,
  writeUserSession,
  upsertSubscriber
} from '@/lib/authSession';
import { dispatchDailyEmailReport } from '@/lib/mailer';
import { saveAiConfig } from '@/lib/aiWorker';

export const dynamic = 'force-dynamic';

/**
 * Logowanie do aplikacji przez e-mail (2 kroki):
 *  - step: 'request_code' -> generuje 6-cyfrowy kod OTP, wysyła go na e-mail (Resend/Webhook) i zapisuje w szyfrowanym cookie.
 *  - step: 'verify_code'  -> weryfikuje kod, tworzy szyfrowaną sesję HttpOnly (30 dni) i rejestruje e-mail do alertów 14d + dywergencji.
 */
export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const step = body.step || 'request_code';
    const email = normalizeEmail(body.email);

    if (!isValidEmail(email)) {
      return NextResponse.json(
        { ok: false, error: 'Podaj prawidłowy adres e-mail (np. nazwa@domena.pl).' },
        { status: 400 }
      );
    }

    if (step === 'request_code') {
      const { code, token } = createOtpChallenge(email);
      const hasLiveMailTransport = Boolean(process.env.RESEND_API_KEY || process.env.EMAIL_WEBHOOK_URL);

      const emailRecord = await dispatchDailyEmailReport({
        reportType: 'auth_otp',
        unlocked: true,
        to: email,
        subject: `[KryptoRadar PL] Twój kod logowania: ${code}`,
        text: [
          `Cześć!`,
          '',
          `Twój jednorazowy 6-cyfrowy kod logowania do aplikacji KryptoRadar PL: ${code}`,
          'Kod jest ważny przez 15 minut.',
          '',
          'Po zalogowaniu będziesz automatycznie otrzymywać alerty e-mail o projektach z bardzo silnymi dywergencjami RSI/MACD i wysokim prawdopodobieństwem wzrostu na podstawie analizy z 14 ostatnich dni.',
          '',
          '— KryptoRadar PL'
        ].join('\n'),
        html: `<div style="background:#04070d;color:#f8fafc;font-family:Arial,sans-serif;padding:24px;border-radius:12px;max-width:520px;margin:0 auto;">
          <h2 style="margin:0 0 10px;color:#ffffff;">KryptoRadar PL — Kod logowania</h2>
          <p style="margin:0 0 14px;color:#cbd5e1;">Wpisz poniższy 6-cyfrowy kod w aplikacji, aby zalogować się na swoje konto i aktywować alerty dywergencji 14d:</p>
          <div style="font-size:32px;letter-spacing:8px;font-weight:800;color:#34d399;background:#0a1222;border:1px solid #1e3a5f;border-radius:10px;padding:16px;text-align:center;font-family:monospace;">${code}</div>
          <p style="margin:14px 0 0;font-size:12px;color:#94a3b8;">Kod wygasa za 15 minut.</p>
        </div>`
      });

      const res = NextResponse.json({
        ok: true,
        step: 'code_sent',
        email,
        deliveryStatus: emailRecord.deliveryStatus,
        transport: emailRecord.transport,
        // Jeśli nie ustawiono jeszcze RESEND_API_KEY ani EMAIL_WEBHOOK_URL, pokazujemy kod pomocniczy w UI,
        // aby użytkownik mógł natychmiast przetestować pełne logowanie lokalnie przed podpięciem Resend na Vercel!
        devPreviewCode: hasLiveMailTransport ? null : code,
        message: hasLiveMailTransport
          ? `Wysłaliśmy 6-cyfrowy kod logowania na adres ${email}. Sprawdź skrzynkę.`
          : `Kod logowania wygenerowany (brak RESEND_API_KEY w środowisku — kod podglądowy: ${code}). Po dodaniu RESEND_API_KEY na Vercel kod przyjdzie bezpośrednio na skrzynkę.`
      });
      writeOtpCookie(res, token);
      return res;
    }

    if (step === 'verify_code') {
      const cookieStore = await cookies();
      const check = verifyOtpFromCookie(cookieStore, email, body.code);
      if (!check.ok) {
        return NextResponse.json({ ok: false, error: check.error }, { status: 400 });
      }

      const user = {
        email: check.email,
        name: (body.name || '').trim() || check.email.split('@')[0],
        loggedInAt: new Date().toISOString(),
        divergenceAlertsEnabled: body.divergenceAlertsEnabled !== false,
        minProbability14d: Number(body.minProbability14d || 60),
        onlyStrongDivergences: body.onlyStrongDivergences !== false,
        sendWhenEmpty: Boolean(body.sendWhenEmpty)
      };

      await upsertSubscriber(user);
      await saveAiConfig({ userEmail: user.email, autoDailyEmail: true }).catch(() => {});

      const res = NextResponse.json({
        ok: true,
        authenticated: true,
        user,
        message: `Zalogowano jako ${user.email}. Alerty silnych dywergencji i okazji 14d są aktywne.`
      });
      writeUserSession(res, user);
      return res;
    }

    return NextResponse.json({ ok: false, error: 'Nieznany krok logowania.' }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message || 'Błąd logowania e-mail.' }, { status: 500 });
  }
}
