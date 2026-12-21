import { NextResponse } from 'next/server';
import { getChannelEcReviews } from '@/lib/channel321';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const force = searchParams.get('force') === '1';
    const data = await getChannelEcReviews(force);
    return NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err.message || 'Nie udało się pobrać recenzji kanału Encyklopedia Kryptowalut.' },
      { status: 500 }
    );
  }
}

export async function POST() {
  try {
    const data = await getChannelEcReviews(true);
    return NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err.message || 'Nie udało się odświeżyć recenzji Encyklopedii Kryptowalut.' },
      { status: 500 }
    );
  }
}
