import { NextResponse } from 'next/server';
import { buildCoinDetail } from '@/lib/analyzer';

export const dynamic = 'force-dynamic';

export async function GET(request, context) {
  try {
    const params = await context.params;
    const coinId = decodeURIComponent(params.id || '');
    const { searchParams } = new URL(request.url);
    const interval = searchParams.get('interval') || '1d';
    const days = Number(searchParams.get('days') || 30);
    const detail = await buildCoinDetail(coinId, interval, days);
    return NextResponse.json(detail, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err.message || 'Nie udało się załadować profilu cenowego.' },
      { status: 400 }
    );
  }
}
