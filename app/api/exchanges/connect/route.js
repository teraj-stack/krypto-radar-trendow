import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { EXCHANGES, verifyAndFetchAccountBalances } from '@/lib/exchanges';
import { readVaultFromCookieStore, writeVaultToResponse } from '@/lib/sessionVault';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    const body = await request.json();
    const { exchangeId, apiKey, apiSecret, passphrase } = body || {};
    const ex = EXCHANGES.find((e) => e.id === exchangeId);
    if (!ex) {
      return NextResponse.json({ ok: false, error: 'Wybrana giełda nie jest obsługiwana.' }, { status: 400 });
    }

    const balances = await verifyAndFetchAccountBalances(exchangeId, { apiKey, apiSecret, passphrase });
    const cookieStore = await cookies();
    const vault = readVaultFromCookieStore(cookieStore);
    vault.accounts = vault.accounts || {};
    vault.accounts[exchangeId] = {
      apiKey: apiKey.trim(),
      apiSecret: apiSecret.trim(),
      passphrase: passphrase ? passphrase.trim() : undefined,
      connectedAt: new Date().toISOString(),
      lastBalances: balances
    };

    const response = NextResponse.json({ ok: true, exchangeId, connected: true, balances });
    writeVaultToResponse(response, vault);
    return response;
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err.message || 'Nie udało się połączyć z giełdą.' },
      { status: 400 }
    );
  }
}
