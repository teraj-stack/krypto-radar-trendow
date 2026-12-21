import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Wysyła powiadomienie o alercie wybicia na skonfigurowany serwerowo kanał (Telegram / Webhook)
 * albo na podany przez użytkownika bezpieczny adres webhooka HTTPS (np. Discord / n8n / Zapier).
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const { title, message, webhookUrl } = body || {};
    if (!message) {
      return NextResponse.json({ ok: false, error: 'Brak treści powiadomienia.' }, { status: 400 });
    }

    const sentVia = [];

    if (process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID) {
      const tgRes = await fetch(
        `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: process.env.TELEGRAM_CHAT_ID,
            text: `${title ? `${title}\n` : ''}${message}`
          })
        }
      );
      if (tgRes.ok) sentVia.push('Telegram (Vercel ENV)');
    }

    const targetWebhook = webhookUrl || process.env.ALERT_WEBHOOK_URL;
    if (targetWebhook) {
      const parsed = new URL(targetWebhook);
      if (parsed.protocol !== 'https:') {
        return NextResponse.json(
          { ok: false, error: 'Webhook musi używać bezpiecznego protokołu HTTPS.' },
          { status: 400 }
        );
      }
      const whRes = await fetch(targetWebhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: `**${title || 'KryptoRadar PL — Alert wybicia'}**\n${message}`,
          title: title || 'KryptoRadar PL — Alert wybicia',
          message,
          timestamp: new Date().toISOString()
        })
      });
      if (!whRes.ok) {
        return NextResponse.json(
          { ok: false, error: `Webhook zwrócił kod HTTP ${whRes.status}.` },
          { status: 400 }
        );
      }
      sentVia.push('Webhook HTTPS');
    }

    if (!sentVia.length) {
      return NextResponse.json({
        ok: true,
        localOnly: true,
        info: 'Alert zarejestrowany lokalnie w aplikacji (dodaj HTTPS Webhook lub zmienne Telegram w Vercel, aby wysyłać powiadomienia zewnętrzne).'
      });
    }

    return NextResponse.json({ ok: true, sentVia });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 400 });
  }
}
