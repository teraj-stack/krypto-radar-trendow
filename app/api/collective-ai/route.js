import { NextResponse } from 'next/server';
import { buildCollectiveAppAi } from '@/lib/collectiveAi';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const force = searchParams.get('force') === '1';
    const data = await buildCollectiveAppAi(force);
    return NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err.message || 'Nie udało się wygenerować zbiorczej syntezy AI.' },
      { status: 500 }
    );
  }
}

export async function POST() {
  try {
    const data = await buildCollectiveAppAi(true);
    return NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err.message || 'Nie udało się przeliczyć zbiorczego AI.' },
      { status: 500 }
    );
  }
}
