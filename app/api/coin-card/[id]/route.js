import { NextResponse } from 'next/server';
import { getCoinHoverCard } from '@/lib/coinProfile';

export const dynamic = 'force-dynamic';

export async function GET(request, context) {
  try {
    const params = await context.params;
    const coinId = decodeURIComponent(params.id || '');
    const card = await getCoinHoverCard(coinId);
    return NextResponse.json({ ok: true, card }, { headers: { 'Cache-Control': 'public, max-age=300' } });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 400 });
  }
}
