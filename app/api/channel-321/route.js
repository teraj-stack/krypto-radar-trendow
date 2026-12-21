import { NextResponse } from 'next/server';
import { getChannel321Reviews } from '@/lib/channel321';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const force = searchParams.get('force') === '1';
    const data = await getChannel321Reviews(force);
    return NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err.message || 'Nie udało się pobrać recenzji kanału 321 Crypto.' },
      { status: 500 }
    );
  }
}

export async function POST() {
  try {
    const data = await getChannel321Reviews(true);
    return NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err.message || 'Nie udało się odświeżyć recenzji 321 Crypto.' },
      { status: 500 }
    );
  }
}
