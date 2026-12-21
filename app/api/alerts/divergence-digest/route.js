import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { readUserSession } from '@/lib/authSession';
import { scanStrongDivergences14d, sendDivergenceDigestForUser } from '@/lib/divergenceAlerts';
import { loadEmailOutbox } from '@/lib/mailer';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const force = searchParams.get('force') === '1';
    const cookieStore = await cookies();
    const user = readUserSession(cookieStore);
    const minProb = Number(searchParams.get('minProb') || user?.minProbability14d || 60);
    const [scanResult, outbox] = await Promise.all([
      scanStrongDivergences14d({ force, minProbability14d: minProb }),
      loadEmailOutbox()
    ]);

    return NextResponse.json(
      {
        ok: true,
        authenticated: Boolean(user),
        userEmail: user?.email || null,
        scanResult,
        recentDivergenceEmails: outbox.filter((m) => String(m.reportType || '').startsWith('divergence_14d')).slice(0, 6)
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err.message || 'Nie udało się przeskanować dywergencji 14d.' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const cookieStore = await cookies();
    const user = readUserSession(cookieStore);
    const body = await request.json().catch(() => ({}));
    const email = user?.email || String(body.email || '').trim().toLowerCase();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { ok: false, error: 'Zaloguj się przez e-mail, aby wysłać raport silnych dywergencji 14d.' },
        { status: 401 }
      );
    }

    const result = await sendDivergenceDigestForUser({
      email,
      name: user?.name,
      minProbability14d: Number(body.minProbability14d || user?.minProbability14d || 60),
      sendWhenEmpty: body.sendWhenEmpty !== undefined ? Boolean(body.sendWhenEmpty) : true,
      forceScan: Boolean(body.forceScan)
    });

    const outbox = await loadEmailOutbox();
    return NextResponse.json({
      ...result,
      recentDivergenceEmails: outbox.filter((m) => String(m.reportType || '').startsWith('divergence_14d')).slice(0, 6)
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err.message || 'Nie udało się wysłać raportu dywergencji 14d.' },
      { status: 500 }
    );
  }
}
