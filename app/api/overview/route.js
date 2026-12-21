import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { buildMarketOverview } from '@/lib/analyzer';
import { fetchLiveExchangeHealth, getPortfolioState, REGULATORY_NOTE } from '@/lib/exchanges';
import { readVaultFromCookieStore } from '@/lib/sessionVault';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const force = searchParams.get('force') === '1';
    const cookieStore = await cookies();
    const vault = readVaultFromCookieStore(cookieStore);

    const [overview, exchanges] = await Promise.all([
      buildMarketOverview(force),
      fetchLiveExchangeHealth(vault)
    ]);

    const priceMap = Object.fromEntries(overview.coins.map((c) => [c.symbol, c.price]));
    const portfolio = getPortfolioState(vault, priceMap);

    return NextResponse.json(
      {
        ...overview,
        exchanges,
        regulatoryNote: REGULATORY_NOTE,
        portfolio
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err.message || 'Nie udało się pobrać danych rynkowych.' },
      { status: 500 }
    );
  }
}
